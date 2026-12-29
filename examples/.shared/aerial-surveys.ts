import Feature from 'ol/Feature';
import Map from 'ol/Map';
import View from 'ol/View';
import type { Coordinate } from 'ol/coordinate';
import { squaredDistance } from 'ol/coordinate';
import { getCenter } from 'ol/extent';
import GeoJSON from 'ol/format/GeoJSON';
import MultiPolygon from 'ol/geom/MultiPolygon';
import Point from 'ol/geom/Point';
import Polygon from 'ol/geom/Polygon';
import type BaseLayer from 'ol/layer/Base';
import LayerGroup from 'ol/layer/Group';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import Circle from 'ol/style/Circle';
import Fill from 'ol/style/Fill';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';
import Dialog from 'ol-ext/control/Dialog';
import LayerShop from 'ol-ext/control/LayerShop';
import Permalink from 'ol-ext/control/Permalink';
import SearchGeoportail from 'ol-ext/control/SearchGeoportail';
import GeoImageLayer from 'ol-ext/layer/GeoImage';
import Geoportail from 'ol-ext/layer/Geoportail';
import GeoImage from 'ol-ext/source/GeoImage';
import { downloadBlob } from './download';

interface AerialFrame {
  feature: Feature;
  polygon: Polygon;
  mission: string;
  imageId: string;
  year: number;
  color: string;
  resolution: number;
}

type Decode = (url: string, signal: AbortSignal) => Promise<HTMLCanvasElement>;

const service = 'https://data.geopf.fr';
const format = new GeoJSON<Feature>();
const footprintStyle = new Style({
  fill: new Fill({ color: [0, 0, 255, 0] }),
  stroke: new Stroke({ color: '#3399cc', width: 1.25 }),
});

function restorePosition(): Coordinate | undefined {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('rlt_position') ?? 'null');
    if (Array.isArray(saved) && saved.length === 2 && saved.every(Number.isFinite)) return saved;
  } catch {
    // An invalid history value should leave the location unselected.
  }
  return undefined;
}

async function getFeatures(type: 'image' | 'dataset', coordinate: Coordinate, signal: AbortSignal) {
  const [x, y] = coordinate;
  const url = new URL('/wfs', service);
  url.search = new URLSearchParams({
    service: 'WFS',
    request: 'GetFeature',
    version: '2.0.0',
    typeNames: `pva:${type}`,
    outputFormat: 'application/json',
    srsName: 'EPSG:3857',
    bbox: `${x - 1},${y - 1},${x + 1},${y + 1},EPSG:3857`,
  }).toString();
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`WFS ${type}: HTTP ${response.status}`);
  return format.readFeatures(await response.json(), {
    dataProjection: 'EPSG:3857',
    featureProjection: 'EPSG:3857',
  });
}

function collectFrames(images: Feature[], datasets: Feature[], coordinate: Coordinate) {
  const missions = new globalThis.Map(datasets.map(dataset => [String(dataset.get('dataset_identifier')), dataset]));
  const frames = new globalThis.Map<string, AerialFrame>();
  for (const feature of images) {
    const geometry = feature.getGeometry();
    const polygon = geometry instanceof MultiPolygon
      ? geometry.getPolygons().find(part => part.intersectsCoordinate(coordinate))
      : geometry instanceof Polygon && geometry.intersectsCoordinate(coordinate) ? geometry : undefined;
    if (!polygon) continue;

    const mission = String(feature.get('dataset_identifier') ?? '');
    const dataset = missions.get(mission);
    const imageId = String(feature.get('image_identifier') ?? '');
    const year = parseInt(String(feature.get('date_cliche')), 10);
    const color = String(dataset?.get('couleur') ?? '');
    if (!dataset || dataset.get('oblique') || /^IR/.test(color) || !imageId || !Number.isFinite(year)) continue;

    const previous = frames.get(mission);
    const distance = squaredDistance(getCenter(polygon.getExtent()), coordinate);
    if (previous && squaredDistance(getCenter(previous.polygon.getExtent()), coordinate) <= distance) continue;

    const resolution = Number(dataset.get('resolution'));
    feature.setProperties({
      id_mission: mission, couleur: color, oblique: dataset.get('oblique'),
      resolution, support: dataset.get('support'), date: year,
    });
    frames.set(mission, {
      feature, polygon, mission, imageId, year, color, resolution,
    });
  }
  return [...frames.values()].sort((a, b) => b.year - a.year);
}

function downsample(canvas: HTMLCanvasElement) {
  const longest = Math.max(canvas.width, canvas.height);
  if (longest <= 6000) return canvas;
  const smaller = document.createElement('canvas');
  smaller.width = Math.round(canvas.width * 6000 / longest);
  smaller.height = Math.round(canvas.height * 6000 / longest);
  smaller.getContext('2d')!.drawImage(canvas, 0, 0, smaller.width, smaller.height);
  return smaller;
}

