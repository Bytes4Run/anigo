import type { ScriptLine, DialogLine, NoteLine, TextSegment, ParsedCommand, ParsedEffect, ParsedScript } from './types';
import { assignSpeakers } from './assign';

const noteRegex = /^NOTE:\s*(.*)/i;
const speakerRegex = /^\[(\w+)\]:\s*(.*)/;
const commandRegex = /\{(\w+)(?:\s+(\d+))?\}/g;
const effectRegex = /<(\w+)>/g;
const colorRegex = /\(#([^)]+)\)/g;

function stripTokens(text: string): string {
  return text.replace(commandRegex, '').replace(effectRegex, '').replace(colorRegex, '');
}

function extractInlinePauses(text: string): { chunks: string[]; inlinePauseMs: number[] } {
  const re = /\{pause(?:\s+(\d+))?\}/gi;
  const chunks: string[] = [];
  const inlinePauseMs: number[] = [];
  let lastIndex = 0;
  let match;

  while ((match = re.exec(text)) !== null) {
    const raw = text.slice(lastIndex, match.index);
    const cleaned = stripTokens(raw).trim();
    if (cleaned) chunks.push(cleaned);

    if (chunks.length > 0) {
      const pauseVal = match[1];
      inlinePauseMs.push(pauseVal ? parseInt(pauseVal, 10) : 500);
    }

    lastIndex = re.lastIndex;
  }

  const raw = text.slice(lastIndex).trim();
  if (raw) {
    const cleaned = stripTokens(raw).trim();
    if (cleaned) chunks.push(cleaned);
  }

  if (chunks.length === 0) {
    const cleaned = stripTokens(text).trim();
    if (cleaned) chunks.push(cleaned);
  }

  return { chunks, inlinePauseMs };
}

function parseCommands(text: string): ParsedCommand[] {
  const commands: ParsedCommand[] = [];
  text.replace(commandRegex, (_, name, value) => {
    commands.push({ name, value: value ? parseInt(value, 10) : undefined });
    return '';
  });
  return commands;
}

function parseEffects(text: string): ParsedEffect[] {
  const effects: ParsedEffect[] = [];
  text.replace(effectRegex, (_, name) => {
    effects.push({ name });
    return '';
  });
  return effects;
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ');
}

function parseColors(text: string): { textSegments: TextSegment[]; lineColor?: string } {
  const parts = text.split(colorRegex);
  const segments: TextSegment[] = [];
  let lineColor: string | undefined;

  if (parts.length === 1) {
    const cleaned = normalizeWhitespace(stripTokens(parts[0])).trim();
    if (cleaned) segments.push({ text: cleaned });
    return { textSegments: segments };
  }

  for (let i = 0; i < parts.length; i += 2) {
    const textPart = parts[i];
    const hexPart = parts[i + 1];

    const cleaned = normalizeWhitespace(stripTokens(textPart ?? '')).trim();
    if (cleaned) segments.push({ text: cleaned });
    if (hexPart) {
      lineColor = `#${hexPart}`;
    }
  }

  return { textSegments: segments, lineColor };
}

export function parseLine(raw: string): ScriptLine | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const noteMatch = trimmed.match(noteRegex);
  if (noteMatch) {
    return { type: 'note', text: noteMatch[1], raw: trimmed } satisfies NoteLine;
  }

  const speakerMatch = trimmed.match(speakerRegex);
  if (!speakerMatch) return null;

  const speaker = speakerMatch[1];
  const rest = speakerMatch[2];

  const { chunks, inlinePauseMs } = extractInlinePauses(rest);
  const commands = parseCommands(rest);
  const effects = parseEffects(rest);
  const { textSegments, lineColor } = parseColors(rest);

  return {
    type: 'dialog',
    speaker,
    segments: textSegments,
    chunks,
    inlinePauseMs,
    commands,
    effects,
    color: lineColor,
    raw: trimmed,
  } satisfies DialogLine;
}

const metaRegex = /^ANIGO:\s*(.*)/i;

function parseMetaLine(text: string): Record<string, string> {
  const meta: Record<string, string> = {};
  const pairs = text.trim().split(/\s+/);
  for (const pair of pairs) {
    const eqIdx = pair.indexOf("=");
    if (eqIdx > 0) {
      const key = pair.slice(0, eqIdx);
      const value = pair.slice(eqIdx + 1);
      if (key && value) meta[key] = value;
    }
  }
  return meta;
}

export function parseScript(raw: string): ParsedScript {
  const rawLines = raw.split('\n');
  const lines: ScriptLine[] = [];
  const meta: Record<string, string> = {};

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    const metaMatch = trimmed.match(metaRegex);
    if (metaMatch) {
      Object.assign(meta, parseMetaLine(metaMatch[1]));
      continue;
    }
    const line = parseLine(rawLine);
    if (line) lines.push(line);
  }

  const result = assignSpeakers(lines);
  result.meta = meta;
  return result;
}
