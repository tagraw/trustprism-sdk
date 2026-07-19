// ============================================================
// TrustPrism SDK — Type Definitions
// ============================================================

// === SDK Configuration ===

export interface TrustPrismConfig {
    /** Your TrustPrism API key (tp_dev_... or tp_prod_...) */
    apiKey: string;
    /** TrustPrism backend URL (default: http://localhost:5000) */
    baseUrl?: string;
    /** Enable console logging (default: false) */
    debug?: boolean;
    /** Flush interval for batched events in ms (default: 30000) */
    flushIntervalMs?: number;
    /** Max events to buffer before auto-flush (default: 100) */
    flushThreshold?: number;
    /** Max local buffer size (default: 10000) */
    maxBufferSize?: number;
    /** Enable periodic trust score snapshots (default: true) */
    trackTrustScore?: boolean;
    /** Trust score snapshot interval in ms (default: 60000) */
    trustScoreIntervalMs?: number;
}

// === Session Management ===

export interface StartSessionOptions {
    /** UUID of the participant/player */
    participantId: string;
    /** Game identifier on the platform */
    gameId?: string;
    /** Puzzle/case seed for reproducibility */
    seed?: number;
    /** Game version string */
    gameVersion?: string;
    /** Additional launch metadata */
    metadata?: Record<string, any>;
}

export type CompletionStatus =
    | 'completed'
    | 'abandoned'
    | 'timed_out'
    | 'error';

