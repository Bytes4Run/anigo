import type { ScriptLine, ParsedScript, SpeakerDefaults, Position } from "./types";

const REGULAR_POSITIONS: Position[] = [
  "bottom-left", "bottom-right",
  "top-left", "top-right",
  "left-center", "right-center",
  "center",
];

const NARRATOR_POSITION: Position = "bottom-center";
const NOTE_POSITION: Position = "top-center";

const defaultPalette: string[] = [
  "#e84949", "#36a9a1", "#2f9bb3", "#52a980",
  "#dfc779", "#d176d1", "#61c3ab", "#e6c439",
];

const defaultBackgroundPalette: string[] = [
  "#ffa8a8", "#79e2db", "#7ecddf", "#d4ffeb",
  "#ffeaa7", "#fcbdfc", "#c5fef0", "#feeba2",];

function isNarrator(name: string): boolean {
  const lower = name.toLowerCase();
  return lower === "narrator" || lower === "narrador";
}

function isNote(name: string): boolean {
  const lower = name.toLowerCase();
  return lower === "note" || lower === "nota";
}

export function assignSpeakers(lines: ScriptLine[]): ParsedScript {
  const speakerMap: Record<string, SpeakerDefaults> = {};
  let colorIndex = 0;
  let regularIndex = 0;

  for (const line of lines) {
    if (line.type !== "dialog") continue;
    if (line.speaker in speakerMap) continue;
    if (isNote(line.speaker)) {
      speakerMap[line.speaker] = {
        color: "#888888",
        position: NOTE_POSITION,
      };
      continue;
    }
    if (isNarrator(line.speaker)) {
      speakerMap[line.speaker] = {
        color: "#ffffff",
        position: NARRATOR_POSITION,
      };
    } else {
      speakerMap[line.speaker] = {
        color: defaultPalette[colorIndex % defaultPalette.length],
        position: REGULAR_POSITIONS[regularIndex % REGULAR_POSITIONS.length],
        background: defaultBackgroundPalette[colorIndex % defaultBackgroundPalette.length],
      };
      colorIndex++;
      regularIndex++;
    }
  }

  return { lines, speakers: speakerMap, meta: {} };
}
