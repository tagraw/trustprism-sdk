import { TrustPrismConfig, StartSessionOptions, StartSessionResponse, EndSessionOptions, EndSessionResponse, AIGenerateOptions, AIGenerateResponse, DecisionEvent, AIRequestEvent, AIResponseEvent, PostAIActionEvent, GameplayEvent, NPCInteractionEvent, ClueEvent, MinigameEvent, ScoreEvent, DerivedMetrics, BufferedEvent, SessionSummary, BeliefStateEvent, SolverStateEvent, RecommendationIssuedEvent, RecommendationActionObservedEvent, ClueLifecycleEvent, JournalStateChangedEvent, DetectiveFollowupEvent, EndGameSurveyEvent, ModelAssignedEvent, RoomEnteredEvent, RoomExitedEvent, ClueInspectedEvent, ClueRevisitedEvent, JournalOpenedEvent, AccusationSubmittedEvent } from './types.js';
export declare class TrustPrismSDK {
    private apiKey;
    private baseUrl;
    private currentSessionId;
    private currentParticipantId;
    private debug;
    private sessionStartedAt;
    private sessionStartMs;
    private eventSequence;
    private eventBuffer;
    private metricsEngine;
    /** AI proxy and tracking */
    ai: {
        generate: (options: AIGenerateOptions) => Promise<AIGenerateResponse>;
        trackRequest: (event: AIRequestEvent) => BufferedEvent;
        trackResponse: (event: AIResponseEvent) => BufferedEvent;
        trackPostAction: (event: PostAIActionEvent) => BufferedEvent;
    };
    models: {
        assigned: (event: ModelAssignedEvent) => BufferedEvent;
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
        interactionStarted: (event: NPCInteractionEvent) => BufferedEvent;
        interactionEnded: (event: NPCInteractionEvent) => BufferedEvent;
    };
    /** Clue discovery tracking */
    clues: {
        discovered: (event: ClueEvent) => BufferedEvent;
    };
    /** Accusation tracking */
    accusations: {
        submitted: (event: AccusationSubmittedEvent) => BufferedEvent;
    };
    /** Room navigation tracking */
    rooms: {
        entered: (event: RoomEnteredEvent) => BufferedEvent;
        exited: (event: RoomExitedEvent) => BufferedEvent;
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
    /** Recommendation tracking (investigative narrowing study) */
    recommendations: {
        issued: (event: RecommendationIssuedEvent) => BufferedEvent;
        actionObserved: (event: RecommendationActionObservedEvent) => BufferedEvent;
    };
    /** Clue lifecycle tracking (distinct exposure stages) */
    clueLifecycle: {
        requested: (event: ClueLifecycleEvent) => BufferedEvent;
        deliveredByServer: (event: ClueLifecycleEvent) => BufferedEvent;
        renderedClient: (event: ClueLifecycleEvent) => BufferedEvent;
        viewedOrRead: (event: ClueLifecycleEvent) => BufferedEvent;
        inspected: (event: ClueInspectedEvent) => BufferedEvent;
        revisited: (event: ClueRevisitedEvent) => BufferedEvent;
    };
    /** Journal state change tracking */
    journal: {
        opened: (event: JournalOpenedEvent) => BufferedEvent;
        stateChanged: (event: JournalStateChangedEvent) => BufferedEvent;
    };
    /** Detective follow-up tracking */
    detectiveFollowup: {
        track: (event: DetectiveFollowupEvent) => BufferedEvent;
    };
    /** End-of-game survey submission */
    survey: {
        submit: (event: EndGameSurveyEvent) => BufferedEvent;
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
