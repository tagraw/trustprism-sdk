export interface TrustPrismConfig {
    /** Your TrustPrism API key (tp_dev_... or tp_prod_...) */
    apiKey: string;
    /** TrustPrism backend URL (default: http://localhost:5000) */
    baseUrl?: string;
    /** Enable console logging (default: false) */
    debug?: boolean;
}

export interface StartSessionOptions {
    /** UUID of the participant/player */
    participantId: string;
}

export interface EndSessionOptions {
    /** Final score for this session */
    score?: number;
}

export interface AIGenerateOptions {
    /** The prompt text */
    prompt: string;
    /** System instruction for the LLM */
    systemPrompt?: string;
    /** LLM model (default: "gemini-2.5-flash-lite") */
    model?: string;
    /** LLM provider (default: "google") */
    provider?: string;
    /** Sampling temperature (default: 0.7) */
    temperature?: number;
    /** Max response tokens (default: 1024) */
    maxTokens?: number;
    /** Extra metadata to attach to the log */
    metadata?: Record<string, any>;
}

export interface StartSessionResponse {
    sessionId: string;
    startedAt: string;
}

export interface EndSessionResponse {
    sessionId: string;
    endedAt: string;
    score?: number;
}

export interface TrackEventResponse {
    eventId: string;
    trackedAt: string;
}

export interface AIUsageResponse {
    totalTokens?: number;
    latencyMs?: number;
}

export interface AIGenerateResponse {
    response: string;
    usage: AIUsageResponse;
    logId: string;
}
