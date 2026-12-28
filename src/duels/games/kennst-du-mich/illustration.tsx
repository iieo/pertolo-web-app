import { SEAT_COLORS } from '../../kit/seats';
import { BRICK, OUTLINE, PAPER, PAPER_INK, PAPER_LIGHT, PAPER_SHADE } from '../../kit/paper/colors';
import { Pixels } from '../../kit/paper/paper';

const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];

/** A person thinking of something, and the other one who thinks of the same. */
export function Illustration() {
  return (
    <svg aria-hidden viewBox="0 0 120 104" shapeRendering="crispEdges" className="w-full">
      {[0, 64].map((x, seat) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M16 56h24v4h4v20H12V60h4z" fill={OUTLINE} />
          <path d="M18 58h20v4h4v16H14V62h4z" fill="#e2b48c" />
          <path d="M14 58h28v6H14z" fill={seat === 0 ? '#5a3524' : '#2f2440'} />
          <path d="M20 68h4v4h-4zM32 68h4v4h-4z" fill={OUTLINE} />
          <path d="M8 82h40v22H8z" fill={OUTLINE} />
          <path d="M10 84h36v20H10z" fill={SEAT_COLORS[seat]} />
          <path d="M4 6h48v34H4z" fill={OUTLINE} />
          <path d="M6 8h44v30H6z" fill={PAPER} />
          <path d="M6 8h44v2H6z" fill={PAPER_LIGHT} />
          <path d="M6 35h44v3H6z" fill={PAPER_SHADE} />
          <path d="M24 42h6v5h-6zM26 49h4v4h-4z" fill={PAPER_LIGHT} />
          <svg x="17" y="13" width="22" height="19">
            <Pixels rows={HEART} colors={{ '#': seat === 0 ? BRICK : PAPER_INK }} />
          </svg>
        </g>
      ))}
    </svg>
  );
}
