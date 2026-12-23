import showAerialSurveys from '../.shared/aerial-surveys';

declare const Tiff: new (options: { buffer: ArrayBuffer }) => {
  toCanvas(): HTMLCanvasElement;
  close(): void;
};

showAerialSurveys(async (url, signal) => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`TIFF: HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();
  signal.throwIfAborted();
  const tiff = new Tiff({ buffer });
  try {
    return tiff.toCanvas();
  } finally {
    tiff.close();
  }
}, true);
