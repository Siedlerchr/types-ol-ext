import Base from './Base.js'
import type { Options as BaseOptions } from './Base.js'

export type FilterPointillismOptions = BaseOptions & {
  /**
   * saturation, default 2
   */
  saturate?: number;
};
/** @typedef {Object} FilterPointillismOptions
 * @property {number} saturate saturation, default 2
 */
/** A pointillism filter to turn maps into pointillism paintings
 * @constructor
 * @extends {ol_filter_Base}
 */
export default class Pointillism extends Base {
  /**
   * @param {FilterPointillismOptions} options
   */
  constructor(options?: FilterPointillismOptions);
}
