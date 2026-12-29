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
import { ol_coordinate_dist2d } from 'ol-ext/geom/GeomUtils';
import element from 'ol-ext/util/element';
import TileWFS from 'ol-ext/source/TileWFS';
import geoportailStyle from 'ol-ext/style/geoportailStyle';
import VectorImage from 'ol/layer/VectorImage';
import * as color from 'ol/color';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import * as proj from 'ol/proj';
import GeoJSON from 'ol/format/GeoJSON';
import Tooltip from 'ol-ext/overlay/Tooltip';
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
      layer: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2',
      visible: true,
      opacity: 0.2,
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
//map.getLayers().item(1).addFilter(filter);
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
  config.options.title.text = '';

  if (mode === 'com') {
    if (b !== true) {
      if (b === false) drawChart({});
      return;
    }
    if (com) {
      console.log(com.getProperties());
      config.options.title.text = com.get('nom');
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
  var nb = 0;
  features.forEach(function (f) {
    const geometry = f.getGeometry();
    if (!geometry) return;
    var c = lesusages[f.get('usage_1')] || 'autre';
    if (!codes[c]) codes[c] = 0;
    if (mode === 'map' && extent.containsExtent(ext, geometry.getExtent())) {
      codes[c] += Math.round(
        sphere.getArea(geometry, {
          projection: map.getView().getProjection(),
        }),
      );
      nb++;
    } else {
      // Using fast extent intersection
      var geom;
      switch (mode) {
        case 'clip': {
          // geom = circle.intersection(geometry, 10);
          if (
            ol_coordinate_dist2d(
              circle.getCenter(),
              extent.getCenter(geometry.getExtent()),
            ) < circle.getRadius()
          ) {
            geom = geometry;
          }
          break;
        }
        case 'com': {
          if (gcom && jstsParser) {
            /*
            var inter;
            try {
              inter = gcom.intersection(jstsParser.read(geometry));
              if (!inter.isEmpty()) {
                geom = jstsParser.write(inter);
              }
            } catch(e) { error++; }
            */
            // center in gcom
            if (
              com
                ?.getGeometry()
                ?.intersectsCoordinate(extent.getCenter(geometry.getExtent()))
            ) {
              geom = geometry;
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
        nb++;
      }
    }
  });
  $('#nbbati').text(nb.toLocaleString());
  drawChart(codes);
  if (error) console.log('ERROR:', error);
  console.log(((performance.now() - t) / 1000).toFixed(2) + 's');
  //  if (tout) clearTimeout(tout);
}

// get source source
function getSource(type: string, zoom: number) {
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
    url: 'https://wxs.ign.fr/choisirgeoportail/geoportail/wfs',
    typeName: type,
    tileZoom: zoom || 14,
    featureLimit: 100000,
    //maxFeatures: 2000
  });
  source.on('tileloadstart', progress);
  source.on('tileloadend', progress);
  source.on('tileloaderror', progress);
  return source;
}

// Layer
var type = 'BDTOPO_V3:batiment';
var ignStyle = geoportailStyle(type, { sens: true, section: true });
var carhab = new VectorImage({
  properties: { title: 'Carhab' },
  className: 'blend',
  source: getSource(type, 16),
  style: function (f, r) {
    if (r < 5) {
      return typeof ignStyle === 'function' ? ignStyle(f, r) : ignStyle;
    } else {
      return [];
    }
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
//clip.addLayer(map.getLayers().item(0));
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
var usages: Record<string, { vals: string[]; color: number[] }> = {
  Résidentiel: {
    vals: ['Résidentiel', 'Indifférencié'],
    color: [128, 128, 128, 1],
  },
  'Industriel et commercial': {
    vals: ['Industriel', 'Commercial et services'],
    color: [51, 102, 153, 1],
  },
  Sportif: {
    vals: ['Sportif'],
    color: [51, 153, 102, 1],
  },
  Religieux: {
    vals: ['Religieux'],
    color: [153, 102, 51, 1],
  },
  autre: {
    vals: [],
    color: [153, 51, 51, 1],
  },
};
var lesusages: Record<string, string> = {};
for (var i in usages) {
  usages[i].vals.forEach(function (u: string | number) {
    lesusages[u] = i;
  });
  config.data.datasets[0].data.push(0);
  config.data.datasets[0].backgroundColor.push(color.asString(usages[i].color));
  config.data.labels.push(i);
}
config.data.datasets[0].sum = 1;
function drawChart(codes: Record<string, number>) {
  stat.className = 'visible';
  var data = [];
  var sum = 0;
  for (var i in usages) {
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
      const geometry = features[0]?.getGeometry();
      if (geometry) map.getView().fit(geometry.getExtent());
      if ((map.getView().getZoom() ?? 0) < carhab.getMinZoom()) {
        map.getView().setZoom(carhab.getMinZoom() + 0.1);
      }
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
map.on('pointermove', function (e) {
  var f = carhab.getSource()!.getClosestFeatureToCoordinate(e.coordinate);
  if (f) {
    tip.setInfo(f.get('usage_1') + '<br/>' + f.get('nature'));
  } else {
    tip.setInfo();
  }
});

Object.assign(window, { clip, calculate, setMode });
