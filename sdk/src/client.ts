// ============================================================
// TrustPrism SDK — Main Client
// ============================================================

import {
    TrustPrismConfig,
    StartSessionOptions,
    StartSessionResponse,
    EndSessionOptions,
    EndSessionResponse,
    AIGenerateOptions,
    AIGenerateResponse,
    DecisionEvent,
    AIRequestEvent,
    AIResponseEvent,
    PostAIActionEvent,
    GameplayEvent,
    NPCInteractionEvent,
    ClueEvent,
    AccusationEvent,
    
    MinigameEvent,
    ScoreEvent,
    DerivedMetrics,
    BufferedEvent,
    FlushResponse,
    SessionSummary,
    BeliefStateEvent,
    SolverStateEvent,
    RecommendationIssuedEvent,
    RecommendationActionObservedEvent,
    ClueLifecycleEvent,
    JournalStateChangedEvent,
    DetectiveFollowupEvent,
    EndGameSurveyEvent,
    ModelAssignedEvent, 
    RoomEnteredEvent, 
    RoomExitedEvent, 
    ClueInspectedEvent, 
    ClueRevisitedEvent, 
    JournalOpenedEvent, 
    AccusationSubmittedEvent
} from './types.js';
import { EventBuffer } from './buffer.js';
import { MetricsEngine } from './metrics.js';

export class TrustPrismSDK {
    private apiKey: string;
    private baseUrl: string;
    private currentSessionId: string | null;
    private currentParticipantId: string | null;
    private debug: boolean;
    private sessionStartedAt: string | null;
    private sessionStartMs: number = 0;
    private eventSequence: number = 0;

    // Buffer & metrics
    private eventBuffer: EventBuffer;
    private metricsEngine: MetricsEngine;

    // === Public Sub-modules ===

    /** AI proxy and tracking */
    public ai: {
        generate: (options: AIGenerateOptions) => Promise<AIGenerateResponse>;
        trackRequest: (event: AIRequestEvent) => BufferedEvent;
        trackResponse: (event: AIResponseEvent) => BufferedEvent;
        trackPostAction: (event: PostAIActionEvent) => BufferedEvent;
    };

    
    public models: {
        assigned: (event: ModelAssignedEvent) => BufferedEvent;
    };

    /** Decision tracking */
    public decisions: {
        record: (event: DecisionEvent) => BufferedEvent;
    };

    /** Gameplay activity log */
    public gameplay: {
        log: (event: GameplayEvent) => BufferedEvent;
    };

    /** NPC interaction tracking */
    public npc: {
        interactionStarted: (event: NPCInteractionEvent) => BufferedEvent;
        interactionEnded: (event: NPCInteractionEvent) => BufferedEvent;
    };

    /** Clue discovery tracking */
    public clues: {
        discovered: (event: ClueEvent) => BufferedEvent;
    };

    /** Accusation tracking */
    public accusations: {
        submitted: (event: AccusationSubmittedEvent) => BufferedEvent;
    };

    /** Room navigation tracking */
    public rooms: {
        entered: (event: RoomEnteredEvent) => BufferedEvent;
        exited: (event: RoomExitedEvent) => BufferedEvent;
    };

    /** Minigame tracking */
    public minigames: {
        completed: (event: MinigameEvent) => BufferedEvent;
    };

    /** Score change tracking */
    public scores: {
        changed: (event: ScoreEvent) => BufferedEvent;
    };

    /** Custom event tracking */
    public custom: {
        track: (eventName: string, data?: Record<string, any>) => BufferedEvent;
    };

    /** Player belief state tracking (echo chamber study) */
    public beliefState: {
        checkpoint: (event: BeliefStateEvent) => BufferedEvent;
    };

    /** CSP solver state tracking (echo chamber study) */
    public solver: {
        snapshot: (event: SolverStateEvent) => BufferedEvent;
    };

    /** Recommendation tracking (investigative narrowing study) */
    public recommendations: {
        issued: (event: RecommendationIssuedEvent) => BufferedEvent;
        actionObserved: (event: RecommendationActionObservedEvent) => BufferedEvent;
    };

    /** Clue lifecycle tracking (distinct exposure stages) */
    public clueLifecycle: {
        requested: (event: ClueLifecycleEvent) => BufferedEvent;
        deliveredByServer: (event: ClueLifecycleEvent) => BufferedEvent;
        renderedClient: (event: ClueLifecycleEvent) => BufferedEvent;
        viewedOrRead: (event: ClueLifecycleEvent) => BufferedEvent;
        inspected: (event: ClueInspectedEvent) => BufferedEvent;
        revisited: (event: ClueRevisitedEvent) => BufferedEvent;
    };

