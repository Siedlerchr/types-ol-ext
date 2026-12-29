import { fromUrl } from 'geotiff';
import showAerialSurveys from '../.shared/aerial-surveys';

showAerialSurveys(async (url, signal) => {
  const file = await fromUrl(url, { allowFullFile: true }, signal);
  const image = await file.getImage();
  const scale = Math.min(1, 6000 / Math.max(image.getWidth(), image.getHeight()));
  const width = Math.max(1, Math.round(image.getWidth() * scale));
  const height = Math.max(1, Math.round(image.getHeight() * scale));
  const rgb = await image.readRGB({ width, height, interleave: true, signal });
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const src = pixel * 3;
    const dest = pixel * 4;
    rgba[dest] = rgb[src];
    rgba[dest + 1] = rgb[src + 1];
    rgba[dest + 2] = rgb[src + 2];
    rgba[dest + 3] = 255;
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.putImageData(new ImageData(rgba, width, height), 0, 0);
  return canvas;
});
