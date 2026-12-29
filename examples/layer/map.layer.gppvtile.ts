import Feature from 'ol/Feature';
import Map from 'ol/Map';
import View from 'ol/View';
import { asArray, asString } from 'ol/color';
import MVT from 'ol/format/MVT';
import VectorLayer from 'ol/layer/Vector';
import VectorTileLayer from 'ol/layer/VectorTile';
import { toGeometry, default as RenderFeature } from 'ol/render/Feature';
import VectorSource from 'ol/source/Vector';
import VectorTileSource from 'ol/source/VectorTile';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';
import { createXYZ } from 'ol/tilegrid';
import Permalink from 'ol-ext/control/Permalink';
import Hover from 'ol-ext/interaction/Hover';
import Popup from 'ol-ext/overlay/Popup';
import { applyStyle } from 'ol-mapbox-style';
import { downloadBlob } from '../.shared/download';

interface EditableLayer {
  id: string;
  type?: string;
  minzoom?: number;
  filter?: unknown[];
  source?: string;
  'source-layer'?: string;
  paint?: Record<string, unknown>;
  layout?: Record<string, unknown>;
}

interface EditableStyle {
  version: 8;
  sources: Record<string, { type: string }>;
  layers: EditableLayer[];
}

interface Theme {
  active: boolean;
  palette: string;
  inherit: boolean;
  groups: globalThis.Map<string, boolean>;
}

const styleRoot = 'https://data.geopf.fr/annexes/ressources/vectorTiles/styles/PLAN.IGN';
const variants = ['standard', 'gris', 'transparent', 'accentue', 'attenue', 'classique', 'epure'];
const permalink = new Permalink();
if (permalink.getUrlParam('embed')) {
  document.querySelectorAll<HTMLElement>('body > a, .info').forEach(element => { element.hidden = true; });
  document.querySelectorAll<HTMLElement>('#map, .options').forEach(element => { element.style.top = '0'; });
}
const map = new Map({
  target: 'map',
  view: new View({ zoom: 15, center: [261204.43, 6250258.19] }),
});
map.addControl(permalink);
const vector = new VectorTileLayer({
  declutter: true,
  properties: { title: 'Plan IGN vecteur' },
  source: new VectorTileSource({
    tileGrid: createXYZ({ maxZoom: 19 }),
    url: 'https://data.geopf.fr/tms/1.0.0/PLAN.IGN/{z}/{x}/{y}.pbf',
    format: new MVT(),
    attributions: '<a href="https://geoservices.ign.fr/">&copy; IGN-Géoportail</a>',
  }),
});
const selection = new VectorSource();
const preview = new VectorLayer({
  source: selection,
  style: new Style({ stroke: new Stroke({ color: '#f30', width: 3 }) }),
});
map.addLayer(vector);
map.addLayer(preview);

const selector = document.querySelector<HTMLSelectElement>('#styles')!;
const font = document.querySelector<HTMLSelectElement>('#police select')!;
const themeList = document.querySelector<HTMLElement>('.options ul')!;
const operations = document.querySelector<HTMLSelectElement>('#operations')!;
operations.remove();
const hoverCheck = document.querySelector<HTMLInputElement>('.bulle input')!;
const showGeometry = document.querySelector<HTMLInputElement>('#showSel')!;
const save = document.querySelector<HTMLButtonElement>('#save')!;
const reset = document.querySelector<HTMLButtonElement>('.options button')!;
const status = document.createElement('span');
status.setAttribute('role', 'status');
save.after(status);
for (const variant of variants) selector.add(new Option(variant, variant));

let base: EditableStyle | undefined;
let current: EditableStyle | undefined;
let family = '';
let loadVersion = 0;
let version = 0;
let queue = Promise.resolve();
const themes = new globalThis.Map<string, Theme>();

function report(message: string) {
  status.textContent = message;
}
function isStyle(value: unknown): value is EditableStyle {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<EditableStyle>;
  return candidate.version === 8 && Array.isArray(candidate.layers)
    && candidate.layers.every(layer => typeof layer?.id === 'string')
    && !!candidate.sources && Object.values(candidate.sources).some(source => source?.type === 'vector');
}

