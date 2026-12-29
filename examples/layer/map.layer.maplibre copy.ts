import Map from 'ol/Map';
import View from 'ol/View';
import Permalink from 'ol-ext/control/Permalink';
import Swipe from 'ol-ext/control/Swipe';
import Geoportail from 'ol-ext/layer/Geoportail';
import MapLibreLayer from '../.shared/maplibre-layer';

const comparison = new Geoportail('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2');
const map = new Map({
  target: 'map',
  view: new View({ center: [166326, 5992663], zoom: 4 }),
  layers: [new MapLibreLayer('./standard.json'), comparison],
});
map.addControl(new Swipe({ layers: comparison }));
map.addControl(new Permalink({ visible: false }));
