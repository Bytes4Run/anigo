import { spawn } from "node:child_process";

export interface RenderOptions {
  htmlDir: string;
  outputPath: string;
  fps?: number;
  width?: number;
  height?: number;
  quality?: "draft" | "standard" | "high";
}

export function runHyperframesRender(opts: RenderOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    const args = [
      "hyperframes",
      "render",
      opts.htmlDir,
      "--output",
      opts.outputPath,
      "--fps",
      String(opts.fps ?? 30),
    ];
    if (opts.quality) args.push("--quality", opts.quality);

    const proc = spawn("bunx", args, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stderr = "";
    proc.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`hyperframes render exited with code ${code}\n${stderr}`));
    });

    proc.on("error", reject);
  });
}
