"use client";

import { useState, useCallback } from "react";
import IdmlUploader from "@/components/IdmlUploader";
import TextBlockList from "@/components/TextBlockList";
import type { TextBlock } from "@/types/idml";

export default function Home() {
  const [blocks, setBlocks] = useState<TextBlock[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleFile = useCallback(async (file: File) => {
    setError("");
    setBlocks([]);
    setFileName(file.name);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/parse-idml", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "Failed to parse IDML file.");
        return;
      }

      setBlocks(json.blocks);
    } catch (e) {
      setError("An unexpected error occurred. Please try again.");
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
            M
          </div>
          <div>
            <h1 className="text-base font-semibold text-gray-900">
              Menlo Content Personalizer
            </h1>
            <p className="text-xs text-gray-500">
              Phase 1 — IDML Text Extraction
            </p>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-8 flex flex-col gap-6">
        <IdmlUploader onFile={handleFile} loading={loading} />

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {blocks.length > 0 && (
          <TextBlockList blocks={blocks} fileName={fileName} />
        )}
      </main>
    </div>
  );
}
