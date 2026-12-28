import { SEAT_COLORS, SEAT_DARK, SeatShape } from '../../kit/seats';
import { SEATS } from '../../types';
import { BRASS, BRASS_DARK, CREAM, LANTERN, MOSS, OUTLINE, WOOD, WOOD_LIGHT } from './colors';

const LEFT = 16;
const WIDTH = 168;

/** A measuring stick: the lantern stands at the answer, both markers where people guessed. */
export function Scale({ value, guesses }: { value: number; guesses: readonly [number, number] }) {
  const low = Math.min(value, ...guesses);
  const span = Math.max(value, ...guesses) - low;
  const x = (n: number) =>
    Math.round(span === 0 ? LEFT + WIDTH / 2 : LEFT + ((n - low) / span) * WIDTH);
  const at = x(value);
  const same = Math.abs(x(guesses[0]) - x(guesses[1])) < 16;
  return (
    <svg aria-hidden viewBox="0 0 200 66" shapeRendering="crispEdges" className="w-full">
      <rect x="4" y="32" width="192" height="12" fill={OUTLINE} />
      <rect x="6" y="34" width="188" height="8" fill={WOOD} />
      <rect x="6" y="34" width="188" height="2" fill={WOOD_LIGHT} />
      {Array.from({ length: 22 }, (_, i) => (
        <rect
          key={i}
          x={LEFT + i * 8}
          y={i % 5 === 0 ? 36 : 39}
          width="1"
          height={i % 5 === 0 ? 6 : 3}
          fill={CREAM}
        />
      ))}
      <Lantern x={at} />
      {SEATS.map((seat) => {
        const shift = same ? (seat === 0 ? -7 : 7) : 0;
        const cx = x(guesses[seat]);
        return (
          <g key={seat}>
            <rect x={cx - 1} y="42" width="2" height="8" fill={SEAT_COLORS[seat]} />
            <g transform={`translate(${cx + shift} 56)`} shapeRendering="auto">
              <SeatShape seat={seat} r={7} stroke={SEAT_DARK[seat]} strokeWidth={1.5} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function Lantern({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="-1" y="26" width="2" height="16" fill={MOSS} />
      <rect x="-3" y="2" width="6" height="3" fill={OUTLINE} />
      <rect x="-6" y="5" width="12" height="4" fill={BRASS_DARK} />
      <rect x="-7" y="9" width="14" height="16" fill={OUTLINE} />
      <rect x="-5" y="10" width="10" height="13" fill={LANTERN} />
      <rect x="-3" y="12" width="6" height="9" fill="#fff3c4" />
      <rect x="-1" y="10" width="2" height="13" fill={BRASS} />
      <rect x="-6" y="24" width="12" height="3" fill={BRASS_DARK} />
    </g>
  );
}

export function Illustration() {
  return (
    <svg aria-hidden viewBox="0 0 120 96" shapeRendering="crispEdges" className="w-full">
      <rect x="6" y="4" width="108" height="38" fill={OUTLINE} />
      <rect x="8" y="6" width="104" height="34" fill="#ecdcb4" />
      <rect x="8" y="6" width="104" height="3" fill="#f8edcf" />
      <rect x="8" y="37" width="104" height="3" fill="#cbb084" />
      <rect x="20" y="15" width="80" height="4" fill="#6b5560" />
      <rect x="32" y="25" width="56" height="4" fill="#6b5560" />
      <svg x="0" y="50" width="120" height="40" viewBox="0 0 200 66">
        <Scale value={60} guesses={[42, 100]} />
      </svg>
    </svg>
  );
}