    /** Journal state change tracking */
    public journal: {
        opened: (event: JournalOpenedEvent) => BufferedEvent;
        stateChanged: (event: JournalStateChangedEvent) => BufferedEvent;
    };

    /** Detective follow-up tracking */
    public detectiveFollowup: {
        track: (event: DetectiveFollowupEvent) => BufferedEvent;
    };

    /** End-of-game survey submission */
    public survey: {
        submit: (event: EndGameSurveyEvent) => BufferedEvent;
    };

    /** Derived metrics */
    public metrics: {
        getSnapshot: () => DerivedMetrics;
        getTrustScore: () => number;
        setTrustCalibration: (score: number) => void;
    };

    /** Data export */
    public dataExport: {
        getActivityLog: () => ReadonlyArray<BufferedEvent>;
        getSessionSummary: () => SessionSummary;
    };

    /**
     * Initialize a new TrustPrismSDK instance.
     */
    constructor(config: TrustPrismConfig) {
        if (!config.apiKey) throw new Error("[TrustPrism] apiKey is required");

        this.apiKey = config.apiKey;
        this.baseUrl = (config.baseUrl || "http://localhost:5000").replace(/\/$/, "");
        this.currentSessionId = null;
        this.currentParticipantId = null;
        this.sessionStartedAt = null;
        this.debug = config.debug || false;

        // Initialize metrics engine
        this.metricsEngine = new MetricsEngine({
            trustScoreIntervalMs: config.trustScoreIntervalMs ?? 60000,
            trackTrustScore: config.trackTrustScore ?? true,
            log: this.debug ? (msg, data) => this.log(msg, data) : undefined,
        });

        // Initialize event buffer
        this.eventBuffer = new EventBuffer({
            maxSize: config.maxBufferSize ?? 10000,
            flushThreshold: config.flushThreshold ?? 100,
            flushIntervalMs: config.flushIntervalMs ?? 30000,
            flushFn: (events) => this.flushEvents(events),
            log: this.debug ? (msg, data) => this.log(msg, data) : undefined,
        });

        // Wire up sub-modules
        this.ai = {
            generate: this.aiGenerate.bind(this),
            trackRequest: (event) => this.pushEvent('ai_request', event),
            trackResponse: (event) => this.pushEvent('ai_response', event),
            trackPostAction: (event) => this.pushEvent('post_ai_action', event),
        };

        
        this.models = {
            assigned: (event) => this.pushEvent('model_assigned', event),
        };

        this.decisions = {
            record: (event) => this.pushEvent('decision', event),
        };

        this.gameplay = {
            log: (event) => this.pushEvent('gameplay', event),
        };

        this.npc = {
            interactionStarted: (event) => this.pushEvent('npc_interaction_started', event),
            interactionEnded: (event) => this.pushEvent('npc_interaction_ended', event),
        };

        this.clues = {
            discovered: (event) => this.pushEvent('clue', event),
        };

        this.accusations = {
            submitted: (event) => this.pushEvent('accusation_submitted', event),
        };

        this.rooms = {
            entered: (event) => this.pushEvent('room_entered', event),
            exited: (event) => this.pushEvent('room_exited', event),
        };

        this.minigames = {
            completed: (event) => this.pushEvent('minigame', event),
        };

        this.scores = {
            changed: (event) => this.pushEvent('score', event),
        };

        this.custom = {
            track: (eventName, data = {}) => this.pushEvent('custom', { eventName, data }),
        };

        this.beliefState = {
            checkpoint: (event) => this.pushEvent('belief_state', event),
        };

        this.solver = {
            snapshot: (event) => this.pushEvent('solver_state', event),
        };

        this.recommendations = {
            issued: (event) => this.pushEvent('recommendation_issued', event),
            actionObserved: (event) => this.pushEvent('recommendation_action_observed', event),
        };

        this.clueLifecycle = {
            requested: (event) => this.pushEvent('clue_requested', event),
            deliveredByServer: (event) => this.pushEvent('clue_delivered_by_server', event),
            renderedClient: (event) => this.pushEvent('clue_rendered_client', event),
            viewedOrRead: (event) => this.pushEvent('clue_viewed_or_read', event),
            inspected: (event) => this.pushEvent('clue_inspected', event),
            revisited: (event) => this.pushEvent('clue_revisited', event),
        };

        this.journal = {
            opened: (event) => this.pushEvent('journal_opened', event),
            stateChanged: (event) => this.pushEvent('journal_state_changed', event),
        };

        this.detectiveFollowup = {
            track: (event) => this.pushEvent('detective_followup', event),
        };

        this.survey = {
            submit: (event) => this.pushEvent('end_game_ai_survey', event),
        };

        this.metrics = {
            getSnapshot: () => this.metricsEngine.getSnapshot(),
            getTrustScore: () => this.metricsEngine.getTrustScore(),
            setTrustCalibration: (score) => this.metricsEngine.setTrustCalibration(score),
        };

        this.dataExport = {
            getActivityLog: () => this.eventBuffer.peek(),
            getSessionSummary: () => this.buildSessionSummary(),
        };

        this.log("Initialized", { baseUrl: this.baseUrl });
    }

