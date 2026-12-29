import { Interaction } from 'ol/interaction.js'
import type { Map as _ol_Map_ } from 'ol/index.js'
import type BaseEvent from 'ol/events/Event.js'
import type { EventsKey } from 'ol/events.js'
import type { ObjectEvent } from 'ol/Object.js'
import type { CombinedOnSignature, EventTypes, OnSignature } from 'ol/Observable.js'
import type { Types } from 'ol/ObjectEventType.js'

type FocusMapOnSignature<Return> = OnSignature<EventTypes, Event, Return> &
  OnSignature<Types | 'change' | 'change:active' | 'error' | 'propertychange', ObjectEvent, Return> &
  OnSignature<Types | 'focus', FocusEvent, Return> &
  CombinedOnSignature<Types | EventTypes | 'change' | 'change:active' | 'error' | 'propertychange' | 'focus', Return>;

/** An interaction to focus on the map on click. Usefull when using keyboard event on the map.
 * @deprecated Use CurrentMap instead.
 * @constructor
 * @fires focus
 * @extends {Interaction}
 */
export default class FocusMap extends Interaction {
  /** Set the map > add the focus button and focus on the map when pointerdown to enable keyboard events.
   */
  setMap(map: _ol_Map_ | null): void;

  on: FocusMapOnSignature<EventsKey>

  once: FocusMapOnSignature<EventsKey>

  un: FocusMapOnSignature<void>
}

export interface FocusEvent extends BaseEvent {
  type: 'focus';
}
