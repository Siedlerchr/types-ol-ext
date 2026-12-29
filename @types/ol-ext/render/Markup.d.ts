import type { Coordinate } from 'ol/coordinate.js'
import type { EventsKey } from 'ol/events.js'
import type { ProjectionLike } from 'ol/proj.js'
import type { Style, Image } from 'ol/style.js'

export interface MarkupOptions {
  projection?: ProjectionLike;
  delay?: number;
  maxZoom?: number;
  style?: Image | Style | Style[];
}

export type MarkupKey = EventsKey & { stop(): void }

declare module 'ol/Map.js' {
  export default interface Map {
    /** Mark a coordinate. @deprecated Use animateFeature instead. */
    markup(point: Coordinate, options?: MarkupOptions): MarkupKey;
  }
}