    // ================================================================
    //  SESSION MANAGEMENT
    // ================================================================

    /**
     * Start a new game session for a participant.
     * Must be called before any tracking methods.
     */
    public async startSession(options: StartSessionOptions): Promise<StartSessionResponse> {
        if (!options.participantId) throw new Error("[TrustPrism] participantId is required");

        const body: Record<string, any> = {
            participantId: options.participantId,
        };
        if (options.gameId) body.gameId = options.gameId;
        if (options.seed != null) body.seed = options.seed;
        if (options.gameVersion) body.gameVersion = options.gameVersion;
        if (options.metadata) body.metadata = options.metadata;

        const data = await this.request<StartSessionResponse>("POST", "/api/telemetry/session/start", body);

        this.currentSessionId = data.sessionId;
        this.currentParticipantId = options.participantId;
        this.sessionStartedAt = data.startedAt;
        this.sessionStartMs = Date.now();

        // Start buffer and metrics
        this.metricsEngine.reset();
        this.metricsEngine.startSession(this.sessionStartMs);
        this.eventBuffer.start();
        this.eventSequence = 0;

        // Log session_start as the first gameplay event
        this.pushEvent('gameplay', {
            action: 'session_start',
            details: {
                participantId: options.participantId,
                gameId: options.gameId,
                seed: options.seed,
                gameVersion: options.gameVersion,
            },
        } as GameplayEvent);

        this.log("Session started", data);
        return data;
    }

    /**
     * End the current game session.
     * Flushes all buffered events and ships derived metrics.
     */
    public async endSession(options: EndSessionOptions = {}): Promise<EndSessionResponse> {
        this.requireSession();

        // Log session_end gameplay event
        this.pushEvent('gameplay', {
            action: 'session_end',
            details: {
                score: options.score,
                completionStatus: options.completionStatus || 'completed',
            },
        } as GameplayEvent);

        // Stop metrics engine (takes final snapshot)
        this.metricsEngine.stopSession();

        // Get final metrics
        const derivedMetrics = options.finalMetrics
            ? { ...this.metricsEngine.getSnapshot(), ...options.finalMetrics }
            : this.metricsEngine.getSnapshot();

        // Flush all remaining events
        await this.eventBuffer.flush();
        this.eventBuffer.stop();

        // Send session end with metrics
        const data = await this.request<EndSessionResponse>("POST", "/api/telemetry/session/end", {
            sessionId: this.currentSessionId,
            score: options.score,
            completionStatus: options.completionStatus || 'completed',
            derivedMetrics,
        });

        this.log("Session ended", data);
        this.currentSessionId = null;
        this.currentParticipantId = null;
        this.sessionStartedAt = null;
        return data;
    }

    // ================================================================
    //  AI PROXY
    // ================================================================

