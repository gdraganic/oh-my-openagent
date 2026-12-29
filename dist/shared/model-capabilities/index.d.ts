import type { GetModelCapabilitiesInput, ModelCapabilities, ModelCapabilitiesSnapshot } from "@oh-my-opencode/model-core";
/**
 * The models.dev snapshot that `refresh-model-capabilities` and the startup
 * refresh write to model-capabilities.json. It is consulted before the bundled
 * snapshot, so models released after this build resolve from the refreshed
 * cache. A missing, malformed, or older-than-bundled cache is ignored.
 */
export declare function readRuntimeModelCapabilitiesSnapshot(read?: () => ModelCapabilitiesSnapshot | null, bundledGeneratedAt?: string | undefined): ModelCapabilitiesSnapshot | undefined;
export declare function getModelCapabilities(input: GetModelCapabilitiesInput): ModelCapabilities;
export type { GetModelCapabilitiesInput, ModelCapabilities, ModelCapabilitiesDiagnostics, ModelCapabilitiesSnapshot, ModelCapabilitiesSnapshotEntry, } from "@oh-my-opencode/model-core";
