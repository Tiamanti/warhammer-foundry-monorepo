# WFRP4e Pursuits

Developer reference for `packages/wfrp4e-pursuits`. Covers architecture, data shapes, workflows, and known gaps.

---

## Architecture

The module is **chat-message-centric**: all pursuit state lives in `message.flags["wfrp4e-pursuits"]`. The HTML content is re-rendered from scratch on every state change and written back to the message. There is no external store.

```
wfrp4e-pursuits.mjs  (entry)
  │
  ├─ registers /pursuit command → commands/pursuit-command.mjs
  │       └─ opens PursuitTypeDialog or calls createSimple/ComplexSetupMessage
  │
  ├─ Hooks.on("renderChatMessageHTML")
  │       └─ routes to simpleOnRenderHTML or complexOnRenderHTML
  │          which delegate all data-action clicks to handler maps
  │
  └─ Hooks.on("wfrp4e:rollTest") → onTestRolled  (complex reroll tracking)
```

**Socket delegation** — `pursuit-shared.mjs:updateMessage()` checks `game.user.isGM`. If not GM, it calls `warhammer.apps.SocketHandlers.call("updateMessage", …, "GM")` so the GM client performs the actual `message.update()`. Non-GM users can join/leave groups; only the GM can start, resolve, and interact with catches.

---

## Source File Map

| File | Purpose | Key exports |
|------|---------|-------------|
| `src/wfrp4e-pursuits.mjs` | Entry point — registers command + hooks | — |
| `src/commands/pursuit-command.mjs` | `/pursuit` command handler | `handlePursuitCommand(type)` |
| `src/apps/pursuit-type-dialog.mjs` | Modal: simple vs complex selector | `PursuitTypeDialog.prompt()` |
| `src/chat/pursuit-shared.mjs` | Shared participant utilities | `updateMessage`, `_getSelectedTokens`, `_tokensToParticipants`, `_mergeParticipants`, `_readParticipantOverrides` |
| `src/chat/pursuit-message-simple.mjs` | Simple pursuit setup rendering + action handlers | `renderSimpleSetupContent`, `createSimpleSetupMessage`, `onRenderHTML` |
| `src/chat/pursuit-message-complex.mjs` | Complex pursuit setup rendering + action handlers + reroll hook | `renderComplexSetupContent`, `createComplexSetupMessage`, `onRenderHTML`, `onTestRolled` |
| `src/chat/pursuit-round-simple.mjs` | Simple round rendering + resolution | `renderSimpleRoundContent`, `resolveSimpleRound` |
| `src/chat/pursuit-round-complex.mjs` | Complex round rendering + resolution + catch/escape helpers | `renderComplexRoundContent`, `resolveComplexRound`, `processComplexRoll`, `processComplexSkip`, `postCatchMessage`, `postEscapeMessage`, `onExcludePair`, `onIgnoreQuarry`, `onEndPursuit`, `_complexDistanceMoved`, `_applyPositionDelta`, `_isActiveComplexTurn`, `_allComplexActed`, `_matchPursuerToQuarry` |

---

## Command & Hook Registration

### `/pursuit` command

Registered at the `setup` hook via `game.wfrp4e.commands.add()`.

```
/pursuit           → opens PursuitTypeDialog (simple or complex)
/pursuit simple    → createSimpleSetupMessage() directly
/pursuit complex   → checks wfrp4e-up-in-arms active, then createComplexSetupMessage()
```

GM-only — non-GMs get an error notification. The `wfrp4e-up-in-arms` check is in `handlePursuitCommand`, not in the dialog.

### Hooks

| Hook | Handler | Purpose |
|------|---------|---------|
| `renderChatMessageHTML` | `simpleOnRenderHTML` / `complexOnRenderHTML` | Attach click/change listeners; strip `.gm-only` for non-GMs |
| `wfrp4e:rollTest` | `onTestRolled` | Track rerolls in active complex pursuits |

---

## Message Flags Schema

All state is stored in `message.flags["wfrp4e-pursuits"]`. A single message covers the entire pursuit life cycle; its content is replaced in place each round.

```javascript
{
  pursuitType:    "simple" | "complex",
  state:          "setup" | "active" | "complete",
  round:          number,           // current round (0 during setup)
  distance:       number,           // current distance between groups
  escapeDistance: number,           // 10 for simple; 3/5/7/10/13 for complex

  quarry:   Participant[],
  pursuers: Participant[],

  roundLog:     RoundLogEntry[],    // historical record, displayed as collapsible rows
  slResults:    SlResult[],         // rolls for the current round (cleared on resolution)
  skippedUuids: string[],           // tokens who removed a condition this round (complex)

  // Complex only:
  lastRolledUuid?: string | null,   // last token to roll (used for message cleanup)
  caughtPending?:  CaughtPending[], // quarry caught but resolution dialog still open
}
```

### SlResult

```javascript
{ tokenUuid: string, sl: number, messageIds: string[] }
```

`messageIds` holds the chat message IDs of the test rolls so they can be deleted on round resolution.

