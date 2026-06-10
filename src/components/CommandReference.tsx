const commands = [
  { syntax: "{pause}", desc: "Inline typewriter pause (500ms)" },
  { syntax: "{pause N}", desc: "Inline typewriter pause for N ms" },
  { syntax: "{stop}", desc: "Longer dramatic pause before next line (1500ms)" },
  { syntax: "{suddenstop}", desc: "Short dramatic pause (800ms)" },
  { syntax: "{trembling}", desc: "Tremble/shake text effect" },
  { syntax: "{fast}", desc: "Double typewriter speed" },
  { syntax: "{slow}", desc: "Half typewriter speed" },
  { syntax: "{yell}", desc: "Uppercase all text" },
  { syntax: "{yeld-pause}", desc: "Uppercase + pause between words" },
  { syntax: "{fade N}", desc: "Fade out over N milliseconds" },
];

const effects = [
  { syntax: "<slide>", desc: "Slide animation for text box" },
  { syntax: "<jump>", desc: "Jump/floating motion" },
];

const other = [
  { syntax: "(#hex)", desc: "Set text color (e.g. (#ff5599))" },
  { syntax: "NOTE:", desc: "Global scene note (not dialog)" },
];

export const CommandReference: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider mb-2">
          Commands
        </h3>
        <ul className="space-y-1">
          {commands.map((c) => (
            <li key={c.syntax} className="text-sm">
              <code className="text-cyan-400">{c.syntax}</code>
              <p className="text-neutral-500 text-xs ml-0">{c.desc}</p>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider mb-2">
          Effects
        </h3>
        <ul className="space-y-1">
          {effects.map((e) => (
            <li key={e.syntax} className="text-sm">
              <code className="text-fuchsia-400">{e.syntax}</code>
              <p className="text-neutral-500 text-xs ml-0">{e.desc}</p>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider mb-2">
          Other
        </h3>
        <ul className="space-y-1">
          {other.map((o) => (
            <li key={o.syntax} className="text-sm">
              <code className="text-amber-400">{o.syntax}</code>
              <p className="text-neutral-500 text-xs ml-0">{o.desc}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
