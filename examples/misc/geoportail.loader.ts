import Feature from 'ol/Feature';
import Map from 'ol/Map';
import View from 'ol/View';
import ScaleLine from 'ol/control/ScaleLine';
import { click } from 'ol/events/condition';
import { buffer as bufferExtent, getCenter, type Extent } from 'ol/extent';
import GeoJSON from 'ol/format/GeoJSON';
import Circle from 'ol/geom/Circle';
import type Geometry from 'ol/geom/Geometry';
import { fromCircle, fromExtent } from 'ol/geom/Polygon';
import Draw from 'ol/interaction/Draw';
import Select from 'ol/interaction/Select';
import VectorLayer from 'ol/layer/Vector';
import { getPointResolution } from 'ol/proj';
import VectorSource from 'ol/source/Vector';
import Fill from 'ol/style/Fill';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';
import { createXYZ } from 'ol/tilegrid';
import type { TileCoord } from 'ol/tilecoord';
import Dialog from 'ol-ext/control/Dialog';
import LayerSwitcher from 'ol-ext/control/LayerSwitcher';
import Permalink from 'ol-ext/control/Permalink';
import SearchBAN from 'ol-ext/control/SearchBAN';
import AttributeSelect from 'ol-ext/control/Select';
import DropFile from 'ol-ext/interaction/DropFile';
import Geoportail from 'ol-ext/layer/Geoportail';
import PopupFeature from 'ol-ext/overlay/PopupFeature';
import geoportailStyle from 'ol-ext/style/geoportailStyle';
import 'ol-ext/style/FontAwesomeDef';
import { createJstsParser, type JstsGeometry } from '../.shared/jsts';
import makeWfsExport, { fetchCommune } from '../.shared/wfs-export';

const parser = createJstsParser();
const dataset = document.querySelector<HTMLSelectElement>('#typename')!;
const info = document.querySelector<HTMLElement>('.info:not(.dialog)')!;
const features = new VectorSource();
const boundaries = new VectorSource();
const gridSource = new VectorSource();
const selectedTiles = new globalThis.Map<string, TileCoord>();
const maxTiles = 800;
const grid = createXYZ({ tileSize: 512, maxZoom: 16 });
let tileZoom = 16;
let active: AbortController | undefined;
let shannon = false;

const regularTile = new Style({
  fill: new Fill({ color: [0, 0, 0, 0.02] }),
  stroke: new Stroke({ color: [40, 100, 130, 0.65], width: 1 }),
});
const chosenTile = new Style({
  fill: new Fill({ color: [50, 180, 255, 0.28] }),
  stroke: new Stroke({ color: '#237bac', width: 1.5 }),
});
const gridLayer = new VectorLayer({
  source: gridSource,
  properties: { displayInLayerSwitcher: false },
  style: feature => selectedTiles.has(String(feature.getId())) ? chosenTile : regularTile,
});
const outlineLayer = new VectorLayer({
  source: boundaries,
  properties: { title: 'Zone de chargement' },
  style: new Style({
    stroke: new Stroke({ color: [255, 0, 255, 0.75], width: 3, lineDash: [8, 8] }),
  }),
});
const vector = new VectorLayer({ source: features, declutter: true, properties: { title: 'IGN' } });

