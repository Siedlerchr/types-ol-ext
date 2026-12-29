import { jsPDF } from 'jspdf';
import { downloadBlob } from '../.shared/download';
import { createJstsParser, type JstsGeometry } from '../.shared/jsts';
import Feature from 'ol/Feature';
import { extentIntersection } from 'ol-ext/geom/GeomUtils';
import { createChart, type ChartData } from '../.shared/chart';
import Map from 'ol/Map';
import View from 'ol/View';
import Geoportail from 'ol-ext/layer/Geoportail';
import CanvasFilter from 'ol-ext/filter/CanvasFilter';
import Permalink from 'ol-ext/control/Permalink';
import CanvasScaleLine from 'ol-ext/control/CanvasScaleLine';
import SearchBAN from 'ol-ext/control/SearchBAN';
import LayerSwitcher from 'ol-ext/control/LayerSwitcher';
import Clip from 'ol-ext/interaction/Clip';
import Circle from 'ol/geom/Circle';
import * as extent from 'ol/extent';
import * as sphere from 'ol/sphere';
import element from 'ol-ext/util/element';
import TileWFS from 'ol-ext/source/TileWFS';
import VectorImage from 'ol/layer/VectorImage';
import Style from 'ol/style/Style';
import Fill from 'ol/style/Fill';
import * as color from 'ol/color';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import * as proj from 'ol/proj';
import GeoJSON from 'ol/format/GeoJSON';
import Tooltip from 'ol-ext/overlay/Tooltip';
import Hover from 'ol-ext/interaction/Hover';
import PrintDialog from 'ol-ext/control/PrintDialog';
import 'ol-ext/filter/Base';
import 'ol-ext/style/FontAwesomeDef';

declare const $: JQueryStatic;

// The map
var map = new Map({
  target: 'map',
  view: new View({
    zoom: 14,
    center: [696785, 5896331],
  }),
  layers: [
    new Geoportail({
      layer: 'ORTHOIMAGERY.ORTHOPHOTOS',
      visible: false,
    }),
    new Geoportail({
      layer: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2',
      visible: true,
    }),
  ],
});
// var filter = new ol.filter.Colorize('grayscale');
var filter = new CanvasFilter({ grayscale: 100 });
map.getLayers().item(0).addFilter(filter);
map.getLayers().item(1).addFilter(filter);
var plink = new Permalink({ visible: false });
map.addControl(plink);
map.addControl(new CanvasScaleLine());
map.addControl(
  new SearchBAN({
    zoomOnSelect: 15,
  }),
);
var switcher = new LayerSwitcher();
map.addControl(switcher);

// Clip interaction
var clip = new Clip({
  radius: 200,
});
clip.setActive(false);

var jstsParser = createJstsParser();
var circle = new Circle([0, 0], 0);

// Calculate new statistics
function calculate(b?: boolean) {
  var com = commune.getSource()!.getFeatures()[0];
  config.options.title.text = 'Physionomie';

  if (mode === 'com') {
    if (b !== true) {
      if (b === false) drawChart({});
      return;
    }
    if (com) {
      console.log(com.getProperties());
      config.options.title.text = ['Physionomie', com.get('nom')];
    }
  }

  if ((map.getView().getZoom() ?? 0) <= carhab.getMinZoom()) {
    $('body').addClass('nodata');
    return;
  } else {
    $('body').removeClass('nodata');
  }
  var t = performance.now();
  console.log('calculating...');
  var ext: extent.Extent;
  let gcom: JstsGeometry | undefined;
  switch (mode) {
    case 'clip': {
      circle.setRadius(clip.getRadius() * (map.getView().getResolution() ?? 0));
      // carhab.changed();
      ext = extent.buffer(
        circle.getCenter().concat(circle.getCenter()),
        circle.getRadius(),
      );
      break;
    }
    case 'com': {
      const geometry = com?.getGeometry();
      if (geometry) {
        ext = geometry.getExtent();
        gcom = jstsParser?.read(geometry);
      } else {
        ext = extent.createEmpty();
        gcom = undefined;
      }
      break;
    }
    default: {
      ext = map.getView().calculateExtent(map.getSize());
      break;
    }
  }
  var features = carhab.getSource()!.getFeaturesInExtent(ext);
  var codes: Record<string, number> = {},
    error = 0;
  features.forEach(function (f) {
    const geometry = f.getGeometry();
    if (!geometry) return;
    var c = f.get('physio');
    if (!codes[c]) codes[c] = 0;
    if (mode === 'map' && extent.containsExtent(ext, geometry.getExtent())) {
      codes[c] += Math.round(
        sphere.getArea(geometry, {
          projection: map.getView().getProjection(),
        }),
      );
    } else {
      // Using fast extent intersection
      var geom;
      switch (mode) {
        case 'clip': {
          geom = circle.intersection(geometry, 10);
          break;
        }
        case 'com': {
          if (gcom && jstsParser) {
            var inter;
            try {
              inter = gcom.intersection(jstsParser.read(geometry));
              if (!inter.isEmpty()) {
                geom = jstsParser.write(inter);
              }
            } catch (e) {
              error++;
            }
          }
          break;
        }
        default: {
          geom = extentIntersection(ext, geometry);
          break;
        }
      }
      if (geom) {
        codes[c] += Math.round(
          sphere.getArea(geom, {
            projection: map.getView().getProjection(),
          }),
        );
      }
    }
  });
  drawChart(codes);
  if (error) console.log('ERROR:', error);
  console.log(((performance.now() - t) / 1000).toFixed(2) + 's');
  //  if (tout) clearTimeout(tout);
}

