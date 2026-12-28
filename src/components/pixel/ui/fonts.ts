import localFont from 'next/font/local';

// One font for titles, buttons and digits. In Pixelify Sans, which was here before, B and G, C and O,
// Z and 2 and also c and o look alike at the size of a button.
const title = localFont({
  src: './fonts/jersey-10-400.woff2',
  weight: '400 700',
  variable: '--px-font-letters',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [{ prop: 'size-adjust', value: '126%' }],
});

const text = localFont({
  src: [
    { path: './fonts/alegreya-sans-400.woff2', weight: '400' },
    { path: './fonts/alegreya-sans-700.woff2', weight: '700' },
  ],
  variable: '--px-font-body',
  display: 'swap',
});

/** Sets the font variables. `PixelRoot` uses it. */
export const pixelFonts = `${title.variable} ${text.variable}`;
