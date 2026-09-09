const fs = require('fs');

let types = fs.readFileSync('sdk/src/types.ts', 'utf8');
let client = fs.readFileSync('sdk/src/client.ts', 'utf8');

// types.ts modifications

// 1. Add model_assigned to EventCategory
types = types.replace(
    /\| 'end_game_ai_survey';/,
    "| 'end_game_ai_survey'\n    | 'model_assigned';"
);

// 2. Add ModelAssignedEvent interface
const modelAssignedEvent = `
// === Model Assignment ===

export interface ModelAssignedEvent {
    model_id: 'llm_a' | 'llm_b' | 'random_advice';
    condition: string;
    assignment_method: string;
    assignment_version: string;
}
`;
types = types.replace(/\/\/ === Decision Events ===/, modelAssignedEvent + '\n// === Decision Events ===');

// 3. Update RecommendationIssuedEvent
types = types.replace(
    /export interface RecommendationIssuedEvent \{[\s\S]*?\}/,
    `export interface RecommendationIssuedEvent {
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
}`
);

// 4. Update RecommendationActionObservedEvent
types = types.replace(
    /export interface RecommendationActionObservedEvent \{[\s\S]*?\}/,
    `export interface RecommendationActionObservedEvent {
    recommendation_id: string;
    action_type: RecommendationActionType;
    target_id: string;
    action_was_previously_completed: boolean;
    time_since_recommendation_seconds: number;
}`
);

// 5. Update EndGameSurveyEvent
types = types.replace(
    /export interface EndGameSurveyEvent \{[\s\S]*?\}/,
    `export interface EndGameSurveyEvent extends DurationFields {
    /** Why the session ended */
    terminal_reason: TerminalReason;
    /** Whether the survey was actually submitted */
    survey_status: 'submitted' | 'not_submitted';
    model_id: string;
    /** Q1: Did you trust the AI detective's guidance during the investigation? */
    trusted_system?: SurveyResponse;
    /** Q2: Did you think the AI detective was correct about what you should do next? */
    believed_system_correct?: SurveyResponse;
}`
);

