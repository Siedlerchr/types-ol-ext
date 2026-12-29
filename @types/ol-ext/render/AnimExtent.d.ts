import type { Extent } from 'ol/extent.js'
import type { ProjectionLike } from 'ol/proj.js'
import type { Stroke } from 'ol/style.js'

export interface AnimExtentOptions {
  projection?: ProjectionLike;
  duration?: number;
  easing?: (progress: number) => number;
  style?: Stroke;
}

declare module 'ol/Map.js' {
  export default interface Map {
    /** Animate the outline of an extent. */
    animExtent(extent: Extent, options?: AnimExtentOptions): void;
  }
}
