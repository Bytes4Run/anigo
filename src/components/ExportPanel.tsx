import { useState, useCallback } from "react";

interface ExportOptions {
  width: number;
  height: number;
  fps: number;
}

interface ExportPanelProps {
  scriptText: string;
}

const presets: { label: string; width: number; height: number; fps: number }[] = [
  { label: "720p 30fps", width: 1280, height: 720, fps: 30 },
  { label: "720p 60fps", width: 1280, height: 720, fps: 60 },
  { label: "1080p 30fps", width: 1920, height: 1080, fps: 30 },
  { label: "1080p 60fps", width: 1920, height: 1080, fps: 60 },
  { label: "1440p 30fps", width: 2560, height: 1440, fps: 30 },
  { label: "1440p 60fps", width: 2560, height: 1440, fps: 60 },
];

type ExportStatus = "idle" | "bundling" | "rendering" | "done" | "error";

export const ExportPanel: React.FC<ExportPanelProps> = ({ scriptText }) => {
  const [options, setOptions] = useState<ExportOptions>(presets[0]);
  const [status, setStatus] = useState<ExportStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  const handleExport = useCallback(async () => {
    if (!scriptText.trim()) return;
    setStatus("rendering");
    setError(null);
    setUrl(null);

    try {
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scriptText,
          width: options.width,
          height: options.height,
          fps: options.fps,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Render failed");
      }

      setUrl(data.url);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus("error");
    }
  }, [scriptText, options]);

  return (
    <div className="border-t border-neutral-800 p-4 space-y-3">
      <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider">
        Export
      </h3>

      <div className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <button
            key={p.label}
            onClick={() => setOptions(p)}
            className={`text-xs px-2.5 py-1.5 rounded border transition-colors ${
              options.width === p.width &&
              options.height === p.height &&
              options.fps === p.fps
                ? "bg-cyan-950 border-cyan-700 text-cyan-300"
                : "bg-transparent border-neutral-700 text-neutral-400 hover:border-neutral-500"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <button
        onClick={handleExport}
        disabled={status === "rendering" || !scriptText.trim()}
        className="w-full text-sm font-medium py-2 rounded bg-cyan-600 text-white hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {status === "rendering"
          ? "Rendering..."
          : "Export Video"}
      </button>

      {status === "done" && url && (
        <div className="text-xs text-green-400">
          Video ready!{" "}
          <a
            href={url}
            download
            className="underline hover:text-green-300"
          >
            Download
          </a>
        </div>
      )}

      {status === "error" && (
        <div className="text-xs text-red-400">
          {error}
        </div>
      )}
    </div>
  );
};
