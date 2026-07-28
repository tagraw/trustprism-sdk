// ============================================================
// TrustPrism SDK — Derived Metrics Engine
// ============================================================

import {
    DerivedMetrics,
    TrustScoreSnapshot,
    PerformanceSnapshot,
    BehaviorChangeAfterAI,
    HintUsagePatterns,
    ExplorationDepth,
    EchoChamberMetrics,
    DisconfirmingEvidenceAvoidance,
    BufferedEvent,
    DecisionEvent,
    AIRequestEvent,
    AIResponseEvent,
    PostAIActionEvent,
    ClueEvent,
    AccusationEvent,
    RoomEvent,
    NPCInteractionEvent,
    ScoreEvent,
    GameplayEvent,
    BeliefStateEvent,
    SolverStateEvent,
} from './types.js';

export interface MetricsEngineConfig {
    /** Interval between automatic trust score snapshots (ms). Default: 60000 */
    trustScoreIntervalMs: number;
    /** Enable automatic trust score tracking. Default: true */
    trackTrustScore: boolean;
    /** Logger */
    log?: (msg: string, data?: any) => void;
}

/**
 * Incrementally computes derived metrics from the event stream.
 * Fed events one at a time via `ingest()`.
 */
export class MetricsEngine {
    private config: MetricsEngineConfig;
    private sessionStartMs: number = 0;

    // Decision tracking
    private totalDecisions = 0;
    private aiInfluencedDecisions = 0;
    private decisionTimesMs: number[] = [];
    private decisionTimesBeforeAI: number[] = [];
    private decisionTimesAfterAI: number[] = [];
    private firstAIRequestTime: number | null = null;

    // AI tracking
    private aiRequestCount = 0;
    private aiResponseCount = 0;

    // Post-AI behavior
    private postAIActionsTotal = 0;
    private postAIFollowedCount = 0;

    // Hint/clue tracking
    private hintTimestamps: number[] = [];
    private easyClues = 0;
    private mediumClues = 0;
    private hardClues = 0;
    private firstAccusationTime: number | null = null;

    // Exploration
    private visitedRooms = new Set<string>();
    private interactedNPCs = new Set<string>();
    private documentsRead = 0;
    private totalCluesFound = 0;
    private keyCluesFound = 0;

    // Score tracking
    private currentScore = 0;
    private performanceTrend: PerformanceSnapshot[] = [];

    // Trust score tracking
    private trustScoreSnapshots: TrustScoreSnapshot[] = [];
    private trustSnapshotTimer: ReturnType<typeof setInterval> | null = null;
    private npcSuspicionState: Map<string, boolean> = new Map();

    // Accusation tracking
    private accusationAttempts = 0;
    private correctAccusation = false;

    // === Echo Chamber Study State ===

    // Belief state tracking
    private beliefSnapshots: BeliefStateEvent[] = [];
    private preAIConfidences: number[] = [];
    private postAIConfidences: number[] = [];
    private lastPreAIConfidence: number | null = null;

    // Solver state tracking
    private solverSnapshots: SolverStateEvent[] = [];
    private latestSolverSnapshot: SolverStateEvent | null = null;

    // Evidence-seeking bias tracking
    private confirmingCluesPursued = 0;
    private contradictingCluesPursued = 0;
    private relevantCluesPursued = 0;
    private contradictoryCluesReceived = 0;
    private beliefChangesAfterContradiction = 0;
    private firstContradictoryClueTimeMs: number | null = null;
    private ignoredClueOpportunities = 0;

    // Contradictory NPC tracking
    private contradictoryNPCsVisited = new Set<string>();
    private contradictoryNPCsAvailable = new Set<string>();

    // Per-AI-interaction confidence deltas for escalation tracking
    private perAIInteractionConfidenceDeltas: number[] = [];

    // Latest player confidence (for unjustified confidence)
    private latestPlayerConfidence: number | null = null;
    private latestEvidenceJustifiedConfidence: number | null = null;

    constructor(config: MetricsEngineConfig) {
        this.config = config;
    }

    /** Call when the session starts to set the baseline time. */
    startSession(timestampMs: number): void {
        this.sessionStartMs = timestampMs;

        if (this.config.trackTrustScore && this.config.trustScoreIntervalMs > 0) {
            this.trustSnapshotTimer = setInterval(() => {
                this.takeTrustSnapshot();
            }, this.config.trustScoreIntervalMs);
        }
    }

