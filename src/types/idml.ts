export interface TextBlock {
  storyId: string;
  paragraphStyle: string;
  text: string;
  rewritable: boolean;
}

export interface ParseResult {
  blocks: TextBlock[];
  totalStories: number;
}

// Paragraph styles that contain rewritable marketing body copy
export const REWRITABLE_STYLES = new Set([
  "Body Copy",
  "Body",
  "Pull Quote",
  "Callout",
  "Intro",
  "Section Intro",
  "body copy",
  "body",
  "pull quote",
  "callout",
  "intro",
  "section intro",
]);

// Paragraph styles to exclude from rewriting
export const EXCLUDED_STYLES = new Set([
  "Caption",
  "Legal",
  "Page Number",
  "Footer",
  "Figure",
  "Table",
  "Sidebar Label",
  "caption",
  "legal",
  "page number",
  "footer",
  "figure",
  "table",
  "sidebar label",
]);
