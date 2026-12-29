import VectorLayer from 'ol/layer/Vector.js'
import type { Options } from 'ol/layer/Vector.js'
import type VectorSource from 'ol/source/Vector.js'
import type { Geometry } from 'ol/geom.js'
import type Feature from 'ol/Feature.js'

/** Vector-layer options with cluster animation configuration. */
export interface ClusterOptions extends Options<VectorSource<Feature>> {
  /** Animation duration in milliseconds; zero disables animation. */
  animationDuration?: number;
  /** Easing function for cluster motion. */
  animationMethod?: (t: number) => number;
}

/**
 *  A vector layer for animated cluster
 * @constructor
 * @extends {ol.layer.Vector}

 */
export default class AnimatedCluster extends VectorLayer<VectorSource<Feature<Geometry>>> {
  /**
   * @param {olx.layer.AnimatedClusterOptions=} options extend olx.layer.Options
   *  @param {Number} options.animationDuration animation duration in ms, default is 700ms
   *  @param {ol.easingFunction} animationMethod easing method to use, default ol.easing.easeOut
   */
  constructor(options?: ClusterOptions);

  /** Set the cluster source
  * @param {ol_source_Vector} source
  */
  setSource(source: VectorSource | null): void
}