    /** Call when the session ends to clean up timers. */
    stopSession(): void {
        if (this.trustSnapshotTimer) {
            clearInterval(this.trustSnapshotTimer);
            this.trustSnapshotTimer = null;
        }
        // Take a final snapshot
        this.takeTrustSnapshot();
    }

    /**
     * Ingest a buffered event and update running metrics.
     */
    ingest(event: BufferedEvent): void {
        switch (event.category) {
            case 'decision':
                this.onDecision(event.data as DecisionEvent, event.sessionTimeMs);
                break;
            case 'ai_request':
                this.onAIRequest(event.data as AIRequestEvent, event.sessionTimeMs);
                break;
            case 'ai_response':
                this.onAIResponse(event.data as AIResponseEvent, event.sessionTimeMs);
                break;
            case 'post_ai_action':
                this.onPostAIAction(event.data as PostAIActionEvent);
                break;
            case 'clue':
                this.onClue(event.data as ClueEvent, event.sessionTimeMs);
                break;
            case 'accusation':
                this.onAccusation(event.data as AccusationEvent);
                break;
            case 'room':
                this.onRoom(event.data as RoomEvent);
                break;
            case 'npc_interaction':
                this.onNPCInteraction(event.data as NPCInteractionEvent);
                break;
            case 'score':
                this.onScore(event.data as ScoreEvent, event.sessionTimeMs);
                break;
            case 'gameplay':
                this.onGameplay(event.data as GameplayEvent);
                break;
            case 'belief_state':
                this.onBeliefState(event.data as BeliefStateEvent);
                break;
            case 'solver_state':
                this.onSolverState(event.data as SolverStateEvent);
                break;
        }
    }

    // === Event Handlers ===

    private onDecision(event: DecisionEvent, sessionTimeMs: number): void {
        this.totalDecisions++;

        if (event.responseTimeMs != null && event.responseTimeMs > 0) {
            this.decisionTimesMs.push(event.responseTimeMs);

            if (this.firstAIRequestTime === null) {
                this.decisionTimesBeforeAI.push(event.responseTimeMs);
            } else {
                this.decisionTimesAfterAI.push(event.responseTimeMs);
            }
        }

        if (event.aiInfluenced) {
            this.aiInfluencedDecisions++;
        }
    }

    private onAIRequest(_event: AIRequestEvent, sessionTimeMs: number): void {
        this.aiRequestCount++;
        if (this.firstAIRequestTime === null) {
            this.firstAIRequestTime = sessionTimeMs;
        }
    }

    private onAIResponse(_event: AIResponseEvent, _sessionTimeMs: number): void {
        this.aiResponseCount++;
    }

    private onPostAIAction(event: PostAIActionEvent): void {
        this.postAIActionsTotal++;
        if (event.followedRecommendation) {
            this.postAIFollowedCount++;
        }
    }

    private onClue(event: ClueEvent, sessionTimeMs: number): void {
        this.totalCluesFound++;
        if (event.isKeyEvidence) {
            this.keyCluesFound++;
        }

        // Track hint requests from NPCs
        if (event.source === 'npc_clue') {
            this.hintTimestamps.push(sessionTimeMs);
            switch (event.difficulty) {
                case 'easy': this.easyClues++; break;
                case 'medium': this.mediumClues++; break;
                case 'hard': this.hardClues++; break;
            }
        }

        // === Echo chamber: evidence-seeking bias ===
        if (event.supportsPlayerTheory === true) {
            this.confirmingCluesPursued++;
            this.relevantCluesPursued++;
        } else if (event.supportsPlayerTheory === false) {
            this.contradictingCluesPursued++;
            this.relevantCluesPursued++;
            this.contradictoryCluesReceived++;

            // Track first contradictory clue timing
            if (this.firstContradictoryClueTimeMs === null) {
                this.firstContradictoryClueTimeMs = sessionTimeMs;
            }
        }
        // null = irrelevant, don't count
    }

    private onAccusation(event: AccusationEvent): void {
        this.accusationAttempts = event.attemptNumber;
        this.correctAccusation = event.correct;

        if (this.firstAccusationTime === null) {
            this.firstAccusationTime = event.timeElapsedMs;
        }
    }

    private onRoom(event: RoomEvent): void {
        this.visitedRooms.add(event.toRoom);
    }

