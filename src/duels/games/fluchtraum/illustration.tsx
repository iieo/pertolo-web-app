import { pixelPath } from '../../kit/pixel-path';

const ROWS = `
wwwwwwwwwwbbbbwwwwwwwwww
wwwwwwwwwwbbbbwwwwwwwwww
wwwwwwwwwwbjjbwwwwwwwwww
wwpppppwwwbbbbwwkkkkkwww
wwpdddpwwwbbbbwkykkkykww
wwpppppwwwjbbjwkkykykkww
wwpddppwwwbbbbwkkkykkkww
wwpppppwwwbbbbwwkkkkkwww
wwwwwwwwwwbjjbwwwwwwwwww
wwwwwwwwwwbbbbwwwwwwwwww
wwwwssswwwbbbbwwwwssswww
wwwsssswwwbbbbwwwwsssswt
wwwwsswwywbyybwywwwsswww
wwwaaawwwybbbbywwwcccwww
wwaaaaaawwbbbbwwccccccww
wwaaaaawwwbjjbwwwcccccww
wwaaaaawwwbbbbwwwcccccww
wwaaaaawwwbbbbwwwcccccww
wwwnnnwwwwbbbbwwwwnnnwww
wwwnnnwwwwjbbjwwwwnnnwww
wwwnwnwwwwbbbbwwwwnwnwww
ffffffffffbbbbffffffffff
fgffffgfffbbbbfffgffffgf
ffffffffffffffffffffffff`
  .trim()
  .split('\n')
  .map((row) => row.replace('t', 'w'));

const PALETTE: Record<string, string> = {
  w: '#2c3a54',
  b: '#8892a0',
  j: '#626c80',
  p: '#f3ebdb',
  d: '#6a4c75',
  k: '#d9a441',
  y: '#ffdf7a',
  s: '#efb893',
  a: '#cf5058',
  c: '#4a9db0',
  n: '#241a30',
  f: '#78493b',
  g: '#522f31',
};

/** Two people on both sides of a wall, one with a note, one with a lock. */
export function Illustration() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" shapeRendering="crispEdges" className="w-full">
      {Object.entries(PALETTE).map(([sign, color]) => (
        <path key={sign} d={pixelPath(ROWS, sign)} fill={color} />
      ))}
    </svg>
  );
}