// get source source
function getSource(type: string) {
  // Loading bar
  var progressbar = document.getElementById('progressbar')!;
  var progress = function (e: { loading: number; loaded: number }) {
    if (e.loading === e.loaded) {
      element.setStyle(progressbar, { width: 0 });
      $('#loading').hide();
      calculate(true);
    } else {
      element.setStyle(progressbar, {
        width: ((e.loaded / e.loading) * 100).toFixed(1) + '%',
      });
      $('#loading').show();
      $('#loading span').text(e.loaded + '/' + e.loading);
    }
  };
  var source = new TileWFS({
    url: 'https://wxs.ign.fr/qvo9gdluu6vvf98hplg8iz5n/geoportail/wfs',
    // url: 'https://data.geopf.fr/wfs/ows',
    typeName: type,
    tileZoom: 14,
    featureLimit: 20000,
  });
  source.on('tileloadstart', progress);
  source.on('tileloadend', progress);
  source.on('tileloaderror', progress);
  return source;
}

// Layer
var styleCache: Record<string, Style> = {};
var carhab = new VectorImage({
  properties: { title: 'Carhab' },
  className: 'blend',
  source: getSource('CARTOGRAPHIE.PHYSIONOMIES:fond_physio_v2_025'),
  style: function (f) {
    var physio = f.get('physio');
    var style = styleCache[physio];
    if (!style) {
      if (!carhabStyle[physio]) console.log('INCONNU: ', physio);
      style = styleCache[physio] = new Style({
        fill: new Fill({
          color: carhabStyle[physio],
        }),
      });
    }
    return style;
  },
  opacity: 1,
  minZoom: 13, // prevent load on small zoom
});
map.addLayer(carhab);
$('#loading').hide();
carhab.once('change', function () {
  calculate();
});

// Set clip interaction
// clip.addLayer(carhab);
clip.addLayer(map.getLayers().item(0));
clip.addLayer(map.getLayers().item(1));
map.addInteraction(clip);
circle.setRadius(200);

// Display chart on move end
map.on('moveend', () => calculate());

var tout: string | number | NodeJS.Timeout | undefined;
map.on('pointermove', function (e) {
  if (clip.getActive()) {
    circle.setCenter(e.coordinate);
    // carhab.changed();
    if (tout) clearTimeout(tout);
    tout = setTimeout(function () {
      calculate();
    }, 100);
  }
});

