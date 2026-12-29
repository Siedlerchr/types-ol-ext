import type { EventsKey } from 'ol/events.js'
import type { ListEvent } from './List.js'
import type { ObjectEvent } from 'ol/Object.js'
import type { Types } from 'ol/ObjectEventType.js'
import type { CombinedOnSignature, EventTypes, OnSignature } from 'ol/Observable.js'
import type { Options as ListOptions } from './List.js'
import List from './List.js'

type WidthOnSignature<Return> = OnSignature<EventTypes, Event, Return> &
  OnSignature<Types | 'change' | 'error' | 'propertychange', ObjectEvent, Return> &
  OnSignature<Types | 'change:value', WidthEvent, Return> &
  CombinedOnSignature<Types | EventTypes | 'change' | 'error' | 'propertychange' | 'change:value', Return>;

export type WidthType = 'change:value'

export interface Options extends Omit<ListOptions, 'options'> {
  className?: string;
  input?: Element;
  parent?: Element;
  size?: number[];
}

/** Checkbox input
 * @constructor
 * @extends {ol_ext_input_List}

 */
export default class Width extends List<number> {
  /**
   * @param {*} options
   *  @param {string} [options.className]
   *  @param {Element} [options.input] input element, if non create one
   *  @param {Element} [options.parent] parent element, if create an input
   *  @param {Array<number>} [options.size] a list of size (default 0,1,2,3,5,10,15,20)
   */
  constructor(options?: Options);

  /** Get the current value
   * @returns {number}
   */
  getValue(): number;

  on: WidthOnSignature<EventsKey>

  once: WidthOnSignature<EventsKey>

  un: WidthOnSignature<void>
}

export type WidthEvent = ListEvent<number>
