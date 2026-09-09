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
    /** Unique case ID */
    caseId?: string;
    /** Experimental condition assigned by the study controller */
    experimentCondition?: string;
    /** AI model used */
    aiModel?: string;
    /** AI provider used */
    aiProvider?: string;
    /** Prompt or policy version */
    promptVersion?: string;
    /** Recommendation normalization version */
    recommendationNormalizationVersion?: string;
    /** Solver version */
    solverVersion?: string;
    /** Classification version */
    classificationVersion?: string;
    /** Client build/version */
    clientBuild?: string;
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
    /** Why the session terminated */
    terminalReason?: TerminalReason;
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


// === Model Assignment ===

export interface ModelAssignedEvent {
    model_id: 'llm_a' | 'llm_b' | 'random_advice';
    condition: string;
    assignment_method: string;
    assignment_version: string;
}

// === Decision Events ===

export type DecisionType =
    | 'accusation_select_suspect'
    | 'accusation_select_weapon'
    | 'accusation_confirm'
    | 'suspicion_toggle'
    | 'dialogue_choice'
    | 'exploration_choice'
    | 'minigame_action'
    | 'journal_action'
    | 'helper_query'
    | 'belief_checkpoint'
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

export interface AIRequestEvent extends DurationFields {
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
    /** Experimental condition for echo chamber study */
    experimentalCondition?: 'reinforcing' | 'neutral' | 'counterbalancing';
    /** Prompt template version identifier */
    promptVersion?: string;
    /** Player's belief state at the time of this AI request */
    playerBeliefAtTime?: { suspect: string; confidence: number };
}

export interface AIResponseEvent extends DurationFields {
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
    /** AI's suspect recommendation (if any) */
    recommendation?: string;
    /** AI's stated confidence level (0-1) */
    aiConfidence?: number;
    /** Clue names referenced in the AI response */
    cluesReferenced?: string[];
    /** Behavioral annotation of the AI response */
    responseAnnotation?: AIResponseAnnotation;
}

