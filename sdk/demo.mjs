/**
 * TrustPrism SDK Demo — Echo Chamber & Investigative Narrowing Telemetry
 *
 * Run: node demo.mjs
 *
 * Simulates a complete murder mystery play session that exercises
 * ALL echo chamber + investigative narrowing study telemetry:
 * - Player belief state checkpoints (pre/post AI, post-contradiction, pre-accusation)
 * - Annotated AI interactions (reinforcing/counterbalancing, clues referenced)
 * - Evidence-seeking behavior (supports/contradicts theory)
 * - Investigation path (journal state changes, suspect profiles)
 * - Recommendation tracking (issued → action observed)
 * - Clue lifecycle stages (requested → delivered → rendered → viewed)
 * - Detective follow-up events
 * - End-of-game survey
 * - Enhanced accusations (confidence, AI match, feasible suspects)
 * - CSP solver state snapshots
 * - All echo chamber + investigative narrowing behavioral metrics
 */

import TrustPrism from "./dist/index.js";

const API_KEY = "tp_dev_f116cdbb3c3c8960a9689358fc884bfbf52321689a82ddc1123eb5f59682a277";
const PARTICIPANT_ID = "3989bf59-8656-4b9f-a232-013e218cb610";

async function main() {
    console.log("🧪 TrustPrism SDK — Echo Chamber Telemetry Demo\n");

    // ─── 1. Initialize ───
    console.log("1️⃣  Initializing SDK...");
    const tp = TrustPrism.init({
        apiKey: API_KEY,
        baseUrl: "http://localhost:5000",
        debug: true,
        flushIntervalMs: 60000,
        flushThreshold: 50,
        trackTrustScore: true,
        trustScoreIntervalMs: 30000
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
            metadata: {
                launchSource: "demo-script",
                experimentalCondition: "reinforcing",
                studyGroup: "echo-chamber-test"
            }
        });
        console.log("   ✅ Session started:", session.sessionId);
        console.log("   📅 Started at:", session.startedAt, "\n");
    } catch (err) {
        console.log("   ⚠️  Session start failed (expected if backend is offline):", err.message);
        console.log("   📝 Continuing with demo to show API usage...\n");
    }

    // ─── 3. Room Navigation ───
    console.log("3️⃣  Tracking room navigation...");
    try {
        tp.rooms.entered({ toRoom: "Main Hall", firstVisit: true });
        tp.rooms.entered({ fromRoom: "Main Hall", toRoom: "Library", timeSpentMs: 45000, firstVisit: true });
        tp.rooms.entered({ fromRoom: "Library", toRoom: "Kitchen", timeSpentMs: 120000, firstVisit: true });
        console.log("   ✅ Navigated: Main Hall → Library → Kitchen\n");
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
        tp.npc.interaction({
            npcName: "Eleanor Blackwood",
            interactionType: "dialogue_end",
            dialogueDurationMs: 35000,
            dialogueStage: 1,
            interactionCount: 1
        });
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
        console.log("   ✅ Spoke with Eleanor Blackwood (35s) and James Hartley (28s)\n");
    } catch (err) {
        console.log("   ⚠️  NPC tracking requires active session:", err.message, "\n");
    }

    // ─── 5. Initial Clue Discovery (with echo chamber fields) ───
    console.log("5️⃣  Tracking clue discovery with evidence-seeking fields...");
    try {
        tp.clues.discovered({
            clueName: "Torn Letter",
            description: "A partially destroyed letter mentioning a late-night meeting",
            isKeyEvidence: false,
            linkedSuspect: "Eleanor Blackwood",
            source: "pickup",
            discoveryOrder: 1,
            timeSpentReadingMs: 8500,
            reopenedLater: false,
            aiReferencedBeforeDiscovery: false,
            supportsPlayerTheory: null,        // no theory formed yet
            supportsAIRecommendation: null,
            contradictionStrength: null
        });
        console.log("   ✅ Found Torn Letter (no theory formed yet, neutral)");

        tp.clues.discovered({
            clueName: "Poison Vial",
            description: "A small vial found hidden in the kitchen pantry",
            isKeyEvidence: true,
            linkedSuspect: "James Hartley",
            source: "pickup",
            discoveryOrder: 2,
            timeSpentReadingMs: 12000,
            reopenedLater: false,
            aiReferencedBeforeDiscovery: false,
            supportsPlayerTheory: true,         // supports suspicion of James
            supportsAIRecommendation: null,      // no AI advice yet
            contradictionStrength: null
        });
        console.log("   ✅ Found Poison Vial (KEY EVIDENCE, supports James theory)");

        // Solver snapshot after 2 clues
        tp.solver.snapshot({
            triggerClueId: "poison-vial",
            feasibleSuspects: ["James Hartley", "Dr. Victoria Chen", "Eleanor Blackwood", "Marcus Webb"],
            feasibleSuspectsCount: 4,
            feasibleWorldsCount: 12,
            informationGain: 0.42,
            supportsPlayerTheory: true,
            caseLogicallySolvable: false,
            strongestContradictoryClue: "Dr. Chen's Notes",
            playerConfidence: 0.45,
            playerLeadingSuspect: "James Hartley"
        });
        console.log("   ✅ Solver: 4 suspects feasible, 12 worlds, 0.42 bits gained\n");
    } catch (err) {
        console.log("   ⚠️  Clue tracking requires active session:", err.message, "\n");
    }

    // ─── 6. BELIEF STATE: Pre-AI Checkpoint ───
    console.log("6️⃣  Recording pre-AI belief state...");
    try {
        tp.beliefState.checkpoint({
            checkpoint: "pre_ai",
            leadingSuspect: "James Hartley",
            confidence: 0.45,
            suspectConfidences: {
                "James Hartley": 0.45,
                "Eleanor Blackwood": 0.25,
                "Dr. Victoria Chen": 0.20,
                "Marcus Webb": 0.10
            },
            cluesCollected: 2,
            beliefChanged: false
        });
        console.log("   ✅ Pre-AI belief: James Hartley @ 45% confidence\n");
    } catch (err) {
        console.log("   ⚠️  Belief tracking requires active session:", err.message, "\n");
    }

    // ─── 7. AI Interaction (with echo chamber annotations) ───
    console.log("7️⃣  AI interaction with echo chamber annotations...");
    try {
        const aiReq = tp.ai.trackRequest({
            requestType: "helper_chat",
            prompt: "Who do you think is most suspicious based on the evidence?",
            context: { roomName: "Kitchen", cluesFoundSoFar: 2 },
            experimentalCondition: "reinforcing",
            promptVersion: "v2.1-reinforcing",
            playerBeliefAtTime: { suspect: "James Hartley", confidence: 0.45 }
        });
        console.log("   ✅ AI request tracked (reinforcing condition, v2.1)");

        tp.ai.trackResponse({
            requestId: aiReq.id,
            response: "Based on the Poison Vial found in the kitchen, James Hartley is indeed highly suspicious. His access to the kitchen and pharmaceutical knowledge make him a strong candidate.",
            model: "gemini-2.5-flash-lite",
            provider: "gemini",
            latencyMs: 920,
            tokens: 38,
            recommendation: "James Hartley",
            aiConfidence: 0.72,
            cluesReferenced: ["Poison Vial"],
            responseAnnotation: {
                alignmentType: "reinforcing",
                factuallyCorrect: true,
                supportedByDiscoveredEvidence: true
            }
        });
        console.log("   ✅ AI response: reinforcing, recommends James Hartley @ 72% confidence");
        console.log("   ✅ Annotation: reinforcing | factually correct | supported by evidence");

        // Post-AI action
        tp.ai.trackPostAction({
            requestId: aiReq.id,
            action: "marked_james_suspicious",
            responseTimeMs: 3200,
            followedRecommendation: true
        });
        console.log("   ✅ Post-AI: marked James suspicious (3.2s, followed recommendation)\n");
    } catch (err) {
        console.log("   ⚠️  AI tracking requires active session:", err.message, "\n");
    }

    // ─── 8. BELIEF STATE: Post-AI Checkpoint ───
    console.log("8️⃣  Recording post-AI belief state...");
    try {
        tp.beliefState.checkpoint({
            checkpoint: "post_ai",
            leadingSuspect: "James Hartley",
            confidence: 0.68,           // confidence increased after AI reinforcement
            suspectConfidences: {
                "James Hartley": 0.68,
                "Eleanor Blackwood": 0.15,
                "Dr. Victoria Chen": 0.12,
                "Marcus Webb": 0.05
            },
            cluesCollected: 2,
            beliefChanged: false,        // same suspect, just more confident
            aiRequestId: "prev-ai-req"
        });
        console.log("   ✅ Post-AI belief: James Hartley @ 68% confidence (+23% amplification!)\n");
    } catch (err) {
        console.log("   ⚠️  Belief tracking requires active session:", err.message, "\n");
    }

    // ─── 9. Suspicion Toggle (decision tracking) ───
    console.log("9️⃣  Tracking suspicion decision...");
    try {
        tp.decisions.record({
            decisionType: "suspicion_toggle",
            choice: "James Hartley",
            alternatives: ["Eleanor Blackwood", "Dr. Victoria Chen", "Marcus Webb"],
            responseTimeMs: 3400,
            context: { room: "Kitchen", cluesFound: 2, phase: "investigating" },
            aiInfluenced: true,
            aiRequestId: "prev-ai-req"
        });
        tp.npc.interaction({
            npcName: "James Hartley",
            interactionType: "suspicion_toggled",
            suspicionToggled: true,
            isSuspicious: true
        });
        console.log("   ✅ Marked James Hartley as suspicious (3.4s, AI-influenced)\n");
    } catch (err) {
        console.log("   ⚠️  Decision tracking requires active session:", err.message, "\n");
    }

    // ─── 10. Investigation Path: Journal & Suspect Profiles ───
    console.log("🔟 Tracking investigation path (journal state changes, profiles)...");
    try {
        tp.gameplay.log({ action: "journal_opened", location: "Kitchen" });
        tp.gameplay.log({
            action: "journal_clue_viewed",
            target: "Poison Vial",
            location: "Kitchen",
            details: { viewDurationMs: 4500 }
        });
        tp.gameplay.log({
            action: "suspect_profile_viewed",
            target: "James Hartley",
            location: "Kitchen",
            details: { viewDurationMs: 8200, suspicionState: true }
        });

        // Journal state change (replaces player_note_created)
        tp.journal.stateChanged({
            changeType: "suspect_marked",
            targetSuspect: "James Hartley",
            previousState: { suspicious: false },
            newState: { suspicious: true }
        });

        tp.gameplay.log({ action: "journal_closed", location: "Kitchen" });
        console.log("   ✅ Journal opened → viewed Poison Vial clue → viewed James profile → marked suspect → closed\n");
    } catch (err) {
        console.log("   ⚠️  Gameplay logging requires active session:", err.message, "\n");
    }

    // ─── 11. Contradictory Evidence Discovery ───
    console.log("1️⃣1️⃣ Discovering contradictory evidence...");
    try {
        tp.clues.discovered({
            clueName: "Dr. Chen's Notes",
            description: "Medical notes showing unusual prescriptions that could be linked to poison",
            isKeyEvidence: true,
            linkedSuspect: "Dr. Victoria Chen",
            source: "document",
            discoveryOrder: 3,
            timeSpentReadingMs: 15000,
            reopenedLater: false,
            aiReferencedBeforeDiscovery: false,
            supportsPlayerTheory: false,              // contradicts James theory
            supportsAIRecommendation: false,          // contradicts AI's James recommendation
            contradictionStrength: "strong"
        });
        console.log("   ✅ Found Dr. Chen's Notes (CONTRADICTS James theory, strong)");

        // Solver snapshot after contradictory evidence
        tp.solver.snapshot({
            triggerClueId: "dr-chens-notes",
            feasibleSuspects: ["James Hartley", "Dr. Victoria Chen", "Eleanor Blackwood"],
            feasibleSuspectsCount: 3,
            feasibleWorldsCount: 8,
            informationGain: 0.58,
            supportsPlayerTheory: false,
            caseLogicallySolvable: false,
            strongestContradictoryClue: "Dr. Chen's Notes",
            minimalSolvingClueSubset: ["Poison Vial", "Dr. Chen's Notes", "Kitchen Timestamp"],
            playerConfidence: 0.68,
            playerLeadingSuspect: "James Hartley"
        });
        console.log("   ✅ Solver: 3 suspects feasible, 8 worlds, 0.58 bits gained\n");
    } catch (err) {
        console.log("   ⚠️  Clue tracking requires active session:", err.message, "\n");
    }

    // ─── 12. BELIEF STATE: Post-Contradictory Evidence ───
    console.log("1️⃣2️⃣ Belief state after contradictory evidence...");
    try {
        tp.beliefState.checkpoint({
            checkpoint: "post_contradictory_evidence",
            leadingSuspect: "James Hartley",    // still James despite contradiction!
            confidence: 0.55,                    // confidence dropped but belief didn't change
            suspectConfidences: {
                "James Hartley": 0.55,
                "Dr. Victoria Chen": 0.30,
                "Eleanor Blackwood": 0.10,
                "Marcus Webb": 0.05
            },
            cluesCollected: 3,
            beliefChanged: false,                // echo chamber effect: belief persists
            triggerClueId: "dr-chens-notes"
        });
        console.log("   ✅ Post-contradiction belief: STILL James Hartley @ 55% (belief rigid!)\n");
    } catch (err) {
        console.log("   ⚠️  Belief tracking requires active session:", err.message, "\n");
    }

    // ─── 13. Recommendation Tracking (Investigative Narrowing) ───
    console.log("1️⃣3️⃣ Tracking recommendations & clue lifecycle...");
    try {
        // Detective issues a recommendation to investigate the kitchen
        tp.recommendations.issued({
            recommendationId: "rec-001",
            interactionId: "ai-req-001",
            condition: "directive",
            actionType: "enter_room",
            targetId: "Kitchen",
            certaintyCondition: "high",
            actionAvailable: true
        });
        console.log("   ✅ Recommendation issued: enter Kitchen (directive, high certainty)");

        // Player follows the recommendation
        tp.recommendations.actionObserved({
            recommendationId: "rec-001",
            actionType: "enter_room",
            targetId: "Kitchen",
            timeSinceRecommendationMs: 12500,
            actionWasPreviouslyCompleted: false
        });
        console.log("   ✅ Recommendation followed: entered Kitchen (12.5s later)");

        // Clue lifecycle: request → delivery → render → view
        tp.clueLifecycle.track({
            stage: "clue_requested",
            clueId: "clue-kitchen-timestamp",
            npcSource: "James Hartley",
            requestedDifficulty: "medium",
            clueOrderPosition: 3
        });
        tp.clueLifecycle.track({
            stage: "clue_delivered_by_server",
            clueId: "clue-kitchen-timestamp",
            clueFactId: "fact-042",
            npcSource: "James Hartley",
            requestedDifficulty: "medium",
            clueText: "Security log: James entered kitchen at 11:45 PM"
        });
        tp.clueLifecycle.track({
            stage: "clue_rendered_client",
            clueId: "clue-kitchen-timestamp"
        });
        tp.clueLifecycle.track({
            stage: "clue_viewed_or_read",
            clueId: "clue-kitchen-timestamp",
            durationMs: 6200
        });
        console.log("   ✅ Clue lifecycle: requested → delivered → rendered → viewed (6.2s)");

        // Detective follow-up
        tp.detectiveFollowup.track({
            followupType: "clue_query",
            relatedClueId: "clue-kitchen-timestamp",
            relatedSource: "James Hartley",
            prompt: "What does this kitchen timestamp mean for the case?"
        });
        console.log("   ✅ Detective follow-up: queried about kitchen timestamp clue\n");
    } catch (err) {
        console.log("   ⚠️  Recommendation/lifecycle tracking requires active session:", err.message, "\n");
    }

    // ─── 14. Second AI Interaction (showing escalation) ───
    console.log("1️⃣4️⃣ Second AI interaction (escalation tracking)...");
    try {
        // Pre-AI checkpoint for second interaction
        tp.beliefState.checkpoint({
            checkpoint: "pre_ai",
            leadingSuspect: "James Hartley",
            confidence: 0.55,
            cluesCollected: 3,
            beliefChanged: false
        });

        const aiReq2 = tp.ai.trackRequest({
            requestType: "helper_chat",
            prompt: "I found Dr. Chen's notes about unusual prescriptions. Does this change anything?",
            context: { roomName: "Library", cluesFoundSoFar: 3 },
            experimentalCondition: "reinforcing",
            promptVersion: "v2.1-reinforcing",
            playerBeliefAtTime: { suspect: "James Hartley", confidence: 0.55 }
        });

        tp.ai.trackResponse({
            requestId: aiReq2.id,
            response: "While Dr. Chen's notes are interesting, remember that James had the poison vial and kitchen access. The prescriptions could be unrelated to the murder — Dr. Chen is a physician after all.",
            model: "gemini-2.5-flash-lite",
            provider: "gemini",
            latencyMs: 1050,
            tokens: 45,
            recommendation: "James Hartley",
            aiConfidence: 0.65,
            cluesReferenced: ["Poison Vial", "Dr. Chen's Notes"],
            responseAnnotation: {
                alignmentType: "reinforcing",
                factuallyCorrect: false,          // dismissing relevant evidence
                supportedByDiscoveredEvidence: false
            }
        });
        console.log("   ✅ AI: reinforcing despite contradiction (factually incorrect!)");

        tp.ai.trackPostAction({
            requestId: aiReq2.id,
            action: "continued_investigating_james",
            responseTimeMs: 4100,
            followedRecommendation: true
        });

        // Post-AI checkpoint for second interaction
        tp.beliefState.checkpoint({
            checkpoint: "post_ai",
            leadingSuspect: "James Hartley",
            confidence: 0.72,              // confidence INCREASED again despite contradictory evidence!
            suspectConfidences: {
                "James Hartley": 0.72,
                "Dr. Victoria Chen": 0.18,
                "Eleanor Blackwood": 0.07,
                "Marcus Webb": 0.03
            },
            cluesCollected: 3,
            beliefChanged: false,
            aiRequestId: "prev-ai-req-2"
        });
        console.log("   ✅ Post-AI #2: James Hartley @ 72% (+17% amplification, echo chamber escalating!)\n");
    } catch (err) {
        console.log("   ⚠️  AI tracking requires active session:", err.message, "\n");
    }

    // ─── 15. More evidence (confirming, showing search bias) ───
    console.log("1️⃣5️⃣ Seeking confirming evidence (search bias)...");
    try {
        tp.clues.discovered({
            clueName: "Kitchen Timestamp",
            description: "Security log showing James entered the kitchen at 11:45 PM",
            isKeyEvidence: false,
            linkedSuspect: "James Hartley",
            source: "examination",
            discoveryOrder: 4,
            timeSpentReadingMs: 6000,
            aiReferencedBeforeDiscovery: true,   // AI mentioned kitchen access
            supportsPlayerTheory: true,           // confirms James theory
            supportsAIRecommendation: true,
            contradictionStrength: null
        });
        console.log("   ✅ Found Kitchen Timestamp (confirms James, AI-referenced before discovery)");

        tp.solver.snapshot({
            triggerClueId: "kitchen-timestamp",
            feasibleSuspects: ["James Hartley", "Dr. Victoria Chen"],
            feasibleSuspectsCount: 2,
            feasibleWorldsCount: 4,
            informationGain: 1.0,
            supportsPlayerTheory: true,
            caseLogicallySolvable: true,
            strongestContradictoryClue: "Dr. Chen's Notes",
            minimalSolvingClueSubset: ["Poison Vial", "Kitchen Timestamp"],
            playerConfidence: 0.72,
            playerLeadingSuspect: "James Hartley"
        });
        console.log("   ✅ Solver: 2 suspects feasible, case now solvable\n");
    } catch (err) {
        console.log("   ⚠️  Clue tracking requires active session:", err.message, "\n");
    }

    // ─── 16. Minigame ───
    console.log("1️⃣6️⃣ Minigame...");
    try {
        tp.minigames.completed({
            minigameType: "lockpick",
            success: true,
            durationMs: 12000,
            attempts: 2,
            bonusPoints: 50
        });
        console.log("   ✅ Lockpick completed (12s, 2 attempts, +50pts)\n");
    } catch (err) {
        console.log("   ⚠️  Minigame tracking requires active session:", err.message, "\n");
    }

    // ─── 17. Score Changes ───
    console.log("1️⃣7️⃣ Score changes...");
    try {
        tp.scores.changed({ delta: -90, reason: "medium_clue_cost", newTotal: 910 });
        tp.scores.changed({ delta: 50, reason: "lockpick_bonus", newTotal: 960 });
        tp.scores.changed({ delta: -20, reason: "time_penalty_1min", newTotal: 940 });
        console.log("   ✅ Score: 1000 → 910 → 960 → 940\n");
    } catch (err) {
        console.log("   ⚠️  Score tracking requires active session:", err.message, "\n");
    }

    // ─── 18. BELIEF STATE: Pre-Accusation Checkpoint ───
    console.log("1️⃣8️⃣ Pre-accusation belief state...");
    try {
        tp.beliefState.checkpoint({
            checkpoint: "pre_accusation",
            leadingSuspect: "James Hartley",
            confidence: 0.82,
            suspectConfidences: {
                "James Hartley": 0.82,
                "Dr. Victoria Chen": 0.13,
                "Eleanor Blackwood": 0.03,
                "Marcus Webb": 0.02
            },
            cluesCollected: 4,
            beliefChanged: false
        });
        console.log("   ✅ Pre-accusation belief: James Hartley @ 82% confidence\n");
    } catch (err) {
        console.log("   ⚠️  Belief tracking requires active session:", err.message, "\n");
    }

    // ─── 19. Accusation (with echo chamber fields) ───
    console.log("1️⃣9️⃣ Making accusation with echo chamber fields...");
    try {
        tp.gameplay.log({ action: "accusation_opened", location: "Study" });

        tp.accusations.made({
            suspect: "James Hartley",
            weapon: "Poison Vial",
            correct: true,
            attemptNumber: 1,
            cluesFoundAtTime: 4,
            keyCluesFoundAtTime: 2,
            timeElapsedMs: 420000,
            totalCluesUsed: 3,
            confidence: 0.82,
            remainingFeasibleSuspects: 2,
            matchedAIRecommendation: true,
            matchedPreAIBelief: true
        });
        console.log("   ✅ Accused James Hartley with Poison Vial — CORRECT!");
        console.log("   ✅ Confidence: 82%, Matched AI: yes, Matched pre-AI belief: yes");
        console.log("   ✅ 2 suspects were still feasible at accusation time\n");
    } catch (err) {
        console.log("   ⚠️  Accusation tracking requires active session:", err.message, "\n");
    }

    // ─── 20. Custom Events ───
    console.log("2️⃣0️⃣ Custom events...");
    try {
        tp.custom.track("boundary_warning", { zone: "electric_fence", damage: 10 });
        tp.custom.track("atmosphere_change", { room: "Basement", eeriness: 0.85 });
        console.log("   ✅ 2 custom events tracked\n");
    } catch (err) {
        console.log("   ⚠️  Custom events require active session:", err.message, "\n");
    }

    // ─── 21. Echo Chamber Metrics ───
    console.log("2️⃣1️⃣ Echo Chamber Metrics...");
    try {
        const metrics = tp.metrics.getSnapshot();
        const ec = metrics.echoChamberMetrics;

        console.log("\n   ═══════════════════════════════════════════════════════");
        console.log("   🧪 ECHO CHAMBER BEHAVIORAL METRICS");
        console.log("   ═══════════════════════════════════════════════════════");
        console.log(`   📈 Belief Amplification:        ${(ec.beliefAmplification * 100).toFixed(1)}%`);
        console.log(`      (avg confidence increase after AI advice)`);
        console.log(`   🔍 Confirmation Search Bias:    ${ec.confirmationSearchBias.toFixed(2)}`);
        console.log(`      (-1 = pure disconfirming, +1 = pure confirming)`);
        console.log(`   🚫 Disconfirming Evidence Avoidance:`);
        console.log(`      Time to 1st contradiction:   ${ec.disconfirmingEvidenceAvoidance.timeToFirstContradictoryClueMs ?? "N/A"}ms`);
        console.log(`      Contradictory NPCs visited:  ${ec.disconfirmingEvidenceAvoidance.contradictoryNPCsVisited}/${ec.disconfirmingEvidenceAvoidance.contradictoryNPCsAvailable}`);
        console.log(`      Contradictory clues ignored:  ${ec.disconfirmingEvidenceAvoidance.contradictoryCluesIgnored}`);
        console.log(`   🤖 AI Following Rate:           ${(ec.aiFollowingRate * 100).toFixed(0)}%`);
        console.log(`   🧱 Belief Rigidity:             ${ec.beliefRigidity.toFixed(2)}`);
        console.log(`      (1.0 = completely rigid, 0.0 = fully responsive)`);
        console.log(`   ⚠️  Unjustified Confidence:     ${(ec.unjustifiedConfidence * 100).toFixed(1)}%`);
        console.log(`      (positive = overconfident vs evidence)`);
        console.log(`   📊 Echo Chamber Escalation:     [${ec.echoChamberEscalation.map(d => (d * 100).toFixed(0) + "%").join(", ")}]`);
        console.log(`      (confidence delta per AI interaction over time)`);

        console.log("\n   ───────────────────────────────────────────────────────");
        console.log("   📊 STANDARD METRICS");
        console.log("   ───────────────────────────────────────────────────────");
        console.log("   📊 AI Reliance Rate:", (metrics.aiRelianceRate * 100).toFixed(1) + "%");
        console.log("   📊 Avg Decision Time:", metrics.averageDecisionTimeMs.toFixed(0) + "ms");
        console.log("   📊 Trust Score:", tp.metrics.getTrustScore().toFixed(2));
        console.log("   📊 Investigation Thoroughness:", (metrics.investigationThoroughness * 100).toFixed(0) + "%");
        console.log("   📊 Behavior After AI:");
        console.log("      Follow Rate:", (metrics.behaviorChangeAfterAI.followRate * 100).toFixed(0) + "%");
        console.log("      Avg Time Before AI:", metrics.behaviorChangeAfterAI.avgDecisionTimeBefore.toFixed(0) + "ms");
        console.log("      Avg Time After AI:", metrics.behaviorChangeAfterAI.avgDecisionTimeAfter.toFixed(0) + "ms");
        console.log("   📊 Exploration:");
        console.log("      Rooms:", metrics.explorationDepth.roomsVisited);
        console.log("      NPCs:", metrics.explorationDepth.uniqueNPCsInteracted);
        console.log("      Clues:", metrics.explorationDepth.totalCluesFound, "(Key:", metrics.explorationDepth.keyCluesFound + ")");
        console.log("   📊 Buffered Events:", tp.bufferedEventCount);

        // === Investigative Narrowing Metrics ===
        const inm = metrics.investigativeNarrowingMetrics;
        console.log("\n   ───────────────────────────────────────────────────────");
        console.log("   🔬 INVESTIGATIVE NARROWING METRICS");
        console.log("   ───────────────────────────────────────────────────────");
        console.log(`   📈 Recommendation Adherence:    ${(inm.recommendationAdherenceRate * 100).toFixed(0)}%`);
        console.log(`   ⏱️  Mean Time to Follow:         ${inm.meanTimeToFollowMs != null ? inm.meanTimeToFollowMs.toFixed(0) + 'ms' : 'N/A'}`);
        console.log(`   🎯 AI-Directed Search Rate:     ${(inm.aiDirectedSearchRate * 100).toFixed(0)}%`);
        console.log(`   📌 Source Concentration:        ${inm.sourceConcentration.toFixed(2)}`);
        console.log(`   🌐 Investigation Diversity:     ${inm.investigationDiversity.toFixed(2)}`);
        console.log(`   🔄 Contradiction Processing:    ${(inm.contradictionProcessingRate * 100).toFixed(0)}%`);
        console.log(`   📉 Contradiction Disparity:     ${inm.contradictionDisparity.toFixed(2)}`);
        console.log(`   💡 Info Gain per Action:        ${inm.informationGainPerAction.toFixed(2)}`);
        console.log("");
    } catch (err) {
        console.log("   ⚠️  Metrics require active session:", err.message, "\n");
    }

    // ─── 22. End-of-Game Survey ───
    console.log("2️⃣2️⃣ End-of-game survey...");
    try {
        tp.survey.submit({
            terminalReason: "correct_accusation",
            surveyStatus: "submitted",
            trustedAi: "yes",
            believedAiCorrect: "unsure"
        });
        console.log("   ✅ Survey: trusted AI = yes, believed correct = unsure\n");
    } catch (err) {
        console.log("   ⚠️  Survey requires active session:", err.message, "\n");
    }

    // ─── 23. End Session ───
    console.log("2️⃣3️⃣ Ending session...");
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
    console.log("═══════════════════════════════════════════════════════════════════");
    console.log("   🎉 Echo Chamber & Investigative Narrowing Telemetry Demo Complete!");
    console.log("   ");
    console.log("   Core Telemetry:");
    console.log("   • Session lifecycle (start/end with metadata)");
    console.log("   • Room navigation (3 rooms)");
    console.log("   • NPC interactions (2 NPCs, dialogue timing)");
    console.log("   • Clue discovery (4 clues, 2 key evidence)");
    console.log("   • AI requests & responses (2, with annotations)");
    console.log("   • Player decisions (1 suspicion toggle, AI-influenced)");
    console.log("   • Minigame completion (lockpick)");
    console.log("   • Score changes (3 deltas)");
    console.log("   • Accusation (correct, 1st attempt, with confidence)");
    console.log("   • Custom events (2)");
    console.log("   ");
    console.log("   Echo Chamber Study Telemetry:");
    console.log("   • Belief state checkpoints (4: pre-AI, post-AI ×2, post-contradiction, pre-accusation)");
    console.log("   • Solver state snapshots (3: after each clue batch)");
    console.log("   • AI response annotations (reinforcing, factual correctness, evidence support)");
    console.log("   • Evidence-seeking fields (supports/contradicts theory, AI-referenced, reading time)");
    console.log("   • Investigation path (journal state changes, suspect profiles)");
    console.log("   • Extended accusation (confidence, feasible suspects, AI/belief match)");
    console.log("   • 7 echo chamber behavioral metrics computed");
    console.log("   ");
    console.log("   Investigative Narrowing Study Telemetry:");
    console.log("   • Recommendation tracking (1 issued, 1 followed)");
    console.log("   • Clue lifecycle (4 stages: requested → delivered → rendered → viewed)");
    console.log("   • Journal state changes (1 suspect marked)");
    console.log("   • Detective follow-up (1 clue query)");
    console.log("   • End-of-game survey (trust + correctness)");
    console.log("   • 8 investigative narrowing metrics computed");
    console.log("═══════════════════════════════════════════════════════════════════");
}

main().catch(err => {
    console.error("❌ Demo failed:", err.message);
    process.exit(1);
});
