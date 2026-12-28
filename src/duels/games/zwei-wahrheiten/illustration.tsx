import {
  BRICK,
  BRICK_LIGHT,
  CREAM,
  MOSS,
  MOSS_LIGHT,
  OUTLINE,
  PAPER,
  PAPER_INK,
  PAPER_LIGHT,
  PAPER_SHADE,
} from '../../kit/paper/colors';

const CHECK = 'M4 7h2v2H4zM6 9h2v2H6zM8 7h2v2H8zM10 5h2v2h-2zM12 3h2v2h-2z';
const CROSS = 'M4 3h3v2h2v2h2V5h2V3h3v2h-2v2h-2v2h2v2h2v2h-3v-2h-2V9H9v2H7v2H4v-2h2V9h2V7H6V5H4z';

/** Three slips of paper: two are true, one is a lie. */
export function Illustration() {
  const slips = [
    { x: 4, y: 4, lie: false, lines: [62, 40] },
    { x: 14, y: 38, lie: true, lines: [56, 50] },
    { x: 6, y: 72, lie: false, lines: [48, 60] },
  ];
  return (
    <svg aria-hidden viewBox="0 0 120 104" shapeRendering="crispEdges" className="w-full">
      {slips.map(({ x, y, lie, lines }) => (
        <g key={y} transform={`translate(${x} ${y})`}>
          <rect width="102" height="28" fill={OUTLINE} />
          <rect x="2" y="2" width="98" height="24" fill={PAPER} />
          <rect x="2" y="2" width="98" height="2" fill={PAPER_LIGHT} />
          <rect x="2" y="23" width="98" height="3" fill={PAPER_SHADE} />
          {lines.map((width, i) => (
            <rect key={i} x="8" y={9 + i * 7} width={width} height="3" fill={PAPER_INK} />
          ))}
          <rect x="76" y="4" width="20" height="18" fill={OUTLINE} />
          <rect x="78" y="6" width="16" height="14" fill={lie ? BRICK : MOSS} />
          <rect x="78" y="6" width="16" height="2" fill={lie ? BRICK_LIGHT : MOSS_LIGHT} />
          <path d={lie ? CROSS : CHECK} transform="translate(76 5)" fill={CREAM} />
        </g>
      ))}
    </svg>
  );
}
