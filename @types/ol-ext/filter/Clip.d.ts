import type { Coordinate } from 'ol/coordinate.js'
import type { Extent } from 'ol/extent.js'
import Base, { Options as BaseOptions } from './Base.js'

export interface Options extends BaseOptions {
  coords?: Coordinate[];
  extent?: Extent;
  units?: string;
  keepAspectRatio?: boolean;
  color?: string;
}

/** Clip layer or map
 *  @constructor
 * @requires filter
 * @extends {filter.Base}

 */
export default class Clip extends Base {
  /**
   * @param {Object} [options]
   *  @param {Array<Coordinate>} [options.coords]
   *  @param {Extent} [options.extent]
   *  @param {string} [options.units] coords units percent (%) or pixel (px)
   *  @param {boolean} [options.keepAspectRatio] keep aspect ratio
   *  @param {string} [options.color] backgroundcolor
   */
  constructor(options?: Options);

  /** Activate / deactivate filter
   *  @param {boolean} b
   */
  setActive(b: boolean): void;

  /** Get filter active
   *  @return {boolean}
   */
  getActive(): boolean;
}
