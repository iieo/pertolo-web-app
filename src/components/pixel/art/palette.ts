import { hex, ramp, type Ramp } from './pixels';

/** Outline of everything drawn as a sprite. */
export const INK = hex('241a30');
export const INK_SOFT = hex('3b2a40');

export const R = {
  oak: ramp('16303c 1f4d43 33703f 558f3c 88b545 c3da66'),
  birch: ramp('1c3a46 2b5f55 478566 6fa96c a0c878 d3e595'),
  pine: ramp('10283a 173f48 245c50 3c7a54 659a5c 9dbc70'),
  rust: ramp('47222f 7b322f b3542e dd8639 f3b650 fde392'),
  grass: ramp('264a44 356845 4b8543 6ca449 95c052 c4da70'),
  reed: ramp('5a4a45 84704f ab9455 cbb562 e5d37e f6ecae'),
  bark: ramp('281a28 45292f 684139 8c6044 b08658 d0ad7a'),
  paper: ramp('474458 7b7686 b5aeac ddd5c6 f3ebdb fffcf2'),
  stone: ramp('2b2c43 434a62 626c80 8892a0 b1b9ba dadbcf'),
  timber: ramp('301e29 522f31 78493b a06c48 c69560 e3bc86'),
  plaster: ramp('85686a b1908a d4b695 ead1a9 f7e6c7 fff6e0'),
  tileRed: ramp('471d32 782c39 a83f3b cd6141 e68c5b f7ba80'),
  tileBlue: ramp('1d2846 2c4464 40647f 5b859a 84abb3 b6d2cc'),
  tileMoss: ramp('1c3038 2c4b44 456a4c 6b8a52 9aab5f ccc884'),
  dirt: ramp('70504a 94694f b58a5e d0a877 e5c692 f3deb2'),
  cobble: ramp('5f5767 7e7480 9f938f bdb09f d7cab4 ece2cb'),
  sand: ramp('9b765d c09a72 dbb98a ecd4a3 f8e7c0 fff6dc'),
  iron: ramp('1b1928 2b293b 413f53 5e5d70 8a8897 bab8bc'),
  brass: ramp('472a2c 784a2e ab7332 d79f41 f0ca66 fff0ad'),
  ice: ramp('5f7da0 86a6c0 aecbd8 cfe3e8 e9f5f5 ffffff'),
  water: ramp('12304f 1b4d70 2b7390 4a9db0 86c9cb d6f1e6'),
  plum: ramp('2c2040 48335a 6a4c75 8f6d8d b594a5 d9bfbd'),
  berry: ramp('43162f 74203c a63148 cf5058 ec8172 fbb99d'),
  sky: ramp('1e2850 2f4a80 4672a8 6b9cc6 9cc4dc d2e8ea'),
  honey: ramp('55312b 8c552c bf812f e5ad42 f8d26c fff0b0'),
  cream: ramp('6a5c70 988a94 c5b8ae e4d8c4 f7efdc fffdf2'),
  fur: ramp('1f2036 32364f 4d546c 727b8c a0a7ad d2d3cc'),
} satisfies Record<string, Ramp>;
export type RampName = keyof typeof R;

/** Skin from light to dark, each as shadow, middle, light. */
export const SKIN = [
  'c98a72 efb893 ffd9b5',
  'b8765c dfa27a f6c79c',
  '8f5645 bd7f5c d9a077',
  '5f3a3c 8a5a4a ad7a5e',
].map(
  (s) =>
    s.split(' ').map(hex) as [
      ReturnType<typeof hex>,
      ReturnType<typeof hex>,
      ReturnType<typeof hex>,
    ],
);

export const HAIR: readonly Ramp[] = [
  ramp('231a2c 38242f 573536 7a4d3f 9d6d4d c39766'),
  ramp('1a1828 282438 3b354c 554d64 787087 a39cab'),
  ramp('5a2c2e 8c3f30 b9592f dd7f3c f3aa57 fdd590'),
  ramp('6b4a3a 9c7143 c89a4e e8c365 f8e08c fff4c4'),
  ramp('5d5669 857e8d ada7ad cfcac8 e9e5df ffffff'),
  ramp('3a1d2e 5e2b36 86403c a85c48 c98463 e5b28c'),
];
