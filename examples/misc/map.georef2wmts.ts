import Map from 'ol/Map';
import View from 'ol/View';
import ImageLayer from 'ol/layer/Image';
import TileLayer from 'ol/layer/Tile';
import OSM from 'ol/source/OSM';
import { createXYZ } from 'ol/tilegrid';
import type { TileCoord } from 'ol/tilecoord';
import LayerSwitcher from 'ol-ext/control/LayerSwitcher';
import Permalink from 'ol-ext/control/Permalink';
import Geoportail from 'ol-ext/layer/Geoportail';
import GeoImage, { type Options } from 'ol-ext/source/GeoImage';
import { downloadBlob } from '../.shared/download';

interface SavedGeoImage extends Options {
  type: 'GeoImage';
  name?: string;
}

const map = new Map({
  target: 'map',
  view: new View({ zoom: 4, center: [166326, 5992663] }),
  layers: [
    new Geoportail({ layer: 'ORTHOIMAGERY.ORTHOPHOTOS', visible: false }),
    new Geoportail({ layer: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2' }),
    new TileLayer({ properties: { title: 'OSM' }, source: new OSM(), visible: false }),
  ],
});
map.addControl(new LayerSwitcher());
map.addControl(new Permalink({ visible: false }));

const input = document.querySelector<HTMLInputElement>('.options input[type=file]')!;
input.multiple = true;
const status = document.createElement('p');
status.setAttribute('role', 'status');
const save = document.createElement('button');
save.type = 'button';
save.textContent = 'Export PNG tiles';
save.disabled = true;
input.after(save, status);

let configuration: SavedGeoImage | undefined;
let overlay: ImageLayer<GeoImage> | undefined;
let objectUrl: string | undefined;
let busy = false;

function isGeoImage(value: unknown): value is SavedGeoImage {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<SavedGeoImage>;
  const scale = typeof entry.imageScale === 'number' ? [entry.imageScale] : entry.imageScale;
  return entry.type === 'GeoImage'
    && Array.isArray(entry.imageCenter) && entry.imageCenter.length === 2
    && entry.imageCenter.every(Number.isFinite)
    && Array.isArray(scale) && scale.length > 0
    && scale.every(value => Number.isFinite(value) && value > 0);
}

async function setImage(config: SavedGeoImage, name: string, localUrl?: string) {
  const url = localUrl ?? config.url;
  if (!url) {
    status.textContent = 'Choose the image file to display with this georeference.';
    return;
  }
  const source = new GeoImage({ ...config, url, crossOrigin: 'anonymous' });
  await source.getGeoImage().decode();
  if (overlay) map.removeLayer(overlay);
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = localUrl;
  overlay = new ImageLayer({ properties: { title: name }, source });
  map.addLayer(overlay);
  const view = map.getView();
  view.fit(source.calculateExtent());
  const resolution = source.getScale()[0];
  const zoom = view.getZoomForResolution(resolution);
  if (zoom !== undefined) view.setZoom(zoom);
  status.textContent = name;
}

async function loadFiles(files: FileList) {
  if (busy) return;
  busy = true;
  save.disabled = true;
  const fileList = Array.from(files);
  const image = fileList.find(file => file.type.startsWith('image/'));
  const configFile = fileList.find(file => !file.type.startsWith('image/'));
  let localUrl: string | undefined;
  try {
    if (configFile) {
      const data: { layers?: unknown[] } = JSON.parse(await configFile.text());
      const config = Array.isArray(data.layers) ? data.layers.find(isGeoImage) : undefined;
      if (!config) throw new Error('The file has no georeferenced image layer.');
      if (!image && !config.url) {
        configuration = config;
        status.textContent = 'Choose the image file to display with this georeference.';
        return;
      }
      localUrl = image ? URL.createObjectURL(image) : undefined;
      await setImage(config, image?.name ?? config.name ?? configFile.name, localUrl);
      configuration = config;
    } else if (image && configuration) {
      localUrl = URL.createObjectURL(image);
      await setImage(configuration, image.name, localUrl);
    } else {
      throw new Error('Choose a georeference JSON file before loading an image.');
    }
  } catch (error) {
    if (localUrl) URL.revokeObjectURL(localUrl);
    status.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    busy = false;
    save.disabled = !overlay;
    input.value = '';
  }
}
input.addEventListener('change', () => {
  if (input.files?.length) void loadFiles(input.files);
});
document.addEventListener('dragover', event => event.preventDefault());
document.addEventListener('drop', event => {
  event.preventDefault();
  if (event.dataTransfer?.files.length) void loadFiles(event.dataTransfer.files);
});

const tileSize = 256;
const tileGrid = createXYZ({ tileSize });
save.addEventListener('click', async () => {
  const source = overlay?.getSource();
  const view = map.getView();
  const viewZoom = view.getZoom();
  const imageZoom = source ? view.getZoomForResolution(source.getScale()[0]) : undefined;
  if (!source || viewZoom === undefined || imageZoom === undefined || busy) return;

  const start = Math.max(tileGrid.getMinZoom(), Math.floor(Math.min(viewZoom, imageZoom)));
  const end = Math.min(tileGrid.getMaxZoom(), Math.round(imageZoom));
  const jobs: TileCoord[] = [];
  const extent = source.calculateExtent();
  for (let z = start; z <= end; z++) {
    tileGrid.forEachTileCoord(extent, z, tileCoord => { jobs.push(tileCoord); });
  }
  busy = true;
  save.disabled = true;
  const name = String(overlay?.get('title') ?? 'image').replace(/\.[^.]+$/, '');
  try {
    for (const tile of jobs) {
      const canvas = source.calculateImage(
        tileGrid.getTileCoordExtent(tile),
        tileGrid.getResolution(tile[0]),
        1,
        [tileSize, tileSize],
      );
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
      downloadBlob(blob, `${name}_${tile.join('-')}.png`);
    }
    status.textContent = `${jobs.length} tiles exported`;
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    busy = false;
    save.disabled = false;
  }
});
