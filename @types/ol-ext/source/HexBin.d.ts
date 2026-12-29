import type { Coordinate } from 'ol/coordinate.js'
import type Feature from 'ol/Feature.js'
import type { Polygon } from 'ol/geom.js'
import type { Options as VectorSourceOptions } from 'ol/source/Vector.js'
import type VectorSource from 'ol/source/Vector.js'
import type { HexagonLayout } from '../render/HexGrid.js'
import BinBase from './BinBase.js'

export interface Options extends VectorSourceOptions<Feature> {
  source: VectorSource;
  size?: number;
  origin?: Coordinate;
  layout?: HexagonLayout;
  listenChange?: boolean;
  geometryFunction?: (f: Feature) => Coordinate;
  flatAttributes?: (bin: Feature, features: Feature[]) => void;
}

/** A source for hexagonal binning
 * @constructor
 * @extends {ol.source.Vector}

 */
export default class HexBin extends BinBase {
  /**
   * @param {Object} options ol_source_VectorOptions + ol.HexGridOptions
   *  @param {ol.source.Vector} options.source Source
   *  @param {number} [options.size] size of the hexagon in map units, default 80000
   *  @param {ol.coordinate} [options.origin] origin of the grid, default [0,0]
   *  @param {HexagonLayout} [options.layout] grid layout, default pointy
   *  @param {function} [options.geometryFunction] Function that returns the feature's center coordinate.
   *  @param {function} [options.flatAttributes] Function takes a bin and the features it contains and aggragate the features in the bin attributes when saving
   */
  constructor(options: Options);

  /** Get the hexagon geometry at the coord
   * @param {Coordinate} coord
   * @returns {Polygon}
   * @api
   */
  getGridGeomAt(coord: Coordinate): Polygon;

  /**  Set the inner HexGrid size.
   *  @param {number} newSize
   *  @param {boolean} noreset If true, reset will not be called (It need to be called through)
   */
  setSize(newSize: number, noreset?: boolean): void;

  /**  Get the inner HexGrid size.
   *  @return {number}
   */
  getSize(): number;

  /**  Set the inner HexGrid layout.
   *  @param {import('../render/HexGrid').HexagonLayout} newLayout
   *  @param {boolean} noreset If true, reset will not be called (It need to be called through)
   */
  setLayout(newLayout: HexagonLayout, noreset?: boolean): void;

  /**  Get the inner HexGrid layout.
   */
  getLayout(): HexagonLayout;

  /**  Set the inner HexGrid origin.
   *  @param {Coordinate} newLayout
   *  @param {boolean} noreset If true, reset will not be called (It need to be called through)
   */
  setOrigin(newLayout: Coordinate, noreset?: boolean): void;

  /**  Get the inner HexGrid origin.
   *  @return {Coordinate}
   */
  getOrigin(): Coordinate;

  /**
   * Get hexagons without circular dependencies (vs. getFeatures)
   * @return {Array<Feature>}
   */
  getHexFeatures(): Feature[];

}
