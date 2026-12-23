import { extentIntersection } from 'ol-ext/geom/GeomUtils';
import { createChart, type ChartData } from '../.shared/chart';
import Map from 'ol/Map';
import View from 'ol/View';
import Geoportail from 'ol-ext/layer/Geoportail';
import Colorize from 'ol-ext/filter/Colorize';
import Permalink from 'ol-ext/control/Permalink';
import ScaleLine from 'ol/control/ScaleLine';
import SearchBAN from 'ol-ext/control/SearchBAN';
import LayerSwitcher from 'ol-ext/control/LayerSwitcher';
import Style from 'ol/style/Style';
import Fill from 'ol/style/Fill';
import Clip from 'ol-ext/interaction/Clip';
import Circle from 'ol/geom/Circle';
import * as Olextent from 'ol/extent';
import * as sphere from 'ol/sphere';
import Tooltip from 'ol-ext/overlay/Tooltip';
import Hover from 'ol-ext/interaction/Hover';
import element from 'ol-ext/util/element';
import TileWFS from 'ol-ext/source/TileWFS';
import VectorLayer from 'ol/layer/Vector';
import * as color from 'ol/color';
import 'ol-ext/filter/Base';
import 'ol-ext/style/FontAwesomeDef';

declare const $: JQueryStatic;

