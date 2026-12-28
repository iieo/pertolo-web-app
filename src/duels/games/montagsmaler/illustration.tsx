import {
  BRICK,
  LANTERN,
  MOSS,
  OUTLINE,
  PAPER,
  PAPER_SHADE,
  SHEET_COLOR,
  WOOD,
  WOOD_LIGHT,
} from './colors';

/** An easel with a half finished house and a pencil. */
export function Illustration() {
  return (
    <svg aria-hidden viewBox="0 0 120 104" shapeRendering="crispEdges" className="w-full">
      <path d="M18 74h8v30h-8zM82 74h8v30h-8zM50 0h8v10h-8z" fill={OUTLINE} />
      <path d="M20 74h4v28h-4zM84 74h4v28h-4zM52 2h4v8h-4z" fill={WOOD_LIGHT} />
      <rect x="4" y="8" width="100" height="70" fill={OUTLINE} />
      <rect x="6" y="10" width="96" height="66" fill={PAPER_SHADE} />
      <rect x="10" y="14" width="88" height="58" fill={SHEET_COLOR} />
      <rect x="0" y="76" width="108" height="8" fill={OUTLINE} />
      <rect x="2" y="78" width="104" height="4" fill={WOOD} />
      <path
        d="M24 42h4v22h-4zM52 42h4v22h-4zM24 62h32v4H24zM36 50h4v12h-4zM44 50h-4v4h4zM44 50h4v12h-4z"
        fill={OUTLINE}
      />
      <path
        d="M20 40h4v4h-4zM24 36h4v4h-4zM28 32h4v4h-4zM32 28h4v4h-4zM36 24h8v4h-8zM44 28h4v4h-4zM48 32h4v4h-4zM52 36h4v4h-4zM56 40h4v4h-4z"
        fill={BRICK}
      />
      <path d="M12 66h84v3H12z" fill={MOSS} />
      <path d="M78 18h10v2h2v10h-2v2H78v-2h-2V20h2z" fill={LANTERN} />
      <path
        d="M72 56h4v-4h4v-4h4v-4h4v-4h4v-4h4v-4h4v-4h12v4h4v10h-4v4h-4v4h-4v4h-4v4h-4v4h-4v4h-4v4H72z"
        fill={OUTLINE}
      />
      <path
        d="M76 60h4v4h-4zM80 56h4v-4h4v-4h4v-4h4v-4h4v-4h6v8h-4v4h-4v4h-4v4h-4v4h-4v4h-4z"
        fill={LANTERN}
      />
      <path d="M104 30h8v8h-4v-4h-4z" fill={BRICK} />
      <path d="M76 58h6v6h-6z" fill={PAPER} />
      <path d="M74 64h4v4h-4z" fill={OUTLINE} />
    </svg>
  );
}
