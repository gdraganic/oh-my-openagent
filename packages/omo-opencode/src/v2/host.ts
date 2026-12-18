import type { Plugin } from "@opencode/plugin"

import { log } from "../shared/logger"
import { hasConnectedProvidersCache, updateConnectedProvidersCache } from "../shared/connected-providers-cache"
import { setVersionCache } from "../shared/opencode-version"
import { validatePluginConfig } from "../config/validate"
import { createAdapterState } from "./adapter-state"
import { startClientStatePublisher, startSerialLoop } from "./client-state"
import { createV1PluginInput } from "./context-facade"
import { registerV1Hooks, type PromptAsyncClient, type V1HookMap } from "./hook-bridge"
import { createGoalSync } from "./goal-sync"
import { registerGoalSync } from "../hooks/goal/sync-bridge"
import { categoryModels, createNotifier } from "./client-control"
import { getBackgroundTaskControl } from "../features/background-agent/task-registry"
import { serveOrigin } from "./catalog"
import { getSessionRecord, listenPortOf, listModels, patchSessionMetadata } from "./serve-http"
import { projectV1Surface } from "./project-config"

type V1Server = (input: never, options: unknown) => Promise<V1HookMap>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

// Agent models are resolved when the config hook runs, against the connected
// providers cache. V1 builds that cache on the first session.created event,
// after agents are registered; without it every fallback chain resolves to its
// first entry, even when that provider is not connected. Build it first.
const PROVIDER_CACHE_TIMEOUT_MS = 10_000

export async function primeConnectedProvidersCache(
  client: Parameters<typeof updateConnectedProvidersCache>[0],
  deps: { hasCache?: () => boolean; update?: typeof updateConnectedProvidersCache; timeoutMs?: number } = {},
): Promise<void> {
  if ((deps.hasCache ?? hasConnectedProvidersCache)()) return
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([
      (deps.update ?? updateConnectedProvidersCache)(client),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timed out")), deps.timeoutMs ?? PROVIDER_CACHE_TIMEOUT_MS)
      }),
    ])
  } catch (error) {
    log("[oh-my-openagent] connected providers cache priming failed", {
      error: error instanceof Error ? error.message : String(error),
    })
  } finally {
    if (timer) clearTimeout(timer)
  }
}

// The server answers 503 while plugins load, so the cache built above holds only
// the plugin model registry, which omits newer and service-tier models
// (gpt-6.3-astra, claude-opus-5-5-fast). Categories that require an exact model
// would refuse them until a session's own refresh ran. The server's first
// answer can also come before its catalog has finished loading (124 models,
// then 131 half a second later), so the cache is rebuilt each time the
// server's model count grows, until it has held steady for a few polls.
const SERVER_READY_ATTEMPTS = 30
const SERVER_READY_DELAY_MS = 2_000
const SERVER_STABLE_POLLS = 3

export async function refreshProviderCacheWhenServerReady(
  client: Parameters<typeof updateConnectedProvidersCache>[0],
  deps: {
    /** The server's model count, or undefined while it does not answer. */
    probe: () => Promise<number | undefined>
    update?: typeof updateConnectedProvidersCache
    attempts?: number
    delayMs?: number
    stablePolls?: number
    sleep?: (ms: number) => Promise<void>
  },
): Promise<boolean> {
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms)
    if (typeof timer === "object" && "unref" in timer) timer.unref()
  }))
  const attempts = deps.attempts ?? SERVER_READY_ATTEMPTS
  const stablePolls = deps.stablePolls ?? SERVER_STABLE_POLLS
  let refreshedAt: number | undefined
  let steady = 0
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (attempt > 0) await sleep(deps.delayMs ?? SERVER_READY_DELAY_MS)
    const count = await deps.probe().catch(() => undefined)
    if (count === undefined) continue
    if (refreshedAt !== undefined && count <= refreshedAt) {
      steady += 1
      if (steady >= stablePolls) return true
      continue
    }
    try {
      await (deps.update ?? updateConnectedProvidersCache)(client)
      refreshedAt = count
      steady = 0
    } catch (error) {
      log("[oh-my-openagent] provider cache refresh failed", {
        error: error instanceof Error ? error.message : String(error),
      })
      return false
    }
  }
  if (refreshedAt !== undefined) return true
  log("[oh-my-openagent] provider cache refresh skipped: server model list never answered")
  return false
}

