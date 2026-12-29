import type { InteractionOptions } from 'ol/interaction/Interaction.js'
import type { Coordinate } from 'ol/coordinate.js'
import type { Map as _ol_Map_, Feature } from 'ol/index.js'
import type { Layer } from 'ol/layer.js'
import type { StyleLike } from 'ol/style/Style.js'
import type BaseEvent from 'ol/events/Event.js'
import type { EventsKey } from 'ol/events.js'
import type { OnSignature, CombinedOnSignature } from 'ol/Observable.js'
import type { TouchCursorOnSignature } from './TouchCursor.js'
import TouchCursor from './TouchCursor.js'

export interface CursorSelectEvent extends BaseEvent {
  type: 'select';
  selected: Feature[];
  deselected: Feature[];
}

type CursorSelectOnSignature<Return> = TouchCursorOnSignature<Return> &
  OnSignature<'select', CursorSelectEvent, Return> & CombinedOnSignature<'select', Return>

export interface Options extends InteractionOptions {
  className?: string;
  coordinate?: Coordinate;
  anchor?: 'left' | 'center' | 'right';
  layerFilter?: (layer: Layer) => boolean;
  filter?: (feature: Feature) => boolean;
  style?: StyleLike;
  hitTolerance?: number;
}

/** A TouchCursor to select objects on hovering the cursor
 * @constructor
 * @extends {ol_interaction_TouchCursor}

 */
export default class TouchCursorSelect extends TouchCursor {
  /**
   * @param {olx.interaction.InteractionOptions} options Options
   *  @param {string} options.className cursor class name
   *  @param {ol.coordinate} options.coordinate position of the cursor
   */
  constructor(options?: Options);

  /**
   * Remove the interaction from its current map, if any,  and attach it to a new
   * map, if any. Pass `null` to just remove the interaction from the current map.
   * @param {_ol_Map_} map Map.
   * @api stable
   */
  setMap(map: _ol_Map_ | null): void;

  /** Get current selection
   * @return {ol.Feature|null}
   */
  getSelection(): Feature | null;

  /** Set position
   * @param {ol.coordinate} coord
   */
  setPosition(coord?: Coordinate): void;

  /** Select feature
   * @param {ol.Feature|undefined} f a feature to select or select at the cursor position
   */
  select(f?: Feature | undefined): void;

  on: CursorSelectOnSignature<EventsKey>
  once: CursorSelectOnSignature<EventsKey>
  un: CursorSelectOnSignature<void>
}
