import Map from 'ol/Map';
import View from 'ol/View';
import Bar from 'ol-ext/control/Bar';
import LayerSwitcher from 'ol-ext/control/LayerSwitcher';
import Permalink from 'ol-ext/control/Permalink';
import Swipe from 'ol-ext/control/Swipe';
import Toggle from 'ol-ext/control/Toggle';
import Clip from 'ol-ext/interaction/Clip';
import Synchronize from 'ol-ext/interaction/Synchronize';
import Geoportail from 'ol-ext/layer/Geoportail';
import MapLibreLayer from '../.shared/maplibre-layer';

const viewOptions = { center: [166326, 5992663], zoom: 4 };
const comparison = new Geoportail('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', { visible: false });
const map = new Map({
  target: 'map',
  view: new View(viewOptions),
  layers: [new MapLibreLayer('./standard.json'), comparison],
});
const secondary = new Map({
  target: 'map2',
  view: new View(viewOptions),
  layers: [new Geoportail('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2')],
});

map.addControl(new Permalink({ visible: false }));
map.addControl(new LayerSwitcher());
map.addInteraction(new Synchronize({ maps: [secondary] }));
secondary.addInteraction(new Synchronize({ maps: [map] }));

const swipe = new Swipe({ layers: comparison });
const clip = new Clip({ radius: 200, layers: [comparison] });
const sync = new Toggle({ className: 'sync', title: 'Side by side' });
const vertical = new Toggle({ className: 'splitv', title: 'Vertical swipe' });
const horizontal = new Toggle({ className: 'splith', title: 'Horizontal swipe' });
const lens = new Toggle({ className: 'clip', title: 'Comparison lens', interaction: clip });

function updateComparison() {
  const split = vertical.getActive() || horizontal.getActive();
  if (split) {
    swipe.set('orientation', vertical.getActive() ? 'vertical' : 'horizontal');
    if (!map.getControls().getArray().includes(swipe)) {
      swipe.set('position', 0.5);
      map.addControl(swipe);
    }
  } else {
    map.removeControl(swipe);
  }
  comparison.setVisible(split || lens.getActive());
  document.body.classList.toggle('sync', sync.getActive());
  secondary.updateSize();
  map.updateSize();
}
for (const toggle of [sync, vertical, horizontal, lens]) toggle.on('change:active', updateComparison);
map.addControl(new Bar({
  target: 'menu',
  className: 'menu',
  toggleOne: true,
  controls: [sync, vertical, horizontal, lens],
}));
