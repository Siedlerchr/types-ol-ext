import type Feature from 'ol/Feature';
import type Geometry from 'ol/geom/Geometry';
import { buffer } from 'ol/extent';
import GeoJSON from 'ol/format/GeoJSON';
import EsriJSON from 'ol/format/EsriJSON';
import KML from 'ol/format/KML';
import { fromExtent } from 'ol/geom/Polygon';
import { downloadBlob } from './download';
import { createJstsParser } from './jsts';

interface Rule {
  checked: boolean;
  name: string;
}

interface Options {
  dataset: () => string;
  features: () => Feature[];
  selection: () => Feature[];
  boundaries: () => Feature[];
  message: (message: string) => void;
}

export default function makeWfsExport(options: Options) {
  const format = new GeoJSON<Feature>();
  const save = document.querySelector<HTMLElement>('#save')!;
  const settings = document.querySelector<HTMLElement>('#options')!;
  const list = settings.querySelector('ul')!;
  const limit = settings.querySelector<HTMLInputElement>('.limit')!;
  const simplify = settings.querySelector<HTMLInputElement>('.filter')!;
  const tolerance = settings.querySelector<HTMLInputElement>('.geom')!;
  const onlySelected = save.querySelector<HTMLInputElement>('.select')!;
  const clip = save.querySelector<HTMLInputElement>('.clip')!;
  const omitNull = save.querySelector<HTMLInputElement>('.null')!;
  const parser = createJstsParser();
  let rulesByDataset: Record<string, Record<string, Rule>> = {};
  try {
    rulesByDataset = JSON.parse(localStorage.getItem('dataOptions') ?? '{}') || {};
  } catch {
    // Restore the default attribute list when saved settings are invalid.
  }

  function showOptions() {
    const rules = rulesByDataset[options.dataset()] ?? {};
    const keys = new Set(options.features().flatMap(feature => (
      feature.getKeys().filter(key => key !== feature.getGeometryName())
    )));
    list.replaceChildren();
    settings.classList.remove('hidden');
    if (!keys.size) {
      const row = document.createElement('li');
      row.textContent = 'Aucun attribut à afficher.';
      list.append(row);
    }
    for (const key of keys) {
      const row = document.createElement('li');
      const label = document.createElement('label');
      const checked = document.createElement('input');
      const name = document.createElement('input');
      checked.type = 'checkbox';
      checked.checked = rules[key]?.checked ?? true;
      name.value = rules[key]?.name ?? key;
      label.append(checked, key);
      row.dataset.field = key;
      row.append(label, name);
      list.append(row);
    }
  }

  limit.onchange = () => list.classList.toggle('disabled', !limit.checked);
  settings.querySelectorAll<HTMLButtonElement>('.valid').forEach(button => {
    button.onclick = () => {
      const rules = Object.fromEntries(Array.from(list.querySelectorAll('li[data-field]'), row => {
        const [checked, name] = Array.from(row.querySelectorAll('input'));
        return [(row as HTMLElement).dataset.field!, { checked: checked.checked, name: name.value }];
      }));
      rulesByDataset[options.dataset()] = rules;
      try {
        localStorage.setItem('dataOptions', JSON.stringify(rulesByDataset));
      } catch {
        // A storage restriction still allows using the current settings.
      }
      settings.classList.add('hidden');
    };
  });

  save.querySelector('form')!.onsubmit = event => {
    event.preventDefault();
    save.classList.add('hidden');
    const chosen = onlySelected.checked && !onlySelected.disabled ? options.selection() : options.features();
    const boundaries = clip.checked && !clip.disabled
      ? options.boundaries().flatMap(feature => feature.getGeometry() ?? []) : [];
    const ext = save.querySelector('select')!.value;
    const rules = limit.checked ? rulesByDataset[options.dataset()] : undefined;
    try {
      const shapes = boundaries.map(shape => parser!.read(shape));
      const exported = chosen.flatMap(feature => {
        const geometry = feature.getGeometry();
        if (!geometry || (shapes.length && !shapes.some(shape => shape.intersects(parser!.read(geometry))))) return [];
        const copy = feature.clone();
        copy.setId(feature.getId());
        const properties = feature.getProperties();
        for (const [key, value] of Object.entries(properties)) {
          if (key === feature.getGeometryName()) continue;
          if (omitNull.checked && value == null) copy.unset(key);
          else if (rules) {
            copy.unset(key);
            const rule = rules[key];
            if (rule?.checked && rule.name && rule.name !== copy.getGeometryName()) copy.set(rule.name, value);
          }
        }
        if (simplify.checked) copy.setGeometry(geometry.simplify(Math.max(0, tolerance.valueAsNumber || 0)));
        return [copy];
      });
      if (!exported.length) {
        options.message('Aucun objet à enregistrer.');
        return;
      }
      const writer = ext === 'kml' ? new KML({ writeStyles: true }) : ext === 'esrijson' ? new EsriJSON() : format;
      const text = writer.writeFeatures(exported, { dataProjection: 'EPSG:4326', featureProjection: 'EPSG:3857' });
      downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), `map.${ext}`);
    } catch (error) {
      options.message(String(error));
    }
  };

  function showSave() {
    document.querySelectorAll('.dialog').forEach(element => element.classList.add('hidden'));
    onlySelected.disabled = !options.selection().length;
    clip.disabled = !parser || !options.boundaries().length;
    save.querySelector<HTMLButtonElement>('button.commune')!.hidden = !options.boundaries().length;
    save.classList.remove('hidden');
  }

  function saveCommune() {
    save.classList.add('hidden');
    const features = options.boundaries().map(feature => feature.clone());
    if (!features.length) return;
    if (features.length === 1 && parser) {
      const geometry = features[0].getGeometry();
      if (geometry) {
        const outer = fromExtent(buffer(geometry.getExtent(), 1000));
        const cut = parser.read(outer).difference(parser.read(geometry));
        if (!cut.isEmpty()) {
          const mask = features[0].clone();
          mask.setGeometry(parser.write(cut));
          features.push(mask);
        }
      }
    }
    const data = format.writeFeatures(features, { dataProjection: 'EPSG:4326', featureProjection: 'EPSG:3857' });
    downloadBlob(new Blob([data], { type: 'application/geo+json' }), 'commune.geojson');
  }
  return { showOptions, showSave, saveCommune };
}

export async function fetchCommune(code: string) {
  const url = new URL('https://geo.api.gouv.fr/communes');
  url.search = new URLSearchParams({
    code, fields: 'nom,code,contour', format: 'geojson', geometry: 'contour',
  }).toString();
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Commune: HTTP ${response.status}`);
  const features = new GeoJSON<Feature<Geometry>>().readFeatures(await response.json(), {
    featureProjection: 'EPSG:3857',
  });
  if (!features.length) throw new Error('Commune introuvable.');
  return features;
}
