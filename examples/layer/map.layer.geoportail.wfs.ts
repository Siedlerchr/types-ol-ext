import Map from 'ol/Map';
import View from 'ol/View';
import ScaleLine from 'ol/control/ScaleLine';
import { click } from 'ol/events/condition';
import Select from 'ol/interaction/Select';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';
import LayerSwitcher from 'ol-ext/control/LayerSwitcher';
import Permalink from 'ol-ext/control/Permalink';
import SearchBAN from 'ol-ext/control/SearchBAN';
import AttributeSelect from 'ol-ext/control/Select';
import Geoportail from 'ol-ext/layer/Geoportail';
import Render3D from 'ol-ext/layer/Render3D';
import PopupFeature from 'ol-ext/overlay/PopupFeature';
import TileWFS from 'ol-ext/source/TileWFS';
import geoportailStyle from 'ol-ext/style/geoportailStyle';
import 'ol-ext/style/FontAwesomeDef';
import makeWfsExport, { fetchCommune } from '../.shared/wfs-export';

const dataset = document.querySelector<HTMLSelectElement>('#typename')!;
const zoomLabel = document.getElementById('curZoom')!;
const zoomHint = document.getElementById('zoomTo')!;
const loading = document.getElementById('loading')!;
const progress = document.getElementById('progressbar')!;
const messageLabel = document.createElement('span');
messageLabel.setAttribute('role', 'status');
zoomHint.after(messageLabel);
const message = (text: string) => { messageLabel.textContent = text; };

const vector = new VectorLayer({ declutter: true, properties: { title: 'WFS-IGN' } });
const commune = new VectorSource();
const communeLayer = new VectorLayer({
  source: commune,
  properties: { title: 'Communes' },
  style: new Style({ stroke: new Stroke({ color: [255, 0, 255, 0.7], width: 5, lineDash: [0, 15, 15, 15] }) }),
});
const map = new Map({
  target: 'map',
  view: new View({ zoom: 15, center: [261204.43, 6250258.19] }),
  layers: [
    new Geoportail({ layer: 'ORTHOIMAGERY.ORTHOPHOTOS' }),
    new Geoportail({ layer: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', visible: false }),
    vector, communeLayer,
  ],
});
const renderer = new Render3D({
  height: feature => Number(feature.get('hauteur')) / 2.5,
  active: false,
  maxResolution: 1.5,
  defaultHeight: 3.5,
});
vector.setRender3D(renderer);
const permalink = new Permalink({ visible: false });
const switcher = new LayerSwitcher();
const attributeSelect = new AttributeSelect();
for (const control of [switcher, permalink, new ScaleLine(), new SearchBAN({ zoomOnSelect: 15 }), attributeSelect]) {
  map.addControl(control);
}
switcher.on('drawlist', ({ layer, li }) => {
  if (layer !== vector || !dataset.value.endsWith(':batiment')) return;
  const button = document.createElement('button');
  button.className = 'r3d';
  button.title = '2.5D';
  button.onclick = () => renderer.setActive(!renderer.getActive());
  li.querySelector('.ol-layerswitcher-buttons')?.append(button);
});

const selected = new Select({ multi: true, layers: [vector], condition: click, hitTolerance: 3 });
map.addInteraction(selected);
attributeSelect.on('select', ({ features }) => {
  selected.getFeatures().clear();
  selected.getFeatures().extend(features);
});
const popup = new PopupFeature({
  popupClass: 'default anim',
  closeBox: true,
  select: selected,
  keepSelection: true,
  canFix: true,
  template: {
    title: () => String(vector.get('title')),
    attributes: [
      'nature', 'nom_1_droite', 'code_postal_droit', 'etat_de_l_objet', 'urbain',
      'cpx_classement_administratif', 'cpx_numero', 'usage_1', 'origine_du_batiment',
      'hauteur', 'nombre_d_etages', 'nombre_de_logements',
      'nom_com', 'code_insee', 'code_arr', 'section', 'numero', 'id', 'area_ha', 'code_06', 'code_12',
    ],
  },
});
map.addOverlay(popup);

let source: TileWFS;
let minimum = 15;
function updateZoom() {
  const zoom = map.getView().getZoom() ?? 0;
  zoomLabel.textContent = `${zoom.toFixed(1)} / ${minimum}`;
  zoomHint.hidden = zoom > minimum;
}
map.on('moveend', updateZoom);
function setWFS(value: string) {
  const type = value.split('|').at(-1) ?? '';
  if (!type) return;
  permalink.setUrlParam('layer', value);
  popup.hide();
  selected.getFeatures().clear();
  renderer.setActive(false);
  message('');
  loading.hidden = true;
  progress.style.width = '0';
  minimum = /bati|parcelle/.test(type) ? 16 : /LANDCOVER/.test(type) ? 13 : 15;
  const title = type.split(':').at(-1)!.replace(/[_.]/g, ' ');
  vector.set('title', title[0].toUpperCase() + title.slice(1));
  const next = new TileWFS({
    url: 'https://data.geopf.fr/wfs/ows',
    typeName: type,
    tileZoom: minimum,
    pagination: true,
  });
  next.on(['tileloadstart', 'tileloadend', 'tileloaderror'], event => {
    if (source !== next) return;
    const { loaded, loading: total } = event;
    loading.hidden = loaded === total;
    progress.style.width = loaded === total ? '0' : `${loaded / total * 100}%`;
    loading.querySelector('span')!.textContent = `${loaded}/${total}`;
    if (event.type === 'tileloaderror') message(' Certaines données WFS sont indisponibles.');
  });
  source = next;
  vector.setSource(source);
  vector.setMinZoom(minimum);
  vector.setStyle(geoportailStyle(type, { sens: true, section: true, opacity: 0.4 }));
  attributeSelect.setSources(source);
  switcher.drawPanel();
  updateZoom();
}
const initial = permalink.getUrlParam('layer');
const option = Array.from(dataset.options).find(item => item.value === initial || item.value.split('|').at(-1) === initial);
if (option) dataset.value = option.value;
setWFS(dataset.value);

document.querySelector<HTMLFormElement>('#commune form')!.onsubmit = async event => {
  event.preventDefault();
  const code = document.querySelector<HTMLInputElement>('#commune input')!.value.trim();
  document.getElementById('commune')!.classList.add('hidden');
  if (!code) return;
  try {
    const features = await fetchCommune(code);
    commune.addFeatures(features);
    const geometry = features[0].getGeometry();
    if (geometry) map.getView().fit(geometry.getExtent(), { maxZoom: 15 });
  } catch (error) {
    message(String(error));
  }
};

const exporter = makeWfsExport({
  dataset: () => dataset.value,
  features: () => source.getFeatures(),
  selection: () => selected.getFeatures().getArray(),
  boundaries: () => commune.getFeatures(),
  message,
});
function reset() {
  selected.getFeatures().clear();
  commune.clear();
  source.refresh();
  message('');
}
const resetButton = document.querySelector<HTMLButtonElement>('.options button')!;
resetButton.onclick = reset;
Object.assign(window, {
  setWFS, save: exporter.showSave, showOptions: exporter.showOptions, saveCommune: exporter.saveCommune,
});