function colorString(text: string, operation: string) {
  try {
    const [red, green, blue, alpha] = asArray(text);
    const gray = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    const mode = operation.replace(/2$/, '');
    const amount = operation.endsWith('2') ? 0.55 : 0.25;
    const channels = [red, green, blue];
    const tint = !/^(?:gray|saturate|desaturate|brighten|darken)$/.test(mode) ? asArray(operation) : undefined;
    const values = channels.map((channel, index) => {
      switch (mode) {
        case 'gray': return gray;
        case 'darken': return channel * (1 - amount);
        case 'brighten': return channel + (255 - channel) * amount;
        case 'saturate': return channel + (channel - gray) * amount;
        case 'desaturate': return channel + (gray - channel) * amount;
        default: return (channel + (tint?.[index] ?? channel)) / 2;
      }
    });
    return asString([...values.map(value => Math.round(Math.max(0, Math.min(255, value)))), alpha]);
  } catch {
    return text;
  }
}

function recolor(value: unknown, operation: string): unknown {
  if (typeof value === 'string') return colorString(value, operation);
  if (Array.isArray(value)) return value.map(value => recolor(value, operation));
  if (value && typeof value === 'object' && 'stops' in value && Array.isArray(value.stops)) {
    return {
      ...value,
      stops: value.stops.map(([input, color]) => [input, recolor(color, operation)]),
    };
  }
  return value;
}

function renderStyle() {
  if (!base) return;
  const style = structuredClone(base);
  for (const layer of style.layers) {
    const name = layer['source-layer'] ?? '';
    const [themeName, related] = name.split('_');
    const theme = themes.get(themeName);
    layer.layout ??= {};
    if (theme) {
      layer.layout.visibility = theme.active && theme.groups.get(name) ? 'visible' : 'none';
      const palette = (theme.inherit && themes.get(related)?.palette) || theme.palette;
      if (palette && layer.paint) {
        for (const key of Object.keys(layer.paint)) {
          if (key.endsWith('-color')) layer.paint[key] = recolor(layer.paint[key], palette);
        }
      }
    }
    const original = layer.layout['text-font'];
    if (family && Array.isArray(original) && typeof original[0] === 'string') {
      const flags = original[0].match(/\b(?:Bold|Italic)\b/g) ?? [];
      layer.layout['text-font'] = family.split(',').map((name, index) => (
        index === 0 ? [name.trim(), ...flags].join(' ') : name.trim()
      ));
    }
  }
  current = style;
  const revision = ++version;
  const source = Object.keys(style.sources).find(name => style.sources[name].type === 'vector')!;
  // Serialize applyStyle calls so a slower earlier change cannot replace the latest style.
  queue = queue.then(async () => {
    if (revision !== version) return;
    await applyStyle(vector, style, source);
    if (revision === version) report('');
  }).catch(error => report(String(error)));
}

function rebuildControls(resetGroups = false) {
  if (!base) return;
  themeList.replaceChildren();
  themes.clear();
  for (const layer of base.layers) {
    const name = layer['source-layer'];
    if (!name) continue;
    const key = name.split('_')[0];
    const previous = themes.get(key);
    const theme = previous ?? {
      active: true, palette: '', inherit: false, groups: new globalThis.Map<string, boolean>(),
    };
    theme.groups.set(name, resetGroups || Boolean(theme.groups.get(name)) || layer.layout?.visibility !== 'none');
    themes.set(key, theme);
  }
  for (const [key, theme] of themes) {
    const item = document.createElement('li');
    const children = document.createElement('ul');
    const summary = document.createElement('button');
    summary.type = 'button';
    summary.textContent = '▾';
    summary.setAttribute('aria-label', `Afficher les groupes ${key}`);
    summary.onclick = () => item.classList.toggle('collapse');
    item.classList.add('collapse');
    const title = document.createElement('label');
    const enabled = document.createElement('input');
    enabled.type = 'checkbox';
    enabled.className = 'theme';
    enabled.checked = true;
    enabled.onchange = () => {
      theme.active = enabled.checked;
      children.querySelectorAll('input').forEach(input => { input.disabled = !theme.active; });
      renderStyle();
    };
    title.append(enabled, key);
    const palette = operations.cloneNode(true) as HTMLSelectElement;
    palette.removeAttribute('id');
    palette.setAttribute('aria-label', `Palette ${key}`);
    const color = document.createElement('input');
    color.type = 'color';
    color.hidden = true;
    color.setAttribute('aria-label', `Couleur ${key}`);
    palette.onchange = () => {
      color.hidden = palette.value !== 'color';
      theme.palette = color.hidden ? palette.value : color.value;
      renderStyle();
    };
    color.oninput = () => {
      theme.palette = color.value;
      renderStyle();
    };
    item.append(title, summary, palette, color);
    if (key.includes('toponyme')) {
      const inherit = document.createElement('input');
      inherit.type = 'checkbox';
      inherit.onchange = () => {
        theme.inherit = inherit.checked;
        renderStyle();
      };
      const label = document.createElement('label');
      label.className = 'toponyme';
      label.append(inherit, 'couleur du thème');
      item.append(label);
    }
    for (const [name, visible] of theme.groups) {
      const row = document.createElement('li');
      const label = document.createElement('label');
      label.title = name;
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = visible;
      checkbox.onchange = () => {
        theme.groups.set(name, checkbox.checked);
        renderStyle();
      };
      label.append(checkbox, name.slice(key.length + 1));
      row.append(label);
      children.append(row);
    }
    item.append(children);
    themeList.append(item);
  }
}

