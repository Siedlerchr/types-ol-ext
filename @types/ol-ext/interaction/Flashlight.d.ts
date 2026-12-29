import { Pointer } from 'ol/interaction.js'
import type MapBrowserEvent from 'ol/MapBrowserEvent.js'
import type { Color } from 'ol/color.js'
import type { Pixel } from 'ol/pixel.js'
import type { Map as _ol_Map_ } from 'ol/index.js'

export interface Options {
  color?: Color | string;
  fill?: Color | string;
  radius?: number;
}

/**
 * @constructor
 * @extends {ol_interaction_Pointer}

 */
export default class Flashlight extends Pointer {
  /**
   * @param {ol.flashlight.options} flashlight options param
   *  @param {ol.Color} options.color light color, default transparent
   *  @param {ol.Color} options.fill fill color, default rgba(0,0,0,0.8)
   *  @param {number} options.radius radius of the flash
   */
  constructor(options?: Options);

  /** Set the map > start postcompose
   */
  setMap(map: _ol_Map_ | null): void;

  /** Set flashlight radius
   *  @param {number} radius
   */
  setRadius(radius: number): void;

  /** Set flashlight color
   *  @param {flashlight.options} flashlight options param
   *    - color {Color} light color, default transparent
   *    - fill {Color} fill color, default rgba(0,0,0,0.8)
   */
  setColor(options: {
    color?: Color | string;
    fill?: Color | string;
  }): void;

  /** Set the flashlight position, or pass false to hide it. */
  setPosition(e: Pixel | MapBrowserEvent | false): void;
}