### CaughtPending (complex only)

```javascript
{
  // all Participant fields, plus:
  pursuerTokenUuid: string,
  pursuerName:      string,
}
```

Populated when a quarry member is caught while other quarry members are still active. Cleared by Exclude Pair / Ignore Quarry / End Pursuit actions.

---

## Participant Data Structure

```javascript
{
  name:        string,
  tokenUuid:   string,    // Token document UUID (used as the primary key everywhere)
  actorUuid:   string,    // Actor UUID (for live actor lookups)
  move:        number,    // Actor's Move characteristic (1–5); overridden by moveRating if Ride/Drive
  skill:       "Athletics" | "Ride" | "Drive",
  moveRating:  number | null,  // Mounted/vehicle speed override (replaces move when Ride/Drive)

  // Set at start, not stored during setup:
  initiative?: number,    // Complex only; rolled or auto-assigned at start
  position?:   number,    // Complex only; quarry starts at startDistance, pursuers at 0
}
```

Participants are deduplicated by `tokenUuid` in `_mergeParticipants`.

---

## Simple Pursuit — Workflow & Resolution

### Flow

1. GM runs `/pursuit simple` → setup card posted with empty quarry/pursuers lists.
2. Players select tokens and click **Join as Quarry** or **Join as Pursuers** (socket-routed for non-GMs).
3. GM sets start distance (default 4) and clicks **Start** → first round card rendered, `state = "active"`.
4. Each participant clicks **Roll** → skill test runs, SL stored in `slResults`.
   - Prone/Entangled participants get **Stand Up** / **Untangle** buttons instead; clicking removes the condition and skips the roll (adds to `skippedUuids`).
5. GM clicks **Resolve Round** → `resolveSimpleRound` fires.
6. Repeat until `distance ≤ 0` (caught) or `distance ≥ escapeDistance` (escaped).

### `resolveSimpleRound` algorithm

```
minQuarryMove  = min move across all quarry
minPursuerMove = min move across all pursuers

for each quarry member q:
    effectiveSL[q] = (slResults[q.tokenUuid] ?? 0) + max(0, q.move - minPursuerMove)

for each pursuer p:
    effectiveSL[p] = (slResults[p.tokenUuid] ?? 0) + max(0, p.move - minQuarryMove)

quarryBest  = min(effectiveSL for quarry)   // worst quarry result (represents the slowest)
pursuerBest = max(effectiveSL for pursuers) // best pursuer result

newDistance = clamp(distance + (quarryBest - pursuerBest), 0, escapeDistance)
```

Movement bonus applies only to the faster side: if quarry has higher min-move they get `+bonus` SL; if pursuers have higher min-move they get `+bonus` SL. Neither side gets a bonus if moves are equal.

After resolution: `slResults` and `skippedUuids` are cleared, `round` incremented, old test messages deleted.

---

## Complex Pursuit — Workflow & Resolution

### Flow

1. GM runs `/pursuit complex` (requires `wfrp4e-up-in-arms` active) → setup card with environment selector.
2. Players join as quarry/pursuers.
3. If `initiativeRule ≠ "default"` (system setting), each participant needs an initiative roll before start.
4. GM selects environment → sets `escapeDistance` (Busy City = 3, Woodland = 5, Village = 7, Meadow = 10, Desert = 13).
5. GM clicks **Start**: any participant without initiative gets it auto-rolled using `CONFIG.Combat.initiative.formula`. Quarry positioned at `startDistance`, pursuers at `0`. Round 1 begins.
6. Each round, participants act **in initiative order** (highest first). The first unacted participant's row gets `isActiveTurn = true`.
   - Roll button calls `actor.setupSkill(skillName, { difficulty })` — difficulty is determined by move:
     - move ≤ 1 → Very Hard
     - move ≤ 2 → Hard
     - move ≤ 3 → Challenging
     - move ≥ 4 → Average
   - On roll: `processComplexRoll` updates `position` immediately via `_applyPositionDelta`.
7. When all participants have rolled or skipped, `_advanceComplexRound` fires automatically (no manual Resolve needed).
8. On advance: prone conditions applied for SL ≤ −5, caught/escaped quarry extracted, catch dialog posted if needed.

### `_complexDistanceMoved(sl, move)` — Character Progress Table

```javascript
const runYards = move * 2;
const base     = Math.max(1, Math.floor(runYards / 10));

if (sl >= 4)  return base + 1;
if (sl >= 0)  return base;
if (sl >= -2) return Math.max(0, base - 1);
return 0;  // -3 to -4: halts; -5+: falls prone
```

### Position tracking

```javascript
// On each roll:
_applyPositionDelta(participants, tokenUuid, newSl, prevSl)
// → newPos = oldPos + distanceMoved(newSl) - distanceMoved(prevSl)
```

`prevSl` is `null` on first roll (no subtraction). On reroll it is the previous SL stored in `slResults`.

### Catch / escape detection (at round advance)