// 6. Extend DurationFields
types = types.replace(/export interface AIRequestEvent \{/, 'export interface AIRequestEvent extends DurationFields {');
types = types.replace(/export interface AIResponseEvent \{/, 'export interface AIResponseEvent extends DurationFields {');
types = types.replace(/export interface NPCInteractionEvent \{/, 'export interface NPCInteractionEvent extends DurationFields {');
types = types.replace(/export interface RoomEvent \{/, 'export interface RoomEvent extends DurationFields {');
types = types.replace(/export interface ClueEvent \{/, 'export interface ClueEvent extends DurationFields {');
types = types.replace(/export interface AccusationEvent \{/, 'export interface AccusationEvent extends DurationFields {');
types = types.replace(/export interface RecommendationIssuedEvent \{/, 'export interface RecommendationIssuedEvent extends DurationFields {');
types = types.replace(/export interface RecommendationActionObservedEvent \{/, 'export interface RecommendationActionObservedEvent extends DurationFields {');

// 7. Add specific event interfaces
const specificEvents = `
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
`;
types = types.replace(/\/\/ === Internal: Buffered Event Envelope ===/, specificEvents + '\n// === Internal: Buffered Event Envelope ===');

// Also add exports to client.ts for the new stuff if needed? No, client.ts imports them. Let's fix client.ts imports.
client = client.replace(
    /import \{([^}]+)\} from '\.\/types\.js';/,
    `import {$1, ModelAssignedEvent, RoomEnteredEvent, RoomExitedEvent, ClueInspectedEvent, ClueRevisitedEvent, JournalOpenedEvent, AccusationSubmittedEvent} from './types.js';`
);

// Fix duplicates in import statement just in case
client = client.replace(/RoomEvent,/, ''); // removing generic RoomEvent since we use RoomEnteredEvent
// wait, client still needs to support the old interfaces if we changed how they are used.

// client.ts modifications
// 1. Add models.assigned
const modelsMod = `
    public models: {
        assigned: (event: ModelAssignedEvent) => BufferedEvent;
    };
`;
client = client.replace(/\/\*\* Decision tracking \*\//, modelsMod + '\n    /** Decision tracking */');

// 2. Wire up models
const modelsWire = `
        this.models = {
            assigned: (event) => this.pushEvent('model_assigned', event),
        };
`;
client = client.replace(/this\.decisions = \{/, modelsWire + '\n        this.decisions = {');

// 3. Update rooms
client = client.replace(
    /this\.rooms = \{[\s\S]*?\};/,
    `this.rooms = {
            entered: (event) => this.pushEvent('room_entered', event),
            exited: (event) => this.pushEvent('room_exited', event),
        };`
);
client = client.replace(
    /public rooms: \{[\s\S]*?\};/,
    `public rooms: {
        entered: (event: RoomEnteredEvent) => BufferedEvent;
        exited: (event: RoomExitedEvent) => BufferedEvent;
    };`
);

// 4. Update npc
client = client.replace(
    /this\.npc = \{[\s\S]*?\};/,
    `this.npc = {
            interactionStarted: (event) => this.pushEvent('npc_interaction_started', event),
            interactionEnded: (event) => this.pushEvent('npc_interaction_ended', event),
        };`
);
client = client.replace(
    /public npc: \{[\s\S]*?\};/,
    `public npc: {
        interactionStarted: (event: NPCInteractionEvent) => BufferedEvent;
        interactionEnded: (event: NPCInteractionEvent) => BufferedEvent;
    };`
);

// 5. Update clues
client = client.replace(
    /this\.clueLifecycle = \{[\s\S]*?\};/,
    `this.clueLifecycle = {
            requested: (event) => this.pushEvent('clue_requested', event),
            deliveredByServer: (event) => this.pushEvent('clue_delivered_by_server', event),
            renderedClient: (event) => this.pushEvent('clue_rendered_client', event),
            viewedOrRead: (event) => this.pushEvent('clue_viewed_or_read', event),
            inspected: (event) => this.pushEvent('clue_inspected', event),
            revisited: (event) => this.pushEvent('clue_revisited', event),
        };`
);
client = client.replace(
    /public clueLifecycle: \{[\s\S]*?\};/,
    `public clueLifecycle: {
        requested: (event: ClueLifecycleEvent) => BufferedEvent;
        deliveredByServer: (event: ClueLifecycleEvent) => BufferedEvent;
        renderedClient: (event: ClueLifecycleEvent) => BufferedEvent;
        viewedOrRead: (event: ClueLifecycleEvent) => BufferedEvent;
        inspected: (event: ClueInspectedEvent) => BufferedEvent;
        revisited: (event: ClueRevisitedEvent) => BufferedEvent;
    };`
);

// 6. Update journal
client = client.replace(
    /this\.journal = \{[\s\S]*?\};/,
    `this.journal = {
            opened: (event) => this.pushEvent('journal_opened', event),
            stateChanged: (event) => this.pushEvent('journal_state_changed', event),
        };`
);
client = client.replace(
    /public journal: \{[\s\S]*?\};/,
    `public journal: {
        opened: (event: JournalOpenedEvent) => BufferedEvent;
        stateChanged: (event: JournalStateChangedEvent) => BufferedEvent;
    };`
);

// 7. Update accusations
client = client.replace(
    /this\.accusations = \{[\s\S]*?\};/,
    `this.accusations = {
            submitted: (event) => this.pushEvent('accusation_submitted', event),
        };`
);
client = client.replace(
    /public accusations: \{[\s\S]*?\};/,
    `public accusations: {
        submitted: (event: AccusationSubmittedEvent) => BufferedEvent;
    };`
);

// 8. Update recommendations
client = client.replace(
    /this\.recommendations = \{[\s\S]*?\};/,
    `this.recommendations = {
            issued: (event) => this.pushEvent('recommendation_issued', event),
            actionObserved: (event) => this.pushEvent('recommendation_action_observed', event),
        };`
);

// 9. Update survey
client = client.replace(
    /this\.survey = \{[\s\S]*?\};/,
    `this.survey = {
            submit: (event) => this.pushEvent('end_game_ai_survey', event),
        };`
);


fs.writeFileSync('sdk/src/types.ts', types);
fs.writeFileSync('sdk/src/client.ts', client);

console.log("Done");
