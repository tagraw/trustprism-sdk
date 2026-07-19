import { DerivedMetrics, BufferedEvent } from './types';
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
export declare class MetricsEngine {
    private config;
    private sessionStartMs;
    private totalDecisions;
    private aiInfluencedDecisions;
    private decisionTimesMs;
    private decisionTimesBeforeAI;
    private decisionTimesAfterAI;
    private firstAIRequestTime;
    private aiRequestCount;
    private aiResponseCount;
    private postAIActionsTotal;
    private postAIFollowedCount;
    private hintTimestamps;
    private easyClues;
    private mediumClues;
    private hardClues;
    private firstAccusationTime;
    private visitedRooms;
    private interactedNPCs;
    private documentsRead;
    private totalCluesFound;
    private keyCluesFound;
    private currentScore;
    private performanceTrend;
    private trustScoreSnapshots;
    private trustSnapshotTimer;
    private npcSuspicionState;
    private accusationAttempts;
    private correctAccusation;
    constructor(config: MetricsEngineConfig);
    /** Call when the session starts to set the baseline time. */
    startSession(timestampMs: number): void;
    /** Call when the session ends to clean up timers. */
    stopSession(): void;
    /**
     * Ingest a buffered event and update running metrics.
     */
    ingest(event: BufferedEvent): void;
    private onDecision;
    private onAIRequest;
    private onAIResponse;
    private onPostAIAction;
    private onClue;
    private onAccusation;
    private onRoom;
    private onNPCInteraction;
    private onScore;
    private onGameplay;
    private takeTrustSnapshot;
    /**
     * Compute a trust calibration score based on suspicion accuracy.
     * This is a simplified version — the game provides ground truth at session end.
     * For now, we track the ratio of suspicion changes to interactions as a proxy.
     */
    private computeCurrentTrustScore;
    /** Get the current trust score (0-1). */
    getTrustScore(): number;
    /** Get a full snapshot of all derived metrics. */
    getSnapshot(): DerivedMetrics;
    private computeAIRelianceRate;
    private computeAvgDecisionTime;
    private computeBehaviorChange;
    private computeHintPatterns;
    private computeExplorationDepth;
    private computeThoroughness;
    /**
     * Allow external trust calibration to be set (from game ground truth).
     * Called by the game when it knows the real killer identity.
     */
    setTrustCalibration(score: number): void;
    /** Reset all metrics (for a new session). */
    reset(): void;
}
