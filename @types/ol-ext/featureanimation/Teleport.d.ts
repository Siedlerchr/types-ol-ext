import type { Options, FeatureAnimationEvent } from './FeatureAnimation.js'
import FeatureAnimation from './FeatureAnimation.js'

/** Teleport a feature at a given place
 * @constructor
 * @extends {featureAnimation}
 */
export default class Teleport extends FeatureAnimation {
  /**
   * @param {featureAnimationOptions} options
   */
  constructor(options?: Options);

  /** Animate
   * @param {FeatureAnimationEvent} e
   */
  animate(e: FeatureAnimationEvent): boolean;
}
