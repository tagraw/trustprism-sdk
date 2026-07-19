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
        switch (event.category) {
            case 'decision':
                this.onDecision(event.data, event.sessionTimeMs);
                break;
            case 'ai_request':
                this.onAIRequest(event.data, event.sessionTimeMs);
                break;
            case 'ai_response':
                this.onAIResponse(event.data, event.sessionTimeMs);
                break;
            case 'post_ai_action':
                this.onPostAIAction(event.data);
                break;
            case 'clue':
                this.onClue(event.data, event.sessionTimeMs);
                break;
            case 'accusation':
                this.onAccusation(event.data);
                break;
            case 'room':
                this.onRoom(event.data);
                break;
            case 'npc_interaction':
                this.onNPCInteraction(event.data);
                break;
            case 'score':
                this.onScore(event.data, event.sessionTimeMs);
                break;
            case 'gameplay':
                this.onGameplay(event.data);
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
    }
}
