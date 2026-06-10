import type { ParsedScript, DialogLine, NoteLine } from "../parser";

interface ParsedPreviewProps {
  script: ParsedScript;
}

const DialogLinePreview: React.FC<{ line: DialogLine; color: string; position: string }> = ({
  line,
  color,
  position,
}) => (
  <div className="flex items-start gap-3 py-2 border-b border-neutral-800 last:border-0">
    <div
      className="w-2 h-2 rounded-full mt-2 shrink-0"
      style={{ backgroundColor: color }}
    />
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-sm font-bold" style={{ color }}>
          {line.speaker}
        </span>
        <span className="text-xs text-neutral-600">{position}</span>
      </div>
      <p className="text-sm text-neutral-300">
        {line.segments.map((s, i) => (
          <span key={i} style={s.color ? { color: s.color } : undefined}>
            {s.text}
          </span>
        ))}
      </p>
      <div className="flex gap-1.5 mt-1 flex-wrap">
        {line.commands.map((cmd) => (
          <span
            key={cmd.name + (cmd.value ?? "")}
            className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400"
          >
            {cmd.name}{cmd.value != null ? ` ${cmd.value}` : ""}
          </span>
        ))}
        {line.effects.map((eff) => (
          <span
            key={eff.name}
            className="text-[10px] px-1.5 py-0.5 rounded bg-fuchsia-950 text-fuchsia-400"
          >
            {eff.name}
          </span>
        ))}
        {line.color && (
          <span
            className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950 text-amber-400"
          >
            {line.color}
          </span>
        )}
      </div>
    </div>
  </div>
);

const NoteLinePreview: React.FC<{ line: NoteLine }> = ({ line }) => (
  <div className="flex items-start gap-3 py-2 border-b border-neutral-800 last:border-0 opacity-60">
    <span className="text-xs text-neutral-500 mt-0.5">NOTE</span>
    <p className="text-sm text-neutral-400 italic">{line.text}</p>
  </div>
);

export const ParsedPreview: React.FC<ParsedPreviewProps> = ({ script }) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 mb-4">
        {Object.entries(script.speakers).map(([name, cfg]) => (
          <div key={name} className="flex items-center gap-1.5 text-xs">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: cfg.color }}
            />
            <span className="text-neutral-300 font-medium">{name}</span>
            <span className="text-neutral-600">{cfg.position}</span>
          </div>
        ))}
      </div>

      {script.lines.length === 0 ? (
        <p className="text-neutral-600 text-sm">No dialog parsed yet.</p>
      ) : (
        <div className="divide-y divide-neutral-800">
          {script.lines.map((line, i) =>
            line.type === "dialog" ? (
              <DialogLinePreview
                key={i}
                line={line}
                color={script.speakers[line.speaker]?.color ?? "#fff"}
                position={script.speakers[line.speaker]?.position ?? "bottom-left"}
              />
            ) : (
              <NoteLinePreview key={i} line={line} />
            ),
          )}
        </div>
      )}
    </div>
  );
};
