import type { Map as _ol_Map_ } from 'ol/index.js'
import type { Options as ControlOptions } from 'ol/control/Control.js'
import ol_control_Control from 'ol/control/Control.js'
import type { Style, Stroke, Fill } from 'ol/style.js'

export interface Options extends ControlOptions {
  style?: Style;
}

export default class CanvasBase<StyleValue = Style> extends ol_control_Control {
  constructor(options?: Options);

  /**
   * Remove the control from its current map and attach it to the new map.
   * Subclasses may set up event handlers to get notified about changes to
   * the map here.
   * @param {_ol_Map_} map Map.
   * @api stable
   */
  setMap(map: _ol_Map_ | null): void;

  /** Get canvas overlay
   */
  getCanvas(map: _ol_Map_ | null): HTMLCanvasElement | null;

  /** Set Style
   * @api
   */
  setStyle(style?: Style): void;

  /** Get style
   * @api
   */
  getStyle(): StyleValue;

  /** Get stroke
   * @api
   */
  getStroke(): Stroke;

  /** Get fill
   * @api
   */
  getFill(): Fill;

  /** Get stroke
   * @api
   */
  getTextStroke(): Stroke;

  /** Get text fill
   * @api
   */
  getTextFill(): Fill;

  /** Get text font
   * @api
   */
  getTextFont(): string;
}
