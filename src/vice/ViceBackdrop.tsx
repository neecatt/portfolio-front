/**
 * Vice mode's backdrop, fixed inside the frame behind every page: a dusk sky,
 * a striped sun setting into the sea, a low skyline and two palms. Drawn here
 * in SVG and CSS; only transform and opacity animate, and nothing moves with
 * reduced motion.
 */

/** A deterministic skyline: blocks of varied height, lower around the sun. */
const SKYLINE = (() => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const parts: string[] = [];
  let x = 0;
  while (x < 1600) {
    const width = 26 + Math.round(random() * 54);
    const nearSun = Math.abs(x + width / 2 - 800) < 190;
    const height = Math.round((nearSun ? 14 : 28) + random() * (nearSun ? 22 : 82));
    parts.push(`M${x} 120V${120 - height}H${x + width}V120Z`);
    if (!nearSun && random() > 0.82) {
      // An antenna on some of the taller blocks.
      const mast = x + Math.round(width / 2);
      parts.push(`M${mast - 1} ${120 - height}V${120 - height - 18}H${mast + 1}V${120 - height}Z`);
    }
    x += width + Math.round(random() * 6);
  }
  return parts.join("");
})();

/** Leaf angles around the crown, in degrees; the last few droop. */
const FRONDS = [-168, -132, -96, -58, -22, 14, 48, 96, 138];

const Palm = ({ className, mirrored }: { className: string; mirrored?: boolean }) => (
  <svg className={className} viewBox="0 0 320 640" preserveAspectRatio="xMidYMax meet">
    <g transform={mirrored ? "translate(320 0) scale(-1 1)" : undefined}>
      <path d="M128 640C138 488 160 318 196 132L211 136C182 318 162 488 156 640Z" />
      {[600, 540, 480, 420, 360, 300, 240, 190].map((y) => (
        <path key={y} d={`M${132 + (640 - y) * 0.14} ${y}l22 -4l-1 5z`} className="vice-palm-ring" />
      ))}
      <g className="vice-palm-crown">
        {FRONDS.map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle} 204 128)`}
            d="M204 128C238 104 290 104 336 142C312 132 292 130 270 132C292 140 304 152 312 164C286 146 252 136 204 138Z"
          />
        ))}
        <circle cx="198" cy="140" r="7" />
        <circle cx="210" cy="144" r="6" />
        <circle cx="203" cy="150" r="6" />
      </g>
    </g>
  </svg>
);

const ViceBackdrop = () => (
  <div className="vice-backdrop" aria-hidden="true">
    <div className="vice-sky" />
    <div className="vice-sun-glow" />
    <div className="vice-sun" />
    <svg className="vice-skyline" viewBox="0 0 1600 120" preserveAspectRatio="xMidYMax slice">
      <path d={SKYLINE} />
    </svg>
    <div className="vice-sea">
      <span className="vice-reflection" />
    </div>
    <Palm className="vice-palm vice-palm-left" />
    <Palm className="vice-palm vice-palm-right" mirrored />
  </div>
);

export default ViceBackdrop;