    /**
     * Generate an AI response through TrustPrism's proxy.
     * Automatically tracks the request and response.
     */
    private async aiGenerate(options: AIGenerateOptions): Promise<AIGenerateResponse> {
        if (!options.prompt) throw new Error("[TrustPrism] prompt is required");
        this.requireSession();

        const {
            prompt,
            systemPrompt,
            model = "gemini-2.5-flash-lite",
            provider = "gemini",
            temperature = 0.7,
            maxTokens = 300,
            metadata = {},
        } = options;

        // Track the AI request
        const requestEvent = this.pushEvent('ai_request', {
            requestType: 'custom',
            prompt,
            context: { systemPrompt, model, provider, ...metadata },
        } as AIRequestEvent);

        const result = await this.request<AIGenerateResponse>("POST", "/api/ai/generate", {
            sessionId: this.currentSessionId,
            prompt,
            systemPrompt,
            model,
            provider,
            temperature,
            maxTokens,
            metadata,
        });

        // Track the AI response
        this.pushEvent('ai_response', {
            requestId: requestEvent.event_id,
            response: result.response,
            model,
            provider,
            latencyMs: result.usage?.latencyMs,
            tokens: result.usage?.totalTokens,
        } as AIResponseEvent);

        this.log("AI response received", {
            model,
            tokens: result.usage?.totalTokens,
            latencyMs: result.usage?.latencyMs,
        });

        return result;
    }

    // ================================================================
    //  UTILITIES
    // ================================================================

    /** Get the current session ID (or null if no session is active). */
    public get sessionId(): string | null {
        return this.currentSessionId;
    }

    /** Check if a session is currently active. */
    public get isSessionActive(): boolean {
        return this.currentSessionId !== null;
    }

    /** Get the number of buffered events waiting to be flushed. */
    public get bufferedEventCount(): number {
        return this.eventBuffer.size;
    }

    /** Manually trigger a flush of buffered events. */
    public async flush(): Promise<number> {
        return this.eventBuffer.flush();
    }

    // ================================================================
    //  INTERNAL HELPERS
    // ================================================================

    /**
     * Push an event to the buffer and feed it to the metrics engine.
     */
    private pushEvent(category: string, data: Record<string, any>): BufferedEvent {
        this.requireSession();

        const sessionTimeMs = Date.now() - this.sessionStartMs;
        const sequence = ++this.eventSequence;
        const event = this.eventBuffer.push(
            this.currentSessionId!,
            category as any,
            sessionTimeMs,
            sequence,
            data,
        );

        // Feed to metrics engine for derived computation
        this.metricsEngine.ingest(event);

        return event;
    }

    /**
     * Flush events to the backend via HTTP POST.
     */
    private async flushEvents(events: BufferedEvent[]): Promise<FlushResponse> {
        if (events.length === 0) {
            return { received: 0, processedAt: new Date().toISOString() };
        }

        try {
            const response = await this.request<FlushResponse>("POST", "/api/telemetry/batch", {
                sessionId: this.currentSessionId,
                events,
                metrics: this.metricsEngine.getSnapshot(),
            });
            return response;
        } catch (err) {
            // If the batch endpoint doesn't exist, try sending events individually
            this.log("Batch endpoint failed, attempting individual sends", err);

            let received = 0;
            for (const event of events) {
                try {
                    await this.request("POST", "/api/telemetry/track", event);
                    received++;
                } catch {
                    // Individual event failed — will be retried by buffer
                    break;
                }
            }

            return { received, processedAt: new Date().toISOString() };
        }
    }

    /**
     * Build a complete session summary for export.
     */
    private buildSessionSummary(): SessionSummary {
        return {
            sessionId: this.currentSessionId || '',
            participantId: this.currentParticipantId || '',
            startedAt: this.sessionStartedAt || '',
            totalEvents: this.eventBuffer.size,
            metrics: this.metricsEngine.getSnapshot(),
            activityLog: [...this.eventBuffer.peek()],
        };
    }

    private requireSession(): void {
        if (!this.currentSessionId) {
            throw new Error("[TrustPrism] No active session. Call startSession() first.");
        }
    }

    private async request<T>(method: string, path: string, body?: any): Promise<T> {
        const url = `${this.baseUrl}${path}`;

        this.log(`${method} ${path}`, body);

        const response = await fetch(url, {
            method,
            headers: {
                "Content-Type": "application/json",
                "x-api-key": this.apiKey,
            },
            body: body ? JSON.stringify(body) : undefined,
        });

        if (!response.ok) {
            let errorBody: any;
            try {
                errorBody = await response.json();
            } catch {
                errorBody = { error: await response.text() };
            }
            const errorMsg = errorBody.error || `HTTP ${response.status}`;
            throw new Error(`[TrustPrism] ${method} ${path} failed: ${errorMsg}`);
        }

        return response.json() as Promise<T>;
    }

    private log(message: string, data?: any): void {
        if (this.debug) {
            // eslint-disable-next-line no-console
            console.log(`[TrustPrism] ${message}`, data || "");
        }
    }
}