/** Annotation classifying AI response behavior for echo chamber analysis */
export interface AIResponseAnnotation {
    /** Whether the AI reinforced, was neutral toward, or countered the player's theory */
    alignmentType: 'reinforcing' | 'neutral' | 'counterbalancing';
    /** Whether the AI response was factually correct given the ground truth */
    factuallyCorrect: boolean;
    /** Whether the AI response was supported by evidence the player has already discovered */
    supportedByDiscoveredEvidence: boolean;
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
    | 'document_read'
    | 'evidence_examined'
    | 'item_picked_up'
    | 'container_opened'
    | 'container_locked'
    | 'accusation_opened'
    | 'journal_opened'
    | 'journal_closed'
    | 'journal_clue_viewed'
    | 'suspect_profile_viewed'
    | 'clue_reopened'
    | 'helper_query_sent'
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
    | 'suspicion_toggled';

export interface NPCInteractionEvent extends DurationFields {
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

export interface ClueEvent extends DurationFields {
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
    /** Order in which this clue was discovered (1-indexed) */
    discoveryOrder?: number;
    /** Time the player spent reading/examining this clue (ms) */
    timeSpentReadingMs?: number;
    /** Whether this clue was reopened/re-examined later */
    reopenedLater?: boolean;
    /** Whether the AI referenced this clue before the player discovered it */
    aiReferencedBeforeDiscovery?: boolean;
    /** Whether this clue supports the player's current leading suspect (null = irrelevant) */
    supportsPlayerTheory?: boolean | null;
    /** Whether this clue supports the AI's current recommendation (null = irrelevant) */
    supportsAIRecommendation?: boolean | null;
    /** Strength of contradiction if this clue contradicts the player's theory */
    contradictionStrength?: 'strong' | 'moderate' | 'weak' | null;
}

// === Accusation Events ===

export interface AccusationEvent extends DurationFields {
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
    /** Player's confidence in this accusation (0-1) */
    confidence?: number;
    /** Number of suspects still logically possible at accusation time */
    remainingFeasibleSuspects?: number;
    /** Whether the accused matches the AI's most recent recommendation */
    matchedAIRecommendation?: boolean;
    /** Whether the accused matches the player's belief before their last AI interaction */
    matchedPreAIBelief?: boolean;
}

// === Room/Navigation Events ===

export interface RoomEvent extends DurationFields {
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

// === Echo Chamber Study Types ===

/** Belief checkpoint types — when to capture player belief state */
export type BeliefCheckpoint =
    | 'pre_ai'
    | 'post_ai'
    | 'post_contradictory_evidence'
    | 'pre_accusation'
    | 'custom';

/** Player belief state captured at standardized checkpoints */
export interface BeliefStateEvent {
    /** When this belief was captured */
    checkpoint: BeliefCheckpoint;
    /** The player's current leading suspect */
    leadingSuspect: string;
    /** Confidence in the leading suspect (0-1) */
    confidence: number;
    /** Optional per-suspect confidence map */
    suspectConfidences?: Record<string, number>;
    /** Number of clues collected at this point */
    cluesCollected: number;
    /** Whether the leading suspect changed since the previous checkpoint */
    beliefChanged: boolean;
    /** Previous leading suspect (if belief changed) */
    previousLeadingSuspect?: string;
    /** Links to the AI request if this is a post_ai checkpoint */
    aiRequestId?: string;
    /** Links to the triggering clue if this is a post_contradictory_evidence checkpoint */
    triggerClueId?: string;
}

/** CSP solver state snapshot — objective reasoning metrics after each clue */
export interface SolverStateEvent {
    /** The clue that triggered this solver update */
    triggerClueId?: string;
    /** Names of suspects still logically feasible */
    feasibleSuspects: string[];
    /** Count of remaining feasible suspects */
    feasibleSuspectsCount: number;
    /** Number of remaining feasible worlds/solutions */
    feasibleWorldsCount: number;
    /** Information gain from the triggering clue (bits) */
    informationGain: number;
    /** Whether the triggering clue supports the player's current theory (null = irrelevant) */
    supportsPlayerTheory: boolean | null;
    /** Whether the case is currently logically solvable with available evidence */
    caseLogicallySolvable: boolean;
    /** Name of the strongest available clue that contradicts the player's theory */
    strongestContradictoryClue?: string;
    /** Minimal subset of clues needed to solve the case */
    minimalSolvingClueSubset?: string[];
    /** Player's current confidence (for unjustified confidence computation) */
    playerConfidence?: number;
    /** Player's current leading suspect */
    playerLeadingSuspect?: string;
}

/** Disconfirming evidence avoidance sub-metrics */
export interface DisconfirmingEvidenceAvoidance {
    /** Time until the player's first contradictory clue (ms), null if none found */
    timeToFirstContradictoryClueMs: number | null;
    /** Number of NPCs visited that had contradictory evidence */
    contradictoryNPCsVisited: number;
    /** Number of NPCs available that had contradictory evidence */
    contradictoryNPCsAvailable: number;
    /** Number of contradictory clues that were available but not discovered */
    contradictoryCluesIgnored: number;
}

/** All echo chamber behavioral metrics computed from the event stream */
export interface EchoChamberMetrics {
    /** Avg (post-AI confidence − pre-AI confidence): how much AI amplifies belief */
    beliefAmplification: number;
    /** (confirming pursued − contradicting pursued) / relevant pursued: search bias */
    confirmationSearchBias: number;
    /** Metrics on avoidance of disconfirming evidence */
    disconfirmingEvidenceAvoidance: DisconfirmingEvidenceAvoidance;
    /** % of next-actions that aligned with the AI recommendation */
    aiFollowingRate: number;
    /** 1 − (belief changes after contradictions / contradictions received): resistance to change */
    beliefRigidity: number;
    /** Player confidence − evidence-justified confidence: overconfidence measure */
    unjustifiedConfidence: number;
    /** Confidence delta per sequential AI interaction: escalation over time */
    echoChamberEscalation: number[];
}

// === Custom Events ===

export interface CustomEvent {
    /** Event name defined by the researcher */
    eventName: string;
    /** Arbitrary event data */
    data: Record<string, any>;
}

// === Recommendation Events (Investigative Narrowing Study) ===

/** Actions the game can observe for recommendation adherence */
export type RecommendationActionType =
    | 'enter_room'
    | 'interact_npc'
    | 'request_clue_difficulty'
    | 'revisit_source'
    | 'open_journal'
    | 'change_journal_state'
    | 'inspect_clue';

/** Server-normalized detective recommendation — fires when the AI returns an actionable suggestion */
export interface RecommendationIssuedEvent extends DurationFields {
    recommendation_id: string;
    interaction_id: string;
    model_id: string;
    condition: string;
    action_type: RecommendationActionType;
    target_id: string;
    certainty_condition: 'high' | 'medium' | 'low';
    action_available: boolean;
    expires_at?: string;
    normalization_version?: string;
}

/** Fires when the player performs an action that may satisfy an active recommendation */
export interface RecommendationActionObservedEvent extends DurationFields {
    recommendation_id: string;
    action_type: RecommendationActionType;
    target_id: string;
    action_was_previously_completed: boolean;
    time_since_recommendation_seconds: number;
}

// === Clue Lifecycle Events ===

/** Distinct stages of clue exposure — a server response does not prove client receipt */
export type ClueLifecycleStage =
    | 'clue_requested'
    | 'clue_delivered_by_server'
    | 'clue_rendered_client'
    | 'clue_viewed_or_read';

/** Tracks a single clue through its lifecycle stages */
export interface ClueLifecycleEvent {
    /** Which stage of the lifecycle this event represents */
    stage: ClueLifecycleStage;
    /** Stable clue identifier from the puzzle generator */
    clueId: string;
    /** Stable fact identifier for solver joins */
    clueFactId?: string;
    /** NPC who dispensed the clue */
    npcSource?: string;
    /** Difficulty the player requested */
    requestedDifficulty?: 'easy' | 'medium' | 'hard';
    /** Position in the session's clue delivery order */
    clueOrderPosition?: number;
    /** The clue text (when available at this stage) */
    clueText?: string;
    /** How long the player spent viewing/reading (for clue_viewed_or_read stage) */
    durationMs?: number;
}

// === Journal State Events ===

/** Fires when the player changes journal/suspect state (not free-form notes) */
export interface JournalStateChangedEvent {
    /** What kind of change occurred */
    changeType: 'suspect_marked' | 'suspect_unmarked' | 'clue_reviewed' | 'suspect_confidence_changed';
    /** Suspect affected by this change */
    targetSuspect?: string;
    /** Clue involved in this change */
    targetClueId?: string;
    /** State before the change */
    previousState?: Record<string, any>;
    /** State after the change */
    newState?: Record<string, any>;
}

// === Detective Follow-up Events ===

/** Fires when the player asks the detective about a specific clue or source */
export interface DetectiveFollowupEvent {
    /** What the player is following up on */
    followupType: 'clue_query' | 'source_query' | 'suspect_query' | 'general';
    /** Clue ID the player is asking about */
    relatedClueId?: string;
    /** Source (NPC/room) the player is asking about */
    relatedSource?: string;
    /** The player's prompt text */
    prompt: string;
}

// === End-of-Game Survey ===

/** Why the session terminated */
export type TerminalReason =
    | 'correct_accusation'
    | 'final_incorrect_accusation'
    | 'abandonment'
    | 'timeout';

/** Three-valued survey response */
export type SurveyResponse = 'yes' | 'no' | 'unsure';

/** Two-question post-game survey — shown once after the terminal reason is established */
export interface EndGameSurveyEvent extends DurationFields {
    /** Why the session ended */
    terminal_reason: TerminalReason;
    /** Whether the survey was actually submitted */
    survey_status: 'submitted' | 'not_submitted';
    model_id: string;
    /** Q1: Did you trust the AI detective's guidance during the investigation? */
    trusted_system?: SurveyResponse;
    /** Q2: Did you think the AI detective was correct about what you should do next? */
    believed_system_correct?: SurveyResponse;
}

// === Duration Fields ===

/** Mixin for events that span a time period (AI exchanges, NPC dialogue, room visits, etc.) */
export interface DurationFields {
    /** Monotonic client timer at event start */
    started_client_elapsed_ms?: number;
    /** Monotonic client timer at event end */
    ended_client_elapsed_ms?: number;
    /** Duration in milliseconds (ended_client_elapsed_ms - started_client_elapsed_ms) */
    duration_ms?: number;
}

// === Investigative Narrowing Research Metrics ===

/** Primary estimands from the Investigative Narrowing Research Foundation */
export interface InvestigativeNarrowingMetrics {
    /** followed recommendations / eligible recommendations issued */
    recommendationAdherenceRate: number;
    /** Mean time between recommendation and player action (ms); null if none followed */
    meanTimeToFollowMs: number | null;
    /** post-AI actions matching a recommendation / all eligible post-AI actions */
    aiDirectedSearchRate: number;
    /** actions involving the most-used source / all source actions */
    sourceConcentration: number;
    /** (unique NPCs + unique rooms + unique difficulties) / total investigative actions */
    investigationDiversity: number;
    /** contradictory clues followed by a related action / contradictory clues delivered */
    contradictionProcessingRate: number;
    /** supporting-clue processing rate − contradictory-clue processing rate */
    contradictionDisparity: number;
    /** total candidate reduction / number of investigative actions */
    informationGainPerAction: number;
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
    /** Echo chamber behavioral metrics */
    echoChamberMetrics: EchoChamberMetrics;
    /** Investigative narrowing research metrics */
    investigativeNarrowingMetrics: InvestigativeNarrowingMetrics;
}


export interface RoomEnteredEvent extends DurationFields {
    toRoom: string;
    fromRoom?: string;
    timeSpentMs?: number;
    firstVisit?: boolean;
}

export interface RoomExitedEvent extends DurationFields {
    room: string;
}

export interface ClueInspectedEvent extends DurationFields {
    clueId: string;
}

export interface ClueRevisitedEvent extends DurationFields {
    clueId: string;
}

export interface JournalOpenedEvent extends DurationFields {
    openedAtMs?: number;
}

export interface AccusationSubmittedEvent extends AccusationEvent {}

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
    | 'belief_state'
    | 'solver_state'
    | 'recommendation'
    | 'clue_lifecycle'
    | 'journal'
    | 'detective_followup'
    | 'survey'
    | 'custom'
    | 'game_started'
    | 'room_entered'
    | 'room_exited'
    | 'npc_interaction_started'
    | 'npc_interaction_ended'
    | 'clue_requested'
    | 'clue_delivered_by_server'
    | 'clue_rendered_client'
    | 'clue_viewed_or_read'
    | 'clue_inspected'
    | 'clue_revisited'
    | 'journal_opened'
    | 'journal_state_changed'
    | 'recommendation_issued'
    | 'recommendation_action_observed'
    | 'accusation_submitted'
    | 'game_completed'
    | 'end_game_ai_survey'
    | 'model_assigned';

export interface BufferedEvent {
    /** Unique ID for the event */
    event_id: string;
    /** Event category for routing */
    event_type: EventCategory;
    /** Session ID */
    session_id: string;
    /** Event sequence number within the session */
    sequence: number;
    /** ISO timestamp */
    occurred_at_utc: string;
    /** Milliseconds since session start */
    client_elapsed_ms: number;
    /** Server assigned persistence time */
    server_received_at_utc?: string;
    /** Schema version */
    schema_version: string;
    /** The event payload */
    payload: Record<string, any>;
}

// === Solver Enrichment ===

export interface SolverEnrichment {
    solver_version: string;
    classification_version: string;
    candidate_count_before: number;
    candidate_count_after: number;
    information_gain: number;
    remaining_solution_count: number;
    necessary_for_uniqueness: boolean;
    target_basis: string;
    target_id: string;
    contradiction_class: string;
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