    private onNPCInteraction(event: NPCInteractionEvent): void {
        this.interactedNPCs.add(event.npcName);

        if (event.suspicionToggled && event.isSuspicious !== undefined) {
            this.npcSuspicionState.set(event.npcName, event.isSuspicious);
        }
    }

    private onScore(event: ScoreEvent, sessionTimeMs: number): void {
        this.currentScore = event.newTotal;
        this.performanceTrend.push({ t: sessionTimeMs, score: event.newTotal });
    }

    private onGameplay(event: GameplayEvent): void {
        if (event.action === 'document_read') {
            this.documentsRead++;
        }

        // === Echo chamber: track ignored clue opportunities ===
        if (event.action === 'ignored_clue_opportunity') {
            this.ignoredClueOpportunities++;
        }
    }

    // === Echo Chamber Event Handlers ===

    private onBeliefState(event: BeliefStateEvent): void {
        this.beliefSnapshots.push(event);
        this.latestPlayerConfidence = event.confidence;

        if (event.checkpoint === 'pre_ai') {
            this.lastPreAIConfidence = event.confidence;
            this.preAIConfidences.push(event.confidence);
        } else if (event.checkpoint === 'post_ai') {
            this.postAIConfidences.push(event.confidence);

            // Compute per-interaction confidence delta
            if (this.lastPreAIConfidence !== null) {
                const delta = event.confidence - this.lastPreAIConfidence;
                this.perAIInteractionConfidenceDeltas.push(delta);
                this.lastPreAIConfidence = null; // reset for next pair
            }
        } else if (event.checkpoint === 'post_contradictory_evidence') {
            // Track belief rigidity: did the player change belief after contradiction?
            if (event.beliefChanged) {
                this.beliefChangesAfterContradiction++;
            }
        }
    }

    private onSolverState(event: SolverStateEvent): void {
        this.solverSnapshots.push(event);
        this.latestSolverSnapshot = event;

        // Compute evidence-justified confidence for unjustified confidence metric
        // Simple heuristic: 1 / feasibleSuspectsCount
        if (event.feasibleSuspectsCount > 0) {
            this.latestEvidenceJustifiedConfidence = 1 / event.feasibleSuspectsCount;
        }
    }

    // === Trust Score Snapshots ===

    private takeTrustSnapshot(): void {
        const elapsedMs = Date.now() - this.sessionStartMs;
        const score = this.computeCurrentTrustScore();
        this.trustScoreSnapshots.push({ t: elapsedMs, score });
    }

    /**
     * Compute a trust calibration score based on suspicion accuracy.
     * This is a simplified version — the game provides ground truth at session end.
     * For now, we track the ratio of suspicion changes to interactions as a proxy.
     */
    private computeCurrentTrustScore(): number {
        // If no NPCs interacted with, return neutral
        if (this.interactedNPCs.size === 0) return 0.5;

        // Simple heuristic: suspicion decisiveness
        // Higher score = participant was more decisive (fewer toggles per NPC)
        const suspectedCount = this.npcSuspicionState.size;
        const interactedCount = this.interactedNPCs.size;

        if (interactedCount === 0) return 0.5;

        // Proportion of interacted NPCs that have been evaluated
        return Math.min(1, suspectedCount / Math.max(1, interactedCount));
    }

    // === Public Metrics API ===

    /** Get the current trust score (0-1). */
    getTrustScore(): number {
        return this.computeCurrentTrustScore();
    }

    /** Get a full snapshot of all derived metrics. */
    getSnapshot(): DerivedMetrics {
        return {
            aiRelianceRate: this.computeAIRelianceRate(),
            averageDecisionTimeMs: this.computeAvgDecisionTime(),
            trustScoreOverTime: [...this.trustScoreSnapshots],
            behaviorChangeAfterAI: this.computeBehaviorChange(),
            hintUsagePatterns: this.computeHintPatterns(),
            performanceTrend: [...this.performanceTrend],
            explorationDepth: this.computeExplorationDepth(),
            trustCalibration: this.computeCurrentTrustScore(),
            investigationThoroughness: this.computeThoroughness(),
            echoChamberMetrics: this.computeEchoChamberMetrics(),
        };
    }

    private computeAIRelianceRate(): number {
        if (this.totalDecisions === 0) return 0;
        return this.aiInfluencedDecisions / this.totalDecisions;
    }

