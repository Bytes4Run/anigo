export interface SlideAnimation {
  duration: number;
  ease: string;
}

export interface JumpAnimation {
  y: number;
  duration: number;
  ease: string;
}

export interface TremblingAnimation {
  count: number;
  xAmp: number;
  yAmp: number;
  stepDuration: number;
  ease: string;
}

export interface FadeInAnimation {
  duration: number;
  ease: string;
}

export interface FadeOutAnimation {
  ease: string;
}

export interface DialogBoxStyles {
  maxWidth: number;
  padding: [number, number];
  borderRadius: number;
  borderWidth: number;
  borderStyle: string;
  bgAlpha: number;
  fontFamily: string;
  textShadow: string;
  speakerFontSize: number;
  speakerFontWeight: number;
  speakerMarginBottom: number;
  speakerColor: string;
  textFontSize: number;
  textLineHeight: number;
}

export interface ThreeConfig {
  camera: { fov: number; near: number; far: number; position: [number, number, number] };
  scene: { background: string };
  mesh: { geometry: string; material: string };
  light: { type: string; color: string; groundColor: string; intensity: number };
  animation: { expression: string };
}

export interface NotesConfig {
  durationSec: number;
  pauseSec: number;
  color: string;
  background: string;
}

export interface CompositionSchema {
  timing: {
    charsPerSec: number;
    minDisplaySec: number;
    holdSec: number;
    pauseDefaultSec: number;
    stopSec: number;
    suddenstopSec: number;
    slowSpeedMul: number;
    entranceSec: number;
  };
  layout: {
    margin: number;
    gridColumns: number;
  };
  dialogBox: DialogBoxStyles;
  animations: {
    slide: SlideAnimation;
    jump: JumpAnimation;
    trembling: TremblingAnimation;
    narratorFadeIn: FadeInAnimation;
    fadeOut: FadeOutAnimation;
  };
  notes: NotesConfig;
  three: ThreeConfig;
}

export const DEFAULT_SCHEMA: CompositionSchema = {
  timing: {
    charsPerSec: 15,
    minDisplaySec: 2.0,
    holdSec: 1.0,
    pauseDefaultSec: 0.5,
    stopSec: 1.5,
    suddenstopSec: 0.8,
    slowSpeedMul: 0.5,
    entranceSec: 0.5,
  },
  layout: {
    margin: 40,
    gridColumns: 3,
  },
  dialogBox: {
    maxWidth: 420,
    padding: [12, 18],
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: "solid",
    bgAlpha: 0.4,
    fontFamily: "system-ui, sans-serif",
    textShadow: "0 0 8px {color}",
    speakerFontSize: 14,
    speakerFontWeight: 700,
    speakerMarginBottom: 4,
    speakerColor: "#fff",
    textFontSize: 22,
    textLineHeight: 1.5,
  },
  animations: {
    slide: { duration: 0.5, ease: "power3.out" },
    jump: { y: -20, duration: 0.3, ease: "back.out(2)" },
    trembling: { count: 6, xAmp: 3, yAmp: 2, stepDuration: 0.05, ease: "none" },
    narratorFadeIn: { duration: 0.3, ease: "none" },
    fadeOut: { ease: "power1.in" },
  },
  notes: {
    durationSec: 4.0,
    pauseSec: 0.5,
    color: "#a0a0a0",
    background: "#222222",
  },
  three: {
    camera: { fov: 35, near: 0.1, far: 100, position: [0, 0, 6] },
    scene: { background: "#000000" },
    mesh: { geometry: "PlaneGeometry(4, 2)", material: "MeshBasicMaterial({ color: 0x000000 })" },
    light: { type: "HemisphereLight", color: "#ffffff", groundColor: "#223344", intensity: 1 },
    animation: { expression: "mesh.rotation.y = Math.sin(time * 0.05) * 0.1;" },
  },
};

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

function setNestedValue(obj: any, path: string, value: string): boolean {
  const parts = path.split(".");
  let current = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (current[key] === undefined || typeof current[key] !== "object") return false;
    current = current[key];
  }
  const leafKey = parts[parts.length - 1];
  if (!(leafKey in current)) return false;
  const target = current[leafKey];
  if (typeof target === "number") {
    const num = Number(value);
    if (!isNaN(num)) { current[leafKey] = num; return true; }
  } else if (typeof target === "string") {
    current[leafKey] = value;
    return true;
  } else if (typeof target === "boolean") {
    current[leafKey] = value === "true" || value === "1";
    return true;
  }
  return false;
}

export function mergeSchema(
  base: CompositionSchema,
  overrides: Record<string, string>,
): CompositionSchema {
  const result = deepClone(base);
  for (const [key, value] of Object.entries(overrides)) {
    setNestedValue(result, key, value);
  }
  return result;
}

export function parseScriptMeta(meta: Record<string, string>): CompositionSchema {
  return mergeSchema(DEFAULT_SCHEMA, meta);
}
