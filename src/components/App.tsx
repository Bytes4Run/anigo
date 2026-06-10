import { useState, useCallback } from "react";
import { parseScript } from "../parser";
import type { ParsedScript } from "../parser";
import { CommandReference } from "./CommandReference";
import { ParsedPreview } from "./ParsedPreview";
import { ExportPanel } from "./ExportPanel";
import { useDebounce } from "../lib/use-debounce";

const placeholder = [
  "[Aki]: Hello there",
  "[John]: Wait{pause}",
  "[Mira]: This is scary{stop}",
  "[Alex]: Look at this<slide>",
  "[Sora]: Calm down{fade 300}",
  "[Lina]: So loud{trembling} (#ff5599)",
  "NOTE: Long horns are for female attraction...",
].join("\n");

export const App: React.FC = () => {
  const [text, setText] = useState("");
  const debouncedText = useDebounce(text, 200);
  const parsed: ParsedScript | null = debouncedText.trim()
    ? parseScript(debouncedText)
    : null;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value),
    [],
  );

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="border-b border-neutral-800 px-6 py-4">
        <h1 className="text-lg font-bold tracking-tight">ANIGO</h1>
        <p className="text-xs text-neutral-500 mt-0.5">
          Manga-style dialog video creator
        </p>
      </header>

      <div className="flex h-[calc(100vh-60px)]">
        <aside className="w-56 shrink-0 border-r border-neutral-800 hidden md:flex flex-col">
          <div className="flex-1 overflow-y-auto p-4">
            <CommandReference />
          </div>
          <ExportPanel scriptText={text} />
        </aside>

        <main className="flex-1 flex flex-col md:flex-row min-w-0">
          <section className="flex-1 flex flex-col border-r border-neutral-800">
            <div className="px-4 py-2 text-xs text-neutral-500 font-medium border-b border-neutral-800">
              Script
            </div>
            <textarea
              value={text}
              onChange={handleChange}
              placeholder={placeholder}
              className="flex-1 bg-transparent text-sm text-neutral-200 p-4 resize-none outline-none font-mono placeholder:text-neutral-700"
              spellCheck={false}
            />
          </section>

          <section className="flex-1 flex flex-col overflow-y-auto">
            <div className="px-4 py-2 text-xs text-neutral-500 font-medium border-b border-neutral-800">
              Preview
            </div>
            <div className="p-4 flex-1">
              {parsed ? (
                <ParsedPreview script={parsed} />
              ) : (
                <p className="text-neutral-700 text-sm">
                  Start typing a script to see the parsed preview.
                </p>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
