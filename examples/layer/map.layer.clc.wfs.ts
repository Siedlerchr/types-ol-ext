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
import Clip from 'ol-ext/interaction/Clip';
import Circle from 'ol/geom/Circle';
import * as Olextent from 'ol/extent';
import * as sphere from 'ol/sphere';
import Tooltip from 'ol-ext/overlay/Tooltip';
import Hover from 'ol-ext/interaction/Hover';
import geoportailStyle from 'ol-ext/style/geoportailStyle';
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
    var c = f.get('code_12');
    if (!codes[c]) codes[c] = 0;
    if (!isCircle && Olextent.containsExtent(ext, geometry.getExtent())) {
      codes[c] += Math.round(f.get('area_ha') * 10000);
    } else {
      // Using fast extent intersection
      var geom;
      if (isCircle) {
        geom = circle.intersection(geometry, 10);
      } else {
        geom = extentIntersection(ext, geometry);
      }
      if (geom)
        codes[c] += Math.round(
          sphere.getArea(geom, {
            projection: map.getView().getProjection(),
          }),
        );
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
    tip.setInfo(geoportailStyle.clcColors[e.feature.get('code_12')]?.title);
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
  properties: { title: 'CorineLandCover 2012' },
  className: 'CLC',
  source: getSource('LANDCOVER.CLC12_FR:clc12_fr'),
  style: geoportailStyle('LANDCOVER.CLC12_FR:clc12_fr', { opacity: 1 }),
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
for (var i in geoportailStyle.clcColors) {
  config.data.datasets[0].data.push(0);
  config.data.datasets[0].backgroundColor.push(
    color.asString(geoportailStyle.clcColors[i].color),
  );
  config.data.labels.push(geoportailStyle.clcColors[i].title);
}
function drawChart(codes: Record<string, number>) {
  stat.className = 'visible';
  var data = [];
  for (var i in geoportailStyle.clcColors) {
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
