export default MapZone

import type { Options as ControlOptions } from 'ol/control/Control.js'
import ol_control_Control from 'ol/control/Control.js'
import type { Extent } from 'ol/extent.js'
import type { Layer } from 'ol/layer.js'
import type { ProjectionLike } from 'ol/proj.js'
import type { Map as _ol_Map_ } from 'ol/index.js'
import type { Coordinate } from 'ol/coordinate.js'
import type BaseEvent from 'ol/events/Event.js'
import type { EventsKey } from 'ol/events.js'
import type { CombinedOnSignature, EventTypes, OnSignature } from 'ol/Observable.js'
import type { ObjectEvent } from 'ol/Object.js'
import type { Types } from 'ol/ObjectEventType.js'

export interface MapZoneSelectEvent extends BaseEvent { type: 'select'; zone: Zone; index: number; coordinate: Coordinate; extent: Extent }
export interface MapZoneCollapseEvent extends BaseEvent { type: 'change:collapse'; collapsed: boolean }
export type MapZoneOnSignature<Return> = OnSignature<EventTypes, BaseEvent, Return> &
  OnSignature<Types | 'change' | 'error' | 'propertychange', ObjectEvent, Return> &
  OnSignature<'select', MapZoneSelectEvent, Return> & OnSignature<'change:collapse', MapZoneCollapseEvent, Return> &
  CombinedOnSignature<EventTypes | Types | 'change' | 'error' | 'propertychange' | 'select' | 'change:collapse', Return>

export type Zone = {
  title?: string;
  extent?: Extent;
  map?: _ol_Map_;
  layer?: Layer

}

export interface Options extends ControlOptions {
  className?: string;
  layer?: Layer | ((zone: Zone) => Layer);
  projection?: ProjectionLike;
  zones: Zone[];
  centerOnClick?: boolean;
}

/** A control to jump from one zone to another.
 * @constructor
 * @fires select
 * @extends {ol_control_Control}
 */
export declare class MapZone extends ol_control_Control {
  /**
   * @param {Object=} options Control options.
   *  @param {string} options.className class name
   *  @param {Array<Zone>} options.zone an array of zone: { name, extent (in EPSG:4326) }
   *  @param {Layer|function} options.layer layer to display in the control or a function that takes a zone and returns a layer to add to the control
   *  @param {ProjectionLike} options.projection projection of the control, Default is EPSG:3857 (Spherical Mercator).
   *  @param {bolean} options.centerOnClick center on click when a zone is clicked (or listen to 'select' event to do something), default true
   */
  constructor(options: Options);

  on: MapZoneOnSignature<EventsKey>;
  once: MapZoneOnSignature<EventsKey>;
  un: MapZoneOnSignature<void>;

  /** Set the control visibility
   * @param {boolean} b
   */
  setVisible(b: boolean): void;

  /** Add a new zone to the control
   * @param {Object} z
   *  @param {string} title
   *  @param {Extent} extent if map is not defined
   *  @param {_ol_Map_} map if map is defined use the map extent
   *  @param {Layer} [layer] layer of the zone, default use default control layer
   */
  addZone(z: Zone): void

  /** Remove a zone from the control
   * @param {number} index
   */
  removeZone(index: number): void

  /** Get control collapsed
   * @return {boolean}
   */
  getCollapsed(): boolean

  /** Collapse or expand the control. */
  setCollapsed(collapsed: boolean): void

  /** Get associated maps
   * @return {Array<_ol_Map_>}
   */
  getMaps(): _ol_Map_[]

  /** Get nb zone */
  getLength(): number
}

// eslint-disable-next-line no-redeclare
export namespace MapZone {
  namespace zones {
    const DOM: {
      title: string;
      extent: number[];
    }[]
    const TOM: {
      title: string;
      extent: number[];
    }[]
    const DOMTOM: {
      title: string;
      extent: number[];
    }[]
  }
}
