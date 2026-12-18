/// <reference path="../../../../bun-test.d.ts" />

import { describe, expect, test } from "bun:test"

import { primeConnectedProvidersCache, refreshProviderCacheWhenServerReady } from "./host"

describe("V2 connected providers cache priming", () => {
  test("#given no cache #when the adapter starts #then it builds the cache before agents resolve", async () => {
    // given
    const calls: unknown[] = []
    const client = { provider: { list: async () => ({ data: { connected: [], all: [] } }) } }

    // when
    await primeConnectedProvidersCache(client, { hasCache: () => false, update: async (c) => { calls.push(c) } })

    // then
    expect(calls).toEqual([client])
  })

  test("#given a cache #when the adapter starts #then it does not wait on the provider list", async () => {
    // given
    let called = false

    // when
    await primeConnectedProvidersCache({}, { hasCache: () => true, update: async () => { called = true } })

    // then
    expect(called).toBe(false)
  })

  test("#given a provider list that hangs #when the timeout passes #then startup continues", async () => {
    // given
    const hang = () => new Promise<void>(() => {})

    // when
    const started = Date.now()
    await primeConnectedProvidersCache({}, { hasCache: () => false, update: hang, timeoutMs: 50 })

    // then
    expect(Date.now() - started).toBeLessThan(2000)
  })
})

describe("V2 provider cache refresh once the server answers", () => {
  test("#given the server answers 503 while plugins load #when it becomes ready #then the cache is rebuilt and stops once the count holds", async () => {
    // given
    const answers = [undefined, undefined, 131, 131, 131, 131]
    let calls = 0
    const updates: unknown[] = []

    // when
    const refreshed = await refreshProviderCacheWhenServerReady({}, {
      probe: async () => answers[calls++],
      update: async (client) => { updates.push(client) },
      sleep: async () => {},
    })

    // then
    expect(refreshed).toBe(true)
    expect(updates).toHaveLength(1)
    expect(calls).toBe(6)
  })

  test("#given the catalog is still loading at the first answer #when the model count grows #then the cache is rebuilt again", async () => {
    // given
    const answers = [124, 131, 131, 131, 131]
    let calls = 0
    let updates = 0

    // when
    await refreshProviderCacheWhenServerReady({}, {
      probe: async () => answers[calls++],
      update: async () => { updates += 1 },
      sleep: async () => {},
    })

    // then
    expect(updates).toBe(2)
  })

  test("#given a server that never answers #when the attempts run out #then nothing is rebuilt", async () => {
    // given
    let updated = false

    // when
    const refreshed = await refreshProviderCacheWhenServerReady({}, {
      probe: async () => { throw new Error("OpenCode session request failed (503)") },
      update: async () => { updated = true },
      attempts: 4,
      sleep: async () => {},
    })

    // then
    expect(refreshed).toBe(false)
    expect(updated).toBe(false)
  })
})
