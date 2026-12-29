import type Collection from 'ol/Collection.js'
import type Feature from 'ol/Feature.js'
import type { Vector as VectorSource } from 'ol/source.js'
import type MapBrowserEvent from 'ol/MapBrowserEvent.js'
import type { Condition } from 'ol/events/condition.js'
import type BaseEvent from 'ol/events/Event.js'
import type { EventsKey } from 'ol/events.js'
import type { OnSignature } from 'ol/Observable.js'
import CurrentMap from './CurrentMap.js'

export type CopyPasteEventType = 'copy' | 'cut' | 'paste'
export interface CopyPasteEvent extends BaseEvent {
  type: CopyPasteEventType;
  time: number;
  /** Present on paste events. */
  features?: Feature[] | Collection<Feature>;
}

export interface Options {
  condition?: (e: MapBrowserEvent) => 'copy' | 'paste' | 'cut' | false;
  mapCondition?: Condition;
  features?: Collection<Feature>;
  sources?: VectorSource | VectorSource[];
  destination?: VectorSource;
}

/** An interaction to copy/paste features on a map
 * @constructor
 * @fires focus
 * @fires copy
 * @fires paste
 * @extends {Interaction}

 */
export default class CopyPaste extends CurrentMap {
  /**
   * @param {Object} options Options
   *  @param {function} options.condition a function that take a mapBrowserEvent and return the actio nto perform: 'copy', 'cut' or 'paste', default Ctrl+C / Ctrl+V
   *  @param {Collection<Feature>} options.features list of features to copy
   *  @param {VectorSource | Array<VectorSource>} options.sources the source to copy from (used for cut), if not defined, it will use the destination
   *  @param {VectorSource} options.destination the source to copy to
   */
  constructor(options?: Options);

  /** Sources to cut feature from
   * @param { VectorSource | Array<VectorSource> } sources
   */
  setSources(sources?: VectorSource | VectorSource[]): void;

  /** Get sources to cut feature from
   * @return { Array<VectorSource> }
   */
  getSources(): VectorSource[] | null;

  /** Source to paste features
   * @param { VectorSource } source
   */
  setDestination(source?: VectorSource): void;

  /** Get source to paste features
   * @param { VectorSource }
   */
  getDestination(): VectorSource | undefined;

  /** Get current feature to copy
   * @return {Array<Feature>}
   */
  getFeatures(): Feature[];

  /** Set current feature to copy
   * @param {Object} options
   *  @param {Array<Feature> | Collection<Feature>} options.features feature to copy, default get in the provided collection
   *  @param {boolean} options.cut try to cut feature from the sources, default false
   *  @param {boolean} options.silent true to send an event, default true
   */
  copy(options?: {
    features?: Feature[] | Collection<Feature>;
    cut?: boolean;
    silent?: boolean;
  }): void;

  /** Paste features
   * @param {Object} options
   *  @param {Array<Feature> | Collection<Feature>} features feature to copy, default get current features
   *  @param {VectorSource} options.destination Source to paste to, default the current source
   *  @param {boolean} options.silent true to send an event, default true
   */
  paste(options?: {
    features?: Feature[] | Collection<Feature>;
    destination?: VectorSource;
    silent?: boolean;
  }): void
  on: CurrentMap['on'] & OnSignature<CopyPasteEventType, CopyPasteEvent, EventsKey>;
  once: CurrentMap['once'] & OnSignature<CopyPasteEventType, CopyPasteEvent, EventsKey>;
  un: CurrentMap['un'] & OnSignature<CopyPasteEventType, CopyPasteEvent, void>;
}
