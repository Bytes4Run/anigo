export interface DialogLine {
  type: 'dialog';
  speaker: string;
  segments: TextSegment[];
  chunks: string[];
  inlinePauseMs: number[];
  commands: ParsedCommand[];
  effects: ParsedEffect[];
  color?: string;
  background?: string;
  raw: string;
}

export interface NoteLine {
  type: 'note';
  text: string;
  raw: string;
}

export type ScriptLine = DialogLine | NoteLine;

export interface TextSegment {
  text: string;
  color?: string;
  background?: string;
}

export interface ParsedCommand {
  name: string;
  value?: number;
}

export interface ParsedEffect {
  name: string;
}

export type Position =
  | 'top-left' | 'top-center' | 'top-right'
  | 'left-center' | 'center' | 'right-center'
  | 'bottom-left' | 'bottom-center' | 'bottom-right';

export interface SpeakerDefaults {
  color: string;
  position: Position;
  background?: string;
}

export interface ParsedScript {
  lines: ScriptLine[];
  speakers: Record<string, SpeakerDefaults>;
  meta: Record<string, string>;
}