function setStyle(style: unknown, apply = true) {
  if (!isStyle(style)) throw new Error('Choisissez un style vectoriel Mapbox version 8.');
  base = style;
  font.selectedIndex = 0;
  font.style.fontFamily = font.value;
  family = '';
  rebuildControls();
  if (apply) renderStyle();
  else current = style;
}
async function loadStyle(name: string, initial = false) {
  const request = ++loadVersion;
  try {
    const response = await fetch(`${styleRoot}/${name}.json`);
    if (!response.ok) throw new Error(`Style ${name}: HTTP ${response.status}`);
    const style: unknown = await response.json();
    if (request !== loadVersion) return;
    if (initial && isStyle(style) && style.sources.plan_ign) {
      for (const [direction, arrow] of [['direct', '→'], ['inverse', '←']]) {
        style.layers.push({
          id: `Routier - sens ${direction}`,
          type: 'symbol',
          source: 'plan_ign',
          'source-layer': 'routier_route',
          minzoom: 15,
          filter: ['==', 'sens_circu', `Sens ${direction}`],
          layout: {
            'text-field': arrow,
            'symbol-placement': 'line-center',
            'text-size': 15,
            'text-offset': [0, -0.2],
            'text-keep-upright': false,
            'text-rotation-alignment': 'map',
          },
          paint: { 'text-color': '#000' },
        });
      }
    }
    setStyle(style, !initial || permalink.getUrlParam('style') !== '0');
  } catch (error) {
    if (request === loadVersion) report(String(error));
  }
}
selector.onchange = () => { void loadStyle(selector.value); };
font.onchange = () => {
  family = font.value;
  font.style.fontFamily = family;
  renderStyle();
};
reset.onclick = () => {
  font.selectedIndex = 0;
  font.style.fontFamily = font.value;
  family = '';
  rebuildControls(true);
  renderStyle();
};
save.onclick = event => {
  if (!current) return;
  const data = event.ctrlKey ? {
    ...current,
    layers: current.layers.filter(layer => layer.layout?.visibility !== 'none'),
  } : current;
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), 'custom.json');
};
document.addEventListener('dragover', event => event.preventDefault());
document.addEventListener('drop', async event => {
  event.preventDefault();
  const file = event.dataTransfer?.files[0];
  if (!file) return;
  const request = ++loadVersion;
  try {
    const data: unknown = JSON.parse(await file.text());
    if (request === loadVersion) setStyle(data);
  } catch (error) {
    if (request === loadVersion) report(String(error));
  }
});

const popup = new Popup({ popupClass: 'default', positioning: 'bottom-center' });
const hover = new Hover({ cursor: 'pointer', layers: [vector] });
map.addOverlay(popup);
map.addInteraction(hover);
hover.setActive(hoverCheck.checked);
hoverCheck.onclick = () => {
  hover.setActive(hoverCheck.checked);
  if (!hoverCheck.checked) {
    popup.hide();
    selection.clear();
  }
};
hover.on('hover', ({ feature, coordinate }) => {
  const name = String(feature.get('layer') ?? '');
  if (!name || name === 'fond_opaque') {
    popup.hide();
    return;
  }
  const content = document.createElement('div');
  const heading = document.createElement('h2');
  heading.textContent = name.replace(/_/g, ' ');
  content.append(heading);
  for (const key of ['symbo', 'nature', 'rond_point', 'sens_circu', 'texte', 'nom_desabrege', 'numero', 'hauteur']) {
    const value: unknown = feature.get(key);
    if (value === undefined || value === null || value === '') continue;
    const row = document.createElement('div');
    row.textContent = `${key.replace(/_/g, ' ')}: ${String(value)}`;
    content.append(row);
  }
  popup.show(coordinate, content);
});
hover.on('enter', ({ feature }) => {
  selection.clear();
  if (!showGeometry.checked) return;
  const geometry = feature instanceof RenderFeature ? toGeometry(feature) : feature.getGeometry()?.clone();
  if (geometry) selection.addFeature(new Feature(geometry));
});
hover.on('leave', () => {
  popup.hide();
  selection.clear();
});
void loadStyle('standard', true);
