// The dot patterns the line figures are filled with (globals.css, .hl). Drawn once, in the root layout.
const dots = "M0 0h1v1H0zM2 2h1v1H2z";
const TILES: [id: string, paper: string | null, ink: string, strength?: number][] = [
  ["dither", "#ffd202", "#d9a800"],
  ["dither-soft", "#ffffff", "#e6b800"],
  ["dither-shade", null, "#130f0c", 0.34],
  ["dither-white", "#ffffff", "#e6b800"],
  ["dither-white-soft", "#ffe680", "#ffffff"],
  ["dither-white-shade", null, "#262209", 0.4],
];

export function Dither() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        {TILES.map(([id, paper, ink, strength]) => (
          <pattern key={id} id={id} width="4" height="4" patternUnits="userSpaceOnUse">
            {paper ? <path fill={paper} d="M0 0h4v4H0z" /> : null}
            <path fill={ink} fillOpacity={strength} d={dots} />
          </pattern>
        ))}
      </defs>
    </svg>
  );
}
