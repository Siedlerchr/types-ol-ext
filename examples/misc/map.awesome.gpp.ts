import Map from 'ol/Map';
import View from 'ol/View';
import { intersects } from 'ol/extent';
import WMTSCapabilitiesFormat from 'ol/format/WMTSCapabilities';
import WMTS, { optionsFromCapabilities } from 'ol/source/WMTS';
import SearchBAN from 'ol-ext/control/SearchBAN';
import WMTSCapabilities from 'ol-ext/control/WMTSCapabilities';
import Geoportail from 'ol-ext/layer/Geoportail';
import 'ol-ext/style/FontAwesomeDef';

const service = 'https://data.geopf.fr/wmts';
const info = document.getElementById('info');
info?.addEventListener('click', () => { info.style.display = 'none'; });
info?.querySelector('div')?.addEventListener('click', event => event.stopPropagation());
const dismiss = info?.querySelector('button');
if (dismiss && info) dismiss.onclick = () => { info.style.display = 'none'; };

const baseLayer = new Geoportail({ layer: 'ORTHOIMAGERY.ORTHOPHOTOS' });
const map = new Map({
  target: 'map',
  view: new View({ zoom: 8.42, center: [266978, 5885807] }),
  layers: [baseLayer],
});
map.addControl(new WMTSCapabilities({ services: { Géoplateforme: service } }));
map.addControl(new SearchBAN({ zoomOnSelect: 10.42 }));

const layerNames = [
  'LANDCOVER.CLC18',
  'LANDCOVER.HR.IMD.CLC15',
  'LANDCOVER.HR.TCD.CLC12',
  'GEOGRAPHICALGRIDSYSTEMS.1900TYPEMAPS',
  'GEOGRAPHICALGRIDSYSTEMS.ETATMAJOR10',
  'GEOGRAPHICALGRIDSYSTEMS.ETATMAJOR40',
  'GEOGRAPHICALGRIDSYSTEMS.MAPS.BDUNI.J1',
  'GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN50.1950',
  'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2',
  'GEOGRAPHICALGRIDSYSTEMS.TERRIER_V1',
  'GEOGRAPHICALGRIDSYSTEMS.TERRIER_V2',
  'INSEE.FILOSOFI.ENFANTS.0.17.ANS.SECRET',
  'INSEE.FILOSOFI.LOGEMENTS.SURFACE.MOYENNE.SECRET',
  'INSEE.FILOSOFI.NIVEAU.DE.VIE.SECRET',
  'INSEE.FILOSOFI.PART.LOGEMENTS.APRES.1990.SECRET',
  'INSEE.FILOSOFI.PART.LOGEMENTS.AVANT.1945.SECRET',
  'INSEE.FILOSOFI.PART.LOGEMENTS.COLLECTIFS.SECRET',
  'INSEE.FILOSOFI.PART.LOGEMENTS.CONSTRUITS.1945.1970.SECRET',
  'INSEE.FILOSOFI.PART.LOGEMENTS.CONSTRUITS.1970.1990.SECRET',
  'INSEE.FILOSOFI.PART.LOGEMENTS.SOCIAUX.SECRET',
  'INSEE.FILOSOFI.PART.MENAGES.1.PERSONNE.SECRET',
  'INSEE.FILOSOFI.PART.MENAGES.5.PERSONNES.OUPLUS.SECRET',
  'INSEE.FILOSOFI.PART.MENAGES.MAISON.SECRET',
  'INSEE.FILOSOFI.PART.MENAGES.PAUVRES.SECRET',
  'INSEE.FILOSOFI.PART.MENAGES.PROPRIETAIRES.SECRET',
  'INSEE.FILOSOFI.PART.PLUS.65.ANS.SECRET',
  'INSEE.FILOSOFI.POPULATION',
  'Aire-Parcellaire',
  'CADASTRALPARCELS.HEATMAP',
  'CADASTRALPARCELS.HISTO.2008-2013.PARCELS',
  'CADASTRALPARCELS.PARCELLAIRE_EXPRESS',
  'CADASTRALPARCELS.PARCELS',
  'FORETS.PUBLIQUES',
  'GEOGRAPHICALGRIDSYSTEM.DFCI',
  'LANDCOVER.FORESTAREAS',
  'LANDCOVER.FORESTINVENTORY.V1',
  'LANDCOVER.FORESTINVENTORY.V2',
  'LANDCOVER.SYLVOECOREGIONS',
  'LANDCOVER.SYLVOECOREGIONS.ALLUVIUM',
  'PROTECTEDAREAS.APB',
  'PROTECTEDAREAS.APG',
  'GEOGRAPHICALGRIDSYSTEMS.SLOPES.PAC',
  'HYDROGRAPHY.BCAE.2021',
  'LANDUSE.AGRICULTURE2019',
  'SECUROUTE.TE.1TE',
  'SECUROUTE.TE.TE72',
  'TRANSPORTS.DRONES.RESTRICTIONS',
];

async function addRandomLayers() {
  const response = await fetch(`${service}?SERVICE=WMTS&REQUEST=GetCapabilities&VERSION=1.0.0`);
  if (!response.ok) throw new Error(`WMTS capabilities returned HTTP ${response.status}`);
  const capabilities = new WMTSCapabilitiesFormat().read(await response.text());
  const sources = layerNames.flatMap(layer => {
    const options = optionsFromCapabilities(capabilities, { layer, projection: 'EPSG:3857' });
    if (!options) return [];
    const source = new WMTS(options);
    if (!/^PM(?:_\d+_\d+)?$/.test(source.getMatrixSet())) return [];
    return [source];
  });
  const base = baseLayer.getSource();
  const baseGrid = base?.getTileGrid();
  if (!sources.length || !base || !baseGrid) return;

  for (let i = 0; i < 2; i++) {
    const overlay = new Geoportail({ layer: 'ORTHOIMAGERY.ORTHOPHOTOS' });
    overlay.getSource()?.setTileUrlFunction((tile, pixelRatio, projection) => {
      if (!tile) return undefined;
      const extent = baseGrid.getTileCoordExtent(tile);
      const center = [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2];
      const resolution = baseGrid.getResolution(tile[0]);
      const start = Math.floor(Math.random() * sources.length);
      for (let index = 0; index < sources.length; index++) {
        const source = sources[(start + index) % sources.length];
        const grid = source.getTileGrid();
        if (!grid) continue;
        const bounds = grid.getExtent();
        if (bounds && !intersects(extent, bounds)) continue;
        const coordinate = grid.getTileCoordForCoordAndResolution(center, resolution);
        if (Math.abs(grid.getResolution(coordinate[0]) / resolution - 1) > 0.00001) continue;
        const configuredRange = grid.getFullTileRange(coordinate[0]);
        if (configuredRange && !configuredRange.contains(coordinate)) continue;
        const url = source.getTileUrlFunction()(coordinate, pixelRatio, projection);
        if (url) return url;
      }
      return undefined;
    });
    map.addLayer(overlay);
  }
}
void addRandomLayers().catch(error => console.error('Could not load the Géoplateforme catalogue', error));