const map = new Map({
  target: 'map',
  view: new View({ zoom: 15, center: [261204.43, 6250258.19] }),
  layers: [
    new Geoportail({ layer: 'ORTHOIMAGERY.ORTHOPHOTOS' }),
    new Geoportail({ layer: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', visible: false }),
    gridLayer, vector, outlineLayer,
  ],
});
const permalink = new Permalink({ visible: false });
const switcher = new LayerSwitcher();
const attributeSelect = new AttributeSelect({ source: features });
const progress = new Dialog({ target: document.body, closeBox: false });
const communeDialog = new Dialog({ target: document.body });
for (const control of [switcher, permalink, new ScaleLine(), new SearchBAN({ zoomOnSelect: 15 }), attributeSelect, progress, communeDialog]) {
  map.addControl(control);
}
const chosen = new Select({ layers: [vector], multi: true, condition: click, hitTolerance: 3 });
map.addInteraction(chosen);
attributeSelect.on('select', event => {
  chosen.getFeatures().clear();
  chosen.getFeatures().extend(event.features);
  updateInfo();
});
chosen.on('select', updateInfo);
const popup = new PopupFeature({
  popupClass: 'default anim',
  closeBox: true,
  select: chosen,
  keepSelection: true,
  canFix: true,
  template: {
    title: () => String(vector.get('title')),
    attributes: [
      'nature', 'nom_1_droite', 'code_postal_droit', 'etat_de_l_objet', 'urbain', 'shannon',
      'cpx_classement_administratif', 'cpx_numero', 'usage_1', 'origine_du_batiment',
      'hauteur', 'nombre_d_etages', 'nombre_de_logements', 'date_d_apparition',
      'nom_com', 'code_insee', 'code_arr', 'section', 'numero',
    ],
  },
});
map.addOverlay(popup);

function updateInfo() {
  const size = chosen.getFeatures().getLength();
  const count = features.getFeatures().length;
  const tiles = selectedTiles.size;
  info.textContent = `${size ? `${size}/` : ''}${count} objet${count > 1 ? 's' : ''} · ${tiles} dalle${tiles > 1 ? 's' : ''}`;
}
function showDialog(id: string) {
  document.querySelectorAll('.dialog').forEach(element => element.classList.add('hidden'));
  document.getElementById(id)?.classList.remove('hidden');
}
function alertMessage(text: string) {
  document.querySelector('#alert .content')!.textContent = text;
  showDialog('alert');
}

function refreshGrid() {
  const size = map.getSize();
  const view = map.getView();
  gridSource.clear(true);
  if (!size || (view.getZoom() ?? 0) <= tileZoom - 5) return;
  const extent = view.calculateExtent(size);
  const gridExtent = grid.getExtent();
  if (gridExtent) {
    extent[0] = Math.max(extent[0], gridExtent[0]);
    extent[1] = Math.max(extent[1], gridExtent[1]);
    extent[2] = Math.min(extent[2], gridExtent[2]);
    extent[3] = Math.min(extent[3], gridExtent[3]);
  }
  grid.forEachTileCoord(extent, tileZoom, coord => {
    const feature = new Feature(fromExtent(grid.getTileCoordExtent(coord)));
    feature.setId(coord.join('/'));
    gridSource.addFeature(feature);
  });
}
map.on('moveend', refreshGrid);

function setWFS(type: string) {
  active?.abort();
  permalink.setUrlParam('layer', type);
  const nextZoom = /cours_d_eau/.test(type) ? 13 : 16;
  if (nextZoom !== tileZoom) {
    tileZoom = nextZoom;
    selectedTiles.clear();
  }
  chosen.getFeatures().clear();
  features.clear();
  popup.hide();
  const title = type.split(':').at(-1)?.replace(/_/g, ' ') ?? type;
  vector.set('title', title.charAt(0).toUpperCase() + title.slice(1));
  vector.setStyle(geoportailStyle(type, { sens: true, section: true }));
  switcher.drawPanel();
  refreshGrid();
  updateInfo();
}
const initial = permalink.getUrlParam('layer');
if (Array.from(dataset.options).some(option => option.value === initial)) dataset.value = initial!;
setWFS(dataset.value);

map.on('click', event => {
  if (active || map.hasFeatureAtPixel(event.pixel, { layerFilter: layer => layer === vector })) return;
  const tile = map.forEachFeatureAtPixel(event.pixel, feature => feature, { layerFilter: layer => layer === gridLayer });
  if (!tile) return;
  const coord = grid.getTileCoordForCoordAndZ(event.coordinate, tileZoom);
  const key = coord.join('/');
  if (selectedTiles.has(key)) selectedTiles.delete(key);
  else if (selectedTiles.size < maxTiles) selectedTiles.set(key, coord);
  else alertMessage(`La sélection est limitée à ${maxTiles} dalles.`);
  gridLayer.changed();
  updateInfo();
});

function selectArea(geometry: Geometry, remove = false) {
  const extent = geometry.getExtent();
  const range = grid.getTileRangeForExtentAndZ(extent, tileZoom);
  if (!remove && range.getWidth() * range.getHeight() > maxTiles) {
    alertMessage(`La zone couvre plus de ${maxTiles} dalles.`);
    return;
  }
  const shape = parser?.read(geometry);
  const intersectsTile = (coord: TileCoord) => {
    const bounds = grid.getTileCoordExtent(coord);
    return shape ? shape.intersects(parser!.read(fromExtent(bounds))) : geometry.intersectsExtent(bounds);
  };
  if (remove) {
    for (const [key, coord] of selectedTiles) {
      if (intersectsTile(coord)) selectedTiles.delete(key);
    }
  } else {
    grid.forEachTileCoord(extent, tileZoom, coord => {
      if (selectedTiles.size < maxTiles && intersectsTile(coord)) selectedTiles.set(coord.join('/'), coord);
    });
  }
  gridLayer.changed();
  updateInfo();
}

let removeArea = false;
const draw = new Draw({
  type: 'Polygon',
  freehandCondition(event) {
    const pointer = event.originalEvent;
    removeArea = pointer.shiftKey;
    return pointer.ctrlKey || pointer.metaKey;
  },
  condition: () => false,
});
draw.on('drawend', ({ feature }) => {
  const geometry = feature.getGeometry();
  if (geometry) selectArea(geometry, removeArea);
});
map.addInteraction(draw);

const drop = new DropFile();
drop.on('addfeatures', event => {
  boundaries.addFeatures(event.features.filter(feature => feature.getGeometry()));
  const extent = boundaries.getExtent();
  if (extent && boundaries.getFeatures().length) map.getView().fit(extent, { maxZoom: 15 });
});
map.addInteraction(drop);

const communeInput = document.createElement('input');
communeInput.type = 'text';
communeInput.placeholder = 'INSEE';
function openCommune() {
  communeDialog.show({
    title: 'Charger une commune',
    content: communeInput,
    buttons: { submit: 'Charger', cancel: 'Annuler' },
    onButton: async button => {
      const code = communeInput.value.trim();
      if (button !== 'submit' || !code) return;
      try {
        boundaries.addFeatures(await fetchCommune(code));
        const extent = boundaries.getExtent();
        if (extent) map.getView().fit(extent, { maxZoom: 15 });
      } catch (error) {
        alertMessage(String(error));
      }
    },
  });
}

function circularZone(value: string) {
  const center = map.getView().getCenter();
  const radius = Number(value);
  if (!center || !(radius > 0) || !Number.isFinite(radius)) return;
  const scale = getPointResolution('EPSG:3857', 1, center, 'm');
  boundaries.addFeature(new Feature(fromCircle(new Circle(center, radius * 1000 / scale))));
}
function bufferBoundaries() {
  const distance = document.querySelector<HTMLInputElement>('#buffer')!.valueAsNumber;
  if (!parser || !Number.isFinite(distance) || distance <= 0) return;
  for (const feature of boundaries.getFeatures()) {
    const geometry = feature.getGeometry();
    if (!geometry) continue;
    const scale = getPointResolution('EPSG:3857', 1, getCenter(geometry.getExtent()), 'm');
    const expanded = parser.read(geometry).buffer(distance / scale);
    if (!expanded.isEmpty()) feature.setGeometry(parser.write(expanded));
  }
  document.getElementById('tiles')!.classList.add('hidden');
}
function tileCommune() {
  for (const feature of boundaries.getFeatures()) {
    const geometry = feature.getGeometry();
    if (geometry) selectArea(geometry);
  }
  if (!selectedTiles.size) alertMessage('Aucune dalle dans la zone de chargement.');
  else document.getElementById('tiles')!.classList.add('hidden');
}

const geojson = new GeoJSON<Feature>();
async function loadTile(extent: Extent, type: string, signal: AbortSignal) {
  const url = new URL('https://data.geopf.fr/wfs/ows');
  url.search = new URLSearchParams({
    service: 'WFS', version: '1.1.0', request: 'GetFeature',
    typename: type, outputFormat: 'application/json', srsname: 'EPSG:3857',
    bbox: `${extent.join(',')},EPSG:3857`,
  }).toString();
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (data.error) throw new Error(String(data.error.message ?? data.error));
  return geojson.readFeatures(data, {
    dataProjection: 'EPSG:3857', featureProjection: 'EPSG:3857',
  });
}

async function calculateShannon(signal: AbortSignal) {
  if (!shannon || !parser || !dataset.value.endsWith(':batiment')) return;
  const attribute = document.querySelector<HTMLSelectElement>('#shannonAttr')!.value;
  const shapes = new WeakMap<Feature, JstsGeometry>();
  const buildings = features.getFeatures();
  const getAttribute = (feature: Feature) => attribute === 'usage'
    ? String(feature.get('usage_1') ?? '') : String(Math.round(Number(feature.get('hauteur')) / 4));
  for (const feature of buildings) {
    const geometry = feature.getGeometry();
    if (geometry) shapes.set(feature, parser.read(geometry));
  }
  for (const [index, feature] of buildings.entries()) {
    signal.throwIfAborted();
    if (index % 50 === 0) {
      progress.setProgress(index, buildings.length, 'Calcul de l’indice de Shannon');
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    const geometry = feature.getGeometry();
    const shape = shapes.get(feature);
    if (!geometry || !shape) continue;
    const extent = geometry.getExtent();
    const radius = 200 / getPointResolution('EPSG:3857', 1, getCenter(extent), 'm');
    const area = shape.buffer(radius);
    const counts = new globalThis.Map<string, number>();
    let total = 0;
    for (const neighbour of features.getFeaturesInExtent(bufferExtent(extent, radius))) {
      const polygon = shapes.get(neighbour);
      if (!polygon || !area.intersects(polygon)) continue;
      const key = getAttribute(neighbour);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      total += 1;
    }
    let entropy = 0;
    for (const count of counts.values()) {
      const proportion = count / total;
      entropy -= proportion * Math.log(proportion);
    }
    feature.set('shannon', Math.round(entropy * 100) / 100);
  }
}

async function loadTiles() {
  if (active) return;
  const requested = [...selectedTiles.values()];
  if (!requested.length) {
    alertMessage('Sélectionnez des dalles à charger.');
    return;
  }
  const type = dataset.value;
  const controller = new AbortController();
  active = controller;
  const { signal } = controller;
  chosen.getFeatures().clear();
  features.clear();
  progress.show({
    content: 'Chargement des objets',
    progress: 0,
    max: requested.length,
    closeBox: false,
    buttons: { cancel: 'Annuler' },
    onButton: () => controller.abort(),
  });
  let failures = 0;
  try {
    for (const [index, coord] of requested.entries()) {
      signal.throwIfAborted();
      try {
        const batch = await loadTile(grid.getTileCoordExtent(coord), type, signal);
        if (!signal.aborted) features.addFeatures(batch);
      } catch (error) {
        if (signal.aborted) throw error;
        failures += 1;
      }
      progress.setProgress(index + 1, requested.length, `Chargement (${index + 1}/${requested.length})`);
      updateInfo();
    }
    await calculateShannon(signal);
    if (failures) alertMessage(`${failures} dalle(s) indisponible(s).`);
  } catch (error) {
    if (!signal.aborted) alertMessage(String(error));
  } finally {
    active = undefined;
    progress.hide();
    updateInfo();
  }
}
function reset() {
  active?.abort();
  features.clear();
  chosen.getFeatures().clear();
  boundaries.clear();
  selectedTiles.clear();
  gridLayer.changed();
  updateInfo();
}

const exporter = makeWfsExport({
  dataset: () => dataset.value,
  features: () => features.getFeatures(),
  selection: () => chosen.getFeatures().getArray(),
  boundaries: () => boundaries.getFeatures(),
  message: alertMessage,
});
Object.assign(window, {
  setWFS, showDialog, loadTiles, reset, circularZone, buffer: bufferBoundaries, tileCommune,
  communeDialog: { show: openCommune },
  doShannon(value: boolean) { shannon = value; },
  save: exporter.showSave, showOptions: exporter.showOptions, saveCommune: exporter.saveCommune,
});
