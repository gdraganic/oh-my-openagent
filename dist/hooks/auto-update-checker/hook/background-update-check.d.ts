import type { PluginInput } from "@opencode-ai/plugin";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { runBunInstallWithDetails } from "../../../cli/config-manager";
import { log } from "../../../shared/logger";
import { getOpenCodeCacheDir, getOpenCodeConfigPaths } from "../../../shared";
import { invalidatePackage } from "../cache";
import { extractChannel } from "../version-channel";
import { findPluginEntry, getCachedVersion, getLatestVersion, syncCachePackageJsonToIntent } from "../checker";
import { stagePluginSandboxUpdate } from "../checker/sandbox-stage";
import { showAutoUpdatedToast, showUpdateAvailableToast } from "./update-toasts";
type BackgroundUpdateCheckDeps = {
    existsSync: typeof existsSync;
    join: typeof join;
    runBunInstallWithDetails: typeof runBunInstallWithDetails;
    log: typeof log;
    getOpenCodeCacheDir: typeof getOpenCodeCacheDir;
    getOpenCodeConfigPaths: typeof getOpenCodeConfigPaths;
    invalidatePackage: typeof invalidatePackage;
    extractChannel: typeof extractChannel;
    findPluginEntry: typeof findPluginEntry;
    getCachedVersion: typeof getCachedVersion;
    getLatestVersion: typeof getLatestVersion;
    syncCachePackageJsonToIntent: typeof syncCachePackageJsonToIntent;
    showUpdateAvailableToast: typeof showUpdateAvailableToast;
    showAutoUpdatedToast: typeof showAutoUpdatedToast;
    /**
     * Returns the workspace directory hosting the currently loaded plugin
     * module, or `null` if the plugin is not running from a standard install
     * layout. Used to detect OpenCode-managed sandboxes (see #4318).
     */
    getModuleHostingWorkspace: () => string | null;
    /**
     * Schedules removal of an OpenCode-managed plugin sandbox so the next
     * OpenCode start re-installs the channel's current version. Deferred to
     * process exit by default so the running session keeps its files (see
     * checker/sandbox-refresh.ts). Returns why an earlier refresh was not
     * applied, or null.
     */
    scheduleSandboxRefresh: (sandboxDir: string) => string | null;
    stageSandboxUpdate: typeof stagePluginSandboxUpdate;
};
export interface BackgroundUpdateCheckResult {
    readonly status: "up-to-date" | "update-available" | "updated" | "fetch-failed" | "skipped";
    readonly latestVersion?: string;
    readonly noticeKey?: string;
}
export interface BackgroundUpdateCheckOptions {
    readonly shouldNotify?: (noticeKey: string) => boolean;
}
type BackgroundUpdateCheckRunner = (ctx: PluginInput, autoUpdate: boolean, getToastMessage: (isUpdate: boolean, latestVersion?: string) => string, options?: BackgroundUpdateCheckOptions) => Promise<BackgroundUpdateCheckResult>;
export declare function createBackgroundUpdateCheckRunner(overrides?: Partial<BackgroundUpdateCheckDeps>): BackgroundUpdateCheckRunner;
export declare const runBackgroundUpdateCheck: BackgroundUpdateCheckRunner;
export {};
