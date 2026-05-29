import {
    TrustPrismConfig,
    StartSessionOptions,
    StartSessionResponse,
    EndSessionOptions,
    EndSessionResponse,
    AIGenerateOptions,
    AIGenerateResponse,
    TrackEventResponse
} from './types';

export class TrustPrismSDK {
    private apiKey: string;
    private baseUrl: string;
    private currentSessionId: string | null;
    private debug: boolean;

    /** AI submodule */
    public ai: {
        generate: (options: AIGenerateOptions) => Promise<AIGenerateResponse>;
    };

    /**
     * Initialize a new TrustPrismSDK instance.
     */
    constructor(config: TrustPrismConfig) {
        if (!config.apiKey) throw new Error("[TrustPrism] apiKey is required");

        this.apiKey = config.apiKey;
        this.baseUrl = (config.baseUrl || "http://localhost:5000").replace(/\/$/, "");
        this.currentSessionId = null;
        this.debug = config.debug || false;

        this.ai = {
            generate: this.aiGenerate.bind(this)
        };

        this.log("Initialized", { baseUrl: this.baseUrl });
    }

    //  SESSION MANAGEMENT

    /**
     * Start a new game session for a participant.
     * Must be called before trackEvent() or ai.generate().
     */
    public async startSession(options: StartSessionOptions): Promise<StartSessionResponse> {
        if (!options.participantId) throw new Error("[TrustPrism] participantId is required");

        const data = await this.request<StartSessionResponse>("POST", "/api/telemetry/session/start", {
            participantId: options.participantId
        });

        this.currentSessionId = data.sessionId;
        this.log("Session started", data);
        return data;
    }

    /**
     * End the current game session.
     */
    public async endSession(options: EndSessionOptions = {}): Promise<EndSessionResponse> {
        this.requireSession();

        const data = await this.request<EndSessionResponse>("POST", "/api/telemetry/session/end", {
            sessionId: this.currentSessionId,
            score: options.score
        });

        this.log("Session ended", data);
        this.currentSessionId = null;
        return data;
    }

    //  EVENT TRACKING

    /**
     * Track a game event. Writes to TrustPrism activity logs.
     */
    public async trackEvent(eventType: string, data: Record<string, any> = {}): Promise<TrackEventResponse> {
        if (!eventType) throw new Error("[TrustPrism] eventType is required");
        this.requireSession();

        const result = await this.request<TrackEventResponse>("POST", "/api/telemetry/track", {
            sessionId: this.currentSessionId,
            eventType,
            data
        });

        this.log(`Event tracked: ${eventType}`, result);
        return result;
    }

    //  AI PROXY

    /**
     * Generate an AI response through TrustPrism's proxy.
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
            metadata = {}
        } = options;

        const result = await this.request<AIGenerateResponse>("POST", "/api/ai/generate", {
            sessionId: this.currentSessionId,
            prompt,
            systemPrompt,
            model,
            provider,
            temperature,
            maxTokens,
            metadata
        });

        this.log("AI response received", {
            model,
            tokens: result.usage?.totalTokens,
            latencyMs: result.usage?.latencyMs
        });

        return result;
    }

    //  UTILITIES

    /**
     * Get the current session ID (or null if no session is active).
     */
    public get sessionId(): string | null {
        return this.currentSessionId;
    }

    /**
     * Check if a session is currently active.
     */
    public get isSessionActive(): boolean {
        return this.currentSessionId !== null;
    }

    //  INTERNAL HELPERS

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
                "x-api-key": this.apiKey
            },
            body: body ? JSON.stringify(body) : undefined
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
