import { TrustPrismConfig, StartSessionOptions, StartSessionResponse, EndSessionOptions, EndSessionResponse, AIGenerateOptions, AIGenerateResponse, TrackEventResponse } from './types';
export declare class TrustPrismSDK {
    private apiKey;
    private baseUrl;
    private currentSessionId;
    private debug;
    /** AI submodule */
    ai: {
        generate: (options: AIGenerateOptions) => Promise<AIGenerateResponse>;
    };
    /**
     * Initialize a new TrustPrismSDK instance.
     */
    constructor(config: TrustPrismConfig);
    /**
     * Start a new game session for a participant.
     * Must be called before trackEvent() or ai.generate().
     */
    startSession(options: StartSessionOptions): Promise<StartSessionResponse>;
    /**
     * End the current game session.
     */
    endSession(options?: EndSessionOptions): Promise<EndSessionResponse>;
    /**
     * Track a game event. Writes to TrustPrism activity logs.
     */
    trackEvent(eventType: string, data?: Record<string, any>): Promise<TrackEventResponse>;
    /**
     * Generate an AI response through TrustPrism's proxy.
     */
    private aiGenerate;
    /**
     * Get the current session ID (or null if no session is active).
     */
    get sessionId(): string | null;
    /**
     * Check if a session is currently active.
     */
    get isSessionActive(): boolean;
    private requireSession;
    private request;
    private log;
}
