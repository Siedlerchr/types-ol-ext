import type { Overlay } from 'ol/index.js'
import { Pointer } from 'ol/interaction.js'
import type BaseEvent from 'ol/events/Event.js'
import type { FrameState } from 'ol/Map.js'
import type { Coordinate } from 'ol/coordinate.js'
import type { EventsKey } from 'ol/events.js'
import type { ObjectEvent } from 'ol/Object.js'
import type { CombinedOnSignature, EventTypes, OnSignature } from 'ol/Observable.js'
import type { Types } from 'ol/ObjectEventType.js'
import type { Size } from 'ol/size.js'

export type DragOverlayOnSignature<Return, DraggedEvent extends BaseEvent = DragEvent> = OnSignature<EventTypes, Event, Return> &
  OnSignature<Types | 'change' | 'change:active' | 'error' | 'propertychange', ObjectEvent, Return> &
  OnSignature<Types | 'dragstart' | 'dragging' | 'dragend', DraggedEvent, Return> &
  CombinedOnSignature<Types | EventTypes | 'change' | 'change:active' | 'error' | 'propertychange' | 'dragstart' | 'dragging' | 'dragend', Return>;

export type DragEventTypes = 'dragstart' | 'dragging' | 'dragend'

export interface Options {
  overlays: Overlay | Overlay[];
  offset?: Size
  centerOnClick?: boolean
}

/** Drag an overlay on the map
 * @constructor
 * @extends {Pointer}
 * @fires dragstart
 * @fires dragging
 * @fires dragend
 * @param {any} options
 *  @param {ol.Overlay|Array<ol.Overlay>} options.overlays the overlays to drag
 *  @param {ol.Size} options.offset overlay offset, default [0,0]
 *  @param {boolean} options.centerOnClick wheter a click inside the popup should move it to the click coordinates, default false
 */
export default class DragOverlay<DraggedEvent extends BaseEvent = DragEvent> extends Pointer {
  constructor(options: Options);

  /** Add an overlay to the interacton
   * @param {Overlay} ov
   */
  addOverlay(ov: Overlay): void;

  /** Remove an overlay from the interacton
   * @param {Overlay} ov
   */
  removeOverlay(ov: Overlay): void;

  on: DragOverlayOnSignature<EventsKey, DraggedEvent>

  once: DragOverlayOnSignature<EventsKey, DraggedEvent>

  un: DragOverlayOnSignature<void, DraggedEvent>
}

export interface DragEvent extends BaseEvent {
  type: DragEventTypes;
  overlay: Overlay

  originalEvent: PointerEvent

  frameState: FrameState

  coordinate: Coordinate
}
