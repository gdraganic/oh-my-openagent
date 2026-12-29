# Fork changelog

Releases of [gdraganic/oh-my-openagent](https://github.com/gdraganic/oh-my-openagent) (continued from [rubimpassos/oh-my-openagent](https://github.com/rubimpassos/oh-my-openagent)), the OpenCode 2 line of Oh-My-OpenAgent. Each release is built from `main` (upstream plus this fork's OpenCode 2 work) and tagged `v<upstream version>-fork.<n>`; the `releases` branch always points at the latest one. Install it in `opencode.json`:

```json
{ "plugins": ["oh-my-opencode@git+https://github.com/gdraganic/oh-my-openagent.git#releases"] }
```

`#releases` follows new releases: OpenCode flags the plugin as outdated when the branch moves, and Update in OpenChamber's Settings → Plugins installs it. Use a tag (`#v5.0.1-fork.1`) to stay on one version or to roll back. Either way the plugin arrives built, so OpenCode loads it without building anything. Upstream's own changes are in [CHANGELOG.md](CHANGELOG.md).

To release: add a `## [<version>] - YYYY-MM-DD` section here on `main` (with the `Fork-Patch: v2-support` trailer), then run the **Fork release** workflow with that version.

## [5.1.202-fork.2] - 2026-12-29

### Fixes

- **Agent files in `~/.config/opencode/agents/`.** OpenCode 2 loads that folder itself and OMO's agent loader reads it too, so the adapter read its own files back as input. The retired `librarian` agent came back on every start, and the user's own agent files were rewritten with one more `(opencode)` prefix in their description each time. The adapter now records the files it writes in `.omo-agents.json`, the loader skips them, files the user created or edited are never written, and a file is removed once no project produces it. On the first start, only builtin agent files are adopted and an unedited `librarian.md` is removed.

Verified on OpenCode 2.6.7.

## [5.1.202-fork.1] - 2026-12-29

Rebased on upstream `dev` of 2026-12-29 (3,000 commits since 5.1.155-fork.1): upstream releases 5.1.156 to 5.1.202. Relevant to the OpenCode edition:

- **Claude Opus 5.6 is the current Opus.** Sisyphus, Prometheus, Metis, oracle, Momus and `visual-engineering` gain an Opus 5.6 rung ahead of Opus 5.5, and `unspecified-high` starts on it. A `sisyphus` model set in `omo.jsonc` still wins.
- **Five categories are left:** `visual-engineering`, `deep`, `quick`, `unspecified-low` and `unspecified-high`. The retired names stay accepted as aliases: `ultrabrain` → `deep`, `artistry` → `visual-engineering`, `writing` → `unspecified-low`. The `2026-12-category-retirement` migration rewrites them in config files.
- **`librarian` is folded into `explore`,** which now covers both code and dependency research.
- A project's `.omo` settings can no longer lift limits set in the user's config.
- Background tasks: a pruned stale task ends its running attempt.
- The auto-update check starts at plugin load. It reads only the `plugin` key, so it does not touch this fork's `plugins` entry.
- `@opencode/plugin` moves to 2.6.7 (kept as a runtime dependency).
- Upstream CI moved to Bun 1.5.0; the fork's release workflow follows it (it still pinned 1.3.10).

Verified on OpenCode 2.6.7.

## [5.1.155-fork.1] - 2026-12-19

Rebased on upstream `dev` of 2026-12-19 (2,567 commits since fork.1): upstream releases 5.1.111 to 5.1.155. Relevant to the OpenCode edition:

- **`visual-engineering` starts on Claude Fable 5.2.** Gemini Argon is no longer the first choice, so hosts with Google connected now use Fable there too.
- **`task.allowedProviders`**: a new fail-closed allowlist of providers that delegated tasks may use, enforced at dispatch, in fallbacks and in continuations.
- Configured variants are validated against the live model list.
- Compaction keeps auto-continue when the todo read fails without throwing.
- A resumed background task is no longer finished by its earlier run's answer; background tasks return the latest continuation result.
- README injection is deduplicated across parallel reads; path rules are injected after `apply_patch` too.
- `OMO_HOME` / `--omo-home` relocate everything omo keeps under `~/.omo`.
- `@opencode/plugin` moves to 2.5.1 (kept as a runtime dependency).
- Other defaults are unchanged.

### Fixes

- On a fresh host, the first session's `deep` and `ultrabrain` tasks could still be refused: the server's first model-list answer can arrive before its catalog has loaded, so the one background refresh missed `gpt-6.3-astra`. The cache is now rebuilt each time the server's model count grows.

Verified on OpenCode 2.5.1.

## [5.1.110-fork.1] - 2026-12-13

Rebased on upstream `dev` of 2026-12-13 (1,615 commits since fork.1), which contains upstream 5.1.110 (npm `beta`; npm `latest` is 5.1.108). Relevant to the OpenCode edition:

- **`deep-low` and `deep-high` are one `deep` category**, running `gpt-6.3-astra` (medium) with no fallback. A startup migration (`2026-12-category-deep-merge`) folds old `deep-low`/`deep-high` entries in a user config into `deep`; a config without them is left alone.
- **GPT-6.3 Astra is the latest Astra:** `ultrabrain` (max, no fallback) and Momus (xhigh) run `gpt-6.3-astra`. Momus no longer falls back to `gpt-6-astra`; its next step is `anthropic/claude-opus-5-5`.
- `multimodal-looker` falls back to `gpt-6-luna` instead of the retired `gpt-5-nano`.
- Strict language servers (C#/Razor) no longer exit on startup.
- Other defaults are unchanged.

Fork change: the `OMO_CONFIG_DIR` patch returns upstream's new migration result fields. Upstream workflows added since fork.1 are dropped, as usual. Verified on OpenCode 2.4.4.

## [5.1.101-fork.1] - 2026-12-08

Rebased on upstream `dev` of 2026-12-08 (6,467 commits since fork.1): upstream releases 5.1.82 to 5.1.101, mostly OmO Native (sign-in, SDK, remote, memory). Relevant to the OpenCode edition:

- Aborting a turn (Esc) no longer makes goal continuation fire a second later.
- A delegated task whose first model is refused (context window too small, model not resolvable) starts on the next model in its chain.
- A delegated task whose model returns empty output is reported as a failure, not a success.
- The `git-master` skill is now `git`; the old name keeps working.
- One setting turns telemetry off everywhere: `"telemetry": { "enabled": false }` at the top level of `~/.omo/omo.jsonc`.
- Model chains resolve "latest family" steps to the newest generally available model the provider lists.
- Default models are unchanged.

### Fork changes

- The fork's goal loop (usage, token budget, turn cap, OpenChamber Pause/Resume) is merged with upstream's new idle guards: usage and the budget are settled on every idle, only the continuation prompt waits on the guards, and an explicit Resume clears the abort its Pause caused.
- `@opencode/plugin` stays a runtime dependency (upstream lists it as a dev dependency); the lockfile records it.
- Builds now need Bun 1.4.4, as upstream does.

Verified on OpenCode 2.4.4, including a first start with an empty model cache.

## [5.1.81-fork.1] - 2026-11-23

Rebased on upstream `dev` of 2026-11-23 (814 commits since fork.1), which contains upstream release 5.1.81 (5.1.80 was not published separately). Relevant to the OpenCode edition:

- **The GPT deep categories run one exact model, with no fallback** (upstream #14155): `ultrabrain` on `gpt-6.2-astra` (max), `deep-high` on `gpt-6.2-astra` (high), `deep-low` on `gpt-6.2-sol` (medium). Where that model is unavailable, the category refuses instead of running an older GPT.
- Other agents and categories are unchanged.

### Fixes

- On a fresh host (empty `~/.cache/oh-my-opencode/`), the first session's `deep-low`, `deep-high` and `ultrabrain` tasks failed with "requires model ... which is not available": the server answers 503 while plugins load, so oMo's model cache held only the plugin registry, which lacks GPT-6.2. The adapter now rebuilds the cache in the background as soon as the server's model list answers (within a second or two of startup). Agents resolve at startup, so on a fresh host Momus moves from `gpt-6-astra` to `gpt-6.2-astra` after one restart.

Verified on OpenCode 2.3.0.

## [5.1.79-fork.1] - 2026-11-20

Rebased on upstream `dev` of 2026-11-20 (2,597 commits since fork.1): upstream releases 5.1.73 to 5.1.79, mostly OmO Native (remote sessions, Windows sign-in, memory sync). Relevant to the OpenCode edition:

- **GPT-6.2 leads the GPT lanes.** Momus, `ultrabrain` and `deep-high` run `gpt-6.2-astra`; `deep-low` and the GPT step of `unspecified-low` run `gpt-6.2-sol`. The previous generation (`gpt-6-astra`, `gpt-6.1-sol`) stays as the next rung at the same effort. Hephaestus, oracle, explore and the Claude agents are unchanged.

Upstream workflow files added since fork.1 are dropped, as usual. Verified on OpenCode 2.3.0, including a first start with an empty model cache.

## [5.1.72-fork.1] - 2026-11-16

Rebased on upstream `dev` of 2026-11-16 (1,430 commits since fork.1): upstream releases 5.1.70 to 5.1.72, mostly OmO Native (sign-in, cross-device threads, memory sync). Relevant to the OpenCode edition:

- A foreground `task` (`run_in_background: false`) waits for its child instead of failing with `Session error` about a second in.
- Claude Fable (Prometheus, Metis, artistry) gets the assistant-prefill repair Mythos already had (#13537).
- A monitor no longer loses a batch that arrives while the previous one is being sent.
- Default models are unchanged.

Upstream workflows added since fork.1 are dropped, as usual. Verified on OpenCode 2.3.0.

## [5.1.69-fork.1] - 2026-11-13

Rebased on upstream `dev` of 2026-11-13 (2,914 commits since fork.1): upstream releases 5.1.60 to 5.1.69, mostly OmO Native (cross-device threads, memory, engine updates). Relevant to the OpenCode edition:

- **Claude Fable 5.2 is the current Fable.** Prometheus, Metis, `artistry` and `visual-engineering` (after Gemini Argon) run `claude-fable-5-2` at the same effort, with Fable 5.1 as the next step.
- With `runtime_fallback` on, a subagent whose model takes more than 90 s to start answering is no longer aborted.
- Skills and prompts no longer reference skills, files or agents that do not exist.
- Upstream reformatted much of the plugin source; the fork's patches (goal turn cap, browser `external` provider, session-metadata agent lookup, build externals) were reapplied on the new formatting.

Fork fix: the goal hook tests now remove their temp directories, which upstream's leak check requires. Upstream workflows added since fork.1 are dropped, as usual.

Note: on a cold model cache (fresh install, or after deleting `~/.cache/oh-my-opencode/provider-models.json`) the first start resolves Fable 5.1, because OpenCode's plugin model registry does not list Fable 5.2 yet and the server's own model list is not reachable during plugin startup. The cache is refreshed on the first session; restart once more to move to Fable 5.2.

Verified on OpenCode 2.2.6.

## [5.1.59-fork.1] - 2026-11-03

Rebased on upstream `dev` of 2026-11-03 (1,341 commits since fork.1): upstream releases 5.1.52 to 5.1.59. Relevant to the OpenCode edition:

- Agent prompts now come from the same shared builders OmO Native uses (`@code-yeongyu/senpi/prompt-presets`), so each model in the catalog gets its model-specific Sisyphus, Hephaestus, Atlas and Sisyphus-Junior prompt. The old per-model prompt files are gone. The shared builders are bundled into the plugin; nothing extra is installed.
- Kimi K3.1 Pro replaces Kimi K3 in every chain (Kimi Code, Moonshot, OpenCode Go). No effect with OpenAI and Anthropic only.
- Delegated child sessions keep their spawn ancestry; the `quick` category model writes live job widgets.
- Skill MCP OAuth validates authorization-server issuers.
- A TypeScript LSP session runs two processes instead of four (about half the memory).
- Default models are otherwise unchanged; Claude Fable 5.5 is still switched off until Anthropic lists it.

Verified on OpenCode 2.2.1.

## [5.1.51-fork.1] - 2026-10-29

Rebased on upstream `dev` of 2026-10-29 (643 commits since fork.1), which contains upstream release 5.1.51 (5.1.49 and 5.1.50 were never published). Relevant to the OpenCode edition:

- Prometheus's plan-only write guard confines writes to real planning paths and rechecks every target, closing ways a patch could edit files outside the plan.
- Momus review verdicts are saved as numbered files next to the plan (`.omo/plans/<plan>.reviews/NNN-okay.md` / `NNN-reject.md`), so plan reviews survive restarts.
- Sisyphus, Sisyphus-Junior, Hephaestus and Atlas treat a permission denial or a user refusal as final instead of retrying the same action another way.
- Continuing a deleted subagent session fails fast; sync subagent sessions honour the cleanup delay.
- `omo run` gives its server a per-run password and keeps passwords out of tmux command lines.
- The skill tool no longer repeats skill descriptions OpenCode already lists.
- Model-profile notices no longer reach the model as conversation text.
- Default models are unchanged; Claude Fable 5.5 is still switched off until Anthropic lists it.

Fork fix: three V2 host tests now stop the adapter they start, which upstream's new temp-directory leak check requires. One new upstream workflow is dropped, as usual.

## [5.1.48-fork.1] - 2026-10-27

Rebased on upstream `dev` of 2026-10-27 (1,142 commits since fork.1): upstream releases 5.1.45 to 5.1.48, mostly OmO Native. Relevant to the OpenCode edition:

- `session_read`, `session_search` and `session_info` page through the message API: reading the end of a 23,000-message session takes 42 ms and 68 MB instead of 40 s and 1.8 GB.
- A project's skills can no longer link outside the project, and their MCP servers no longer receive your whole environment.
- Nested delegated tasks and team members keep the original session tree, so `max_depth` is enforced across nesting.
- Tasks honour a `-fast` model alias that the provider config pairs with a model.
- Skill MCP tool errors are reported as errors, and MCP catalogs include every page.
- Upstream prepared Claude Fable 5.5 as the next default for Prometheus, Metis, visual-engineering and artistry, but keeps it switched off until Anthropic lists it; default models are unchanged for now.

The fork's browser-provider patch was reapplied on upstream's restructured skill loader. One upstream workflow added since fork.1 is dropped, as usual.

## [5.1.44-fork.1] - 2026-10-24

Rebased on upstream `dev` of 2026-10-24 (1,773 commits since fork.1): upstream releases 5.1.39 to 5.1.44, mostly OmO Native (memory sync, onboarding, engine updates). Relevant to the OpenCode edition:

- `exclude_models` in the config keeps a model out of every agent and category, and `omo doctor --models` shows which model each agent and category resolves to.
- A delegated task whose category has no model left (limits spent, provider signed out) now continues on the session's model instead of failing.
- Cancelling a task also stops the tasks it started.
- Default models are unchanged; upstream moved the model names into one table (`model-core/src/latest-models.ts`).

The fork's OpenCode 2 adapter needed no changes. One new upstream workflow is dropped, as usual.

## [5.1.38-fork.1] - 2026-10-19

Rebased on upstream `dev` of 2026-10-19 (492 commits since fork.1): upstream releases 5.1.36, 5.1.37 and 5.1.38. Upstream highlights for the OpenCode edition: `unspecified-low` tries GLM 5.3 before GPT; Sisyphus prompts name GPT-6.1 Sol and GPT-6 Luna correctly; `runtime_fallback` moves on when a Cursor pool is spent; builds move to Bun 1.4.3 (CVE-2026-48618).

Upstream 5.1.36 also made the plugin load on OpenCode 2 (#10439), but only as a notice: agents, tools and hooks stay inactive and it points to OmO Native. The maintainer confirmed on #9389 that full OpenCode 2 support will not come upstream. This fork keeps its full adapter in place of that entry.

### Changes

- Upstream's notice-only OpenCode 2 entry and its "support is limited" toast are replaced by this fork's adapter.
- `@opencode/plugin` updated from 2.0.16 to 2.0.32, matching upstream.

## [5.1.35-fork.1] - 2026-10-17

Rebased on upstream `dev` of 2026-10-17 (769 commits since fork.2): upstream releases 5.1.34 and 5.1.35. Upstream highlights: `oracle`, `momus` and `plan-reviewer` fall back to Argon before the previous pro model; telemetry opt-outs (`OMO_DISABLE_TELEMETRY=1`, `DO_NOT_TRACK`) are checked when events are sent, so turning telemetry off mid-session takes effect. Upstream has paused its own OpenCode V2 work (#9389), so this fork remains the way to run oMo on OpenCode 2.x.

### Fixes

- Service-tier models such as `gpt-6-luna-fast` now reach oMo's model list. OpenCode lists a tier with the same provider API name as its base model, and the adapter merged the two, so explore, librarian and quick fell back to their next model (`claude-haiku-5-5`).
- On a fresh install or with an empty cache, agents no longer resolve to providers that are not connected (explore and librarian on `kimi-for-coding`). The adapter builds the connected-providers cache before agents pick their models.
- The fork's `OMO_CONFIG_DIR` startup patch was updated for upstream's new migration result field.

## [5.1.33-fork.2] - 2026-10-15

Rebased on upstream `dev` of 2026-10-15 (225 commits since fork.1, still upstream 5.1.33).

### Fixes

- Under the OpenCode background service (`opencode serve --service`, which OpenChamber uses), the adapter's own HTTP requests now reach the right server with the right password. It took the first listening port on the whole machine instead of its own, and it sent the password inherited from the launching client, which the service rejects. Every request failed quietly, so delegated tasks lost their configured `-fast` model (explore ran on its fallback), and session listing and goal metadata sync did not work.

### Tests

- Regression tests from @mradwankhalil (SwarmStorm/oh-my-openagent#1): a messages transform that inserts a message, such as the team-mode status injector, keeps every other message's content in place and leaves tool messages with only tool results. This fork's write-back already does that; the tests guard it.

## [5.1.33-fork.1] - 2026-10-14

**Rebased on upstream 5.1.33.** The OpenCode 2 line was built on upstream from 2026-09-28; it now carries every upstream change since, including the security fixes: secret redaction across memory injection and commits, credentials preserved across uncertain token refreshes, escaped untrusted gateway rule text, a sandboxed child memory home, and builtin categories that no longer route to gateways such as OpenRouter that you never configured.

### Fixes

- Delegated tasks run on the model you configured again. OpenCode 2 lists the -fast, -pro and -flex service tiers only through the server, so upstream's stricter task model selection treated a configured `openai/gpt-5.6-luna-fast` as unreachable and switched to its fallback. The provider list now includes those tiers.
- A fallback model no longer fails on a reasoning level it does not offer. OpenCode 2 rejects an unsupported variant instead of ignoring it; a task that fell back from explore's `low` to `claude-haiku-4-5` (which offers only `high` and `max`) failed and left the parent task waiting. The variant is now dropped for that model.
- The "Continue." sent after a manual compaction goes through the shared prompt gate, so it cannot collide with todo or goal continuations on the same idle.
- `lsof` runs through upstream's shared spawn shim instead of a raw Bun global.

### Changed

- The fork syncs with upstream `dev` directly instead of the head of upstream PR #9016, which was pinned to the upstream it was opened against.
- Upstream workflows added since the previous base are not carried in the fork.

## [5.0.1-fork.7] - 2026-10-14

### Fixes

- On a headless Linux server, OMO no longer builds desktop notifications nobody can see. Building one read the whole session history at the end of every turn, which stalled OpenCode in sessions with image attachments. OpenChamber's notifications are unaffected.

## [5.0.1-fork.6] - 2026-10-14

### Fixes

- The end of every turn no longer stalls OpenCode in sessions with image attachments. The todo continuation read the whole session history before checking for pending todos; it now reads the history only when there are todos to continue.

## [5.0.1-fork.5] - 2026-10-14

### Fixes

- The fork.4 fix now also covers sessions that never switched agents, such as sessions created through the API, which still read their whole history on every tool call.

## [5.0.1-fork.4] - 2026-10-14

### Fixes

- Tool calls no longer stall OpenCode in sessions with image attachments. Atlas and the Prometheus guard read the whole session history on every tool call to learn which agent was running, and OpenCode revalidates every stored image on each read. They now read the session's current agent.

## [5.0.1-fork.3] - 2026-10-14

### Fixes

- The sidebar no longer keeps a CPU core busy in sessions with image attachments. It read each active session's whole history every two seconds just to show the agent's name, and OpenCode revalidates every stored image on each read. It now reads the session's current agent instead.

## [5.0.1-fork.2] - 2026-10-13

### Fixes

- Pause and Resume on an OMO goal in OpenChamber now take effect. Pause no longer flips back to active or lets the next continuation through, and Resume continues an idle session right away instead of waiting for an event that never came.

## [5.0.1-fork.1] - 2026-10-11

**The first release of the OpenCode 2 line.** Until now the fork ran from a checkout built on the machine. It now ships as built releases that OpenCode installs and updates from the repository.

### New

- Runs on OpenCode 2: delegation, background tasks, team mode and every OMO tool work, and the tools are offered to the model directly instead of through Code Mode.
- Publishes its state for clients such as OpenChamber in `.omo/v2-state`: todos, background tasks with every retry attempt, team runs with unread messages, Atlas plans, goals, model health and the config files it loads.
- Cancel and retry background tasks from a client: a retry runs on a model of the category that is not failing.
- `/goal` tracks tokens and time, waits for its background tasks, and stops at a token budget or a turn cap. In OpenChamber it shows and is controlled with OpenChamber's own goal UI.
- Native notifications in OpenChamber when a background task fails, a chat's tasks all finish, a plan completes or a goal settles.
- `browser_automation_engine.provider: "external"` leaves browsing to another plugin, such as OpenChamber's browser.
- `OMO_CONFIG_DIR` points OMO at its own config folder.

### Fixes

- Tool results reach the model as text, not as a JSON dump of their parts, and tool metadata no longer breaks recording a background launch.
- Projected tools carry their real parameter schema, so `task` runs in the background when asked.
- `todowrite` returns the saved list, like it did on OpenCode 1.
- A goal is no longer replaced by the next ordinary message, and its loop keeps going after short turns.
