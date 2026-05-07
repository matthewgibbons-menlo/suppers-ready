import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";
import type { TextBlock } from "@/types/idml";
import { REWRITABLE_STYLES, EXCLUDED_STYLES } from "@/types/idml";

// Normalize a paragraph style name by stripping the "ParagraphStyle/" prefix
// that InDesign uses in AppliedParagraphStyle attributes.
function normalizeStyleName(raw: string): string {
  return raw.replace(/^ParagraphStyle\//, "").trim();
}

function isRewritable(styleName: string): boolean {
  const lower = styleName.toLowerCase();
  // If explicitly excluded, it's not rewritable.
  for (const ex of EXCLUDED_STYLES) {
    if (lower.includes(ex.toLowerCase())) return false;
  }
  // If it matches a rewritable style, it is.
  for (const rw of REWRITABLE_STYLES) {
    if (lower.includes(rw.toLowerCase())) return true;
  }
  // Default: treat as rewritable unless it looks structural
  const structuralPatterns = [
    "page number", "footer", "header", "caption", "legal",
    "figure", "table", "label", "tag", "eyebrow", "rule",
  ];
  for (const p of structuralPatterns) {
    if (lower.includes(p)) return false;
  }
  return true;
}

// Recursively collect all Content text nodes from a parsed paragraph tree,
// along with the paragraph's AppliedParagraphStyle.
interface Para {
  "@_AppliedParagraphStyle"?: string;
  Content?: string | string[] | { "#text"?: string };
  CharacterStyleRange?: CharRange | CharRange[];
}

interface CharRange {
  Content?: string | string[] | { "#text"?: string };
}

function collectTextFromPara(para: Para): string {
  const parts: string[] = [];

  const addContent = (c: string | string[] | { "#text"?: string } | undefined) => {
    if (!c) return;
    if (typeof c === "string") {
      parts.push(c);
    } else if (Array.isArray(c)) {
      c.forEach((item) => {
        if (typeof item === "string") parts.push(item);
        else if (typeof item === "object" && "#text" in item && item["#text"]) {
          parts.push(String(item["#text"]));
        }
      });
    } else if (typeof c === "object" && "#text" in c && c["#text"]) {
      parts.push(String(c["#text"]));
    }
  };

  // Content directly on ParagraphStyleRange
  addContent(para.Content);

  // Content inside CharacterStyleRange(s)
  const charRanges = para.CharacterStyleRange;
  if (charRanges) {
    const rangeArr = Array.isArray(charRanges) ? charRanges : [charRanges];
    for (const cr of rangeArr) {
      addContent(cr.Content);
    }
  }

  return parts.join("");
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Unzip the IDML (which is a ZIP archive)
    const zip = await JSZip.loadAsync(buffer);

    // Find all Story XML files
    const storyFiles = Object.keys(zip.files).filter(
      (name) => name.startsWith("Stories/") && name.endsWith(".xml")
    );

    if (storyFiles.length === 0) {
      return NextResponse.json(
        { error: "No Story files found. Is this a valid IDML file?" },
        { status: 422 }
      );
    }

    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
      textNodeName: "#text",
      isArray: (name) =>
        ["ParagraphStyleRange", "CharacterStyleRange", "Content"].includes(name),
    });

    const blocks: TextBlock[] = [];

    for (const storyPath of storyFiles) {
      const storyId = storyPath
        .replace("Stories/Story_", "")
        .replace(".xml", "");

      const xmlContent = await zip.files[storyPath].async("string");
      const parsed = parser.parse(xmlContent);

      // Navigate to the Story > ParagraphStyleRange nodes
      const story = parsed?.idPkg?.Story?.Story;
      if (!story) continue;

      const storyArr = Array.isArray(story) ? story : [story];

      for (const s of storyArr) {
        const paraRanges = s.ParagraphStyleRange;
        if (!paraRanges) continue;

        const ranges = Array.isArray(paraRanges) ? paraRanges : [paraRanges];

        for (const para of ranges) {
          const rawStyle = para["@_AppliedParagraphStyle"] ?? "NormalParagraphStyle";
          const styleName = normalizeStyleName(rawStyle);
          const text = collectTextFromPara(para).trim();

          if (!text) continue;

          blocks.push({
            storyId,
            paragraphStyle: styleName,
            text,
            rewritable: isRewritable(styleName),
          });
        }
      }
    }

    return NextResponse.json({
      blocks,
      totalStories: storyFiles.length,
    });
  } catch (err) {
    console.error("IDML parse error:", err);
    return NextResponse.json(
      { error: "Failed to parse the IDML file. Please check it is a valid .idml." },
      { status: 500 }
    );
  }
}