export async function setupOpenCodeV2(
  ctx: Plugin.Context,
  deps: {
    server: V1Server
    agentDirectory?: string
  },
): Promise<(() => Promise<void> | void) | void> {
  if (typeof ctx.app.version === "string" && ctx.app.version.length > 0) setVersionCache(ctx.app.version)
  const state = createAdapterState(`${ctx.location.directory}/.omo/v2-state`)
  const v1Input = createV1PluginInput(ctx, { state })
  let hooks: V1HookMap
  try {
    hooks = await deps.server(v1Input as never, ctx.options)
  } catch (error) {
    log("[oh-my-openagent] plugin startup failed", {
      error: error instanceof Error ? error.message : String(error),
    })
    throw error
  }

  if (!isRecord(hooks) || Object.keys(hooks).length === 0) {
    log("[oh-my-openagent] plugin startup returned no hooks")
    return
  }

  const stopEvents = await registerV1Hooks(ctx, hooks, state, v1Input.client as unknown as PromptAsyncClient)
  const scratch: Record<string, unknown> = {}
  await primeConnectedProvidersCache(v1Input.client as unknown as Parameters<typeof updateConnectedProvidersCache>[0])
  if (typeof hooks.config === "function") {
    try {
      await hooks.config(scratch)
    } catch (error) {
      log("[oh-my-openagent] config projection failed", {
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  try {
    await projectV1Surface({
      ctx,
      directory: v1Input.directory,
      config: scratch,
      tools: hooks.tool,
      defineTool: hooks["tool.definition"],
      commandBefore: typeof hooks["command.execute.before"] === "function"
        ? hooks["command.execute.before"] as (commandInput: { command: string; sessionID: string; arguments: string }, output: { parts: Array<{ type: string; text?: string }> }) => Promise<void>
        : undefined,
      ...(deps.agentDirectory ? { agentDirectory: deps.agentDirectory } : {}),
      recordTodos: { read: state.todos, write: state.recordTodos },
    })
  } catch (error) {
    log("[oh-my-openagent] domain projection failed", {
      error: error instanceof Error ? error.message : String(error),
    })
  }

  void refreshProviderCacheWhenServerReady(
    v1Input.client as unknown as Parameters<typeof updateConnectedProvidersCache>[0],
    {
      probe: async () => {
        const origin = await serveOrigin(process.argv, listenPortOf)
        if (!origin) return undefined
        return (await listModels(origin, v1Input.directory, fetch)).length
      },
    },
  )

  const notifier = createNotifier()
  let cachedOrigin: string | undefined
  const goalOrigin = async () => (cachedOrigin ??= await serveOrigin(process.argv, listenPortOf))
  const syncGoals = goalEnabled(v1Input.directory)
    ? createGoalSync({
      projectDir: v1Input.directory,
      session: {
        get: async ({ sessionID }) => {
          const origin = await goalOrigin()
          if (!origin) throw new Error("OpenCode server origin unknown")
          return getSessionRecord(origin, sessionID, fetch)
        },
        update: async ({ sessionID, metadata }) => {
          const origin = await goalOrigin()
          if (!origin) throw new Error("OpenCode server origin unknown")
          await patchSessionMetadata(origin, sessionID, jsonRecord(metadata), fetch)
        },
      },
    })
    : undefined
  const stopPublisher = startClientStatePublisher({
    stateDirectory: state.directory,
    owner: v1Input.directory,
    teamMode: teamModeConfig(v1Input.directory),
    categories: categoryChains(v1Input.directory),
    control: () => getBackgroundTaskControl(v1Input.directory),
    ...(notifier ? { notify: notifier } : {}),
  })
  // Separate from the file publisher: it calls OpenCode, which can be slow or
  // not ready while this location boots, and must never hold the files back.
  const stopGoalLoop = syncGoals ? startSerialLoop("goal sync", syncGoals, 2000, 10_000) : () => {}
  // The goal loop syncs a session before each continuation (see hooks/goal/sync-bridge.ts).
  const stopGoalBridge = syncGoals ? registerGoalSync(v1Input.directory, syncGoals.session) : () => {}
  const stopGoalSync = () => {
    stopGoalLoop()
    stopGoalBridge()
  }

  const dispose = hooks.dispose
  return async () => {
    stopEvents()
    stopPublisher()
    stopGoalSync()
    if (typeof dispose === "function") await dispose()
  }
}

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

// Session metadata goes to OpenCode as JSON; anything else (undefined, functions) is dropped.
function jsonValue(value: unknown): JsonValue | undefined {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined
  if (Array.isArray(value)) return value.flatMap((item) => {
    const json = jsonValue(item)
    return json === undefined ? [] : [json]
  })
  return isRecord(value) ? jsonRecord(value) : undefined
}

function jsonRecord(value: Record<string, unknown>): { [key: string]: JsonValue } {
  const record: { [key: string]: JsonValue } = {}
  for (const [key, item] of Object.entries(value)) {
    const json = jsonValue(item)
    if (json !== undefined) record[key] = json
  }
  return record
}

function categoryChains(directory: string): Record<string, string[]> {
  try {
    return categoryModels(validatePluginConfig(directory).config.categories)
  } catch {
    return {}
  }
}

function goalEnabled(directory: string): boolean {
  try {
    return validatePluginConfig(directory).config.goal?.enabled === true
  } catch {
    return false
  }
}

function teamModeConfig(directory: string): ReturnType<typeof validatePluginConfig>["config"]["team_mode"] {
  try {
    return validatePluginConfig(directory).config.team_mode
  } catch (error) {
    log("[oh-my-openagent] team mode config unavailable for client state", {
      error: error instanceof Error ? error.message : String(error),
    })
    return undefined
  }
}
