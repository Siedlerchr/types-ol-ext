import type Feature from 'ol/Feature';
import type { FeatureLike } from 'ol/Feature';
import Map from 'ol/Map';
import View from 'ol/View';
import Point from 'ol/geom/Point';
import VectorLayer from 'ol/layer/Vector';
import Cluster from 'ol/source/Cluster';
import VectorSource from 'ol/source/Vector';
import Circle from 'ol/style/Circle';
import Fill from 'ol/style/Fill';
import Style from 'ol/style/Style';
import Text from 'ol/style/Text';
import Permalink from 'ol-ext/control/Permalink';
import Timeline from 'ol-ext/control/Timeline';
import DropFile from 'ol-ext/interaction/DropFile';
import Geoportail from 'ol-ext/layer/Geoportail';

const styles = new globalThis.Map<number, Style>();
function clusterStyle(cluster: FeatureLike) {
  const members: Feature[] = cluster.get('features');
  const size = members.length;
  const cached = styles.get(size);
  if (cached) return cached;

  const color = size > 25 ? '192,0,0' : size > 8 ? '255,128,0' : '0,128,0';
  const style = new Style({
    image: new Circle({
      radius: Math.max(8, Math.min(size * 0.5, 40)),
      fill: new Fill({ color: `rgba(${color},.7)` }),
    }),
    text: new Text({
      text: String(size),
      fill: new Fill({ color: '#fff' }),
    }),
  });
  styles.set(size, style);
  return style;
}

const points = new VectorSource();
const featureDays = new WeakMap<Feature, number>();
let visibleDay = -Infinity;
const clusters = new Cluster({
  distance: 20,
  source: points,
  geometryFunction(feature) {
    const geometry = feature.getGeometry();
    return geometry instanceof Point && (featureDays.get(feature) ?? Infinity) <= visibleDay
      ? geometry : null;
  },
});
const map = new Map({
  target: 'map',
  view: new View({ zoom: 1, center: [0, 0] }),
  layers: [
    new Geoportail({ layer: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', opacity: 0.8 }),
    new VectorLayer({ source: clusters, style: clusterStyle }),
  ],
});
map.addControl(new Permalink({ visible: false }));
const fullscreen = document.querySelector<HTMLButtonElement>('.info button');
if (fullscreen) {
  fullscreen.onclick = () => {
    document.body.classList.toggle('fullscreen');
    map.updateSize();
  };
}

const dateLabel = document.querySelector('.dateStart');
const preview = document.querySelector<HTMLImageElement>('.img');
const drop = new DropFile();
map.addInteraction(drop);

let timeline: Timeline | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
drop.on('addfeatures', ({ features }) => {
  clearTimeout(timer);
  timer = undefined;
  if (timeline) map.removeControl(timeline);
  timeline = undefined;
  points.clear();
  preview?.removeAttribute('src');
  if (dateLabel) dateLabel.textContent = '';

  const datedPoints: Feature[] = [];
  const documents = new globalThis.Map<number, string>();
  let first = Infinity;
  let last = -Infinity;
  for (const feature of features) {
    if (!(feature.getGeometry() instanceof Point)) continue;
    const value: unknown = feature.get('date');
    if (typeof value !== 'string' && typeof value !== 'number' && !(value instanceof Date)) continue;
    const date = new Date(value);
    const day = date.setHours(0, 0, 0, 0);
    if (!Number.isFinite(day)) continue;

    datedPoints.push(feature);
    featureDays.set(feature, day);
    first = Math.min(first, day);
    last = Math.max(last, day);
    const documentId: unknown = feature.get('doc');
    if (typeof documentId === 'string' || typeof documentId === 'number') {
      documents.set(day, String(documentId));
    }
  }
  if (!datedPoints.length) return;

  const start = new Date(first);
  const end = new Date(last);
  const limit = new Date(end);
  limit.setDate(limit.getDate() + 31);
  const control = new Timeline({
    className: 'ol-pointer',
    graduation: 'day',
    minDate: start,
    maxDate: limit,
  });
  timeline = control;
  visibleDay = first;
  points.addFeatures(datedPoints);
  map.addControl(control);
  const element = map.getViewport()?.querySelector('.ol-timeline');
  let currentDocument: string | undefined;
  function showDay(date: Date) {
    const day = control.roundDate(date, 'day');
    if (dateLabel) dateLabel.textContent = day.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    const timestamp = day.setHours(0, 0, 0, 0);
    const documentId = documents.get(timestamp);
    if (preview && documentId && documentId !== currentDocument) {
      preview.src = `https://espacecollaboratif.ign.fr/document/image/${encodeURIComponent(documentId)}`;
      currentDocument = documentId;
    }
    visibleDay = timestamp;
    points.changed();
  }
  control.on('scroll', ({ date }) => showDay(date));
  control.setDate(start, { anim: false });
  showDay(start);

  function advance(date: Date) {
    control.setDate(date, { anim: false });
    if (date >= end) {
      timer = undefined;
      element?.classList.remove('running');
      return;
    }
    const next = new Date(date);
    next.setDate(next.getDate() + 1);
    timer = setTimeout(() => advance(next), 100);
  }
  control.addButton({
    className: 'go',
    title: 'GO!',
    handleClick() {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
        element?.classList.remove('running');
        return;
      }
      const date = control.getDate('middle', 'day');
      element?.classList.add('running');
      advance(date >= end || date < start ? start : date);
    },
  });
});
