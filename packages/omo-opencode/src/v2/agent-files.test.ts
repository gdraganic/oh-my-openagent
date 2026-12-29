/// <reference path="../../../../bun-test.d.ts" />

import { afterEach, describe, expect, test } from "bun:test"
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { excludeGeneratedAgents, syncAgentFiles } from "./agent-files"

const directories: string[] = []

function agentDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), "omo-v2-agents-"))
  directories.push(directory)
  return directory
}

const helper = { description: "Helps", mode: "subagent", prompt: "Help." }

afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true })
})

describe("V2 agent files", () => {
  test("#given the user's own agent file #when OMO projects the agent it loaded from that file #then the file is left as written", () => {
    // given
    const directory = agentDirectory()
    syncAgentFiles({ directory, owner: "/project", agents: {} })
    const original = "---\ndescription: \"Reviews PRs\"\n---\n\nReview.\n"
    writeFileSync(join(directory, "address-review.md"), original)

    // when
    syncAgentFiles({ directory, owner: "/project", agents: { "address-review": { description: "(opencode) Reviews PRs", prompt: "Review." } } })

    // then
    expect(readFileSync(join(directory, "address-review.md"), "utf8")).toBe(original)
  })

  test("#given an agent two projects produce #when one stops producing it #then the file stays until the other stops too", () => {
    // given
    const directory = agentDirectory()
    syncAgentFiles({ directory, owner: "/a", agents: { helper } })
    syncAgentFiles({ directory, owner: "/b", agents: { helper } })

    // when
    syncAgentFiles({ directory, owner: "/a", agents: {} })
    const keptWhileBProducesIt = existsSync(join(directory, "helper.md"))
    syncAgentFiles({ directory, owner: "/b", agents: {} })

    // then
    expect(keptWhileBProducesIt).toBe(true)
    expect(existsSync(join(directory, "helper.md"))).toBe(false)
  })

  test("#given a generated file the user edited #when the agent changes or goes away #then the edit is kept", () => {
    // given
    const directory = agentDirectory()
    syncAgentFiles({ directory, owner: "/a", agents: { helper } })
    writeFileSync(join(directory, "helper.md"), "edited by hand\n")

    // when
    syncAgentFiles({ directory, owner: "/a", agents: { helper: { ...helper, prompt: "Help more." } } })
    syncAgentFiles({ directory, owner: "/a", agents: {} })

    // then
    expect(readFileSync(join(directory, "helper.md"), "utf8")).toBe("edited by hand\n")
  })

  test("#given a file the adapter wrote and one the user wrote #when OMO's loader reads the agent directory #then only the user's agent is an input", () => {
    // given
    const directory = agentDirectory()
    syncAgentFiles({ directory, owner: "/a", agents: { helper } })
    writeFileSync(join(directory, "mine.md"), "mine\n")

    // when
    const inputs = excludeGeneratedAgents({ helper: "loaded", mine: "loaded" }, directory)

    // then
    expect(Object.keys(inputs)).toEqual(["mine"])
  })

  test("#given files from an install before the manifest #when the adapter first runs #then builtins update, the shipped librarian goes, and other files stay", () => {
    // given
    const directory = agentDirectory()
    writeFileSync(join(directory, "explore.md"), "old explore\n")
    writeFileSync(join(directory, "librarian.md"), "---\ndescription: \"Research. (Librarian - OhMyOpenCode)\"\n---\n")
    writeFileSync(join(directory, "mine.md"), "mine\n")

    // when
    syncAgentFiles({ directory, owner: "/a", agents: { explore: { ...helper, prompt: "Search." }, mine: helper } })

    // then
    expect(readFileSync(join(directory, "explore.md"), "utf8")).toContain("Search.")
    expect(existsSync(join(directory, "librarian.md"))).toBe(false)
    expect(readFileSync(join(directory, "mine.md"), "utf8")).toBe("mine\n")
  })
})