/* draw chart */
var stat = document.querySelector<HTMLCanvasElement>('#stat')!;
var config = {
  type: 'pie',
  data: {
    datasets: [{ data: [], backgroundColor: [], sum: 1 }],
    // These labels appear in the legend and in the tooltips when hovering different arcs
    labels: [],
  } as ChartData,
  options: {
    title: { display: true, text: 'Habitats' as string | string[] },
    legend: { display: false },
    responsive: true,
    maintainAspectRatio: false,
    // cutoutPercentage: 80,
    tooltips: {
      callbacks: {
        label: function (tooltipItem: { index: number }, data: ChartData) {
          return (
            data['labels'][tooltipItem['index']] +
            ': ' +
            Math.round(
              (data['datasets'][0]['data'][tooltipItem['index']] /
                data.datasets[0].sum) *
                1000,
            ) /
              10 +
            '%'
          );
        },
      },
    },
  },
};
var chart: { update: () => void } | undefined;
var carhabStyle: Record<string, number[]> = {
  'Feuillus en ilot': [0, 140, 77],
  'Chenes decidus': [0, 77, 46],
  'Chenes sempervirents': [102, 128, 64],
  Hetres: [0, 255, 128],
  Chataignier: [64, 255, 38],
  Robinier: [145, 86, 51],
  'Autre feuillu pur': [175, 202, 89],
  'Melange de feuillus': [0, 217, 47],
  'Coniferes en ilot': [128, 128, 255],
  'Pin maritime pur': [191, 38, 255],
  'Pin sylvestre': [153, 38, 255],
  'Pin laricio ou noir': [77, 51, 255],
  "Pin d'Alep pur": [255, 26, 255],
  'Pin à crochets ou pin cembro': [115, 77, 230],
  'Autre pin': [166, 102, 255],
  'Melange de pins purs': [217, 153, 255],
  'Sapin ou epicea': [26, 230, 230],
  Meleze: [77, 128, 255],
  Douglas: [51, 153, 255],
  'Autres coniferes autre que pin': [89, 255, 255],
  'Melange autres coniferes': [1, 146, 159],
  'Melange de coniferes': [64, 77, 255],
  'Melange de feuillus prep et coniferes': [255, 102, 51],
  'Melange de coniferes prep et feuillu': [255, 64, 51],
  Peupleraie: [255, 255, 0],
  'Mineral non vegetalise': [191, 191, 191],
  'Mineral vegetalise': [178, 178, 178],
  Pelouse: [214, 227, 188],
  'Herbace haut': [75, 172, 198],
  Prairie: [170, 255, 0],
  'Prairie fauchee': [155, 187, 89],
  'Prairie paturee': [0, 176, 80],
  'Arbustif frutice fourre dense': [229, 184, 183],
  'Arbustif frutice fourre mixte': [214, 138, 188],
  'Forestier pionnier': [102, 153, 0],
  'Foret mature': [0, 102, 0],
  Plantation: [148, 138, 84],
  Aquatique: [84, 141, 212],
  'Pre-bois': [168, 112, 0],
  'Cultures permanentes indeterminees': [255, 230, 191],
  Vergers: [255, 0, 255],
  Vignes: [95, 73, 122],
  'Cultures annuelles': [255, 255, 153],
  'Prairie temporaire': [152, 230, 0],
};
for (var i in carhabStyle) {
  config.data.datasets[0].data.push(0);
  config.data.datasets[0].backgroundColor.push(color.asString(carhabStyle[i]));
  config.data.labels.push(i);
}
config.data.datasets[0].sum = 1;
function drawChart(codes: Record<string, number>) {
  stat.className = 'visible';
  var data = [];
  var sum = 0;
  for (var i in carhabStyle) {
    data.push(codes[i] || 0);
    sum += codes[i] || 0;
  }
  config.data.datasets[0].data = data;
  config.data.datasets[0].sum = sum || 1;
  if (chart) {
    chart.update();
  } else {
    var ctx = stat.getContext('2d');
    if (ctx) chart = createChart(ctx, config);
  }
}

var commune = new VectorLayer({
  properties: { title: 'Commune' },
  source: new VectorSource(),
});
map.addLayer(commune);
map.on('click', function (e) {
  if (mode !== 'com') {
    if (mode === 'clip') {
      circle.setCenter(e.coordinate);
      calculate();
    }
    return;
  }
  var coord = proj.transform(
    e.coordinate,
    map.getView().getProjection(),
    'EPSG:4326',
  );
  commune.getSource()!.clear();
  $('.fa-spinner').show();
  $.ajax({
    url:
      'https://geo.api.gouv.fr/communes?lat=' +
      coord[1] +
      '&lon=' +
      coord[0] +
      '&fields=&format=geojson&geometry=contour',
    success: function (resp) {
      var format = new GeoJSON<Feature>();
      var features = format.readFeatures(resp, {
        featureProjection: map.getView().getProjection(),
        dataProjection: 'EPSG:4326',
      });
      commune.getSource()!.addFeatures(features);
      $('.fa-spinner').hide();
      $('#loading').show();
      setTimeout(function () {
        calculate(true);
        $('#loading').hide();
      }, 200);
    },
  });
});

var mode = 'map';
function setMode(k: string) {
  mode = k;
  switch (mode) {
    case 'clip': {
      clip.setActive(true);
      break;
    }
    default: {
      clip.setActive(false);
      break;
    }
  }
  commune.getSource()!.clear();
  calculate(false);
}

var tip = new Tooltip({ offsetBox: 5 });
map.addOverlay(tip);
var hover = new Hover({ layers: [carhab], cursor: 'pointer' });
map.addInteraction(hover);
hover.on('enter', function (e) {
  if (e.feature && !pDialog.isOpen()) {
    if (!carhabStyle[e.feature.get('physio')]) {
      console.log('Code inconnu: "' + e.feature.get('physio') + '"');
    }
    tip.setInfo(e.feature.get('physio'));
  } else {
    tip.setInfo();
  }
});
hover.on('leave', () => tip.setInfo(''));

var pDialog = new PrintDialog({ lang: 'fr', saveAs: downloadBlob, jsPDF });
pDialog.setSize('A4');
map.addControl(pDialog);

/*
var select = new ol.interaction.Select({
  style: new ol.style.Style({
    image: new ol.style.Circle({
      radius: 2,
      fill: new ol.style.Fill({color: 'red'})
    }),
    geometry: function (feature) {
      // return the coordinates of the first ring of the polygon
      var coordinates = feature.getGeometry().getCoordinates()[0][0];
      return new ol.geom.MultiPoint(coordinates);
    }
  })
})
map.addInteraction(select)
*/

Object.assign(window, { clip, calculate, setMode });
