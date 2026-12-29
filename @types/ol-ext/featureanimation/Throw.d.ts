import type { FeatureAnimationEvent, Options as FeatureAnimationOption } from './FeatureAnimation.js'
import FeatureAnimation from './FeatureAnimation.js'

export interface Options extends FeatureAnimationOption {
  side?: 'left' | 'right';
  speed?: number;
}

/** Slice animation: feature enter from left
 * @constructor
 * @extends {featureAnimation}

 */
export default class Throw extends FeatureAnimation {
  /**
   * @param {featureAnimationThrowOptions} options
   *  @param {left|right} options.side side of the animation, default left
   *  @param {number} options.speed speed of the feature, default 0
   */
  constructor(options?: Options)

  /** Animate
   * @param {FeatureAnimationEvent} e
   */
  animate(e: FeatureAnimationEvent): boolean;
}
