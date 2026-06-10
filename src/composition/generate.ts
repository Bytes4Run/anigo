import type { ParsedScript } from "../parser";
import type { Position } from "../parser/types";
import type { CompositionSchema } from "./schema";
import { parseScriptMeta } from "./schema";
import { computeLineDurationSec, computePauseSec, computeChunkTypingSecs, msToSec } from "./timing";

const POSITION_TRACK: Record<string, number> = {
  "bottom-left": 0, "bottom-center": 1, "bottom-right": 2,
  "top-left": 3, "top-center": 4, "top-right": 5,
  "left-center": 6, "center": 7, "right-center": 8,
};

const NOTE_POSITION: Position = "bottom-center";

interface Clip {
  id: string;
  text: string;
  speaker: string;
  color: string;
  background?: string;
  position: Position;
  isNote: boolean;
  startSec: number;
  durationSec: number;
  pauseSec: number;
  typingSec: number;
  chunks: string[];
  inlinePauseMs: number[];
  chunkTypingSecs: number[];
  speedMul: number;
  commands: { name: string; value?: number }[];
  effects: string[];
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(255, 255, 255, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function isNarrator(name: string): boolean {
  const lower = name.toLowerCase();
  return lower === "narrator" || lower === "narrador";
}

function defaultSlideTransform(position: Position): { x?: number; y?: number } | null {
  if (position.endsWith("-left")) return { x: -100 };
  if (position.endsWith("-right")) { return { x: 100 }; }
  if (position === "top-center") return { y: -100 };
  if (position === "bottom-center") return { y: 100 };
  return null;
}

function makeCss(schema: CompositionSchema): string {
  const m = schema.layout.margin;
  const db = schema.dialogBox;
  const pp = `${db.padding[0]}px ${db.padding[1]}px`;
  const textShadow = db.textShadow.replace("{color}", db.speakerColor);

  return `
.dialog {
  position: absolute;
  display: flex;
  flex-direction: column;
  pointer-events: none;
}
.dialog[data-position="top-left"]      { top: ${m}px; left: ${m}px; justify-content: flex-start; align-items: flex-start; }
.dialog[data-position="top-center"]    { top: ${m}px; left: calc(${m}px + (100% - ${m * 2}px) / ${schema.layout.gridColumns}); justify-content: flex-start; align-items: center; }
.dialog[data-position="top-right"]     { top: ${m}px; right: ${m}px; justify-content: flex-start; align-items: flex-end; }
.dialog[data-position="left-center"]   { top: calc(${m}px + (100% - ${m * 2}px) / ${schema.layout.gridColumns}); left: ${m}px; justify-content: center; align-items: flex-start; }
.dialog[data-position="center"]        { top: calc(${m}px + (100% - ${m * 2}px) / ${schema.layout.gridColumns}); left: calc(${m}px + (100% - ${m * 2}px) / ${schema.layout.gridColumns}); justify-content: center; align-items: center; }
.dialog[data-position="right-center"]  { top: calc(${m}px + (100% - ${m * 2}px) / ${schema.layout.gridColumns}); right: ${m}px; justify-content: center; align-items: flex-end; }
.dialog[data-position="bottom-left"]   { bottom: ${m}px; left: ${m}px; justify-content: flex-end; align-items: flex-start; }
.dialog[data-position="bottom-center"] { bottom: ${m}px; left: calc(${m}px + (100% - ${m * 2}px) / ${schema.layout.gridColumns}); justify-content: flex-end; align-items: center; }
.dialog[data-position="bottom-right"]  { bottom: ${m}px; right: ${m}px; justify-content: flex-end; align-items: flex-end; }
.dialog-box {
  width: fit-content;
  max-width: ${db.maxWidth}px;
  padding: ${pp};
  border-radius: ${db.borderRadius}px;
  font-family: ${db.fontFamily};
}
.speaker-name {
  font-size: ${db.speakerFontSize}px;
  font-weight: ${db.speakerFontWeight};
  margin-bottom: ${db.speakerMarginBottom}px;
  color: ${db.speakerColor};
  text-shadow: ${textShadow};
}
.dialog-text {
  font-size: ${db.textFontSize}px;
  line-height: ${db.textLineHeight};
  overflow: hidden;
  white-space: pre-wrap;
  word-break: break-word;
}
`;
}

function makeThreeScript(schema: CompositionSchema): string {
  const t = schema.three;
  const [cx, cy, cz] = t.camera.position;
  const fov = t.camera.fov;
  const near = t.camera.near;
  const far = t.camera.far;

  return `
const canvas = document.getElementById("three-layer");
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setSize(1920, 1080, false);
renderer.setPixelRatio(1);

const scene = new THREE.Scene();
scene.background = new THREE.Color(${t.scene.background});

const camera = new THREE.PerspectiveCamera(${fov}, 1920 / 1080, ${near}, ${far});
camera.position.set(${cx}, ${cy}, ${cz});

const mesh = new THREE.Mesh(
  new THREE.${t.mesh.geometry},
  new THREE.${t.mesh.material}
);
scene.add(mesh);

scene.add(new THREE.${t.light.type}(new THREE.Color(${t.light.color}), new THREE.Color(${t.light.groundColor}), ${t.light.intensity}));

function renderAt(time) {
  ${t.animation.expression}
  renderer.render(scene, camera);
}

window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
renderAt(window.__hfThreeTime || 0);
`.trim();
}


function makeGsapTimeline(clips: Clip[], totalDuration: number, schema: CompositionSchema): string {
  const anim = schema.animations;
  const lines: string[] = ['window.__timelines = window.__timelines || {};'];
  lines.push('const tl = gsap.timeline({ paused: true });');
  lines.push('');

  for (const clip of clips) {
    const s = clip.startSec;
    const d = clip.durationSec;
    const sel = `#${clip.id} .dialog-box`;
    const ts = `#${clip.id} .dialog-text`;
    const sn = `#${clip.id} .speaker-name`;

    lines.push(`// ${clip.id}: "${clip.text.slice(0, 40)}"`);

    const isSpecial = clip.isNote || isNarrator(clip.speaker);

    if (isSpecial) {
      lines.push(`tl.set("${sel}", { opacity: 0 }, ${s});`);
      lines.push(`tl.set("${sn}", { opacity: 0 }, ${s});`);
      lines.push(`tl.set("${ts}", { opacity: 0 }, ${s});`);
      lines.push(`tl.to("${sel}", { opacity: 1, duration: ${anim.narratorFadeIn.duration}, ease: "${anim.narratorFadeIn.ease}" }, ${s});`);
      lines.push(`tl.to("${sn}", { opacity: 1, duration: ${anim.narratorFadeIn.duration}, ease: "${anim.narratorFadeIn.ease}" }, ${s});`);
      lines.push(`tl.to("${ts}", { opacity: 1, duration: ${anim.narratorFadeIn.duration}, ease: "${anim.narratorFadeIn.ease}" }, ${s});`);
    } else {
      lines.push(`tl.set("${sel}", { opacity: 0 }, ${s});`);
      lines.push(`tl.set("${sn}", { opacity: 0 }, ${s});`);
      lines.push(`tl.set("${ts}", { opacity: 0 }, ${s});`);
      lines.push(`tl.to("${sel}", { opacity: 1, duration: 0.01, ease: "none" }, ${s});`);
      lines.push(`tl.to("${sn}", { opacity: 1, duration: 0.01, ease: "none" }, ${s});`);
      lines.push(`tl.to("${ts}", { opacity: 1, duration: 0.01, ease: "none" }, ${s});`);

      const totalLen = clip.chunks.reduce((s, c) => s + c.length, 0);
      lines.push(`tl.set("${ts}", { clipPath: "inset(0 100% 0 0)" }, ${s});`);
      let cursor = s;
      for (let ci = 0; ci < clip.chunks.length; ci++) {
        let cumLen = 0;
        for (let j = 0; j <= ci; j++) cumLen += clip.chunks[j].length;
        const isLast = ci === clip.chunks.length - 1;
        const pct = isLast ? "0.0" : ((totalLen - cumLen) / totalLen * 100).toFixed(1);
        const inset = `inset(0 ${pct}% 0 0)`;
        const tweenSec = clip.chunkTypingSecs[ci];
        lines.push(`tl.to("${ts}", { clipPath: "${inset}", duration: ${tweenSec.toFixed(2)}, ease: "none" }, ${cursor.toFixed(2)});`);
        cursor += tweenSec;
        if (ci < clip.chunks.length - 1 && ci < clip.inlinePauseMs.length) {
          cursor += clip.inlinePauseMs[ci] / 1000;
        }
      }

      const slide = defaultSlideTransform(clip.position);
      if (slide) {
        const props: string[] = [];
        if (slide.x !== undefined) props.push(`xPercent: ${slide.x}`);
        if (slide.y !== undefined) props.push(`yPercent: ${slide.y}`);
        lines.push(`tl.from("${sel}", { ${props.join(", ")}, duration: ${anim.slide.duration.toFixed(2)}, ease: "${anim.slide.ease}" }, ${s});`);
      }
    }

    const hasJump = clip.effects.includes("jump");
    if (hasJump) {
      lines.push(`tl.from("${sel}", { y: ${anim.jump.y}, duration: ${anim.jump.duration}, ease: "${anim.jump.ease}" }, ${s + 0.05});`);
    }

    const hasTrembling = clip.commands.some((c) => c.name === "trembling");
    if (hasTrembling) {
      const t = anim.trembling;
      for (let i = 0; i < t.count; i++) {
        const xd = i % 2 === 0 ? t.xAmp : -t.xAmp;
        const yd = i % 3 === 0 ? t.yAmp : -t.yAmp;
        const at = (s + i * t.stepDuration).toFixed(3);
        lines.push(`tl.to("${sel}", { x: ${xd}, y: ${yd}, duration: ${t.stepDuration}, ease: "${t.ease}" }, ${at});`);
      }
      lines.push(`tl.to("${sel}", { x: 0, y: 0, duration: 0.01, ease: "none" }, ${(s + t.count * t.stepDuration).toFixed(3)});`);
    }

    const fadeCmd = clip.commands.find((c) => c.name === "fade");
    if (fadeCmd?.value) {
      const fadeSec = fadeCmd.value / 1000;
      const fadeStart = s + d - fadeSec;
      lines.push(`tl.to("${sel}", { opacity: 0, duration: ${fadeSec.toFixed(2)}, ease: "${anim.fadeOut.ease}" }, ${fadeStart.toFixed(2)});`);
    }

    lines.push('');
  }

  lines.push(`tl.set({}, {}, ${totalDuration.toFixed(2)});`);
  lines.push('window.__timelines["anigo-root"] = tl;');
  return lines.join('\n');
}

export function generateComposition(
  script: ParsedScript,
  width: number,
  height: number,
  schema?: CompositionSchema,
): string {
  const baseSchema = schema ?? parseScriptMeta(script.meta);
  const db = baseSchema.dialogBox;
  const notes = baseSchema.notes;

  const clips: Clip[] = [];
  let currentSec = 0;

  for (let i = 0; i < script.lines.length; i++) {
    const line = script.lines[i];

    if (line.type === "note") {
      const durationSec = notes.durationSec;
      const noteTyping = Math.ceil(line.text.length / baseSchema.timing.charsPerSec);
      clips.push({
        id: `note-${i}`,
        text: line.text,
        speaker: "NOTE",
        color: notes.color,
        background: notes.background,
        position: NOTE_POSITION,
        isNote: true,
        startSec: currentSec,
        durationSec,
        pauseSec: notes.pauseSec,
        typingSec: noteTyping,
        chunks: [line.text],
        inlinePauseMs: [],
        chunkTypingSecs: [noteTyping],
        speedMul: 1,
        commands: [],
        effects: [],
      });
      currentSec += durationSec + notes.pauseSec;
      continue;
    }

    const dialogText = line.segments.map((s) => s.text).join("");
    const defaults = script.speakers[line.speaker];
    const hasYell = line.commands.some((c) => c.name === "yell");
    const hasYeldPause = line.commands.some((c) => c.name === "yeld-pause");

    let finalText = dialogText;
    let finalChunks = line.chunks.length > 0 ? [...line.chunks] : [dialogText];
    let finalInlinePauseMs = [...line.inlinePauseMs];

    if (hasYeldPause) {
      const words = dialogText.split(/\s+/).filter(Boolean);
      finalText = words.join(" ").toUpperCase();
      finalChunks = words.map((w) => w.toUpperCase());
      finalInlinePauseMs = words.length > 1 ? words.slice(1).map(() => 500) : [];
    } else if (hasYell) {
      finalText = dialogText.toUpperCase();
      finalChunks = finalChunks.map((c) => c.toUpperCase());
    }

    const hasFast = line.commands.some((c) => c.name === "fast");
    const hasSlow = line.commands.some((c) => c.name === "slow");
    const speedMul = hasFast ? 2 : hasSlow ? baseSchema.timing.slowSpeedMul : 1;
    const chunks = finalChunks;
    const chunkTypingSecs = computeChunkTypingSecs(chunks, speedMul, baseSchema);
    const totalTypingSec = chunkTypingSecs.reduce((a, b) => a + b, 0);
    const inlinePauseTotalSec = finalInlinePauseMs.map(msToSec).reduce((a, b) => a + b, 0);
    const durationSec = Math.max(computeLineDurationSec(line, baseSchema, speedMul), totalTypingSec) + inlinePauseTotalSec;
    const linePauseSec = computePauseSec(line.commands.filter((c) => c.name !== "pause" && c.name !== "yeld-pause"), baseSchema);
    const position = defaults?.position ?? "bottom-left";

    clips.push({
      id: `clip-${i}`,
      text: finalText,
      speaker: line.speaker,
      color: line.color ?? defaults?.color ?? "#fff",
      background: line.background ?? defaults?.background,
      position,
      isNote: false,
      startSec: currentSec,
      durationSec,
      pauseSec: linePauseSec,
      typingSec: totalTypingSec,
      chunks,
      inlinePauseMs: finalInlinePauseMs,
      chunkTypingSecs,
      speedMul,
      commands: line.commands,
      effects: line.effects.map((e) => e.name),
    });

    currentSec += durationSec + linePauseSec;
  }

  const totalDuration = currentSec;
  const bw = db.borderWidth;
  const bs = db.borderStyle;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Anigo</title>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
  <script type="importmap">
  {
    "imports": {
      "three": "https://cdn.jsdelivr.net/npm/three@0.181.2/+esm",
      "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/"
    }
  }
  </script>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #1a1a2e; }
    #three-layer { position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: block; z-index: 0; }
    [data-composition-id] { position: relative; width: 100%; height: 100%; overflow: hidden; }
    ${makeCss(baseSchema)}
  </style>
</head>
<body>
  <div data-composition-id="anigo-root" data-start="0" data-width="${width}" data-height="${height}">
    <canvas id="three-layer"></canvas>

    ${clips.map((clip) => {
    const trackIndex = clip.isNote
      ? 1
      : (POSITION_TRACK[clip.position] ?? 0);
    const visibleSec = clip.durationSec + clip.pauseSec;
    const bgColor = clip.background ?? hexToRgba(clip.color, db.bgAlpha);
    const textShadow = db.textShadow.replace("{color}", clip.color);
    return `    <div
      id="${clip.id}"
      class="clip dialog"
      data-start="${clip.startSec.toFixed(2)}"
      data-duration="${visibleSec.toFixed(2)}"
      data-track-index="${trackIndex}"
      data-position="${clip.position}"
    >
      <div class="dialog-box" style="border: ${bw}px ${bs} ${clip.color}; color: ${clip.color}; background: ${bgColor};">
        <div class="speaker-name" style="text-shadow: ${textShadow};">${escapeHtml(clip.speaker)}</div>
        <div class="dialog-text" style="color: ${clip.color};">${escapeHtml(clip.text)}</div>
      </div>
    </div>`;
  }).join('\n')}

    <script type="module">
      import * as THREE from "three";
      ${makeThreeScript(baseSchema)}
    </script>

    <script>
      ${makeGsapTimeline(clips, totalDuration, baseSchema)}
    </script>
  </div>
</body>
</html>`;

  return html;
}
