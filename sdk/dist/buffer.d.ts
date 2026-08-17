import { BufferedEvent, EventCategory, FlushResponse } from './types.js';
export interface EventBufferConfig {
    /** Max events to hold (oldest dropped if exceeded). Default: 10000 */
    maxSize: number;
    /** Auto-flush when buffer reaches this count. Default: 100 */
    flushThreshold: number;
    /** Periodic flush interval (ms). Default: 30000 */
    flushIntervalMs: number;
    /** The HTTP POST function for flushing. */
    flushFn: (events: BufferedEvent[]) => Promise<FlushResponse>;
    /** Optional logger */
    log?: (msg: string, data?: any) => void;
}
export declare class EventBuffer {
    private buffer;
    private readonly config;
    private flushTimer;
    private flushing;
    private retryQueue;
    private retryCount;
    private static readonly MAX_RETRIES;
    private boundBeforeUnload;
    constructor(config: EventBufferConfig);
    /** Start the periodic flush timer and beforeunload listener. */
    start(): void;
    /** Stop the periodic flush timer and remove listeners. */
    stop(): void;
    /**
     * Push an event into the buffer. Auto-flushes if threshold reached.
     */
    push(sessionId: string, category: EventCategory, sessionTimeMs: number, sequence: number, data: Record<string, any>): BufferedEvent;
    /**
     * Flush all buffered events to the backend.
     * Returns the number of events flushed.
     */
    flush(): Promise<number>;
    /**
     * Synchronous best-effort flush using sendBeacon (browser) or fetch keepalive.
     * Used on beforeunload when we can't await.
     */
    private flushSync;
    /** Drain all events from the buffer without flushing (for export). */
    drain(): BufferedEvent[];
    /** Current buffer size. */
    get size(): number;
    /** Peek at buffered events (read-only copy). */
    peek(): ReadonlyArray<BufferedEvent>;
}
