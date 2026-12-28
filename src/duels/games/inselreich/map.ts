/** The world as text, one letter per region, a dot is water. Letters a to d are island 0 and so on. */
export const MAP_ROWS: readonly string[] = [
  '................................................................',
  '...........aaaabbbbbbb................eeeeeeeeeeeefffff.........',
  '.....aaaaaaaaaaabbbbbbbbb............eeeeeeeeeeeeffffffffffff...',
  '....aaaaaaaaaaaaaabbbbbbbbb........eeeeeeeeeeeeefffffffffffff...',
  '...aaaaaaaaaaaaaaabbbbbbbbbb.......eeeeeeeeeeeefffffffffffffff..',
  '..aaaaaaaaaaaaaaaabbbbbbbbbb......eeeeeeeeeeeeefffffffffffffff..',
  '..aaaaaaaaaaaaaaabbbbbbbbbbbb.....eeeeeeeeeeeeefffffffffffffff..',
  '..aaaaaaaaaaaaabbbbbbbbbbbbbb.....eeeeeeeeeeeeeeffffffffffffff..',
  '..aaaaaaaaaaaaabbbbbbbbbbbbbbbb...eeeeeeeeeefffefffffffffffffff.',
  '...aaaaaaaaaaaaabbbbbbbbbbbbbbb....eeeeeeeeeeffffffffffffffffff.',
  '...aaaaaaaaaaaaaaabbbbbbbbbbbbbb...eeeeeeeeeeffffffffffffffffff.',
  '..aaaaaaaaaaaaaaaaaabbbdddbbbbb...eeeeeeeeeeeefffffffffffffffff.',
  '..aaaaaaaaaaaaaaaaaaddddddbbbbb...eeeeeeeeeeeefffffffffffffffff.',
  '.ccccaaaaaaaaaaaaaaadddddddbbb....eeeeeeggeeeeffffffffffffffff..',
  '.cccccaaaaaaaaaaaaaddddddddbbb...eeeggggggggggggffffffffffffff..',
  '.ccccccaaaaaaaaaaddddddddddddd...eggggggggggggggggffhfffffffff..',
  '.ccccccccaaaaaaaddddddddddddd....ggggggggggggggggghhhhhhhhhhhf..',
  '.cccccccccaaaaadddddddddddddd....ggggggggggggggggghhhhhhhhhhhhh.',
  '..ccccccccaaaaadddddddddddddd....gggggggggggggggggghhhhhhhhhhhh.',
  '...ccccccccaaaddddddddddddddd.....ggggggggggggggggghhhhhhhhhhhh.',
  '...ccccccccaaadddddddddddddd......gggggggggggggggggghhhhhhhhhhh.',
  '...cccccccccaadddddddddddddd......ggggggggggggggggghhhhhhhhhhhh.',
  '...ccccccccccdddddddddddddddd.....gggggggggggggggghhhhhhhhhhhhh.',
  '..ccccccccccddcccdddddddddddd.....gggggggggggggghhhhhhhhhhhhhh..',
  '..ccccccccccddccccdddddddddddd....ggggggggggggghhhhhhhhhhhhhh...',
  '..ccccccccccddccccdddddddddddd....ggggggggggggghhhhhhhhhhhhhh...',
  '...cccccccccccccccddddddddddd......gggggggggggghhhhhhhhhhhhh....',
  '....ccccccccccccccdddddddddd.........ggggggggghhhhhhhhh.........',
  '........ccccccccccddddddddd...........gggggggghhhhhh............',
  '............ccccccd...ddddd.............ggggggh.................',
  '..............ccc.......d.......................................',
  '................................................................',
  '..............ijjj..............................................',
  '.............iijjjjjjjjjjj..................mm..................',
  '....iiii....iiijjjjjjjjjjjj.........mmm.mmmmmmmm.....nnnnn......',
  '...iiiiii..iiiijjjjjjjjjjjj........mmmmmmmmmmmmmmn.nnnnnnnn.....',
  '...iiiiiiiiiiijjjjjjjjjjjjjj.......mmmmmmmmmmmmmmnnnnnnnnnnn....',
  '...iiiiiiiiiiijjjjjjjjjjjjjj......mmmmmmmmmmmmmmmnnnnnnnnnnnn...',
  '...iiiiiiiiiiiijjjjjjjjjjjjj......mmmmmmmmmmmmmmmnnnnnnnnnnnn...',
  '...iiiiiiiiiiiijjjjjjjjjjjjj......mmmmmmmmmmmmmmmnnnnnnnnnnnnn..',
  '...iiiiiiiiiiiijjjjjjjjjjjjj......mmmmmmmmmmmmmmmnnnnnnnnnnnnn..',
  '..iiiiiiiiiiiijjjjjjjjjjjjjj......mmmmmmmmmmmmmmmmnnnnnnnnnnnn..',
  '..iiiiiiiiiiiijjjjjjjjjjjjjjj.....mmmmmmmmmmmmmmmmnnnnnnnnnnnn..',
  '.iiiiiiiiiiijjjjjjjjjjjjjjjjj.....mmmmmmmmmmmmmmmmmnnnnnnnnnn...',
  '.iiiiiiiiiijjjjjjjjjjjjjjjjjjj....mmmmmmmmmmmmmmmmmmnnnppnnnn...',
  '.iiiiiiiiikjjjjjjjjjjjjjjjjjjj.....ooommmmmmmmmmmmmmnnnpppnnn...',
  '.iikkkkkkkkkkjjjjjjjjjjjjjjjjj.....ooooommmmmmmmmmmmnnnpppnnn...',
  '.ikkkkkkkkkkkkjjjjjjjjjjjjjjjl....oooooooommmmmmmmmmnnppppnnnn..',
  '..kkkkkkkkkkkkkjjjjjjjjjllllll....oooooooooommmmmmmppppppppnnnn.',
  '..kkkkkkkkkkkkkkjjjjjjjlllllll....ooooooooooommmmmppppppppppppp.',
  '..kkkkkkkkkkkkkklllljjllllllll....oooooooooooommmpppppppppppppp.',
  '..kkkkkkkkkkkkklllllllllllllll....ooooooooooopppppppppppppppppp.',
  '..kkkkkkkkkkkkklllllllllllllll....ooooooooooopppppppppppppppppp.',
  '...kkkkkkkkkkkkllllllllllllllll...ooooooooooopppppppppppppppp...',
  '...kkkkkkkkkkkkkkllllllllllllll...oooooooooooppppppppppppppp....',
  '...kkkkkkkkkkkkkkkllllllllllll.....oooooooooooppppppppppppp.....',
  '....kkkkkkkkkkkkkklllllllllll......oooooooooooppppppppppppp.....',
  '....kkkkkkkkkkkkkkllllllllll........oooooooooopppppppppppp......',
  '....kkkkkkkkkkkkkklllllllll...........ooooooooppppppppppp.......',
  '.....kkkkkkkkkkkkkllllllll................ooooopppppppp.........',
  '......kk.........klllllll..................ooooopppppp..........',
  '..................lllll.....................ooooppppp...........',
  '................................................................',
  '................................................................',
];

