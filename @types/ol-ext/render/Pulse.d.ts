import type Map from 'ol/Map.js'
import type { Coordinate } from 'ol/coordinate.js'
import type { ProjectionLike } from 'ol/proj.js'
import type ImageStyle from 'ol/style/Image.js'
import type Style from 'ol/style/Style.js'

export interface PulseOptions {
  projection?: ProjectionLike;
  duration?: number;
  amplitude?: number;
  radius?: number;
  easing?: (fraction: number) => number;
  style?: ImageStyle | Style | Style[];
}

/** Map method installed by importing this module. @deprecated Use animateFeature instead. */
export type PulseMap = Map & { pulse(coordinate: Coordinate, options?: PulseOptions): void }

declare module 'ol/Map.js' {
  export default interface Map {
    /** @deprecated Use animateFeature instead. */
    pulse(coordinate: Coordinate, options?: PulseOptions): void;
  }
}
