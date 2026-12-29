import type { Map as _ol_Map_ } from 'ol/index.js'
import type { Vector as VectorSource } from 'ol/source.js'
import type { Options as SelectOptions } from './SelectBase.js'
import SelectBase from './SelectBase.js'

export interface Options extends SelectOptions {
  className?: string;
  source?: VectorSource | VectorSource[];
  property?: string;
  label?: string;
  max?: number;
  selectAll?: boolean;
  type?: 'checkbox' | 'radio';
  defaultLabel?: string;
  values?: string[] | Record<string, string>;
  onchoice?: () => void;
}

/**
 * Select features by property using a popup
 *
 * @constructor
 * @extends {contrSelectBase}
 * @fires select

 */
export default class SelectCheck extends SelectBase {
  /**
   * @param {Object=} options
   *  @param {string} options.className control class name
   *  @param {Element | undefined} options.target Specify a target if you want the control to be rendered outside of the map's viewport.
   *  @param {Vector | Array<Vector>} options.source the source to search in
   *  @param {string} options.property property to select on
   *  @param {string} options.label control label
   *  @param {number} options.max max feature to test to get the values, default 10000
   *  @param {number} options.selectAll select all features if no option selected
   *  @param {string} options.type check type: checkbox or radio, default checkbox
   *  @param {number} options.defaultLabel label for the default radio button
   *  @param {function|undefined} options.onchoice function triggered when an option is clicked, default doSelect
   */
  constructor(options?: Options);

  /**
   * Set the map instance the control associated with.
   * @param {_ol_Map_} map The map instance.
   */
  setMap(map: _ol_Map_ | null): void;

  /** Set the popup values
   * @param {Object} options
   *  @param {Object} options.values a key/value list with key = property value, value = title shown in the popup, default search values in the sources
   *  @param {boolean} options.sort sort values
   */
  setValues(options?: { values?: string[] | Record<string, string>; sort?: boolean }): void;
}
