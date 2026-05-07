"use client";

import { useState, useMemo } from "react";
import type { TextBlock } from "@/types/idml";

interface Props {
  blocks: TextBlock[];
  fileName: string;
}

type Filter = "all" | "rewritable" | "excluded";

export default function TextBlockList({ blocks, fileName }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  const rewritableCount = useMemo(
    () => blocks.filter((b) => b.rewritable).length,
    [blocks]
  );

  const filtered = useMemo(() => {
    return blocks.filter((b) => {
      if (filter === "rewritable" && !b.rewritable) return false;
      if (filter === "excluded" && b.rewritable) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          b.text.toLowerCase().includes(q) ||
          b.paragraphStyle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [blocks, filter, search]);

  const styleColorMap = useMemo(() => {
    const styles = [...new Set(blocks.map((b) => b.paragraphStyle))];
    const palette = [
      "bg-purple-100 text-purple-700",
      "bg-sky-100 text-sky-700",
      "bg-emerald-100 text-emerald-700",
      "bg-amber-100 text-amber-700",
      "bg-rose-100 text-rose-700",
      "bg-indigo-100 text-indigo-700",
      "bg-teal-100 text-teal-700",
      "bg-orange-100 text-orange-700",
    ];
    return Object.fromEntries(
      styles.map((s, i) => [s, palette[i % palette.length]])
    );
  }, [blocks]);

  return (
    <div className="flex flex-col gap-4">
      {/* Summary bar */}
      <div className="rounded-lg border border-gray-200 bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-gray-900">
            {fileName}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            {blocks.length} text blocks extracted &mdash;{" "}
            <span className="text-green-600 font-medium">{rewritableCount} rewritable</span>
            {" / "}
            <span className="text-gray-400">{blocks.length - rewritableCount} excluded</span>
          </p>
        </div>

        {/* Word count summary */}
        <div className="text-xs text-gray-500">
          ~{blocks
            .filter((b) => b.rewritable)
            .reduce((acc, b) => acc + b.text.split(/\s+/).filter(Boolean).length, 0)
            .toLocaleString()}{" "}
          rewritable words
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-gray-200 bg-white overflow-hidden text-sm">
          {(["all", "rewritable", "excluded"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={[
                "px-3 py-1.5 capitalize transition-colors",
                filter === f
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:bg-gray-50",
              ].join(" ")}
            >
              {f}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Search text or style…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-48 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <p className="text-xs text-gray-400 ml-auto">
          Showing {filtered.length} of {blocks.length}
        </p>
      </div>

      {/* Block list */}
      <div className="flex flex-col gap-2">
        {filtered.length === 0 && (
          <p className="text-sm text-gray-400 py-8 text-center">
            No blocks match your filter.
          </p>
        )}

        {filtered.map((block, i) => (
          <div
            key={`${block.storyId}-${i}`}
            className={[
              "rounded-lg border bg-white px-4 py-3 flex flex-col gap-1.5",
              block.rewritable
                ? "border-green-200"
                : "border-gray-200 opacity-70",
            ].join(" ")}
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={[
                  "inline-flex items-center rounded px-2 py-0.5 text-xs font-medium",
                  styleColorMap[block.paragraphStyle] ?? "bg-gray-100 text-gray-600",
                ].join(" ")}
              >
                {block.paragraphStyle}
              </span>

              <span className="text-xs text-gray-400">
                Story: {block.storyId}
              </span>

              {block.rewritable && (
                <span className="ml-auto inline-flex items-center gap-1 text-xs text-green-600 font-medium">
                  <svg className="w-3 h-3" viewBox="0 0 12 12" fill="currentColor">
                    <path d="M10 3L5 8.5 2 5.5l-1 1 4 4 6-7-1-1z" />
                  </svg>
                  rewritable
                </span>
              )}
            </div>

            <p className="text-sm text-gray-700 leading-relaxed">
              {block.text || (
                <span className="italic text-gray-400">(empty)</span>
              )}
            </p>

            <p className="text-xs text-gray-400">
              {block.text.split(/\s+/).filter(Boolean).length} words
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