async function loadPhoto(frame: AerialFrame, decode: Decode, signal: AbortSignal) {
  const [origin, , edge] = frame.polygon.getCoordinates()[0] ?? [];
  if (!origin || !edge) throw new Error('Emprise du cliché invalide.');
  const distance = Math.sqrt(squaredDistance(origin, edge));
  if (!Number.isFinite(distance) || distance <= 0) throw new Error('Emprise du cliché invalide.');
  const url = `${service}/chunk/telechargement/download/pva/${encodeURIComponent(frame.mission)}/${encodeURIComponent(frame.imageId)}.tif`;
  const canvas = downsample(await decode(url, signal));
  signal.throwIfAborted();

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
  if (!blob) throw new Error('Impossible de convertir le cliché.');
  const image = new Image();
  const objectUrl = URL.createObjectURL(blob);
  try {
    image.src = objectUrl;
    await image.decode();
    signal.throwIfAborted();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  return {
    blob,
    layer: new GeoImageLayer({
      properties: { title: frame.imageId },
      source: new GeoImage({
        image,
        crossOrigin: null,
        imageCenter: getCenter(frame.polygon.getExtent()),
        imageScale: distance / canvas.width,
        imageRotate: -Math.atan2(edge[1] - origin[1], edge[0] - origin[0]),
      }),
    }),
  };
}

export default function showAerialSurveys(decode: Decode, exportFootprints = false) {
  const footprints = new VectorSource();
  const selected = new VectorSource<Feature<Point>>();
  const roads = new Geoportail({ layer: 'TRANSPORTNETWORKS.ROADS', opacity: 0.7 });
  const map = new Map({
    target: 'map',
    view: new View({ zoom: 6, center: [277872, 5917484] }),
    layers: [
      new Geoportail({ layer: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2' }),
      new VectorLayer({ source: footprints, style: footprintStyle, properties: { title: 'Clichés' } }),
      roads,
    ],
  });
  const marker = new VectorLayer({
    source: selected,
    style: new Style({
      image: new Circle({
        radius: 8,
        fill: new Fill({ color: 'red' }),
        stroke: new Stroke({ color: '#fff', width: 3 }),
      }),
    }),
  });
  marker.setMap(map);
  map.addControl(new Permalink({ visible: false, geohash: true }));
  map.addControl(new SearchGeoportail({ zoomOnSelect: 12 }));
  const files = new WeakMap<BaseLayer, { blob: Blob; name: string }>();
  map.addControl(new LayerShop({
    counter: true,
    minibar: true,
    extent: true,
    collapsed: false,
    oninfo(layer) {
      const file = files.get(layer);
      if (file) downloadBlob(file.blob, file.name);
    },
  }));
  const dialog = new Dialog();
  map.addControl(dialog);

  const button = document.querySelector<HTMLButtonElement>('#rlt')!;
  const label = document.querySelector<HTMLElement>('.date')!;
  let position = restorePosition();
  let active: AbortController | undefined;
  const photos: LayerGroup[] = [];

  function mark(coordinate: Coordinate) {
    selected.clear();
    selected.addFeature(new Feature(new Point(coordinate)));
  }
  if (position) mark(position);
  map.on('click', event => {
    if (active) return;
    position = event.coordinate;
    mark(position);
    label.textContent = '';
  });

  button.addEventListener('click', async () => {
    if (active) return;
    if (!position) {
      label.textContent = 'Sélectionnez un point sur la carte.';
      return;
    }
    const coordinate = position;
    const controller = new AbortController();
    const { signal } = controller;
    active = controller;
    button.disabled = true;
    label.textContent = '';

    try {
      localStorage.setItem('rlt_position', JSON.stringify(coordinate));
    } catch {
      // The selected location is still available in this page.
    }
    photos.splice(0).forEach(photo => map.removeLayer(photo));
    footprints.clear();
    dialog.show({
      content: 'Chargement des clichés…',
      closeBox: false,
      progress: 0,
      buttons: { cancel: 'Annuler' },
      onButton: () => controller.abort(),
    });

    try {
      const [images, datasets] = await Promise.all([
        getFeatures('image', coordinate, signal),
        getFeatures('dataset', coordinate, signal),
      ]);
      const frames = collectFrames(images, datasets, coordinate);
      if (!frames.length) {
        label.textContent = 'Aucun cliché à cet emplacement.';
        return;
      }
      const features = frames.map(({ feature }) => feature);
      footprints.addFeatures(features);
      if (exportFootprints) {
        const data = format.writeFeatures(features, { dataProjection: 'EPSG:4326', featureProjection: 'EPSG:3857' });
        downloadBlob(new Blob([data], { type: 'application/geo+json' }), 'cliches.geojson');
      }

      let failed = 0;
      for (const [index, frame] of frames.entries()) {
        signal.throwIfAborted();
        dialog.setProgress(index + 1, frames.length, `Année ${frame.year} – ${index + 1}/${frames.length}`);
        try {
          const photo = await loadPhoto(frame, decode, signal);
          const group = new LayerGroup({
            properties: { title: `${frame.year} – ${frame.mission}`, description: frame.color },
            layers: [
              photo.layer,
              new VectorLayer({
                source: new VectorSource({ features: [frame.feature] }),
                style: footprintStyle,
                properties: { title: 'Emprise' },
              }),
            ],
          });
          const file = { blob: photo.blob, name: `${frame.imageId}.jpg` };
          files.set(photo.layer, file);
          files.set(group, file);
          map.getLayers().insertAt(map.getLayers().getLength() - 1, group);
          photos.push(group);
        } catch (error) {
          if (signal.aborted) throw error;
          failed += 1;
        }
      }
      label.textContent = `${photos.length} cliché(s) chargé(s)${failed ? `, ${failed} indisponible(s)` : ''}.`;
    } catch (error) {
      label.textContent = signal.aborted ? 'Chargement annulé.' : String(error);
    } finally {
      controller.abort();
      active = undefined;
      button.disabled = false;
      dialog.hide();
    }
  });
}