// The map
var map = new Map({
  target: 'map',
  view: new View({
    zoom: 13,
    center: [482126, 6044162],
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
map.getLayers().item(0).addFilter(new Colorize('grayscale'));
map.getLayers().item(1).addFilter(new Colorize('grayscale'));
var plink = new Permalink({ visible: false });
map.addControl(plink);
map.addControl(new ScaleLine());
map.addControl(
  new SearchBAN({
    zoomOnSelect: 15,
  }),
);
var switcher = new LayerSwitcher();
map.addControl(switcher);

var usage: Record<string, { name: string; color: string; style?: Style }> = {
  'US1.1': { name: 'Agriculture', color: 'rgb(255,255,168)' },
  'US1.1.3': { name: 'Surface agricole utilisée', color: '#ffffa8' },
  'US1.1.4': { name: 'Jachère', color: '#ead74a' },
  'US1.2': { name: 'Sylviculture', color: '#008000' },
  'US1.2.1.2': { name: 'Peupleraie', color: '#89f200' },
  'US1.3': { name: " Activité d'extraction", color: '#a600cc' },
  'US1.4': { name: 'Aquaculture et pêche', color: '#000099' },
  'US1.5': { name: ' Autre production primaire', color: '#996633' },
  US2: { name: 'Production secondaire', color: '#e6004d' },
  US235: { name: 'Usage mixte', color: 'rgb(230,0,77)' },
  US3: { name: 'Production tertiaire', color: '#ff8c00' },
  'US4.1.1': { name: 'Transport Routier', color: '#cc0000' },
  'US4.1.2': { name: 'Transport Ferré', color: '#5a5a5a' },
  'US4.1.3': { name: 'Transport Aérien', color: '#e6cce6' },
  'US4.1.4': { name: 'Transport par voie navigable', color: '#0066ff' },
  'US4.1.5': { name: 'Autres réseaux de transport', color: '#660033' },
  'US4.2': { name: 'Services logistiques et de stockage', color: '#ff0000' },
  'US4.3': { name: "Réseaux d'utilité publique", color: '#ff4b00' },
  US5: { name: 'Usage résidentiel', color: '#be0961' },
  'US6.1': { name: 'Zones en transition', color: '#ff4dff' },
  'US6.2': { name: 'Zones abandonnées', color: '#404040' },
  'US6.3': { name: 'Sans usage', color: '#f0f028' },
  'US6.4': { name: 'Usage inconnu', color: '#ffcc00' },
};

for (var i in usage) {
  usage[i].style = new Style({
    fill: new Fill({
      color: usage[i].color,
    }),
  });
}
var defaultStyle = new Style({
  fill: new Fill({
    color: '#eee',
  }),
});

// Clip interaction
var clip = new Clip({
  radius: 200,
});
clip.setActive(false);

// Calculate new statistics
var circle = new Circle([0, 0], 0);
function calculate() {
  var isCircle = clip.getActive();
  if ((map.getView().getZoom() ?? 0) <= clc12.getMinZoom()) {
    $('body').addClass('nodata');
    return;
  } else {
    $('body').removeClass('nodata');
  }
  var t = performance.now();
  console.log('calculating...');
  var ext: Olextent.Extent;
  if (isCircle) {
    circle.setRadius(clip.getRadius() * (map.getView().getResolution() ?? 0));
    ext = Olextent.buffer(
      circle.getCenter().concat(circle.getCenter()),
      circle.getRadius(),
    );
    /*
    v.getSource().clear();
    v.getSource().addFeature(new ol.Feature(ol.geom.Polygon.fromExtent(ext)))
    */
  } else {
    ext = map.getView().calculateExtent(map.getSize());
  }
  var features = clc12.getSource()!.getFeaturesInExtent(ext);
  var codes: Record<string, number> = {};
  // var extent = jstsParser.read(ol.geom.Polygon.fromExtent(ext));
  features.forEach(function (f) {
    const geometry = f.getGeometry();
    if (!geometry) return;
    var c = f.get('code_us');
    if (!codes[c]) codes[c] = 0;
    let area = 0;
    if (!isCircle && Olextent.containsExtent(ext, geometry.getExtent())) {
      area = Math.round(f.get('area_ha') * 10000);
    } else {
      // Using fast extent intersection
      var geom;
      if (isCircle) {
        geom = circle.intersection(geometry, 10);
      } else {
        geom = extentIntersection(ext, geometry);
      }
      area = geom
        ? Math.round(
            sphere.getArea(geom, {
              projection: map.getView().getProjection(),
            }),
          )
        : 0;
      /*
      var farea = ol.sphere.getArea(geometry, {
        projection: map.getView().getProjection()
      })
      console.log (area, farea, f)
      */
    }
    if (!isNaN(area)) {
      codes[c] += area;
    }
  });
  drawChart(codes);
  console.log(((performance.now() - t) / 1000).toFixed(2) + 's');
  //  if (tout) clearTimeout(tout);
}

var tip = new Tooltip({ offsetBox: 5 });
map.addOverlay(tip);
var hover = new Hover({ cursor: 'pointer' });
map.addInteraction(hover);
hover.on('enter', function (e) {
  if (e.feature) {
    var us = usage[e.feature.get('code_us')];
    tip.setInfo(us ? us.name : e.feature.get('code_us') + ' inconnu');
  } else {
    tip.setInfo();
  }
});
hover.on('leave', () => tip.setInfo(''));

// get CLC source
function getSource(type: string) {
  var zoom = 12;
  // Loading bar
  var progressbar = document.getElementById('progressbar')!;
  var progress = function (e: { loading: number; loaded: number }) {
    if (e.loading === e.loaded) {
      element.setStyle(progressbar, { width: 0 });
      $('#loading').hide();
      calculate();
    } else {
      element.setStyle(progressbar, {
        width: ((e.loaded / e.loading) * 100).toFixed(1) + '%',
      });
      $('#loading').show();
      $('#loading span').text(e.loaded + '/' + e.loading);
    }
  };

  var source = new TileWFS({
    url: 'https://data.geopf.fr/wfs/ows',
    typeName: type,
    tileZoom: zoom,
  });
  source.on('tileloadstart', progress);
  source.on('tileloadend', progress);
  source.on('tileloaderror', progress);
  return source;
}

var clc12 = new VectorLayer({
  properties: { title: 'OCSGE-Gers' },
  className: 'CLC',
  source: getSource('OCS-GERS_BDD_LAMB93_2019:oscge_gers_32_2019'),
  style: function (f) {
    const code = f.get('code_us');
    if (usage[code]) {
      return usage[code].style;
    } else {
      return defaultStyle;
    }
  },
  opacity: 1,
  minZoom: 12, // prevent load on small zoom
});
//clc12.addFilter(new ol.filter.Composite({ operation: 'multiply' }));
map.addLayer(clc12);

// Set clip interaction
clip.addLayer(clc12);
map.addInteraction(clip);
circle.setRadius(200);

// Display chart on move end
map.on('moveend', () => calculate());

var tout: string | number | NodeJS.Timeout | undefined;
map.on('pointermove', function (e) {
  if (clip.getActive()) {
    circle.setCenter(e.coordinate);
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
    legend: { display: false },
    responsive: true,
    maintainAspectRatio: false,
  },
};
var chart: { update: () => void } | undefined;
for (var i in usage) {
  config.data.datasets[0].data.push(0);
  config.data.datasets[0].backgroundColor.push(color.asString(usage[i].color));
  config.data.labels.push(usage[i].name);
}
function drawChart(codes: Record<string, number>) {
  stat.className = 'visible';
  var data = [];
  for (var i in usage) {
    data.push(codes[i] || 0);
  }
  config.data.datasets[0].data = data;
  if (chart) {
    chart.update();
  } else {
    var ctx = stat.getContext('2d');
    if (ctx) chart = createChart(ctx, config);
  }
}

Object.assign(window, { clip, calculate });
