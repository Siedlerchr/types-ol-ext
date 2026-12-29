import type { Coordinate } from 'ol/coordinate.js'
import type { EventsKey } from 'ol/events.js'
import type { ObjectEvent } from 'ol/Object.js'
import type { Types } from 'ol/ObjectEventType.js'
import type { CombinedOnSignature, EventTypes, OnSignature } from 'ol/Observable.js'
import type { SearchEvent } from './Search.js'
import type { Options as SearchJSONOptions } from './SearchJSON.js'
import SearchJSON from './SearchJSON.js'

/** A place returned by the Nominatim search service. */
export interface NominatimResult {
  display_name: string;
  lon: string | number;
  lat: string | number;
  class?: string;
  type?: string;
  icon?: string;
  [key: string]: unknown;
}

export type NominatimResponse = NominatimResult[] | { results: NominatimResult[] }
export interface NominatimError { error: string; [key: string]: unknown }

type SearchNominatimOnSignature<Return> = OnSignature<EventTypes, Event, Return> &
  OnSignature<Types | 'change' | 'error' | 'propertychange', ObjectEvent, Return> &
  OnSignature<Types | 'select', SearchNominatimEvent, Return> &
  CombinedOnSignature<Types | EventTypes | 'change' | 'error' | 'propertychange' | 'select', Return>;

export type SearchNominatimType = 'select'

export interface Options extends SearchJSONOptions<NominatimResult, NominatimResponse> {
  polygon?: boolean;
  viewbox?: number[];
  bounded?: boolean;
}

/**
 * Search places using the Nominatim geocoder from the OpenStreetmap project.
 *
 * @constructor
 * @extends {ol.control.Search}
 * @fires select

 * @see {@link https://wiki.openstreetmap.org/wiki/Nominatim}
 */
export default class SearchNominatim extends SearchJSON<NominatimResult, NominatimResponse> {
  /**
   * @param {Object=} Control options.
   *  @param {string} options.className control class name
   *  @param {boolean | undefined} options.polygon To get output geometry of results (in geojson format), default false.
   *  @param {Array<Number> | undefined} options.viewbox The preferred area to find search results. Any two corner points of the box are accepted in any order as long as they span a real box, default none.
   *  @param {boolean | undefined} options.bounded Restrict the results to only items contained with the bounding box. Restricting the results to the bounding box also enables searching by amenity only. default false
   *  @param {Element | string | undefined} options.target Specify a target if you want the control to be rendered outside of the map's viewport.
   *  @param {string | undefined} options.title Title to use for the search button tooltip, default "Search"
   *  @param {string | undefined} options.reverseTitle Title to use for the reverse geocoding button tooltip, default "Click on the map..."
   *  @param {string | undefined} options.placeholder placeholder, default "Search..."
   *  @param {number | undefined} options.typing a delay on each typing to start searching (ms), default 500.
   *  @param {integer | undefined} options.minLength minimum length to start searching, default 3
   *  @param {integer | undefined} options.maxItems maximum number of items to display in the autocomplete list, default 10
   *
   *  @param {string|undefined} options.url URL to Nominatim API, default "https://nominatim.openstreetmap.org/search"
   */
  constructor(options?: Options);

  /** Reverse geocode a coordinate, optionally receiving the results. */
  reverseGeocode(coord: Coordinate, callback?: (results: (NominatimResult | NominatimError)[]) => void): void;

  on: SearchNominatimOnSignature<EventsKey>

  once: SearchNominatimOnSignature<EventsKey>

  un: SearchNominatimOnSignature<void>
}

export interface SearchNominatimEvent extends SearchEvent<NominatimResult> {
  coordinate: Coordinate;
}
