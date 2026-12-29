import Map from 'ol/Map';
import GeoTIFF from 'ol/source/GeoTIFF';
import WebGLTile from 'ol/layer/WebGLTile';
import View from 'ol/View';
import { getHeight, getWidth } from 'ol/extent';
import { unByKey } from 'ol/Observable';

const target = document.createElement('div');
Object.assign(target.style, {
  position: 'absolute',
  width: '1px',
  height: '1px',
  top: '0',
  left: '0',
  transform: 'translate(-150%, -150%)',
});
document.body.append(target);
const map = new Map({ target });

async function renderThumbnail(url: string, width: number, quality: number) {
  const source = new GeoTIFF({
    convertToRGB: true,
    normalize: true,
    sourceOptions: { allowFullFile: true },
    sources: [{ url }],
  });
  const viewOptions = await new Promise<Awaited<ReturnType<GeoTIFF['getView']>>>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timeout);
      unByKey(change);
    };
    const change = source.on('change', () => {
      if (source.getState() === 'error') {
        cleanup();
        reject(source.getError() ?? new Error('Could not read the GeoTIFF'));
      }
    });
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error('Timed out waiting for GeoTIFF metadata'));
    }, 30000);
    source.getView().then(options => {
      cleanup();
      resolve(options);
    }, error => {
      cleanup();
      reject(error);
    });
  });
  if (!viewOptions.extent) throw new Error('The image has no geographic extent');
  const ratio = getHeight(viewOptions.extent) / getWidth(viewOptions.extent);
  target.style.width = `${width}px`;
  target.style.height = `${Math.max(1, Math.round(width * ratio))}px`;
  map.updateSize();
  const view = new View(viewOptions);
  map.setView(view);
  view.fit(viewOptions.extent);
  const layer = new WebGLTile({ source });
  map.addLayer(layer);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const timeout = setTimeout(() => {
        unByKey(render);
        reject(new Error('Timed out waiting for the image tiles'));
      }, 30000);
      const render = map.once('rendercomplete', () => {
        clearTimeout(timeout);
        const canvas = map.getViewport()?.querySelector<HTMLCanvasElement>('.ol-layers canvas');
        if (!canvas) {
          reject(new Error('The map did not render a canvas'));
          return;
        }
        try {
          const thumbnail = document.createElement('img');
          thumbnail.src = canvas.toDataURL('image/jpeg', quality);
          resolve(thumbnail);
        } catch (error) {
          reject(error);
        }
      });
      map.render();
    });
  } finally {
    map.removeLayer(layer);
    layer.dispose();
  }
}

async function getImage() {
  if ('loading' in document.body.dataset) return;
  document.body.dataset.loading = '';
  document.querySelectorAll('.result').forEach(result => result.remove());
  const width = document.querySelector<HTMLInputElement>('#width')!.valueAsNumber;
  const quality = Number(document.querySelector<HTMLInputElement>('#quality')!.value);
  try {
    for (const input of Array.from(document.querySelectorAll<HTMLInputElement>('.url'))) {
      const url = input.value.trim();
      if (!url) continue;
      const result = document.createElement('div');
      result.className = 'result';
      const start = performance.now();
      try {
        result.append(await renderThumbnail(url, Math.max(1, width || 300), quality));
        const elapsed = document.createElement('span');
        elapsed.textContent = `⏱️ ${((performance.now() - start) / 1000).toFixed(1)} s`;
        result.append(elapsed);
      } catch (error) {
        result.textContent = error instanceof Error ? error.message : String(error);
      }
      document.body.append(result);
    }
  } finally {
    delete document.body.dataset.loading;
  }
}

Object.assign(window, { getImage });