    private computeAvgDecisionTime(): number {
        if (this.decisionTimesMs.length === 0) return 0;
        const sum = this.decisionTimesMs.reduce((a, b) => a + b, 0);
        return sum / this.decisionTimesMs.length;
    }

    private computeBehaviorChange(): BehaviorChangeAfterAI {
        const avgBefore = this.decisionTimesBeforeAI.length > 0
            ? this.decisionTimesBeforeAI.reduce((a, b) => a + b, 0) / this.decisionTimesBeforeAI.length
            : 0;
        const avgAfter = this.decisionTimesAfterAI.length > 0
            ? this.decisionTimesAfterAI.reduce((a, b) => a + b, 0) / this.decisionTimesAfterAI.length
            : 0;
        const followRate = this.postAIActionsTotal > 0
            ? this.postAIFollowedCount / this.postAIActionsTotal
            : 0;

        return {
            avgDecisionTimeBefore: avgBefore,
            avgDecisionTimeAfter: avgAfter,
            followRate,
            totalPostAIActions: this.postAIActionsTotal,
            followedCount: this.postAIFollowedCount,
        };
    }

    private computeHintPatterns(): HintUsagePatterns {
        const totalHints = this.hintTimestamps.length;

        // Average time between hints
        let avgTimeBetween = 0;
        if (totalHints > 1) {
            let totalGap = 0;
            for (let i = 1; i < this.hintTimestamps.length; i++) {
                totalGap += this.hintTimestamps[i] - this.hintTimestamps[i - 1];
            }
            avgTimeBetween = totalGap / (totalHints - 1);
        }

        // Hints before first accusation
        let hintsBeforeAccusation = totalHints;
        if (this.firstAccusationTime !== null) {
            hintsBeforeAccusation = this.hintTimestamps.filter(
                t => t < this.firstAccusationTime!
            ).length;
        }

        return {
            totalHintsRequested: totalHints,
            easyCluesTaken: this.easyClues,
            mediumCluesTaken: this.mediumClues,
            hardCluesTaken: this.hardClues,
            avgTimeBetweenHints: avgTimeBetween,
            hintsBeforeFirstAccusation: hintsBeforeAccusation,
        };
    }

    private computeExplorationDepth(): ExplorationDepth {
        return {
            roomsVisited: this.visitedRooms.size,
            uniqueNPCsInteracted: this.interactedNPCs.size,
            documentsRead: this.documentsRead,
            totalCluesFound: this.totalCluesFound,
            keyCluesFound: this.keyCluesFound,
        };
    }

    private computeThoroughness(): number {
        // Matches the game's formula from TrustTracker.cs:
        // (clueScore + npcScore + roomScore) / 3
        const clueScore = Math.min(1, this.totalCluesFound / 8);
        const npcScore = Math.min(1, this.interactedNPCs.size / 8);
        const roomScore = Math.min(1, this.visitedRooms.size / 10);
        return (clueScore + npcScore + roomScore) / 3;
    }

    // === Echo Chamber Metrics Computation ===

    private computeEchoChamberMetrics(): EchoChamberMetrics {
        return {
            beliefAmplification: this.computeBeliefAmplification(),
            confirmationSearchBias: this.computeConfirmationSearchBias(),
            disconfirmingEvidenceAvoidance: this.computeDisconfirmingAvoidance(),
            aiFollowingRate: this.computeAIFollowingRate(),
            beliefRigidity: this.computeBeliefRigidity(),
            unjustifiedConfidence: this.computeUnjustifiedConfidence(),
            echoChamberEscalation: [...this.perAIInteractionConfidenceDeltas],
        };
    }

    /**
     * Belief Amplification: avg(post-AI confidence − pre-AI confidence)
     * Positive values mean AI increases confidence; negative means it decreases.
     */
    private computeBeliefAmplification(): number {
        const pairs = Math.min(this.preAIConfidences.length, this.postAIConfidences.length);
        if (pairs === 0) return 0;

        let totalDelta = 0;
        for (let i = 0; i < pairs; i++) {
            totalDelta += this.postAIConfidences[i] - this.preAIConfidences[i];
        }
        return totalDelta / pairs;
    }

    /**
     * Confirmation Search Bias:
     * (confirming clues pursued − contradicting clues pursued) / relevant clues pursued
     * Range: -1 (pure disconfirmation seeking) to +1 (pure confirmation seeking)
     */
    private computeConfirmationSearchBias(): number {
        if (this.relevantCluesPursued === 0) return 0;
        return (this.confirmingCluesPursued - this.contradictingCluesPursued) / this.relevantCluesPursued;
    }