export const MAP_SIZE = 64;
export const REGIONS = 16;
export const GROUPS = 4;
const PER_ISLAND = REGIONS / GROUPS;

export const islandOf = (region: number) => Math.floor(region / PER_ISLAND);

export const regionAt = (x: number, y: number): number | null => {
  const sign = MAP_ROWS[y]?.[x];
  return sign === undefined || sign === '.' ? null : sign.charCodeAt(0) - 97;
};

/** The square furthest from every border, for the troops. */
export const CENTRES: readonly (readonly [number, number])[] = [
  [8, 8],
  [22, 6],
  [7, 23],
  [22, 19],
  [39, 7],
  [54, 8],
  [41, 20],
  [56, 21],
  [7, 40],
  [21, 39],
  [8, 52],
  [25, 53],
  [42, 40],
  [54, 39],
  [39, 52],
  [53, 53],
];

/** Ways across the sea. */
export const SEA_LINKS: readonly (readonly [number, number])[] = [
  [1, 4],
  [3, 6],
  [9, 12],
  [11, 14],
  [2, 8],
  [7, 13],
];

function findNeighbours(): number[][] {
  const found = Array.from({ length: REGIONS }, () => new Set<number>());
  const connect = (a: number | null, b: number | null) => {
    if (a === null || b === null || a === b) return;
    found[a]!.add(b);
    found[b]!.add(a);
  };
  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      connect(regionAt(x, y), regionAt(x + 1, y));
      connect(regionAt(x, y), regionAt(x, y + 1));
    }
  }
  for (const [a, b] of SEA_LINKS) connect(a, b);
  return found.map((set) => [...set].sort((a, b) => a - b));
}

export const NEIGHBOURS: readonly (readonly number[])[] = findNeighbours();
