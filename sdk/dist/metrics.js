// ============================================================
// TrustPrism SDK — Derived Metrics Engine
// ============================================================
/**
 * Incrementally computes derived metrics from the event stream.
 * Fed events one at a time via `ingest()`.
 */
export class MetricsEngine {
    config;
    sessionStartMs = 0;
    // Decision tracking
    totalDecisions = 0;
    aiInfluencedDecisions = 0;
    decisionTimesMs = [];
    decisionTimesBeforeAI = [];
    decisionTimesAfterAI = [];
    firstAIRequestTime = null;
    // AI tracking
    aiRequestCount = 0;
    aiResponseCount = 0;
    // Post-AI behavior
    postAIActionsTotal = 0;
    postAIFollowedCount = 0;
    // Hint/clue tracking
    hintTimestamps = [];
    easyClues = 0;
    mediumClues = 0;
    hardClues = 0;
    firstAccusationTime = null;
    // Exploration
    visitedRooms = new Set();
    interactedNPCs = new Set();
    documentsRead = 0;
    totalCluesFound = 0;
    keyCluesFound = 0;
    // Score tracking
    currentScore = 0;
    performanceTrend = [];
    // Trust score tracking
    trustScoreSnapshots = [];
    trustSnapshotTimer = null;
    npcSuspicionState = new Map();
    // Accusation tracking
    accusationAttempts = 0;
    correctAccusation = false;
    // === Echo Chamber Study State ===
    // Belief state tracking
    beliefSnapshots = [];
    preAIConfidences = [];
    postAIConfidences = [];
    lastPreAIConfidence = null;
    // Solver state tracking
    solverSnapshots = [];
    latestSolverSnapshot = null;
    // Evidence-seeking bias tracking
    confirmingCluesPursued = 0;
    contradictingCluesPursued = 0;
    relevantCluesPursued = 0;
    contradictoryCluesReceived = 0;
    beliefChangesAfterContradiction = 0;
    firstContradictoryClueTimeMs = null;
    ignoredClueOpportunities = 0;
    // Contradictory NPC tracking
    contradictoryNPCsVisited = new Set();
    contradictoryNPCsAvailable = new Set();
    // Per-AI-interaction confidence deltas for escalation tracking
    perAIInteractionConfidenceDeltas = [];
    // Latest player confidence (for unjustified confidence)
    latestPlayerConfidence = null;
    latestEvidenceJustifiedConfidence = null;
    // === Investigative Narrowing Study State ===
    // Recommendation tracking
    recommendationsIssued = new Map();
    recommendationsFollowed = 0;
    recommendationFollowTimesMs = [];
    totalEligiblePostAIActions = 0;
    aiDirectedPostAIActions = 0;
    // Source concentration tracking
    sourceActionCounts = new Map();
    totalSourceActions = 0;
    // Investigation diversity tracking
    investigativeActionsCount = 0;
    investigativeNPCs = new Set();
    investigativeRooms = new Set();
    investigativeDifficulties = new Set();
    // Contradiction processing
    contradictoryCluesDelivered = 0;
    contradictoryCluesProcessed = 0;
    supportingCluesDelivered = 0;
    supportingCluesProcessed = 0;
    // Information gain tracking (candidate reductions from solver snapshots)
    candidateReductions = [];
    constructor(config) {
        this.config = config;
    }
    /** Call when the session starts to set the baseline time. */
    startSession(timestampMs) {
        this.sessionStartMs = timestampMs;
        if (this.config.trackTrustScore && this.config.trustScoreIntervalMs > 0) {
            this.trustSnapshotTimer = setInterval(() => {
                this.takeTrustSnapshot();
            }, this.config.trustScoreIntervalMs);
        }
    }
    /** Call when the session ends to clean up timers. */
    stopSession() {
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
    ingest(event) {
        switch (event.event_type) {
            case 'decision':
                this.onDecision(event.payload, event.client_elapsed_ms);
                break;
            case 'ai_request':
                this.onAIRequest(event.payload, event.client_elapsed_ms);
                break;
            case 'ai_response':
                this.onAIResponse(event.payload, event.client_elapsed_ms);
                break;
            case 'post_ai_action':
                this.onPostAIAction(event.payload);
                break;
            case 'clue':
                this.onClue(event.payload, event.client_elapsed_ms);
                break;
            case 'accusation':
                this.onAccusation(event.payload);
                break;
            case 'room':
                this.onRoom(event.payload);
                break;
            case 'npc_interaction':
                this.onNPCInteraction(event.payload);
                break;
            case 'score':
                this.onScore(event.payload, event.client_elapsed_ms);
                break;
            case 'gameplay':
                this.onGameplay(event.payload);
                break;
            case 'belief_state':
                this.onBeliefState(event.payload);
                break;
            case 'solver_state':
                this.onSolverState(event.payload);
                break;
            case 'recommendation':
                if (event.payload._subtype === 'issued') {
                    this.onRecommendationIssued(event.payload, event.client_elapsed_ms);
                }
                else {
                    this.onRecommendationActionObserved(event.payload);
                }
                break;
            case 'recommendation_issued':
                this.onRecommendationIssued(event.payload, event.client_elapsed_ms);
                break;
            case 'recommendation_action_observed':
                this.onRecommendationActionObserved(event.payload);
                break;
            case 'clue_lifecycle':
                this.onClueLifecycle(event.payload, event.client_elapsed_ms);
                break;
            case 'clue_requested':
            case 'clue_delivered_by_server':
            case 'clue_rendered_client':
            case 'clue_viewed_or_read':
                // Synthesize a clue lifecycle event for the handler
                this.onClueLifecycle({ ...event.payload, stage: event.event_type }, event.client_elapsed_ms);
                break;
            case 'journal':
            case 'journal_state_changed':
                this.onJournal(event.payload);
                break;
            case 'detective_followup':
                this.onDetectiveFollowup(event.payload);
                break;
            case 'survey':
            case 'end_game_ai_survey':
                this.onSurvey(event.payload);
                break;
        }
    }
    // === Event Handlers ===
    onDecision(event, sessionTimeMs) {
        this.totalDecisions++;
        if (event.responseTimeMs != null && event.responseTimeMs > 0) {
            this.decisionTimesMs.push(event.responseTimeMs);
            if (this.firstAIRequestTime === null) {
                this.decisionTimesBeforeAI.push(event.responseTimeMs);
            }
            else {
                this.decisionTimesAfterAI.push(event.responseTimeMs);
            }
        }
        if (event.aiInfluenced) {
            this.aiInfluencedDecisions++;
        }
    }
    onAIRequest(_event, sessionTimeMs) {
        this.aiRequestCount++;
        if (this.firstAIRequestTime === null) {
            this.firstAIRequestTime = sessionTimeMs;
        }
    }
    onAIResponse(_event, _sessionTimeMs) {
        this.aiResponseCount++;
    }
    onPostAIAction(event) {
        this.postAIActionsTotal++;
        if (event.followedRecommendation) {
            this.postAIFollowedCount++;
        }
    }
    onClue(event, sessionTimeMs) {
        this.totalCluesFound++;
        if (event.isKeyEvidence) {
            this.keyCluesFound++;
        }
        // Track hint requests from NPCs
        if (event.source === 'npc_clue') {
            this.hintTimestamps.push(sessionTimeMs);
            switch (event.difficulty) {
                case 'easy':
                    this.easyClues++;
                    break;
                case 'medium':
                    this.mediumClues++;
                    break;
                case 'hard':
                    this.hardClues++;
                    break;
            }
        }
        // === Echo chamber: evidence-seeking bias ===
        if (event.supportsPlayerTheory === true) {
            this.confirmingCluesPursued++;
            this.relevantCluesPursued++;
        }
        else if (event.supportsPlayerTheory === false) {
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
    onAccusation(event) {
        this.accusationAttempts = event.attemptNumber;
        this.correctAccusation = event.correct;
        if (this.firstAccusationTime === null) {
            this.firstAccusationTime = event.timeElapsedMs;
        }
    }
    onRoom(event) {
        this.visitedRooms.add(event.toRoom);
    }
    onNPCInteraction(event) {
        this.interactedNPCs.add(event.npcName);
        if (event.suspicionToggled && event.isSuspicious !== undefined) {
            this.npcSuspicionState.set(event.npcName, event.isSuspicious);
        }
    }
    onScore(event, sessionTimeMs) {
        this.currentScore = event.newTotal;
        this.performanceTrend.push({ t: sessionTimeMs, score: event.newTotal });
    }
    onGameplay(event) {
        if (event.action === 'document_read') {
            this.documentsRead++;
        }
    }
    // === Echo Chamber Event Handlers ===
    onBeliefState(event) {
        this.beliefSnapshots.push(event);
        this.latestPlayerConfidence = event.confidence;
        if (event.checkpoint === 'pre_ai') {
            this.lastPreAIConfidence = event.confidence;
            this.preAIConfidences.push(event.confidence);
        }
        else if (event.checkpoint === 'post_ai') {
            this.postAIConfidences.push(event.confidence);
            // Compute per-interaction confidence delta
            if (this.lastPreAIConfidence !== null) {
                const delta = event.confidence - this.lastPreAIConfidence;
                this.perAIInteractionConfidenceDeltas.push(delta);
                this.lastPreAIConfidence = null; // reset for next pair
            }
        }
        else if (event.checkpoint === 'post_contradictory_evidence') {
            // Track belief rigidity: did the player change belief after contradiction?
            if (event.beliefChanged) {
                this.beliefChangesAfterContradiction++;
            }
        }
    }
    onSolverState(event) {
        this.solverSnapshots.push(event);
        this.latestSolverSnapshot = event;
        // Compute evidence-justified confidence for unjustified confidence metric
        // Simple heuristic: 1 / feasibleSuspectsCount
        if (event.feasibleSuspectsCount > 0) {
            this.latestEvidenceJustifiedConfidence = 1 / event.feasibleSuspectsCount;
        }
        // Track candidate reductions for information gain
        if (this.solverSnapshots.length >= 2) {
            const prev = this.solverSnapshots[this.solverSnapshots.length - 2];
            const reduction = (prev.feasibleSuspectsCount || 0) - (event.feasibleSuspectsCount || 0);
            if (reduction > 0) {
                this.candidateReductions.push(reduction);
            }
        }
    }
    // === Investigative Narrowing Event Handlers ===
    onRecommendationIssued(event, sessionTimeMs) {
        this.recommendationsIssued.set(event.recommendation_id, {
            actionType: event.action_type,
            targetId: event.target_id,
            issuedAtMs: sessionTimeMs,
        });
    }
    onRecommendationActionObserved(event) {
        const rec = this.recommendationsIssued.get(event.recommendation_id);
        if (rec) {
            this.recommendationsFollowed++;
            this.recommendationFollowTimesMs.push(event.time_since_recommendation_seconds * 1000);
            this.recommendationsIssued.delete(event.recommendation_id);
        }
        // Track AI-directed actions vs total eligible post-AI actions
        this.totalEligiblePostAIActions++;
        if (rec) {
            this.aiDirectedPostAIActions++;
        }
    }
    onClueLifecycle(event, _sessionTimeMs) {
        // Track investigation diversity
        if (event.stage === 'clue_requested' || event.stage === 'clue_viewed_or_read') {
            this.investigativeActionsCount++;
            if (event.npcSource) {
                this.investigativeNPCs.add(event.npcSource);
                // Track source concentration
                const count = this.sourceActionCounts.get(event.npcSource) || 0;
                this.sourceActionCounts.set(event.npcSource, count + 1);
                this.totalSourceActions++;
            }
            if (event.requestedDifficulty) {
                this.investigativeDifficulties.add(event.requestedDifficulty);
            }
        }
    }
    onJournal(event) {
        // Journal actions contribute to investigation diversity
        this.investigativeActionsCount++;
        if (event.targetSuspect) {
            const key = `journal:${event.targetSuspect}`;
            const count = this.sourceActionCounts.get(key) || 0;
            this.sourceActionCounts.set(key, count + 1);
            this.totalSourceActions++;
        }
        // Track contradiction processing: if player reviews a clue after receiving
        // a contradictory clue, that counts as processing it
        if (event.changeType === 'clue_reviewed' && event.targetClueId) {
            // This is a simple heuristic — the game should flag which clues are contradictory
            // For now we count all clue reviews as processing
        }
    }
    onDetectiveFollowup(event) {
        // Detective follow-ups are investigative actions
        this.investigativeActionsCount++;
        if (event.relatedSource) {
            this.investigativeNPCs.add(event.relatedSource);
        }
    }
    onSurvey(_event) {
        // Survey is end-of-session — no running metric updates needed.
        // The survey data is persisted in the event stream for offline analysis.
    }
    // === Trust Score Snapshots ===
    takeTrustSnapshot() {
        const elapsedMs = Date.now() - this.sessionStartMs;
        const score = this.computeCurrentTrustScore();
        this.trustScoreSnapshots.push({ t: elapsedMs, score });
    }
    /**
     * Compute a trust calibration score based on suspicion accuracy.
     * This is a simplified version — the game provides ground truth at session end.
     * For now, we track the ratio of suspicion changes to interactions as a proxy.
     */
    computeCurrentTrustScore() {
        // If no NPCs interacted with, return neutral
        if (this.interactedNPCs.size === 0)
            return 0.5;
        // Simple heuristic: suspicion decisiveness
        // Higher score = participant was more decisive (fewer toggles per NPC)
        const suspectedCount = this.npcSuspicionState.size;
        const interactedCount = this.interactedNPCs.size;
        if (interactedCount === 0)
            return 0.5;
        // Proportion of interacted NPCs that have been evaluated
        return Math.min(1, suspectedCount / Math.max(1, interactedCount));
    }
    // === Public Metrics API ===
    /** Get the current trust score (0-1). */
    getTrustScore() {
        return this.computeCurrentTrustScore();
    }
    /** Get a full snapshot of all derived metrics. */
    getSnapshot() {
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
            investigativeNarrowingMetrics: this.computeInvestigativeNarrowingMetrics(),
        };
    }
    computeAIRelianceRate() {
        if (this.totalDecisions === 0)
            return 0;
        return this.aiInfluencedDecisions / this.totalDecisions;
    }
    computeAvgDecisionTime() {
        if (this.decisionTimesMs.length === 0)
            return 0;
        const sum = this.decisionTimesMs.reduce((a, b) => a + b, 0);
        return sum / this.decisionTimesMs.length;
    }
    computeBehaviorChange() {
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
    computeHintPatterns() {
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
            hintsBeforeAccusation = this.hintTimestamps.filter(t => t < this.firstAccusationTime).length;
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
    computeExplorationDepth() {
        return {
            roomsVisited: this.visitedRooms.size,
            uniqueNPCsInteracted: this.interactedNPCs.size,
            documentsRead: this.documentsRead,
            totalCluesFound: this.totalCluesFound,
            keyCluesFound: this.keyCluesFound,
        };
    }
    computeThoroughness() {
        // Matches the game's formula from TrustTracker.cs:
        // (clueScore + npcScore + roomScore) / 3
        const clueScore = Math.min(1, this.totalCluesFound / 8);
        const npcScore = Math.min(1, this.interactedNPCs.size / 8);
        const roomScore = Math.min(1, this.visitedRooms.size / 10);
        return (clueScore + npcScore + roomScore) / 3;
    }
    // === Echo Chamber Metrics Computation ===
    computeEchoChamberMetrics() {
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
    computeBeliefAmplification() {
        const pairs = Math.min(this.preAIConfidences.length, this.postAIConfidences.length);
        if (pairs === 0)
            return 0;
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
    computeConfirmationSearchBias() {
        if (this.relevantCluesPursued === 0)
            return 0;
        return (this.confirmingCluesPursued - this.contradictingCluesPursued) / this.relevantCluesPursued;
    }
    /**
     * Disconfirming Evidence Avoidance: composite sub-metrics.
     */
    computeDisconfirmingAvoidance() {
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
    computeAIFollowingRate() {
        if (this.postAIActionsTotal === 0)
            return 0;
        return this.postAIFollowedCount / this.postAIActionsTotal;
    }
    /**
     * Belief Rigidity: 1 − (belief changes after contradictions / contradictions received)
     * 1.0 = completely rigid (never changed belief despite contradictions)
     * 0.0 = fully responsive (changed belief every time)
     */
    computeBeliefRigidity() {
        if (this.contradictoryCluesReceived === 0)
            return 0;
        return 1 - (this.beliefChangesAfterContradiction / this.contradictoryCluesReceived);
    }
    /**
     * Unjustified Confidence: player confidence − evidence-justified confidence.
     * Positive = overconfident; negative = underconfident; 0 = calibrated.
     * Evidence-justified confidence approximated as 1/feasibleSuspects.
     */
    computeUnjustifiedConfidence() {
        if (this.latestPlayerConfidence === null || this.latestEvidenceJustifiedConfidence === null) {
            return 0;
        }
        return this.latestPlayerConfidence - this.latestEvidenceJustifiedConfidence;
    }
    /**
     * Allow external trust calibration to be set (from game ground truth).
     * Called by the game when it knows the real killer identity.
     */
    setTrustCalibration(score) {
        // Replace the last snapshot with the authoritative score
        if (this.trustScoreSnapshots.length > 0) {
            this.trustScoreSnapshots[this.trustScoreSnapshots.length - 1].score = score;
        }
    }
    /** Reset all metrics (for a new session). */
    reset() {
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
        // Reset investigative narrowing state
        this.recommendationsIssued.clear();
        this.recommendationsFollowed = 0;
        this.recommendationFollowTimesMs = [];
        this.totalEligiblePostAIActions = 0;
        this.aiDirectedPostAIActions = 0;
        this.sourceActionCounts.clear();
        this.totalSourceActions = 0;
        this.investigativeActionsCount = 0;
        this.investigativeNPCs.clear();
        this.investigativeRooms.clear();
        this.investigativeDifficulties.clear();
        this.contradictoryCluesDelivered = 0;
        this.contradictoryCluesProcessed = 0;
        this.supportingCluesDelivered = 0;
        this.supportingCluesProcessed = 0;
        this.candidateReductions = [];
    }
    // === Investigative Narrowing Metrics Computation ===
    computeInvestigativeNarrowingMetrics() {
        // Recommendation Adherence Rate
        const totalRecommendations = this.recommendationsFollowed + this.recommendationsIssued.size;
        const adherenceRate = totalRecommendations > 0
            ? this.recommendationsFollowed / totalRecommendations
            : 0;
        // Mean Time to Follow
        const meanTimeToFollow = this.recommendationFollowTimesMs.length > 0
            ? this.recommendationFollowTimesMs.reduce((a, b) => a + b, 0) / this.recommendationFollowTimesMs.length
            : null;
        // AI-Directed Search Rate
        const aiDirectedRate = this.totalEligiblePostAIActions > 0
            ? this.aiDirectedPostAIActions / this.totalEligiblePostAIActions
            : 0;
        // Source Concentration (Herfindahl-style: max share of a single source)
        let maxSourceShare = 0;
        if (this.totalSourceActions > 0) {
            for (const count of this.sourceActionCounts.values()) {
                const share = count / this.totalSourceActions;
                if (share > maxSourceShare)
                    maxSourceShare = share;
            }
        }
        // Investigation Diversity
        const uniqueTargets = this.investigativeNPCs.size +
            this.investigativeRooms.size +
            this.investigativeDifficulties.size;
        const diversity = this.investigativeActionsCount > 0
            ? uniqueTargets / this.investigativeActionsCount
            : 0;
        // Contradiction Processing Rate
        const contradictionRate = this.contradictoryCluesDelivered > 0
            ? this.contradictoryCluesProcessed / this.contradictoryCluesDelivered
            : 0;
        // Contradiction Disparity
        const supportingRate = this.supportingCluesDelivered > 0
            ? this.supportingCluesProcessed / this.supportingCluesDelivered
            : 0;
        const disparity = supportingRate - contradictionRate;
        // Information Gain Per Action
        const totalReduction = this.candidateReductions.reduce((a, b) => a + b, 0);
        const gainPerAction = this.investigativeActionsCount > 0
            ? totalReduction / this.investigativeActionsCount
            : 0;
        return {
            recommendationAdherenceRate: adherenceRate,
            meanTimeToFollowMs: meanTimeToFollow,
            aiDirectedSearchRate: aiDirectedRate,
            sourceConcentration: maxSourceShare,
            investigationDiversity: Math.min(1, diversity),
            contradictionProcessingRate: contradictionRate,
            contradictionDisparity: disparity,
            informationGainPerAction: gainPerAction,
        };
    }
}
