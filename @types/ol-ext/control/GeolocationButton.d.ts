import type { Map as _ol_Map_ } from 'ol/index.js'
import type { GeolocationDrawOptions } from '../interaction/GeolocationDraw.js'
import type GeolocationDraw from '../interaction/GeolocationDraw.js'
import Toggle, { type ToggleOnSignature } from './Toggle.js'
import type BaseEvent from 'ol/events/Event.js'
import type { Coordinate } from 'ol/coordinate.js'
import type { EventsKey } from 'ol/events.js'
import type { OnSignature } from 'ol/Observable.js'

export interface PositionEvent extends BaseEvent {
  type: 'position';
  coordinate?: Coordinate;
}
export type GeolocationButtonOnSignature<Return> = ToggleOnSignature<Return> & OnSignature<'position', PositionEvent, Return>

/** Options for the button and its geolocation interaction. */
export interface Options extends GeolocationDrawOptions {
  /** CSS class added to the button. */
  className?: string;
  /** Button tooltip. */
  title?: string;
  /** Delay in milliseconds before tracking stops. */
  delay?: number;
}

export default class GeolocationButton extends Toggle {
  constructor(options?: Options)

  on: GeolocationButtonOnSignature<EventsKey>
  once: GeolocationButtonOnSignature<EventsKey>
  un: GeolocationButtonOnSignature<void>

  setMap(map: _ol_Map_ | null): void;

  getInteraction(): GeolocationDraw
}
