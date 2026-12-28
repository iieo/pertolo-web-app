import type { Pixels } from '@/components/pixel/art/pixels';

export function toCanvas(p: Pixels): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = p.w;
  canvas.height = p.h;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  const image = context.createImageData(p.w, p.h);
  image.data.set(p.data);
  for (let i = 3; i < image.data.length; i += 4) if (image.data[i]) image.data[i] = 255;
  context.putImageData(image, 0, 0);
  return canvas;
}

const sheets = new Map<string, HTMLCanvasElement>();
export function sheetOf(name: string, paint: () => Pixels): HTMLCanvasElement {
  let sheet = sheets.get(name);
  if (!sheet) sheets.set(name, (sheet = toCanvas(paint())));
  return sheet;
}
