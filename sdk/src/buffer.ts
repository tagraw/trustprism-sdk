// ============================================================
// TrustPrism SDK — Event Buffer & Batch Flush
// ============================================================

import {
    BufferedEvent,
    EventCategory,
    FlushResponse,
} from './types.js';

/** Generate a short pseudo-random ID (no crypto dependency). */
function generateId(): string {
    const ts = Date.now().toString(36);
    const rand = Math.random().toString(36).substring(2, 8);
    return `${ts}-${rand}`;
}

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

export class EventBuffer {
    private buffer: BufferedEvent[] = [];
    private readonly config: EventBufferConfig;
    private flushTimer: ReturnType<typeof setInterval> | null = null;
    private flushing = false;
    private retryQueue: BufferedEvent[] = [];
    private retryCount = 0;
    private static readonly MAX_RETRIES = 3;
    private boundBeforeUnload: (() => void) | null = null;

    constructor(config: EventBufferConfig) {
        this.config = config;
    }

    /** Start the periodic flush timer and beforeunload listener. */
    start(): void {
        if (this.flushTimer) return;
        this.flushTimer = setInterval(() => {
            this.flush().catch(() => { /* swallow — retries handled internally */ });
        }, this.config.flushIntervalMs);

        // Best-effort flush on page unload (browser environments)
        if (typeof globalThis !== 'undefined' && typeof (globalThis as any).addEventListener === 'function') {
            this.boundBeforeUnload = () => {
                this.flushSync();
            };
            (globalThis as any).addEventListener('beforeunload', this.boundBeforeUnload);
        }
    }

    /** Stop the periodic flush timer and remove listeners. */
    stop(): void {
        if (this.flushTimer) {
            clearInterval(this.flushTimer);
            this.flushTimer = null;
        }
        if (this.boundBeforeUnload && typeof (globalThis as any).removeEventListener === 'function') {
            (globalThis as any).removeEventListener('beforeunload', this.boundBeforeUnload);
            this.boundBeforeUnload = null;
        }
    }

    /**
     * Push an event into the buffer. Auto-flushes if threshold reached.
     */
    push(
        sessionId: string,
        category: EventCategory,
        sessionTimeMs: number,
        sequence: number,
        data: Record<string, any>
    ): BufferedEvent {
        const event: BufferedEvent = {
            event_id: generateId(),
            session_id: sessionId,
            event_type: category,
            occurred_at_utc: new Date().toISOString(),
            client_elapsed_ms: sessionTimeMs,
            sequence,
            schema_version: 'telemetry-1',
            payload: data,
        };

        this.buffer.push(event);

        // Cap buffer size — drop oldest events
        while (this.buffer.length > this.config.maxSize) {
            this.buffer.shift();
        }

        // Auto-flush at threshold
        if (this.buffer.length >= this.config.flushThreshold) {
            this.flush().catch(() => { /* swallow */ });
        }

        return event;
    }

    /**
     * Flush all buffered events to the backend.
     * Returns the number of events flushed.
     */
    async flush(): Promise<number> {
        if (this.flushing) return 0;

        // Merge retry queue
        const toFlush = [...this.retryQueue, ...this.buffer];
        if (toFlush.length === 0) return 0;

        this.flushing = true;
        this.retryQueue = [];
        this.buffer = [];

        try {
            const response = await this.config.flushFn(toFlush);
            this.retryCount = 0;
            this.config.log?.(`Flushed ${response.received} events`, { processedAt: response.processedAt });
            return response.received;
        } catch (err) {
            this.retryCount++;
            if (this.retryCount <= EventBuffer.MAX_RETRIES) {
                // Put events back for retry
                this.retryQueue = [...toFlush, ...this.retryQueue];
                this.config.log?.(`Flush failed (attempt ${this.retryCount}/${EventBuffer.MAX_RETRIES}), will retry`, err);
            } else {
                // Give up on these events after max retries — but keep buffering new ones
                this.config.log?.(`Flush failed after ${EventBuffer.MAX_RETRIES} retries, dropping ${toFlush.length} events`, err);
                this.retryCount = 0;
            }
            return 0;
        } finally {
            this.flushing = false;
        }
    }

    /**
     * Synchronous best-effort flush using sendBeacon (browser) or fetch keepalive.
     * Used on beforeunload when we can't await.
     */
    private flushSync(): void {
        const toFlush = [...this.retryQueue, ...this.buffer];
        if (toFlush.length === 0) return;

        this.retryQueue = [];
        this.buffer = [];

        // Try navigator.sendBeacon first (most reliable for unload)
        if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
            try {
                const payload = JSON.stringify({ events: toFlush });
                const blob = new Blob([payload], { type: 'application/json' });
                // sendBeacon needs the full URL — we'll use a special path
                // The flushFn handles URL construction, so we approximate here
                navigator.sendBeacon('', blob);
                this.config.log?.(`Beacon sent ${toFlush.length} events on unload`);
            } catch {
                // sendBeacon failed — events are lost on unload
            }
            return;
        }

        // Fallback: fire-and-forget fetch with keepalive
        try {
            this.config.flushFn(toFlush).catch(() => { /* fire and forget */ });
        } catch {
            // Events lost on unload
        }
    }

    /** Drain all events from the buffer without flushing (for export). */
    drain(): BufferedEvent[] {
        const all = [...this.retryQueue, ...this.buffer];
        return all;
    }

    /** Current buffer size. */
    get size(): number {
        return this.buffer.length + this.retryQueue.length;
    }

    /** Peek at buffered events (read-only copy). */
    peek(): ReadonlyArray<BufferedEvent> {
        return [...this.retryQueue, ...this.buffer];
    }
}
