import { TrustPrismSDK } from './client.js';
import { TrustPrismConfig } from './types.js';

export * from './types.js';
export * from './client.js';
export * from './buffer.js';
export * from './metrics.js';

/**
 * Factory method — the primary way to create a TrustPrism instance.
 *
 * @example
 * import TrustPrism from "@trustprism/sdk";
 * const tp = TrustPrism.init({ apiKey: "tp_dev_..." });
 *
 * // Start a session
 * await tp.startSession({ participantId: "player-uuid" });
 *
 * // Track structured events
 * tp.decisions.record({ decisionType: "suspicion_toggle", choice: "James Hartley", responseTimeMs: 1200 });
 * tp.clues.discovered({ clueName: "Poison Vial", isKeyEvidence: true, source: "pickup" });
 * tp.npc.interaction({ npcName: "Eleanor Blackwood", interactionType: "dialogue_start" });
 * tp.rooms.entered({ toRoom: "Kitchen", firstVisit: true });
 *
 * // AI tracking (automatic when using ai.generate, or manual)
 * const result = await tp.ai.generate({ prompt: "Give me a hint about the butler" });
 * tp.ai.trackPostAction({ requestId: "...", action: "visited_kitchen", followedRecommendation: true });
 *
 * // Get real-time metrics
 * const metrics = tp.metrics.getSnapshot();
 * console.log("AI reliance:", metrics.aiRelianceRate);
 * console.log("Trust score:", tp.metrics.getTrustScore());
 *
 * // End session — auto-ships all events + derived metrics
 * await tp.endSession({ score: 850, completionStatus: "completed" });
 */
const TrustPrism = {
    init(config: TrustPrismConfig): TrustPrismSDK {
        return new TrustPrismSDK(config);
    },
};

export default TrustPrism;