```javascript
maxPursuerPos = max(pursuer.position)
caughtQuarry  = quarry where position <= maxPursuerPos
escapedQuarry = quarry where (position - maxPursuerPos) >= escapeDistance
activeQuarry  = remaining quarry
newDistance   = min(activeQuarry.position) - maxPursuerPos
```

### Catch dialog (`caughtPending` flow)

When a quarry member is caught **while other quarry members are still active**, `postCatchMessage` creates a separate notification message with three GM buttons:

| Button | Action | Effect |
|--------|--------|--------|
| **Exclude Pair** | `onExcludePair` | Remove the pursuer from the pursuit; quarry is considered caught and removed |
| **Ignore Quarry** | `onIgnoreQuarry` | Put the quarry back into active list (pursuer ran past); recalculate distance |
| **End Pursuit** | `onEndPursuit` | Force `state = "complete"` |

`caughtPending` entries are cleared as each dialog is resolved. The pursuit enters `complete` when `activeQuarry.length === 0 && caughtPending.length === 0`.

---

## Reroll Tracking (complex only)

The `wfrp4e:rollTest` hook fires for every completed test. The module ignores it unless:
- `game.user.isGM` — only GM-initiated rerolls are tracked (known gap; see below)
- `test.context.reroll === true`
- `test.context.previousMessage` matches a `messageId` in an active complex pursuit's `slResults`

When a match is found, a one-time `createChatMessage` hook is registered. At the time `wfrp4e:rollTest` fires, the new message ID does not yet exist. The listener fires on the next test message created and:
1. Replaces the old SL entry with `newSl` and appends the new message ID.
2. Calls `_applyPositionDelta` with `prevSl = old SL` and `newSl` to fix positions.
3. Re-renders the round card.
4. If all participants have now acted, calls `_advanceComplexRound`.

---

## Templates & CSS Reference

### Templates

| Path | Renders |
|------|---------|
| `templates/apps/pursuit-type.hbs` | Type selector dialog (simple / complex buttons) |
| `templates/chat/pursuit-setup.hbs` | Setup card for both types (participant lists, skill select, start button) |
| `templates/chat/pursuit-round.hbs` | Simple pursuit round card |
| `templates/chat/pursuit-round-complex.hbs` | Complex pursuit round card (initiative-sorted combined list) |
| `templates/chat/pursuit-caught.hbs` | Catch notification with Exclude / Ignore / End buttons |

### CSS classes

| Class | Meaning |
|-------|---------|
| `.pursuit-card` | Root wrapper for all pursuit chat cards |
| `.gm-only` | Removed from DOM for non-GM users on render |
| `.distance-bar` | Horizontal progress bar; fill set via inline `width: X%` |
| `.distance-low` | Fill color red (0–29 %) |
| `.distance-mid` | Fill color yellow (30–69 %) |
| `.distance-high` | Fill color green (70–100 %) |
| `.outcome-banner` | Caught (red) or escaped (green) banner shown when pursuit ends |
| `.role-badge` | Q (quarry) or P (pursuer) badge in complex round card |
| `.initiative-order` | Initiative turn number badge |
| `.active-turn` | Highlight on the row of the current actor in complex rounds |
| `.participant-move-rating-row` | Hidden by default; shown when skill is Ride or Drive |

---

## Testing

Unit tests live in `packages/wfrp4e-pursuits/tests/`, split by pursuit type:

```
tests/
  setup.mjs               # Foundry VTT global stubs (loaded via vitest setupFiles)
  complex/
    active-turn.test.mjs      # _isActiveComplexTurn — initiative order
    all-acted.test.mjs        # _allComplexActed — round completion check
    complex-distance.test.mjs # _complexDistanceMoved — Character Progress Table
    match-pursuer.test.mjs    # _matchPursuerToQuarry — catch pairing
    position-delta.test.mjs   # _applyPositionDelta — per-roll position update
    process-complex-roll.test.mjs  # processComplexRoll — integration
  simple/
    simple-resolution.test.mjs    # _simpleResolutionDelta — round resolution
```

Run with `npm test` (or `npm run test:watch`) from `packages/wfrp4e-pursuits`.

---

## Known Gaps

From `packages/wfrp4e-pursuits/docs/GAP-ANALYSIS.md`:

| Feature | Status |
|---------|--------|
| Obstacles system | ❌ Not implemented |
| Creating obstacles (quarry action) | ❌ Not implemented |
| Exhaustion / round-threshold Endurance tests | ❌ Not implemented |
| Initiative order enforcement (roll button gating) | ✅ Roll button only rendered inside `{{#if isActiveTurn}}` in the template; `processComplexRoll` also guards server-side via `_isActiveComplexTurn` |
| Player reroll tracking | ⚠ `onTestRolled` returns early for non-GM — player Fate Point rerolls do not update pursuit SL |
| "All rolled" indicator | ⚠ No visual cue; GM must inspect rows manually |
| Resolve guard (missing rolls) | ⚠ Resolve Round always enabled; resolving early uses SL 0 for anyone who hasn't rolled |
| Post-catch group split (simple) | ⚠ Simple pursuit just shows "caught" and completes; no mechanism to split groups |
