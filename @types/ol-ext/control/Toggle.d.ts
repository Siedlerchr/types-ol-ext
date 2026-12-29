import type { Map as _ol_Map_ } from 'ol/index.js'
import type { Interaction } from 'ol/interaction.js'
import type { Options as ButtonOptions } from './Button.js'
import type BaseEvent from 'ol/events/Event.js'
import type { EventsKey } from 'ol/events.js'
import type { CombinedOnSignature, EventTypes, OnSignature } from 'ol/Observable.js'
import type { ObjectEvent } from 'ol/Object.js'
import type { Types } from 'ol/ObjectEventType.js'
import type Bar from './Bar.js'
import Button from './Button.js'

export interface Options extends ButtonOptions {
  className?: string;
  classButton?: string;
  title?: string;
  html?: string | Element;
  interaction?: Interaction;
  active?: boolean;
  disable?: boolean;
  bar?: Bar;
  autoActive?: boolean;
  autoActivate?: boolean;
  toggleFn?: (active: boolean) => void;
  onToggle?: (active: boolean) => void;
  attributes?: { [key: string]: string };
}

export interface ToggleActiveEvent extends BaseEvent {
  type: 'change:active';
  key: 'active';
  oldValue: boolean;
  active: boolean;
}
export interface ToggleDisableEvent extends BaseEvent {
  type: 'change:disable';
  key: 'disable';
  oldValue: boolean;
  disable: boolean;
}
export type ToggleOnSignature<Return> = OnSignature<EventTypes, BaseEvent, Return> &
  OnSignature<Types | 'change' | 'error' | 'propertychange', ObjectEvent, Return> &
  OnSignature<'change:active', ToggleActiveEvent, Return> &
  OnSignature<'change:disable', ToggleDisableEvent, Return> &
  CombinedOnSignature<EventTypes | Types | 'change' | 'error' | 'propertychange' | 'change:active' | 'change:disable', Return>

/** A simple toggle control
 * The control can be created with an interaction to control its activation.
 *
 * @constructor
 * @extends {Button}
 * @fires change:active, change:disable

 */
export default class Toggle extends Button {
  /**
   * @param {Object=} options Control options.
   *  @param {String} [options.className] class of the control
   *  @param {String} [options.classButton] class of the button
   *  @param {String} [options.title] title of the control
   *  @param {String} [options.html] html to insert in the control
   *  @param {ol.interaction} [options.interaction] interaction associated with the control
   *  @param {bool} [options.active] the control is created active, default false
   *  @param {bool} [options.disable] the control is created disabled, default false
   *  @param {ol.control.Bar} [options.bar] a subbar associated with the control (drawn when active if control is nested in a ol.control.Bar)
   *  @param {bool} [options.autoActive] the control will activate when shown in an ol.control.Bar, default false
   *  @param {function} [options.onToggle] callback when control is clicked (or use change:active event)
   *  @param {Object} [options.attributes] key value attributes to set on the button element
   */
  constructor(options?: Options);

  on: ToggleOnSignature<EventsKey>;
  once: ToggleOnSignature<EventsKey>;
  un: ToggleOnSignature<void>;

  /**
   * Set the map instance the control is associated with
   * and add interaction attached to it to this map.
   * @param {_ol_Map_} map The map instance.
   */
  setMap(map: _ol_Map_ | null): void;

  /** Get the subbar associated with a control
   * @return {contrBar}
   */
  getSubBar(): Bar | undefined;

  /** Set the subbar associated with a control
   * @param {ol_control_Bar} [bar] a subbar if none remove the current subbar
   */
  setSubBar(bar?: Bar): void

  /**
   * Test if the control is disabled.
   * @return {bool}.
   * @api stable
   */
  getDisable(): boolean | null;

  /** Disable the contr If disable, the control will be deactivated too.
   * @param {bool} b disable (or enable) the control, default false (enable)
   */
  setDisable(b: boolean): void;

  /**
   * Test if the control is active.
   * @return {bool}.
   * @api stable
   */
  getActive(): boolean;

  /** Toggle control state active/deactive
   */
  toggle(): void;

  /** Change control state
   * @param {bool} b activate or deactivate the control, default false
   */
  setActive(b: boolean): void;

  /** Set the control interaction
   * @param {_ol_interaction_} i interaction to associate with the control
   */
  setInteraction(i: Interaction): void;

  /** Get the control interaction
   * @return {_ol_interaction_} interaction associated with the control
   */
  getInteraction(): Interaction | undefined;
}
