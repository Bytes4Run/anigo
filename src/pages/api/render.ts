import type { APIRoute } from "astro";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseScript } from "../../parser";
import { generateComposition } from "../../composition/generate";
import { runHyperframesRender } from "../../lib/run-hyperframes";

const TMP_DIR = resolve(".hyperframes-tmp");
const OUT_DIR = resolve("./public/output");

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const scriptText: string = body.scriptText ?? "";
    const width: number = body.width ?? 1280;
    const height: number = body.height ?? 720;
    const fps: number = body.fps ?? 30;

    if (!scriptText.trim()) {
      return new Response(JSON.stringify({ error: "scriptText is required" }), { status: 400 });
    }

    const script = parseScript(scriptText);
    const html = generateComposition(script, width, height);
    const id = randomUUID();
    const htmlDir = resolve(TMP_DIR, id);
    const outputPath = resolve(OUT_DIR, `${id}.mp4`);

    await mkdir(htmlDir, { recursive: true });
    await mkdir(OUT_DIR, { recursive: true });
    await writeFile(resolve(htmlDir, "index.html"), html, "utf-8");
    await runHyperframesRender({ htmlDir, outputPath, fps, width, height });

    return new Response(
      JSON.stringify({ url: `/output/${id}.mp4` }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
};
