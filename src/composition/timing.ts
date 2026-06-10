import type { DialogLine, ParsedCommand } from "../parser";
import type { CompositionSchema } from "./schema";

export const CHARS_PER_SEC = 15;
export const MIN_DISPLAY_SEC = 2.0;
export const HOLD_SEC = 1.0;
export const PAUSE_DEFAULT_SEC = 0.5;
export const STOP_SEC = 1.5;
export const ENTRANCE_SEC = 0.5;

export function msToSec(ms: number): number {
  return ms / 1000;
}

function totalChars(line: DialogLine): number {
  return line.segments.map((s) => s.text).join("").length;
}

export function computeLineDurationSec(line: DialogLine, schema: CompositionSchema, speedMul: number = 1): number {
  const t = schema.timing;
  const chars = totalChars(line);
  const typingSec = Math.ceil(chars / (t.charsPerSec * speedMul));
  const displaySec = Math.max(t.minDisplaySec, typingSec + t.holdSec);
  const fadeCmd = line.commands.find((c) => c.name === "fade");
  const fadeSec = fadeCmd?.value ? msToSec(fadeCmd.value) : 0;
  return displaySec + fadeSec;
}

export function computePauseSec(commands: ParsedCommand[], schema: CompositionSchema): number {
  const t = schema.timing;
  const pauseCmd = commands.find((c) => c.name === "pause");
  if (pauseCmd) return pauseCmd.value ? msToSec(pauseCmd.value) : t.pauseDefaultSec;
  const stopCmd = commands.find((c) => c.name === "stop");
  if (stopCmd) return t.stopSec;
  const suddenstopCmd = commands.find((c) => c.name === "suddenstop");
  if (suddenstopCmd) return suddenstopCmd.value ? msToSec(suddenstopCmd.value) : t.suddenstopSec;
  return 0;
}

export function computeTypingSec(line: DialogLine, speedMul: number = 1, schema: CompositionSchema): number {
  return Math.ceil(totalChars(line) / (schema.timing.charsPerSec * speedMul));
}

export function computeChunkTypingSecs(chunks: string[], speedMul: number = 1, schema: CompositionSchema): number[] {
  return chunks.map((chunk) => Math.ceil(chunk.length / (schema.timing.charsPerSec * speedMul)));
}