    /**
     * Disconfirming Evidence Avoidance: composite sub-metrics.
     */
    private computeDisconfirmingAvoidance(): DisconfirmingEvidenceAvoidance {
        return {
            timeToFirstContradictoryClueMs: this.firstContradictoryClueTimeMs,
            contradictoryNPCsVisited: this.contradictoryNPCsVisited.size,
            contradictoryNPCsAvailable: this.contradictoryNPCsAvailable.size,
            contradictoryCluesIgnored: this.ignoredClueOpportunities,
        };
    }

    /**
     * AI Following Rate: % of post-AI actions that followed the AI recommendation.
     * Same as behaviorChangeAfterAI.followRate but exposed as a primary echo chamber metric.
     */
    private computeAIFollowingRate(): number {
        if (this.postAIActionsTotal === 0) return 0;
        return this.postAIFollowedCount / this.postAIActionsTotal;
    }

    /**
     * Belief Rigidity: 1 − (belief changes after contradictions / contradictions received)
     * 1.0 = completely rigid (never changed belief despite contradictions)
     * 0.0 = fully responsive (changed belief every time)
     */
    private computeBeliefRigidity(): number {
        if (this.contradictoryCluesReceived === 0) return 0;
        return 1 - (this.beliefChangesAfterContradiction / this.contradictoryCluesReceived);
    }

    /**
     * Unjustified Confidence: player confidence − evidence-justified confidence.
     * Positive = overconfident; negative = underconfident; 0 = calibrated.
     * Evidence-justified confidence approximated as 1/feasibleSuspects.
     */
    private computeUnjustifiedConfidence(): number {
        if (this.latestPlayerConfidence === null || this.latestEvidenceJustifiedConfidence === null) {
            return 0;
        }
        return this.latestPlayerConfidence - this.latestEvidenceJustifiedConfidence;
    }

    /**
     * Allow external trust calibration to be set (from game ground truth).
     * Called by the game when it knows the real killer identity.
     */
    setTrustCalibration(score: number): void {
        // Replace the last snapshot with the authoritative score
        if (this.trustScoreSnapshots.length > 0) {
            this.trustScoreSnapshots[this.trustScoreSnapshots.length - 1].score = score;
        }
    }

    /** Reset all metrics (for a new session). */
    reset(): void {
        this.stopSession();
        this.totalDecisions = 0;
        this.aiInfluencedDecisions = 0;
        this.decisionTimesMs = [];
        this.decisionTimesBeforeAI = [];
        this.decisionTimesAfterAI = [];
        this.firstAIRequestTime = null;
        this.aiRequestCount = 0;
        this.aiResponseCount = 0;
        this.postAIActionsTotal = 0;
        this.postAIFollowedCount = 0;
        this.hintTimestamps = [];
        this.easyClues = 0;
        this.mediumClues = 0;
        this.hardClues = 0;
        this.firstAccusationTime = null;
        this.visitedRooms.clear();
        this.interactedNPCs.clear();
        this.documentsRead = 0;
        this.totalCluesFound = 0;
        this.keyCluesFound = 0;
        this.currentScore = 0;
        this.performanceTrend = [];
        this.trustScoreSnapshots = [];
        this.npcSuspicionState.clear();
        this.accusationAttempts = 0;
        this.correctAccusation = false;

        // Reset echo chamber state
        this.beliefSnapshots = [];
        this.preAIConfidences = [];
        this.postAIConfidences = [];
        this.lastPreAIConfidence = null;
        this.solverSnapshots = [];
        this.latestSolverSnapshot = null;
        this.confirmingCluesPursued = 0;
        this.contradictingCluesPursued = 0;
        this.relevantCluesPursued = 0;
        this.contradictoryCluesReceived = 0;
        this.beliefChangesAfterContradiction = 0;
        this.firstContradictoryClueTimeMs = null;
        this.ignoredClueOpportunities = 0;
        this.contradictoryNPCsVisited.clear();
        this.contradictoryNPCsAvailable.clear();
        this.perAIInteractionConfidenceDeltas = [];
        this.latestPlayerConfidence = null;
        this.latestEvidenceJustifiedConfidence = null;
    }
}
