import { TrustPrismConfig, StartSessionOptions, StartSessionResponse, EndSessionOptions, EndSessionResponse, AIGenerateOptions, AIGenerateResponse, TrackEventResponse, DecisionEvent, AIRequestEvent, AIResponseEvent, PostAIActionEvent, GameplayEvent, NPCInteractionEvent, ClueEvent, AccusationEvent, RoomEvent, MinigameEvent, ScoreEvent, DerivedMetrics, BufferedEvent, SessionSummary, BeliefStateEvent, SolverStateEvent } from './types.js';
export declare class TrustPrismSDK {
    private apiKey;
    private baseUrl;
    private currentSessionId;
    private currentParticipantId;
    private debug;
    private sessionStartedAt;
    private sessionStartMs;
    private eventBuffer;
    private metricsEngine;
    /** AI proxy and tracking */
    ai: {
        generate: (options: AIGenerateOptions) => Promise<AIGenerateResponse>;
        trackRequest: (event: AIRequestEvent) => BufferedEvent;
        trackResponse: (event: AIResponseEvent) => BufferedEvent;
        trackPostAction: (event: PostAIActionEvent) => BufferedEvent;
    };
    /** Decision tracking */
    decisions: {
        record: (event: DecisionEvent) => BufferedEvent;
    };
    /** Gameplay activity log */
    gameplay: {
        log: (event: GameplayEvent) => BufferedEvent;
    };
    /** NPC interaction tracking */
    npc: {
        interaction: (event: NPCInteractionEvent) => BufferedEvent;
    };
    /** Clue discovery tracking */
    clues: {
        discovered: (event: ClueEvent) => BufferedEvent;
    };
    /** Accusation tracking */
    accusations: {
        made: (event: AccusationEvent) => BufferedEvent;
    };
    /** Room navigation tracking */
    rooms: {
        entered: (event: RoomEvent) => BufferedEvent;
    };
    /** Minigame tracking */
    minigames: {
        completed: (event: MinigameEvent) => BufferedEvent;
    };
    /** Score change tracking */
    scores: {
        changed: (event: ScoreEvent) => BufferedEvent;
    };
    /** Custom event tracking */
    custom: {
        track: (eventName: string, data?: Record<string, any>) => BufferedEvent;
    };
    /** Player belief state tracking (echo chamber study) */
    beliefState: {
        checkpoint: (event: BeliefStateEvent) => BufferedEvent;
    };
    /** CSP solver state tracking (echo chamber study) */
    solver: {
        snapshot: (event: SolverStateEvent) => BufferedEvent;
    };
    /** Derived metrics */
    metrics: {
        getSnapshot: () => DerivedMetrics;
        getTrustScore: () => number;
        setTrustCalibration: (score: number) => void;
    };
    /** Data export */
    dataExport: {
        getActivityLog: () => ReadonlyArray<BufferedEvent>;
        getSessionSummary: () => SessionSummary;
    };
    /**
     * Initialize a new TrustPrismSDK instance.
     */
    constructor(config: TrustPrismConfig);
    /**
     * Start a new game session for a participant.
     * Must be called before any tracking methods.
     */
    startSession(options: StartSessionOptions): Promise<StartSessionResponse>;
    /**
     * End the current game session.
     * Flushes all buffered events and ships derived metrics.
     */
    endSession(options?: EndSessionOptions): Promise<EndSessionResponse>;
    /**
     * Track a game event. Writes to TrustPrism activity logs.
     * This is the legacy generic tracker — prefer the typed sub-modules.
     */
    trackEvent(eventType: string, data?: Record<string, any>): Promise<TrackEventResponse>;
    /**
     * Generate an AI response through TrustPrism's proxy.
     * Automatically tracks the request and response.
     */
    private aiGenerate;
    /** Get the current session ID (or null if no session is active). */
    get sessionId(): string | null;
    /** Check if a session is currently active. */
    get isSessionActive(): boolean;
    /** Get the number of buffered events waiting to be flushed. */
    get bufferedEventCount(): number;
    /** Manually trigger a flush of buffered events. */
    flush(): Promise<number>;
    /**
     * Push an event to the buffer and feed it to the metrics engine.
     */
    private pushEvent;
    /**
     * Flush events to the backend via HTTP POST.
     */
    private flushEvents;
    /**
     * Build a complete session summary for export.
     */
    private buildSessionSummary;
    private requireSession;
    private request;
    private log;
}