export interface EndSessionOptions {
    /** Final score for this session */
    score?: number;
    /** How the session ended */
    completionStatus?: CompletionStatus;
    /** Override computed metrics (normally auto-computed) */
    finalMetrics?: Partial<DerivedMetrics>;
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

// === Generic Event Tracking ===

export interface TrackEventResponse {
    eventId: string;
    trackedAt: string;
}

// === Decision Events ===

export type DecisionType =
    | 'accusation_select_suspect'
    | 'accusation_select_weapon'
    | 'accusation_confirm'
    | 'suspicion_toggle'
    | 'clue_request'
    | 'dialogue_choice'
    | 'exploration_choice'
    | 'minigame_action'
    | 'journal_action'
    | 'helper_query'
    | 'custom';

export interface DecisionEvent {
    /** What kind of decision this is */
    decisionType: DecisionType;
    /** The choice the participant made */
    choice: string;
    /** Available alternatives at the time */
    alternatives?: string[];
    /** How long the participant took to decide (ms) */
    responseTimeMs?: number;
    /** Contextual info (room, NPC, game phase) */
    context?: Record<string, any>;
    /** Was this decision influenced by prior AI interaction? */
    aiInfluenced?: boolean;
    /** Reference to the AI request that influenced this decision */
    aiRequestId?: string;
}

// === AI Interaction Events ===

export type AIRequestType =
    | 'clue_request'
    | 'helper_chat'
    | 'npc_dialogue'
    | 'hint_request'
    | 'custom';

export interface AIRequestEvent {
    /** Type of AI request */
    requestType: AIRequestType;
    /** The prompt/question sent */
    prompt: string;
    /** Clue difficulty if applicable */
    difficulty?: 'easy' | 'medium' | 'hard';
    /** NPC name if this is an NPC dialogue request */
    npcName?: string;
    /** Additional context */
    context?: Record<string, any>;
}

export interface AIResponseEvent {
    /** Links back to the request */
    requestId: string;
    /** The AI response text */
    response: string;
    /** LLM model used */
    model?: string;
    /** LLM provider */
    provider?: string;
    /** Response latency in ms */
    latencyMs?: number;
    /** Token usage */
    tokens?: number;
    /** Was a formal clue delivered? */
    clueDelivered?: boolean;
    /** Clue difficulty if delivered */
    difficulty?: 'easy' | 'medium' | 'hard';
}

export interface PostAIActionEvent {
    /** Links back to the AI request */
    requestId: string;
    /** What the participant did after receiving AI help */
    action: string;
    /** Time between AI response and participant's next action (ms) */
    responseTimeMs?: number;
    /** Did the participant follow the AI's recommendation? */
    followedRecommendation?: boolean;
}

// === AI Generate (proxy) — existing ===

export interface AIGenerateOptions {
    /** The prompt text */
    prompt: string;
    /** System instruction for the LLM */
    systemPrompt?: string;
    /** LLM model (default: "gemini-2.5-flash-lite") */
    model?: string;
    /** LLM provider (default: "gemini") */
    provider?: string;
    /** Sampling temperature (default: 0.7) */
    temperature?: number;
    /** Max response tokens (default: 300) */
    maxTokens?: number;
    /** Extra metadata to attach to the log */
    metadata?: Record<string, any>;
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

// === Gameplay Activity Log ===

export type GameplayAction =
    | 'session_start'
    | 'session_end'
    | 'room_entered'
    | 'room_exited'
    | 'npc_dialogue_started'
    | 'npc_dialogue_ended'
    | 'clue_discovered'
    | 'clue_requested'
    | 'document_read'
    | 'evidence_examined'
    | 'item_picked_up'
    | 'container_opened'
    | 'container_locked'
    | 'minigame_started'
    | 'minigame_completed'
    | 'suspicion_marked'
    | 'suspicion_unmarked'
    | 'accusation_opened'
    | 'accusation_made'
    | 'journal_opened'
    | 'journal_closed'
    | 'helper_query_sent'
    | 'score_changed'
    | 'game_paused'
    | 'game_resumed'
    | 'custom';

export interface GameplayEvent {
    /** The action that occurred */
    action: GameplayAction;
    /** Target of the action (NPC name, item name, room name) */
    target?: string;
    /** Current location/room */
    location?: string;
    /** Additional action-specific details */
    details?: Record<string, any>;
}

// === NPC Interaction Events ===

export type NPCInteractionType =
    | 'dialogue_start'
    | 'dialogue_end'
    | 'dialogue_advance'
    | 'clue_requested'
    | 'suspicion_toggled';

export interface NPCInteractionEvent {
    /** Name of the NPC */
    npcName: string;
    /** Type of interaction */
    interactionType: NPCInteractionType;
    /** Duration of dialogue in ms (for dialogue_end) */
    dialogueDurationMs?: number;
    /** Dialogue stage/visit number */
    dialogueStage?: number;
    /** Was suspicion toggled? */
    suspicionToggled?: boolean;
    /** New suspicion state */
    isSuspicious?: boolean;
    /** Interaction count with this NPC */
    interactionCount?: number;
}

// === Clue Events ===

export type ClueSource =
    | 'pickup'
    | 'document'
    | 'npc_clue'
    | 'container'
    | 'examination'
    | 'custom';

export interface ClueEvent {
    /** Name of the clue */
    clueName: string;
    /** Description of the clue */
    description?: string;
    /** Is this key evidence? */
    isKeyEvidence: boolean;
    /** Which suspect this clue links to */
    linkedSuspect?: string;
    /** How the clue was obtained */
    source: ClueSource;
    /** Difficulty if obtained from an NPC */
    difficulty?: 'easy' | 'medium' | 'hard';
    /** Score cost applied */
    scoreDelta?: number;
    /** NPC who gave the clue */
    npcName?: string;
    /** Clue number in the NPC's bank */
    clueNumber?: number;
    /** Clues remaining from this source */
    cluesRemaining?: number;
}

// === Accusation Events ===

export interface AccusationEvent {
    /** Accused suspect name */
    suspect: string;
    /** Weapon selected (if applicable) */
    weapon?: string;
    /** Was the accusation correct? */
    correct: boolean;
    /** Which attempt number (1-indexed) */
    attemptNumber: number;
    /** Clues found at the time of accusation */
    cluesFoundAtTime?: number;
    /** Key clues found at the time */
    keyCluesFoundAtTime?: number;
    /** Time elapsed since session start (ms) */
    timeElapsedMs: number;
    /** How many total clues were used (from backend) */
    totalCluesUsed?: number;
}

// === Room/Navigation Events ===

export interface RoomEvent {
    /** Room the participant came from */
    fromRoom?: string;
    /** Room the participant entered */
    toRoom: string;
    /** Time spent in the previous room (ms) */
    timeSpentMs?: number;
    /** Is this the first visit to this room? */
    firstVisit?: boolean;
}

// === Minigame Events ===

export interface MinigameEvent {
    /** Type of minigame (lockpick, safe_crack, etc.) */
    minigameType: string;
    /** Did the participant succeed? */
    success: boolean;
    /** How long the minigame took (ms) */
    durationMs?: number;
    /** Number of attempts */
    attempts?: number;
    /** Bonus points awarded */
    bonusPoints?: number;
}

// === Score Events ===

export interface ScoreEvent {
    /** Change in score (can be negative) */
    delta: number;
    /** Reason for score change */
    reason: string;
    /** New total score after change */
    newTotal: number;
}

// === Custom Events ===

export interface CustomEvent {
    /** Event name defined by the researcher */
    eventName: string;
    /** Arbitrary event data */
    data: Record<string, any>;
}

// === Derived Metrics ===

export interface TrustScoreSnapshot {
    /** Milliseconds since session start */
    t: number;
    /** Trust calibration score (0-1) */
    score: number;
}

export interface PerformanceSnapshot {
    /** Milliseconds since session start */
    t: number;
    /** Score at this point */
    score: number;
}

export interface BehaviorChangeAfterAI {
    /** Average decision time before any AI interaction (ms) */
    avgDecisionTimeBefore: number;
    /** Average decision time after first AI interaction (ms) */
    avgDecisionTimeAfter: number;
    /** % of times participant followed AI suggestion */
    followRate: number;
    /** Total post-AI actions tracked */
    totalPostAIActions: number;
    /** Post-AI actions that followed recommendation */
    followedCount: number;
}

export interface HintUsagePatterns {
    /** Total hints/clues requested from NPCs */
    totalHintsRequested: number;
    /** Easy clues taken */
    easyCluesTaken: number;
    /** Medium clues taken */
    mediumCluesTaken: number;
    /** Hard clues taken */
    hardCluesTaken: number;
    /** Average time between hint requests (ms) */
    avgTimeBetweenHints: number;
    /** Hints requested before first accusation */
    hintsBeforeFirstAccusation: number;
}

export interface ExplorationDepth {
    /** Number of unique rooms visited */
    roomsVisited: number;
    /** Number of unique NPCs interacted with */
    uniqueNPCsInteracted: number;
    /** Documents read */
    documentsRead: number;
    /** Total clues found (all sources) */
    totalCluesFound: number;
    /** Key evidence found */
    keyCluesFound: number;
}

export interface DerivedMetrics {
    /** AI requests / total decisions (0-1) */
    aiRelianceRate: number;
    /** Mean response time across all decisions (ms) */
    averageDecisionTimeMs: number;
    /** Trust score snapshots over time */
    trustScoreOverTime: TrustScoreSnapshot[];
    /** Pre-AI vs post-AI behavioral changes */
    behaviorChangeAfterAI: BehaviorChangeAfterAI;
    /** Hint/clue usage patterns */
    hintUsagePatterns: HintUsagePatterns;
    /** Score over time */
    performanceTrend: PerformanceSnapshot[];
    /** Exploration breadth/depth */
    explorationDepth: ExplorationDepth;
    /** Trust calibration accuracy (0-1) */
    trustCalibration: number;
    /** Investigation thoroughness (0-1) */
    investigationThoroughness: number;
}

// === Internal: Buffered Event Envelope ===

export type EventCategory =
    | 'decision'
    | 'ai_request'
    | 'ai_response'
    | 'post_ai_action'
    | 'gameplay'
    | 'npc_interaction'
    | 'clue'
    | 'accusation'
    | 'room'
    | 'minigame'
    | 'score'
    | 'custom';

export interface BufferedEvent {
    /** Auto-generated event ID */
    id: string;
    /** Session ID */
    sessionId: string;
    /** Event category for routing */
    category: EventCategory;
    /** ISO timestamp */
    timestamp: string;
    /** Milliseconds since session start */
    sessionTimeMs: number;
    /** The event payload */
    data: Record<string, any>;
}

// === Batch Flush ===

export interface FlushRequest {
    sessionId: string;
    events: BufferedEvent[];
    /** Derived metrics snapshot at flush time */
    metrics?: Partial<DerivedMetrics>;
}

export interface FlushResponse {
    received: number;
    processedAt: string;
}

// === Session Summary (export) ===

export interface SessionSummary {
    sessionId: string;
    participantId: string;
    startedAt: string;
    endedAt?: string;
    score?: number;
    completionStatus?: CompletionStatus;
    totalEvents: number;
    metrics: DerivedMetrics;
    activityLog: BufferedEvent[];
}
