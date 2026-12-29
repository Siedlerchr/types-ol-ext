import type { Collection, Map as _ol_Map_ } from 'ol/index.js'
import type { Options as ControlOptions } from 'ol/control/Control.js'
import ol_control_Control from 'ol/control/Control.js'
import type { Coordinate } from 'ol/coordinate.js'
import type LayerGroup from 'ol/layer/Group.js'
import type { Style } from 'ol/style.js'
import type BaseLayer from 'ol/layer/Base.js'

export interface Options extends ControlOptions {
  follow?: boolean;
  align?: string;
  layers?: BaseLayer[] | Collection<BaseLayer> | LayerGroup;
  style?: Style | Style[];
}

/**
 * OpenLayers 3 lobe Overview Contr
 * The globe can rotate with map (follow.)
 *
 * @constructor
 * @extends {contrControl}
 */
export default class Globe extends ol_control_Control {
  /**
   * @param {Object=} options Control options.
   *  @param {boolean} follow follow the map when center change, default false
   *  @param {top|bottom-left|right} align position as top-left, etc.
   *  @param {Array<layer>} layers list of layers to display on the globe
   *  @param {Style | Array.<Style> | undefined} style style to draw the position on the map , default a marker
   */
  constructor(options?: Options);

  /**
   * Set the map instance the control associated with.
   * @param {_ol_Map_} map The map instance.
   */
  setMap(map: _ol_Map_ | null): void;

  /** Set the globe center with the map center
   */
  setView(): void;

  /** Get globe map
   *  @return {_ol_Map_}
   */
  getGlobe(): _ol_Map_;

  /** Show/hide the globe
   */
  show(b?: boolean): void;

  /** Set position on the map
   *  @param {top|bottom-left|right}  align
   */
  setPosition(align: string): void;

  /** Set the globe center
   * @param {Coordinate} center the point to center to
   * @param {boolean} show show a pointer on the map, defaylt true
   */
  setCenter(center?: Coordinate, show?: boolean): void;
}
