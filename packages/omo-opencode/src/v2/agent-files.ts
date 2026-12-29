import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { isRecord } from "@oh-my-opencode/utils"

import { AGENT_DISPLAY_NAMES } from "../shared/agent-display-names"
import { writeFileAtomically } from "../shared/write-file-atomically"
import { agentFileName, agentMarkdownDirectory, nestedAgentID, renderAgentMarkdown } from "./agent-markdown"

// OpenCode loads the agent directory natively, and OMO's agent loader reads it
// back into the agent map the adapter projects. So the adapter writes only the
// files it owns: the manifest records each file's content and the project
// directories that produce it. A file the user created or edited is left alone,
// and a file is removed once no recorded project produces it.
const MANIFEST_FILE = ".omo-agents.json"

type ManifestEntry = { sha256: string; owners: string[] }
type Manifest = Record<string, ManifestEntry>

// Installs from before the manifest: builtin agent names were always OMO's.
const BUILTIN_FILE_NAMES = new Set(
  [...Object.keys(AGENT_DISPLAY_NAMES), ...Object.values(AGENT_DISPLAY_NAMES), "OpenCode-Builder"].map(agentFileName),
)

// Retired builtins those installs left behind, removed while they still carry
// the shipped description.
const RETIRED_BUILTIN_MARKERS: Record<string, string> = {
  "librarian.md": "(Librarian - OhMyOpenCode)",
}

export type WrittenAgent = {
  name: string
  id: string
  path: string
  changed: boolean
}

function digest(content: string): string {
  return createHash("sha256").update(content).digest("hex")
}

function readText(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8")
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined
    throw error
  }
}

function readManifest(path: string): Manifest | undefined {
  const text = readText(path)
  if (text === undefined) return undefined
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return undefined
  }
  if (!isRecord(data)) return undefined
  const manifest: Manifest = {}
  for (const [fileName, entry] of Object.entries(data)) {
    if (!isRecord(entry) || typeof entry.sha256 !== "string" || !Array.isArray(entry.owners)) continue
    const owners = entry.owners.filter((owner): owner is string => typeof owner === "string")
    manifest[fileName] = { sha256: entry.sha256, owners }
  }
  return manifest
}

function isRetiredBuiltin(fileName: string, content: string): boolean {
  const marker = RETIRED_BUILTIN_MARKERS[fileName]
  return marker !== undefined && content.includes(marker)
}

/** Whether OMO wrote this file, given the manifest read before this run. */
function isGenerated(manifest: Manifest | undefined, fileName: string, content: string): boolean {
  const entry = manifest?.[fileName]
  if (entry) return digest(content) === entry.sha256
  if (manifest !== undefined) return false
  return BUILTIN_FILE_NAMES.has(fileName) || isRetiredBuiltin(fileName, content)
}

/** Drops agents the loader read back from files the adapter generated. */
export function excludeGeneratedAgents<T>(agents: Record<string, T>, directory = agentMarkdownDirectory()): Record<string, T> {
  const manifest = readManifest(join(directory, MANIFEST_FILE))
  return Object.fromEntries(
    Object.entries(agents).filter(([name]) => {
      const fileName = agentFileName(name)
      const content = readText(join(directory, fileName))
      return content === undefined || !isGenerated(manifest, fileName, content)
    }),
  )
}

function removeLegacyRetiredBuiltins(directory: string): void {
  for (const fileName of Object.keys(RETIRED_BUILTIN_MARKERS)) {
    const path = join(directory, fileName)
    const content = readText(path)
    if (content !== undefined && isRetiredBuiltin(fileName, content)) rmSync(path, { force: true })
  }
}

export function syncAgentFiles(input: {
  directory: string
  /** The project directory whose plugin instance produced `agents`. */
  owner: string
  agents: Record<string, unknown>
}): WrittenAgent[] {
  mkdirSync(input.directory, { recursive: true })
  const manifestPath = join(input.directory, MANIFEST_FILE)
  const previous = readManifest(manifestPath)
  if (previous === undefined) removeLegacyRetiredBuiltins(input.directory)
  const manifest: Manifest = { ...previous }

  const written: WrittenAgent[] = []
  for (const [name, value] of Object.entries(input.agents)) {
    if (!isRecord(value) || value.disable === true || value.disabled === true) continue
    const markdown = renderAgentMarkdown(name, value)
    if (!markdown) continue
    const fileName = agentFileName(name)
    const path = join(input.directory, fileName)
    const current = readText(path)
    if (current !== undefined && !isGenerated(previous, fileName, current)) continue
    const changed = current !== markdown
    if (changed) writeFileSync(path, markdown)
    const owners = new Set(manifest[fileName]?.owners).add(input.owner)
    manifest[fileName] = { sha256: digest(markdown), owners: [...owners] }
    written.push({ name, id: nestedAgentID(name), path, changed })
  }

  const produced = new Set(written.map((agent) => agentFileName(agent.name)))
  for (const [fileName, entry] of Object.entries(manifest)) {
    if (produced.has(fileName) || !entry.owners.includes(input.owner)) continue
    const owners = entry.owners.filter((owner) => owner !== input.owner)
    if (owners.length > 0) {
      manifest[fileName] = { ...entry, owners }
      continue
    }
    delete manifest[fileName]
    const path = join(input.directory, fileName)
    const current = readText(path)
    if (current !== undefined && digest(current) === entry.sha256) rmSync(path, { force: true })
  }

  writeFileAtomically(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  return written
}
