import Feature from 'ol/Feature';
import Map from 'ol/Map';
import View from 'ol/View';
import type { Coordinate } from 'ol/coordinate';
import type BaseLayer from 'ol/layer/Base';
import ImageLayer from 'ol/layer/Image';
import { fromLonLat } from 'ol/proj';
import Fill from 'ol/style/Fill';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';
import Text from 'ol/style/Text';
import CanvasTitle from 'ol-ext/control/CanvasTitle';
import LayerSwitcher from 'ol-ext/control/LayerSwitcher';
import Timeline from 'ol-ext/control/Timeline';
import VideoRecorder from 'ol-ext/control/VideoRecorder';
import Geoportail from 'ol-ext/layer/Geoportail';
import GeoImage from 'ol-ext/source/GeoImage';

interface Mission {
  coord: Coordinate;
  date: string;
  img: string;
  angle: number;
  res: number;
}

declare const centerMap: Coordinate;
declare const mapZoom: number;
declare const missions: Mission[];

const map = new Map({
  target: 'map',
  view: new View({ zoom: mapZoom || 16, center: fromLonLat(centerMap) }),
  layers: [new Geoportail({ layer: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', opacity: 0.5 })],
});
map.addControl(new LayerSwitcher());

const title = new CanvasTitle();
title.setStyle(new Style({
  text: new Text({
    font: 'bold 28px Verdana, Geneva, sans-serif',
    fill: new Fill({ color: '#333' }),
    stroke: new Stroke({ width: 2, color: 'rgba(255,255,255,.5)' }),
  }),
  fill: new Fill({ color: 'rgba(255,255,255,0.2)' }),
  stroke: new Stroke({ width: 2, color: 'red' }),
}));
map.addControl(title);

interface YearLayer {
  year: number;
  caption: string;
  layer: BaseLayer;
}

const entries: YearLayer[] = missions.map(mission => {
  const year = Number(mission.date.slice(0, 4));
  return {
    year,
    caption: String(year),
    layer: new ImageLayer({
      visible: false,
      properties: { title: String(year) },
      source: new GeoImage({
        url: `../data/RLT/${encodeURIComponent(mission.img)}.jpg`,
        imageCenter: fromLonLat(mission.coord),
        imageRotate: mission.angle * Math.PI / 180,
        imageScale: mission.res,
      }),
    }),
  };
});
for (const [year, lastYear] of [[2016, 2020], [2021, 2023]]) {
  const period = `${year}-${lastYear}`;
  const name = `ORTHOIMAGERY.ORTHOPHOTOS${period}`;
  Geoportail.register(name, {
    server: 'https://data.geopf.fr/wmts',
    layer: name,
    title: period,
    format: 'image/jpeg',
    style: 'normal',
    tilematrix: 'PM',
    minZoom: 0,
    maxZoom: 18,
    bbox: [-178.18713, -21.401329, 55.85611, 51.094486],
  });
  entries.push({
    year,
    caption: period,
    layer: new Geoportail({ layer: name, title: period, visible: false }),
  });
}
const currentYear = new Date().getFullYear();
entries.push({
  year: currentYear,
  caption: String(currentYear),
  layer: new Geoportail({ layer: 'ORTHOIMAGERY.ORTHOPHOTOS', visible: false }),
});
entries.sort((a, b) => a.year - b.year);
entries.forEach(({ layer }) => map.addLayer(layer));

function dateOf(year: number) {
  return new Date(year, 0, 1);
}
const firstYear = entries[0].year;
const timeline = new Timeline({
  className: 'ol-pointer ol-zoomhover',
  features: entries.map(entry => new Feature({ date: dateOf(entry.year), name: String(entry.year) })),
  minDate: dateOf(1900),
  maxDate: dateOf(currentYear + 1),
  getHTML: feature => feature.get('name'),
});

const output = document.querySelector('.date');
let visible: YearLayer | undefined;
function showDate(date: Date) {
  const closest = entries.reduce((best, entry) => (
    Math.abs(date.getTime() - dateOf(entry.year).getTime())
      < Math.abs(date.getTime() - dateOf(best.year).getTime()) ? entry : best
  ));
  if (visible === closest) return;
  visible?.layer.setVisible(false);
  closest.layer.setVisible(true);
  visible = closest;
  if (output) output.textContent = closest.caption;
}
timeline.on('scroll', ({ date }) => showDate(date));
timeline.on('select', ({ feature }) => timeline.setDate(feature));
map.addControl(timeline);
timeline.setDate(dateOf(firstYear), { anim: false });
showDate(dateOf(firstYear));

const recorder = new VideoRecorder();
map.addControl(recorder);
const videoDialog = document.getElementById('video');
const video = videoDialog?.querySelector('video');
const close = videoDialog?.querySelector('span');
if (close) close.onclick = () => videoDialog?.classList.remove('visible');

let timer: ReturnType<typeof setTimeout> | undefined;
function stopPlayback() {
  clearTimeout(timer);
  timer = undefined;
  map.getTargetElement()?.classList.remove('recording');
  title.setTitle('');
}
function recordYear(year: number) {
  const date = dateOf(year);
  timeline.setDate(date, { anim: false });
  showDate(date);
  title.setTitle(String(year));
  timer = setTimeout(() => {
    if (year < currentYear) recordYear(year + 1);
    else recorder.stop();
  }, 200);
}
recorder.on('start', () => {
  map.getTargetElement()?.classList.add('recording');
  recordYear(firstYear);
});
recorder.on('stop', ({ videoURL }) => {
  stopPlayback();
  if (video) {
    if (video.src.startsWith('blob:')) URL.revokeObjectURL(video.src);
    video.src = videoURL;
  }
  videoDialog?.classList.add('visible');
});
recorder.on('error', ({ error }) => {
  stopPlayback();
  console.error('Could not record the historical map', error);
});
