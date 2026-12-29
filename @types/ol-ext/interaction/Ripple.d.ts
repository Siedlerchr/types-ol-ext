import { Pointer } from 'ol/interaction.js'
import type MapBrowserEvent from 'ol/MapBrowserEvent.js'
import type { Pixel } from 'ol/pixel.js'
import type { Layer } from 'ol/layer.js'

export interface Options {
  layer: Layer;
  radius?: number;
  interval?: number;
}

/**
 * @constructor
 * @extends {ol_interaction_Pointer}

 */
export default class Ripple extends Pointer {
  /**
   * @param {*} options
   *  @param {ol/layer/Layer} options.layer layer to animate
   *  @param {number} options.radius raindrop radius
   *  @param {number} options.interval raindrop interval (in ms), default 1000
   */
  constructor(options: Options);

  /** Generate random rain drop
   *  @param {number} interval
   */
  rains(interval?: number): void;

  /** Disturb water at specified point
   *  @param {Pixel|MapBrowserEvent}
   */
  rainDrop(e: Pixel | MapBrowserEvent): void;
}
