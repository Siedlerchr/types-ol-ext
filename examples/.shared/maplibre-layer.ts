import { Map as MapLibreMap } from 'maplibre-gl';
import type { FrameState } from 'ol/Map';
import Layer from 'ol/layer/Layer';
import { toLonLat } from 'ol/proj';
import Source from 'ol/source/Source';

export default class MapLibreLayer extends Layer<Source> {
  private container?: HTMLDivElement;
  private mapLibre?: MapLibreMap;

  constructor(styleUrl: string) {
    super({
      properties: { title: 'Plan IGN MVT' },
      source: new Source({
        attributions: '&copy; <a href="https://geoservices.ign.fr/">IGN</a>',
      }),
      render: frameState => this.renderMap(frameState, styleUrl),
    });
  }

  private renderMap({ size, viewState }: FrameState, styleUrl: string) {
    const [width, height] = size;
    const [longitude, latitude] = toLonLat(viewState.center, viewState.projection);
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'ol-layer';
      Object.assign(this.container.style, { position: 'absolute', pointerEvents: 'none' });
    }
    const container = this.container;
    const sized = container.style.width === `${width}px` && container.style.height === `${height}px`;
    container.style.width = `${width}px`;
    container.style.height = `${height}px`;
    container.style.opacity = String(this.getOpacity());
    const camera = {
      center: [longitude, latitude] as [number, number],
      zoom: viewState.zoom - 1,
      bearing: -viewState.rotation * 180 / Math.PI,
    };
    if (!this.mapLibre) {
      // The layer renderer returns the container to OpenLayers after its first render.
      document.body.append(container);
      this.mapLibre = new MapLibreMap({
        ...camera,
        container,
        style: new URL(styleUrl, window.location.href).href,
        interactive: false,
        attributionControl: false,
      });
    } else {
      this.mapLibre.jumpTo(camera);
      if (!sized) this.mapLibre.resize();
      this.mapLibre.redraw();
    }
    return container;
  }

  protected disposeInternal() {
    this.mapLibre?.remove();
    this.container?.remove();
    super.disposeInternal();
  }
}
