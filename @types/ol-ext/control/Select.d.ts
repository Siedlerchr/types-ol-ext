import type { condition, Options as SelectOptions } from './SelectBase.js'
import SelectBase from './SelectBase.js'

export interface Options extends SelectOptions {
  selectLabel?: string;
  addLabel?: string;
  allLabel?: string;
  caseLabel?: string;
  attrPlaceHolder?: string;
  valuePlaceHolder?: string;
}

export interface Conditions {
  usecase: boolean;
  all: boolean;
  conditions: condition[];
}

/**
 * Select Contr
 * A control to select features by attributes
 *
 * @constructor
 * @extends {contrSelectBase}
 * @fires select

 */
export default class Select extends SelectBase {
  /**
   * @param {Object=} options
   *  @param {string} options.className control class name
   *  @param {Element | undefined} options.target Specify a target if you want the control to be rendered outside of the map's viewport.
   *  @param {Vector | Array<Vector>} options.source the source to search in
   *  @param {string} [options.selectLabel=select] select button label
   *  @param {string} [options.addLabel=add] add button label
   *  @param {string} [options.caseLabel=case sensitive] case checkbox label
   *  @param {string} [options.allLabel=match all] match all checkbox label
   *  @param {string} [options.attrPlaceHolder=attribute]
   *  @param {string} [options.valuePlaceHolder=value]
   */
  constructor(options?: Options);

  /** Add an attribute selection condition. */
  addCondition(options?: Partial<condition>): void;
  /** Get the current condition list and matching settings. */
  getConditions(): Conditions;
  /** Set the current condition list and matching settings. */
  setConditions(conditions: Conditions): void;
  /** Format conditions as a string. */
  getConditionsString(conditions: Conditions): string;
  /** Remove the condition at the given index. */
  removeCondition(index: number): void;
}
