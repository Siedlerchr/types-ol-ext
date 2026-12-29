import type { Map as _ol_Map_ } from 'ol/index.js'
import type { Style } from 'ol/style.js'
import type { Options as ControlOptions } from 'ol/control/Control.js'

import CanvasBase from './CanvasBase.js'

export interface Options extends ControlOptions {
  style?: Style | Style[];
  composite?: string;
  visible?: boolean;
}

/** contrTarget draw a target at the center of the map.
 * @constructor
 * @extends {contrCanvasBase}

 */
export default class Target extends CanvasBase<Array<Style | undefined>> {
  /**
   * @param {Object} options
   *  @param {Style|Array<Style>} options.style
   *  @param {string} options.composite composite operation = difference|multiply|xor|screen|overlay|darken|lighter|lighten|...
   */
  constructor(options?: Options);

  /** Set the target style. */
  setStyle(style?: Style | Style[]): void;

  /** Set the control visibility
   * @paraam {boolean} b
   */
  setVisible(visible: boolean): void;

  /** Get the control visibility
   * @return {boolean} b
   */
  getVisible(): boolean;

  /**
   * Remove the control from its current map and attach it to the new map.
   * Subclasses may set up event handlers to get notified about changes to
   * the map here.
   * @param {_ol_Map_} map Map.
   * @api stable
   */
  setMap(map: _ol_Map_ | null): void;
}
