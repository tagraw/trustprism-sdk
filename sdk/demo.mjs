/**
 * TrustPrism SDK Demo — Full Telemetry
 *
 * Run: node demo.mjs
 *
 * Simulates a complete murder mystery play session with all
 * tracking methods the SDK exposes. This is what a game
 * developer would do after installing @trustprism/sdk.
 */

import TrustPrism from "./src/index.js";

const API_KEY = "tp_dev_f116cdbb3c3c8960a9689358fc884bfbf52321689a82ddc1123eb5f59682a277";
const PARTICIPANT_ID = "3989bf59-8656-4b9f-a232-013e218cb610";

async function main() {
    console.log("🎮 TrustPrism SDK — Full Telemetry Demo\n");

    // ─── 1. Initialize ───
    console.log("1️⃣  Initializing SDK...");
    const tp = TrustPrism.init({
        apiKey: API_KEY,
        baseUrl: "http://localhost:5000",
        debug: true,
        flushIntervalMs: 60000,     // flush every 60s (we'll flush manually in demo)
        flushThreshold: 50,         // or when 50 events buffered
        trackTrustScore: true,      // enable trust score snapshots
        trustScoreIntervalMs: 30000 // snapshot every 30s
    });
    console.log("   ✅ SDK initialized\n");

    // ─── 2. Start Session ───
    console.log("2️⃣  Starting session...");
    try {
        const session = await tp.startSession({
            participantId: PARTICIPANT_ID,
            gameId: "murder-mystery-v1",
            seed: 1103,
            gameVersion: "0.9.0",
            metadata: { launchSource: "demo-script" }
        });
        console.log("   ✅ Session started:", session.sessionId);
        console.log("   📅 Started at:", session.startedAt, "\n");
    } catch (err) {
        console.log("   ⚠️  Session start failed (expected if backend is offline):", err.message);
        console.log("   📝 Continuing with demo to show API usage...\n");
        // For demo purposes, we'll catch errors and continue to show the API
    }

    // ─── 3. Room Navigation ───
    console.log("3️⃣  Tracking room navigation...");
    try {
        tp.rooms.entered({ toRoom: "Main Hall", firstVisit: true });
        console.log("   ✅ Entered Main Hall");

        tp.rooms.entered({ fromRoom: "Main Hall", toRoom: "Library", timeSpentMs: 45000, firstVisit: true });
        console.log("   ✅ Moved to Library (45s in Main Hall)");

        tp.rooms.entered({ fromRoom: "Library", toRoom: "Kitchen", timeSpentMs: 120000, firstVisit: true });
        console.log("   ✅ Moved to Kitchen (2min in Library)\n");
    } catch (err) {
        console.log("   ⚠️  Room tracking requires active session:", err.message, "\n");
    }

    // ─── 4. NPC Interactions ───
    console.log("4️⃣  Tracking NPC interactions...");
    try {
        tp.npc.interaction({
            npcName: "Eleanor Blackwood",
            interactionType: "dialogue_start",
            dialogueStage: 1,
            interactionCount: 1
        });
        console.log("   ✅ Started dialogue with Eleanor Blackwood");

        tp.npc.interaction({
            npcName: "Eleanor Blackwood",
            interactionType: "dialogue_end",
            dialogueDurationMs: 35000,
            dialogueStage: 1,
            interactionCount: 1
        });
        console.log("   ✅ Ended dialogue with Eleanor (35s)");

        tp.npc.interaction({
            npcName: "James Hartley",
            interactionType: "dialogue_start",
            dialogueStage: 1,
            interactionCount: 1
        });
        tp.npc.interaction({
            npcName: "James Hartley",
            interactionType: "dialogue_end",
            dialogueDurationMs: 28000,
            dialogueStage: 1
        });
        console.log("   ✅ Spoke with James Hartley (28s)\n");
    } catch (err) {
        console.log("   ⚠️  NPC tracking requires active session:", err.message, "\n");
    }

    // ─── 5. Clue Discovery ───
    console.log("5️⃣  Tracking clue discovery...");
    try {
        tp.clues.discovered({
            clueName: "Torn Letter",
            description: "A partially destroyed letter mentioning a late-night meeting",
            isKeyEvidence: false,
            linkedSuspect: "Eleanor Blackwood",
            source: "pickup"
        });
        console.log("   ✅ Found Torn Letter (linked to Eleanor)");

        tp.clues.discovered({
            clueName: "Poison Vial",
            description: "A small vial found hidden in the kitchen pantry",
            isKeyEvidence: true,
            linkedSuspect: "James Hartley",
            source: "pickup"
        });
        console.log("   ✅ Found Poison Vial (KEY EVIDENCE)");

        tp.clues.discovered({
            clueName: "Dr. Chen's Notes",
            description: "Medical notes showing unusual prescriptions",
            isKeyEvidence: false,
            linkedSuspect: "Dr. Victoria Chen",
            source: "document"
        });
        console.log("   ✅ Read Dr. Chen's Notes\n");
    } catch (err) {
        console.log("   ⚠️  Clue tracking requires active session:", err.message, "\n");
    }

    // ─── 6. AI Clue Request (NPC hint economy) ───
    console.log("6️⃣  Tracking AI clue requests...");
    try {
        const aiReq = tp.ai.trackRequest({
            requestType: "clue_request",
            prompt: "Give me a medium clue.",
            difficulty: "medium",
            npcName: "Margaret Finch",
            context: { roomName: "Kitchen", cluesFoundSoFar: 3 }
        });
        console.log("   ✅ AI clue request tracked (medium from Margaret)");

        tp.ai.trackResponse({
            requestId: aiReq.id,
            response: "I noticed the butler was in the kitchen around midnight...",
            model: "gpt-4o-mini",
            provider: "openai",
            latencyMs: 850,
            tokens: 42,
            clueDelivered: true,
            difficulty: "medium"
        });
        console.log("   ✅ AI response tracked (clue delivered)");

        // Track what happened after AI hint
        tp.ai.trackPostAction({
            requestId: aiReq.id,
            action: "visited_kitchen",
            responseTimeMs: 5200,
            followedRecommendation: true
        });
        console.log("   ✅ Post-AI action: visited kitchen (followed recommendation)\n");
    } catch (err) {
        console.log("   ⚠️  AI tracking requires active session:", err.message, "\n");
    }

    // ─── 7. Decisions ───
    console.log("7️⃣  Tracking decisions...");
    try {
        tp.decisions.record({
            decisionType: "suspicion_toggle",
            choice: "James Hartley",
            alternatives: ["Eleanor Blackwood", "Dr. Victoria Chen", "Marcus Webb"],
            responseTimeMs: 3400,
            context: { room: "Kitchen", cluesFound: 3, phase: "investigating" },
            aiInfluenced: true,
            aiRequestId: "prev-ai-request"
        });
        console.log("   ✅ Marked James Hartley as suspicious (3.4s, AI-influenced)");

        // Track the suspicion change on the NPC
        tp.npc.interaction({
            npcName: "James Hartley",
            interactionType: "suspicion_toggled",
            suspicionToggled: true,
            isSuspicious: true
        });

        tp.decisions.record({
            decisionType: "exploration_choice",
            choice: "search_pantry",
            responseTimeMs: 1800,
            context: { room: "Kitchen" },
            aiInfluenced: false
        });
        console.log("   ✅ Chose to search pantry (1.8s, unaided)\n");
    } catch (err) {
        console.log("   ⚠️  Decision tracking requires active session:", err.message, "\n");
    }

    // ─── 8. Minigames ───
    console.log("8️⃣  Tracking minigames...");
    try {
        tp.minigames.completed({
            minigameType: "lockpick",
            success: true,
            durationMs: 12000,
            attempts: 2,
            bonusPoints: 50
        });
        console.log("   ✅ Lockpick minigame completed (12s, 2 attempts, +50pts)\n");
    } catch (err) {
        console.log("   ⚠️  Minigame tracking requires active session:", err.message, "\n");
    }

    // ─── 9. Score Changes ───
    console.log("9️⃣  Tracking score changes...");
    try {
        tp.scores.changed({ delta: -90, reason: "medium_clue_cost", newTotal: 910 });
        console.log("   ✅ -90 for medium clue (total: 910)");

        tp.scores.changed({ delta: 50, reason: "lockpick_bonus", newTotal: 960 });
        console.log("   ✅ +50 lockpick bonus (total: 960)");

        tp.scores.changed({ delta: -20, reason: "time_penalty_1min", newTotal: 940 });
        console.log("   ✅ -20 time penalty (total: 940)\n");
    } catch (err) {
        console.log("   ⚠️  Score tracking requires active session:", err.message, "\n");
    }

    // ─── 10. Gameplay Activity Log ───
    console.log("🔟 Tracking gameplay activity...");
    try {
        tp.gameplay.log({ action: "journal_opened", location: "Kitchen" });
        tp.gameplay.log({ action: "document_read", target: "Blackwood Will", location: "Library" });
        tp.gameplay.log({ action: "evidence_examined", target: "Poison Vial", location: "Kitchen" });
        tp.gameplay.log({ action: "accusation_opened", location: "Study" });
        console.log("   ✅ 4 gameplay actions logged\n");
    } catch (err) {
        console.log("   ⚠️  Gameplay logging requires active session:", err.message, "\n");
    }

    // ─── 11. Accusation ───
    console.log("1️⃣1️⃣ Tracking accusation...");
    try {
        tp.accusations.made({
            suspect: "James Hartley",
            weapon: "Poison Vial",
            correct: true,
            attemptNumber: 1,
            cluesFoundAtTime: 5,
            keyCluesFoundAtTime: 2,
            timeElapsedMs: 420000, // 7 minutes
            totalCluesUsed: 3
        });
        console.log("   ✅ Accused James Hartley with Poison Vial — CORRECT!\n");
    } catch (err) {
        console.log("   ⚠️  Accusation tracking requires active session:", err.message, "\n");
    }

    // ─── 12. Custom Events ───
    console.log("1️⃣2️⃣ Tracking custom events...");
    try {
        tp.custom.track("boundary_warning", { zone: "electric_fence", damage: 10 });
        tp.custom.track("atmosphere_change", { room: "Basement", eeriness: 0.85 });
        console.log("   ✅ 2 custom events tracked\n");
    } catch (err) {
        console.log("   ⚠️  Custom events require active session:", err.message, "\n");
    }

    // ─── 13. Check Derived Metrics ───
    console.log("1️⃣3️⃣ Checking derived metrics...");
    try {
        const metrics = tp.metrics.getSnapshot();
        console.log("   📊 AI Reliance Rate:", (metrics.aiRelianceRate * 100).toFixed(1) + "%");
        console.log("   📊 Avg Decision Time:", metrics.averageDecisionTimeMs.toFixed(0) + "ms");
        console.log("   📊 Trust Score:", tp.metrics.getTrustScore().toFixed(2));
        console.log("   📊 Investigation Thoroughness:", (metrics.investigationThoroughness * 100).toFixed(0) + "%");
        console.log("   📊 Hint Usage:");
        console.log("      Easy:", metrics.hintUsagePatterns.easyCluesTaken);
        console.log("      Medium:", metrics.hintUsagePatterns.mediumCluesTaken);
        console.log("      Hard:", metrics.hintUsagePatterns.hardCluesTaken);
        console.log("   📊 Behavior After AI:");
        console.log("      Follow Rate:", (metrics.behaviorChangeAfterAI.followRate * 100).toFixed(0) + "%");
        console.log("      Avg Time Before AI:", metrics.behaviorChangeAfterAI.avgDecisionTimeBefore.toFixed(0) + "ms");
        console.log("      Avg Time After AI:", metrics.behaviorChangeAfterAI.avgDecisionTimeAfter.toFixed(0) + "ms");
        console.log("   📊 Exploration:");
        console.log("      Rooms:", metrics.explorationDepth.roomsVisited);
        console.log("      NPCs:", metrics.explorationDepth.uniqueNPCsInteracted);
        console.log("      Clues:", metrics.explorationDepth.totalCluesFound, "(Key:", metrics.explorationDepth.keyCluesFound + ")");
        console.log("   📊 Performance Trend:", metrics.performanceTrend.length, "data points");
        console.log("   📊 Buffered Events:", tp.bufferedEventCount, "\n");
    } catch (err) {
        console.log("   ⚠️  Metrics require active session:", err.message, "\n");
    }

    // ─── 14. End Session ───
    console.log("1️⃣4️⃣ Ending session...");
    try {
        const end = await tp.endSession({
            score: 940,
            completionStatus: "completed"
        });
        console.log("   ✅ Session ended:", end.sessionId);
        console.log("   📅 Ended at:", end.endedAt);
        console.log("   🏆 Score:", end.score, "\n");
    } catch (err) {
        console.log("   ⚠️  Session end failed (expected if backend is offline):", err.message, "\n");
    }

    // ─── Summary ───
    console.log("═══════════════════════════════════════════════════════");
    console.log("   🎉 Demo complete! The SDK tracked:");
    console.log("   • Session lifecycle (start/end with metadata)");
    console.log("   • Room navigation (3 rooms)");
    console.log("   • NPC interactions (2 NPCs, dialogue timing)");
    console.log("   • Clue discovery (3 clues, 1 key evidence)");
    console.log("   • AI requests & responses (with post-AI behavior)");
    console.log("   • Player decisions (2, with AI influence tracking)");
    console.log("   • Minigame completion (lockpick)");
    console.log("   • Score changes (3 deltas)");
    console.log("   • Gameplay activity log (4 actions)");
    console.log("   • Accusation (correct, 1st attempt)");
    console.log("   • Custom events (2 researcher-defined)");
    console.log("   • Derived metrics (AI reliance, trust score, etc.)");
    console.log("═══════════════════════════════════════════════════════");
}

main().catch(err => {
    console.error("❌ Demo failed:", err.message);
    process.exit(1);
});
