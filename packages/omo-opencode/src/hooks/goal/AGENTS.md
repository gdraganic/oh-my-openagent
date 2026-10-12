# Goal hook

A goal is one persistent objective per session. While its status is `active`, each `session.idle` injects a continuation prompt that requires a completion audit before the goal may be marked complete. The hook and its tools exist only when `goal.enabled` is true (default false).

## Entry points

- `/goal` as a native command: `src/plugin/command-execute-before.ts`.
- `/goal` as chat text, and the automatic goal from `default_mode.goal`: `src/plugin/chat-message/loop-commands.ts`.
- `skill(name="goal")`: `src/plugin/tool-execute-before.ts`.
- `create_goal`, `update_goal` and `get_goal`: `tools.ts`, registered in `src/plugin/tool-registry-core-tools.ts` with a second controller. The two controllers share state only through the goal file, so do not cache goals in memory.

## State

- The goal file is `.omo/goal/{encodeURIComponent(sessionID)}.json`, written atomically. A missing or unparsable file reads as no goal.
- Every mutation also writes `.omo/ulw-loop/{sessionID}/goals.json`, which the TUI sidebar reads (`src/features/tui-sidebar/loop-reader.ts`). Keep that shape in step with its schema.
- `session.deleted` and `/stop-continuation` clear the goal.
- The objective is limited to 2000 characters. `prompt.ts` XML-escapes it inside `<untrusted_objective>` because it is user data, not instructions.

## Continuation

The dispatch goes through `dispatchInternalPrompt` with `queueBehavior: "defer"`. It is skipped when:

- an abort was seen on `session.error` within `ABORT_WINDOW_MS`;
- the last assistant message was aborted, a question tool is unanswered, or the latest assistant turn still blocks internal prompts;
- the transcript could not be fetched, or a continuation for the session is already in flight.

The transcript checks are shared with `todo-continuation-enforcer` in `../shared/idle-continuation-guards.ts`. Add new ones there so the two hooks do not drift apart (#12976).

A skip leaves the goal `active`, so the user's next turn resumes it. Do not persist a status change on abort: OpenCode V1 cannot tell a user abort from one the plugin started.

## Usage, budget and turn cap

- Each `session.idle` records usage from the session messages (`usage.ts`, the same snapshot accounting OpenChamber uses) through `accountUsage`, which accrues only while the goal is `active`; paused goals keep their totals.
- Reaching `tokenBudget` settles the goal as `budgetLimited`.
- `goal.default_max_iterations` (default 100) caps continuations per goal (`turnsUsed`); reaching it settles the goal as `blocked`. Resume grants a fresh allowance and clears the abort window.
- Usage, budget and the turn cap settle on every idle; only the continuation prompt waits on the skip guards above. It also waits while a background task launched from the session still runs.
- On OpenCode 2 with OpenChamber, `../../v2/goal-sync.ts` mirrors the goal into `metadata.openchamber.goal` (`driver: "omo"`) and applies pause, resume, objective, budget and clear made in OpenChamber.
- A user change is a mirror that differs from what the sync last wrote, not a newer `updatedAt` (OMO bumps that on every usage tally). `sync-bridge.ts` joins the loop and `goal-sync.ts`: the idle handler syncs the session before continuing (a Pause aborts the turn, and that abort is the idle), and a Resume from OpenChamber wakes the loop.
- `goal.auto_start` is accepted by the schema but not used by the hook.

Legacy `ralph_loop` config is migrated to `goal` in `src/config/validate.ts`.
