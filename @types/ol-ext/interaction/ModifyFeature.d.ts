import type { Map as _ol_Map_ } from 'ol/index.js'
import type Collection from 'ol/Collection.js'
import type { Coordinate } from 'ol/coordinate.js'
import type Feature from 'ol/Feature.js'
import type { Style } from 'ol/style.js'
import { Interaction } from 'ol/interaction.js'
import type MapBrowserEvent from 'ol/MapBrowserEvent.js'
import type { Condition as EventsConditionType } from 'ol/events/condition.js'
import type { Vector as VectorSource } from 'ol/source.js'
import type { EventsKey } from 'ol/events.js'
import type BaseEvent from 'ol/events/Event.js'
import type { ObjectEvent } from 'ol/Object.js'
import type Geometry from 'ol/geom/Geometry.js'
import type { CombinedOnSignature, EventTypes, OnSignature } from 'ol/Observable.js'
import type { Types } from 'ol/ObjectEventType.js'

type ModifyFeatureOnSignature<Return> = OnSignature<EventTypes, Event, Return> &
  OnSignature<Types | 'change' | 'change:active' | 'error' | 'propertychange', ObjectEvent, Return> &
  OnSignature<'modifyend' | 'modifystart', ModifyEvent, Return> &
  OnSignature<'modifying', ModifyingEvent, Return> &
  OnSignature<'select', ModifySelectEvent, Return> &
  CombinedOnSignature<Types | EventTypes | 'change' | 'change:active' | 'error' | 'propertychange' | 'modifyend' | 'modifystart' | 'modifying' | 'select', Return>;

export type ModifyingEventType = 'modifying'
export type ModifyEventType = 'modifystart' | 'modifyend'

export interface Options {
  source?: VectorSource;
  sources?: VectorSource | VectorSource[];
  features?: Collection<Feature>;
  pixelTolerance?: number;
  cursor?: string;
  filter?: (feature: Feature) => boolean;
  style?: Style | Style[];
  condition?: EventsConditionType;
  deleteCondition?: EventsConditionType;
  insertVertexCondition?: EventsConditionType;
  wrapX?: boolean;
}

/** Interaction for modifying feature geometries. Similar to the core ol/interaction/Modify.
 * The interaction is more suitable to use to handle feature modification: only features concerned
 * by the modification are passed to the events (instead of all feature with ol/interaction/Modify)
 * - the modifystart event is fired before the feature is modified (no points still inserted)
 * - the modifyend event is fired after the modification
 * - it fires a modifying event
 * @constructor
 * @extends {ol_interaction_Pointer}
 * @fires modifystart
 * @fires modifying
 * @fires modifyend
 * @fires select

 */
export default class ModifyFeature extends Interaction {
  /**
   * @param {*} options
   *  @param {ol.source.Vector} options.source a source to modify (configured with useSpatialIndex set to true)
   *  @param {ol.source.Vector|Array<ol.source.Vector>} options.sources a list of source to modify (configured with useSpatialIndex set to true)
   *  @param {ol.Collection.<ol.Feature>} options.features collection of feature to modify
   *  @param {integer} options.pixelTolerance Pixel tolerance for considering the pointer close enough to a segment or vertex for editing. Default is 10.
   *  @param {function|undefined} options.filter a filter that takes a feature and return true if it can be modified, default always true.
   *  @param {ol.style.Style | Array<ol.style.Style> | undefined} options.style Style for the sketch features.
   *  @param {ol.EventsConditionType | undefined} options.condition A function that takes an ol.MapBrowserEvent and returns a boolean to indicate whether that event will be considered to add or move a vertex to the sketch. Default is ol.events.condition.primaryAction.
   *  @param {ol.EventsConditionType | undefined} options.deleteCondition A function that takes an ol.MapBrowserEvent and returns a boolean to indicate whether that event should be handled. By default, ol.events.condition.singleClick with ol.events.condition.altKeyOnly results in a vertex deletion.
   *  @param {ol.EventsConditionType | undefined} options.insertVertexCondition A function that takes an ol.MapBrowserEvent and returns a boolean to indicate whether a new vertex can be added to the sketch features. Default is ol.events.condition.always
   *  @param {boolean} options.wrapX Wrap the world horizontally on the sketch overlay, default false
   */
  constructor(options?: Options);

  /**
   * Remove the interaction from its current map, if any,  and attach it to a new
   * map, if any. Pass `null` to just remove the interaction from the current map.
   * @param {Map} map Map.
   * @api stable
   */
  setMap(map: _ol_Map_ | null): void;

  /**
   * Activate or deactivate the interaction + remove the sketch.
   * @param {boolean} active.
   * @api stable
   */
  setActive(active: boolean): void;

  /** Change the filter function
   * @param {function|undefined} options.filter a filter that takes a feature and return true if it can be modified, default always true.
   */
  setFilter(filter?: (f: Feature) => boolean): void

  /** Get nearest coordinate in a list
   * @param {ol.coordinate} pt the point to find nearest
   * @param {ol.geom} geom Geometry
   * @return {*} the nearest point with a coord (projected point), dist (distance to the geom), ring (if Polygon)
   */
  getNearestCoord(pt: Coordinate, geom: Geometry): {
    coord: Coordinate,
    dist: number,
    ring?: number
    pt?: Coordinate,
  } | false;

  /** Get arcs concerned by a modification
   * @param {geom} geom the geometry concerned
   * @param {Coordinate} coord pointed coordinates
   */
  getArcs(geom: Geometry, coord: Coordinate): Record<string, unknown> | false;

  /**
   * @param {MapBrowserEvent} evt Map browser event.
   * @return {boolean} `true` to start the drag sequence.
   */
  handleDownEvent(evt: MapBrowserEvent): boolean;

  /** Get modified features
   * @return {Array<Feature>} list of modified features
   */
  getModifiedFeatures(): Feature[];

  /** Get the current feature to modify. */
  getCurrentFeature(): Feature | null | undefined;

  /** Removes the vertex currently being pointed.
   */
  removePoint(): void;

  on: ModifyFeatureOnSignature<EventsKey>

  once: ModifyFeatureOnSignature<EventsKey>

  un: ModifyFeatureOnSignature<void>
}

export interface ModifyEvent extends BaseEvent {
  type: ModifyEventType | ModifyingEventType;
  features: Feature<Geometry>[];
  /** Absent when modification is initiated by removePoint(). */
  coordinate: Coordinate | undefined;
  originalEvent: UIEvent | undefined;
}

export interface ModifyingEvent extends ModifyEvent {
  type: 'modifying';
  coordinate: Coordinate;
  originalEvent: UIEvent;
}

export interface ModifySelectEvent extends BaseEvent {
  type: 'select';
  selected: Feature[];
  /** The previous selection can be null when a feature is selected for the first time. */
  deselected: (Feature | null | undefined)[];
}
