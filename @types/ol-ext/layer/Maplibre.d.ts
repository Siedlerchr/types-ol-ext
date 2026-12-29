import type { Options as LayerOptions } from 'ol/layer/Layer.js'
import Layer from 'ol/layer/Layer.js'
import type Source from 'ol/source/Source.js'

/** Options for the MapLibre-backed layer. */
export interface Options<LayerSource extends Source = Source> extends LayerOptions<LayerSource> {
  /** MapLibre style object or style URL. */
  style?: string | Record<string, any>;
}

/** Layer that use Maplibre GL as render
 * @constructor
 * @extends {ol_layer_Layer}
 * */
export default class Maplibre<LayerSource extends Source = Source> extends Layer<LayerSource> {
  constructor(options?: Options<LayerSource>);

  /** Get the Maplibre map. The release creates it on first render.
   * @return {Object}
   */
  getMapGL(): any;

  /** Set style
   * @param {Object|string} style Mapbox style Object or a URL to JSON
   */
  setStyle(style: string | Record<string, any>): void;

  /** Returns the map's Mapbox style object.
   * @returns {Object}
   */
  getStyle(): any;
}
