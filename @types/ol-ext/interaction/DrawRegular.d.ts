import type { Map as _ol_Map_ } from 'ol/index.js'
import type Collection from 'ol/Collection.js'
import type Feature from 'ol/Feature.js'
import type { Geometry, Point, Polygon } from 'ol/geom.js'
import type { Vector as VectorSource } from 'ol/source.js'
import type { StyleLike } from 'ol/style/Style.js'
import { Interaction } from 'ol/interaction.js'
import type MapBrowserEvent from 'ol/MapBrowserEvent.js'
import type { Condition as EventsConditionType } from 'ol/events/condition.js'
import type { EventsKey } from 'ol/events.js'
import type BaseEvent from 'ol/events/Event.js'
import type { ObjectEvent } from 'ol/Object.js'
import type { Pixel } from 'ol/pixel.js'
import type { Coordinate } from 'ol/coordinate.js'
import type { CombinedOnSignature, EventTypes, OnSignature } from 'ol/Observable.js'
import type { Types } from 'ol/ObjectEventType.js'

type DrawRegularOnSignature<Return> = OnSignature<EventTypes, Event, Return> &
  OnSignature<Types | 'change' | 'change:active' | 'error' | 'propertychange', ObjectEvent, Return> &
  OnSignature<'drawstart', DrawStartEvent, Return> &
  OnSignature<'drawing', DrawingEvent, Return> &
  OnSignature<'drawend', DrawEndEvent, Return> &
  OnSignature<'drawcancel', DrawCancelEvent, Return> &
  CombinedOnSignature<Types | EventTypes | 'change' | 'change:active' | 'error' | 'propertychange' | 'drawcancel' | 'drawend' | 'drawstart' | 'drawing', Return>;

export interface Options {
  source?: VectorSource;
  features?: Collection<Feature>;
  style?: StyleLike;
  sides?: number;
  condition?: EventsConditionType;
  squareCondition?: EventsConditionType;
  centerCondition?: EventsConditionType;
  canRotate?: boolean;
  geometryName?: string;
  clickTolerance?: number;
  maxCircleCoordinates?: number;
}

/** Interaction rotate
 * @constructor
 * @extends {ol_interaction_Interaction}
 * @fires drawstart, drawing, drawend, drawcancel

 */
export default class DrawRegular extends Interaction {
  /**
   * @param {olx.interaction.TransformOptions} options
   *  @param {Array<ol.Layer>} options.source Destination source for the drawn features
   *  @param {ol.Collection<ol.Feature>} options.features Destination collection for the drawn features
   *  @param {ol.style.Style | Array.<ol.style.Style> | ol.style.StyleFunction | undefined} options.style style for the sketch
   *  @param {integer} options.sides number of sides, default 0 = circle
   *  @param { ol.events.ConditionType | undefined } options.condition A function that takes an ol.MapBrowserEvent and returns a boolean that event should be handled. By default module:ol/events/condition.always.
   *  @param { ol.events.ConditionType | undefined } options.squareCondition A function that takes an ol.MapBrowserEvent and returns a boolean to draw square features. Default test shift key
   *  @param { ol.events.ConditionType | undefined } options.centerCondition A function that takes an ol.MapBrowserEvent and returns a boolean to draw centered features. Default check Ctrl key
   *  @param { bool } options.canRotate Allow rotation when centered + square, default: true
   *  @param { string } [options.geometryName=geometry]
   *  @param { number } options.clickTolerance click tolerance on touch devices, default: 6
   *  @param { number } options.maxCircleCoordinates Maximum number of point on a circle, default: 100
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
   * Activate/deactivate the interaction
   * @param {boolean}
   * @api stable
   */
  setActive(b: boolean): void;

  /**
   * Reset the interaction
   * @api stable
   */
  reset(): void;

  /**
   * Set the number of sides.
   * @param {number} number of sides.
   * @api stable
   */
  setSides(number: number): void;

  /**
   * Allow rotation when centered + square
   * @param {bool}
   * @api stable
   */
  canRotate(b: boolean): void;

  /**
   * Get the number of sides.
   * @return {number} number of sides.
   * @api stable
   */
  getSides(): number;

  /** Default start angle array for each sides
   */
  startAngle: {
    default: number;
    3: number;
    4: number;
  }

  /** Get geom of the current drawing
   * @return {Polygon | Point}
   */
  getGeom_(): Polygon | Point | false;

  /** Draw sketch
   * @return {Feature} The feature being drawn.
   */
  drawSketch_(event?: MapBrowserEvent): Feature | undefined;

  /** Draw sketch (Point)
   */
  drawPoint_(coordinate: Coordinate, noClear?: boolean): void;

  /**
   * @param {MapBrowserEvent} evt Map browser event.
   */
  handleEvent_(evt: MapBrowserEvent): boolean;

  /** Stop drawing.
   */
  finishDrawing(): void;

  /**
   * @param {MapBrowserEvent} evt Event.
   */
  handleMoveEvent_(evt: MapBrowserEvent): void;

  /** Start an new draw
   * @param {MapBrowserEvent} evt Map browser event.
   * @return {boolean} `false` to stop the drag sequence.
   */
  start_(evt: MapBrowserEvent): void;

  /** End drawing
   * @param {MapBrowserEvent} evt Map browser event.
   * @return {boolean} `false` to stop the drag sequence.
   */
  end_(evt: MapBrowserEvent): void;

  on: DrawRegularOnSignature<EventsKey>

  once: DrawRegularOnSignature<EventsKey>

  un: DrawRegularOnSignature<void>
}

export type DrawEventType = 'drawstart' | 'drawing' | 'drawend' | 'drawcancel'

/** Base fields shared by regular drawing events. */
export interface DrawEvent extends BaseEvent {
  type: DrawEventType;
  feature: Feature<Geometry> | null;
  pixel: Pixel | undefined;
  coordinate: Coordinate;
}

export interface DrawStartEvent extends DrawEvent {
  type: 'drawstart';
  feature: Feature<Geometry>;
  pixel: Pixel;
}

export interface DrawingEvent extends DrawEvent {
  type: 'drawing';
  feature: Feature<Geometry>;
  pixel: Pixel;
  startCoordinate: Coordinate;
  square: boolean;
  centered: boolean;
}

export interface DrawEndEvent extends DrawEvent {
  type: 'drawend';
  feature: Feature<Geometry>;
  square: boolean;
  centered: boolean;
}

export interface DrawCancelEvent extends DrawEvent {
  type: 'drawcancel';
  feature: null;
  square: boolean;
  centered: boolean;
}
