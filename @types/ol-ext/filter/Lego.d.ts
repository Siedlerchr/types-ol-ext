import Base from './Base.js'
import type { Options as BaseOptions } from './Base.js'

export interface Options extends BaseOptions {
  img?: string;
  brickSize?: number;
  crossOrigin?: null | string | undefined;
}

/** Make a map or layer look like made of a set of Lego bricks.
 *  @constructor
 * @requires filter
 * @extends {filter.Base}

 */
export default class Lego extends Base {
  /**
   * @param {Object} [options]
   *  @param {string} [options.img]
   *  @param {number} [options.brickSize] Size of te brick, default 30
   *  @param {null | string | undefined} [options.crossOrigin] crossOrigin attribute for loaded images.
   */
  constructor(options?: Options);

  /** Image definition
   */
  img: {
    brick: string;
    ol3: string;
    lego: string;
  }

  /** Overwrite to handle brickSize
   * @param {string} key
   * @param {any} val
   */
  set(key: string, val: any): void;

  /** Set the current brick
   *  @param {number} width the pattern width, default 30
   *  @param {'brick'|'ol3'|'lego'|undefined} img the pattern, default ol3
   *  @param {string} crossOrigin
   */
  setBrick(width?: number, img?: string | HTMLImageElement, crossOrigin?: string | null): void;

  /** Get translated pattern
   *  @param {number} offsetX x offset
   *  @param {number} offsetY y offset
   */
  getPattern(offsetX: number, offsetY: number): CanvasPattern | 'transparent' | null;

  /** Activate / deactivate filter
   *  @param {boolean} b
   */
  setActive(b: boolean): void;

  /** Get filter active
   *  @return {boolean}
   */
  getActive(): boolean;
}
