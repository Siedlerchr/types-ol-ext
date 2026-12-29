import Feature, { type FeatureLike } from 'ol/Feature';
import Map from 'ol/Map';
import View from 'ol/View';
import type { Coordinate } from 'ol/coordinate';
import { click } from 'ol/events/condition';
import GeoJSON from 'ol/format/GeoJSON';
import LineString from 'ol/geom/LineString';
import MultiPolygon from 'ol/geom/MultiPolygon';
import Polygon from 'ol/geom/Polygon';
import Select from 'ol/interaction/Select';
import VectorImage from 'ol/layer/VectorImage';
import VectorSource from 'ol/source/Vector';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';
import Hover from 'ol-ext/interaction/Hover';
import Geoportail from 'ol-ext/layer/Geoportail';
import Popup from 'ol-ext/overlay/Popup';
import cspline from 'ol-ext/render/Cspline';
import FlowLine from 'ol-ext/style/FlowLine';

interface Flow {
  destination: Coordinate;
  count: number;
}

interface Department {
  center: Coordinate;
  flows: Flow[];
}

const departmentSource = new VectorSource({
  url: '../data/departements.geojson',
  format: new GeoJSON<Feature>(),
  attributions: [
    '&copy; <a href="https://www.insee.fr">INSEE</a>',
    '&copy; <a href="https://www.data.gouv.fr/fr/datasets/geofla-r/">IGN</a>',
  ],
});
const departments = new VectorImage({ source: departmentSource });
const flows = new VectorSource<Feature<LineString>>();
const map = new Map({
  target: 'map',
  view: new View({ zoom: 7, center: [218664, 6158372] }),
  layers: [new Geoportail({ layer: 'ORTHOIMAGERY.ORTHOPHOTOS' }), departments],
});

const color = document.querySelector<HTMLSelectElement>('.color');
const color2 = document.querySelector<HTMLSelectElement>('.color2');
const offset = document.querySelector<HTMLInputElement>('.offset');
const curve = document.querySelector<HTMLSelectElement>('#curve');

function flowGeometry(feature: FeatureLike) {
  const geometry = feature.getGeometry();
  if (!(geometry instanceof LineString)) return undefined;
  const [start, end] = geometry.getCoordinates();
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  let midpoint: Coordinate;
  switch (curve?.value) {
    case 'curve': {
      const resolution = map.getView().getResolution() ?? 1;
      midpoint = [
        start[0] + 0.8 * dx,
        end[1] + (dy < -30 * resolution ? -0.75 * dy : 40 * resolution),
      ];
      break;
    }
    case 'circle': {
      const direction = dy < 0 ? -1 : 1;
      midpoint = [
        (start[0] + end[0]) / 2 + direction * dy / 3,
        (start[1] + end[1]) / 2 - direction * dx / 3,
      ];
      break;
    }
    default:
      return geometry;
  }
  return new LineString(cspline([start, midpoint, end], { resolution: 500, tension: 0.75 }));
}

const hitStyle = new Style({
  geometry: flowGeometry,
  stroke: new Stroke({ color: [255, 255, 255, 0.1], width: 2.5 }),
});
const vector = new VectorImage({
  source: flows,
  style(feature) {
    const geometry = feature.getGeometry();
    if (!(geometry instanceof LineString)) return undefined;
    return [
      hitStyle,
      new FlowLine({
        color: color?.value,
        color2: color2?.value,
        width: 2,
        width2: Number(feature.get('width')),
        offset0: offset?.valueAsNumber || 0,
        arrow: 1,
        geometry: flowGeometry,
        zIndex: -geometry.getLastCoordinate()[1],
      }),
    ];
  },
});
map.addLayer(vector);
for (const control of [color, color2, offset, curve]) {
  if (control) control.onchange = () => vector.changed();
}

const popup = new Popup({ className: 'tooltips' });
map.addOverlay(popup);
const hover = new Hover({ cursor: 'pointer', layers: [vector], hitTolerance: 2 });
map.addInteraction(hover);
hover.on('hover', ({ coordinate, feature }) => popup.show(coordinate, String(feature.get('flux'))));
hover.on('leave', () => popup.hide());

const records = new globalThis.Map<string, Department>();
const select = new Select({ condition: click, layers: [departments] });
map.addInteraction(select);

function showFlows(feature: Feature | undefined) {
  const department = records.get(String(feature?.get('id')));
  flows.clear();
  if (!department) return;
  flows.addFeatures(department.flows.map(({ destination, count }) => {
    const line = new Feature(new LineString([department.center, destination]));
    line.setProperties({
      width: Math.max(2, Math.min(30, count / 300)),
      flux: count.toLocaleString(),
    });
    return line;
  }));
}
select.on('select', () => showFlows(select.getFeatures().item(0)));

function getPolygon(geometry: Polygon | MultiPolygon) {
  if (geometry instanceof Polygon) return geometry;
  return geometry.getPolygons().reduce<Polygon | undefined>((largest, polygon) => (
    !largest || polygon.getArea() > largest.getArea() ? polygon : largest
  ), undefined);
}

departmentSource.once('featuresloadend', async ({ features = [] }) => {
  for (const feature of features) {
    const geometry = feature.getGeometry();
    if (!(geometry instanceof Polygon || geometry instanceof MultiPolygon)) continue;
    const polygon = getPolygon(geometry);
    if (!polygon) continue;
    records.set(String(feature.get('id')), {
      center: polygon.getInteriorPoint().getFirstCoordinate().slice(0, 2),
      flows: [],
    });
  }

  try {
    const response = await fetch('../data/mobilite-2017.csv');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = (await response.text()).split(/\r?\n/).slice(1);
    for (const row of rows) {
      const [from, to, value] = row.split(',');
      const origin = records.get(from);
      const destination = records.get(to);
      const count = Number(value);
      if (origin && destination && from !== to && Number.isFinite(count) && count > 300) {
        origin.flows.push({ destination: destination.center, count });
      }
    }
    const selected = select.getFeatures().item(0);
    if (selected) {
      showFlows(selected);
    } else {
      const initial = features.find(feature => String(feature.get('id')) === '41');
      if (initial) select.selectFeature(initial);
    }
  } catch (error) {
    console.error('Could not load département flows', error);
  }
});
