import type { MapOptions } from 'ol/Map.js'
import Map from 'ol/Map.js'
import type { Condition } from 'ol/events/condition.js'
import type { Coordinate } from 'ol/coordinate.js'
import type { Pixel } from 'ol/pixel.js'
import type BaseEvent from 'ol/events/Event.js'
import type { EventsKey } from 'ol/events.js'
import type { OnSignature } from 'ol/Observable.js'

export interface PerspectiveChangeEvent extends BaseEvent {
  type: 'change:perspective';
  angle: number;
  animating: boolean;
}

export interface Options extends MapOptions {
  /** Container element or its ID. */
  target: HTMLElement | string;
  /** Condition enabling pointer-driven tilt. */
  tiltCondition?: Condition;
}

/** A map with a perspective
 * @constructor
 * @extends {ol.Map}
 * @fires change:perspective

 */
export default class PerspectiveMap extends Map {
  on: Map['on'] & OnSignature<'change:perspective', PerspectiveChangeEvent, EventsKey>

  once: Map['once'] & OnSignature<'change:perspective', PerspectiveChangeEvent, EventsKey>

  un: Map['un'] & OnSignature<'change:perspective', PerspectiveChangeEvent, void>

  /**
   * @param {olx.MapOptions=} options
   *  @param {ol.events.condition} tiltCondition , default altKeyOnly
   */
  constructor(options: Options);

  /** Get pixel ratio for the map
   */
  getPixelRatio(): number;

  /** Set perspective angle
   * @param {number} angle the perspective angle 0 (vertical) - 30 (max), default 0
   * @param {*} options
   *  @param {number} options.duration The duration of the animation in milliseconds, default 500
   *  @param {function} options.easing The easing function used during the animation, defaults to ol.easing.inAndOut).
   */
  setPerspective(angle: number, options?: {
    duration?: number;
    easing?: ((p0: number) => number);
  }): void;

  /** Get map full teansform matrix3D
   * @return {Array<Array<number>>}
   */
  getMatrix3D(compute?: boolean): number[][];

  /** Get pixel at screen from coordinate.
   * The default getPixelFromCoordinate get pixel in the perspective.
   * @param {ol.coordinate} coord
   * @param {ol.pixel}
   */
  getPixelScreenFromCoordinate(coord: Coordinate): Pixel;

  /** Not working...
   *
   */
  getPixelFromPixelScreen(px: Pixel): Pixel;
}
