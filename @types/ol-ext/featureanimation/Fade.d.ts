import type { FeatureAnimationEvent, Options as FeatureAnimationOptions } from './FeatureAnimation.js'
import FeatureAnimation from './FeatureAnimation.js'

export interface Options extends FeatureAnimationOptions {
  speed?: number;
}

/** Fade animation: feature fade in
 * @constructor
 * @extends {ol_featureAnimation}
 */
export default class Fade extends FeatureAnimation {
  /**
   * @param {ol_featureAnimationOptions} options
   */
  constructor(options?: Options);

  /** Animate
   * @param {featureAnimationEvent} e
   */
  animate(e: FeatureAnimationEvent): boolean;
}
