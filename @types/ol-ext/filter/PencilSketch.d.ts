import Base from './Base.js'
import type { Options as BaseOptions } from './Base.js'

export interface FilterPencilSketchOptions extends BaseOptions {
  /**
   * blur value in pixel, default 8
   */
  blur?: number;
  /**
   * intensity value [0,1], default .8
   */
  intensity?: number;
}

/** @typedef {Object} FilterPencilSketchOptions
 * @property {number} blur blur value in pixel, default 8
 * @property {number} value intensity value [0,1], default .8
 */
/** Colorize map or layer
 * Original idea: https://www.freecodecamp.org/news/sketchify-turn-any-image-into-a-pencil-sketch-with-10-lines-of-code-cf67fa4f68ce/
 * @constructor
 * @requires ol.filter
 * @extends {ol_filter_Base}
 */
export default class PencilSketch extends Base {
  /**
   * @param {FilterPencilSketchOptions} options
   */
  constructor(options?: FilterPencilSketchOptions);
}
