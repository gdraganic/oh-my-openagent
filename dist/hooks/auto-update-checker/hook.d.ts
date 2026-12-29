import type { PluginInput } from "@opencode-ai/plugin";
import { log } from "../../shared/logger";
import type { AutoUpdateCheckerOptions } from "./types";
import { getBundledVersion, getCachedVersion, getLocalDevVersion } from "./checker";
import { type BackgroundUpdateCheckOptions, type BackgroundUpdateCheckResult } from "./hook/background-update-check";
import { showConfigErrorsIfAny } from "./hook/config-errors-toast";
import { updateAndShowConnectedProvidersCacheStatus } from "./hook/connected-providers-status";
import { refreshModelCapabilitiesOnStartup } from "./hook/model-capabilities-status";
import { showModelCacheWarningIfNeeded } from "./hook/model-cache-warning";
import { showLocalDevToast, showVersionToast } from "./hook/startup-toasts";
type BackgroundUpdateCheckFn = (ctx: PluginInput, autoUpdate: boolean, getToastMessage: (isUpdate: boolean, latestVersion?: string) => string, options?: BackgroundUpdateCheckOptions) => Promise<BackgroundUpdateCheckResult | void>;
interface AutoUpdateCheckerDeps {
    getBundledVersion?: typeof getBundledVersion;
    getCachedVersion: typeof getCachedVersion;
    getLocalDevVersion: typeof getLocalDevVersion;
    showConfigErrorsIfAny: typeof showConfigErrorsIfAny;
    updateAndShowConnectedProvidersCacheStatus: typeof updateAndShowConnectedProvidersCacheStatus;
    refreshModelCapabilitiesOnStartup: typeof refreshModelCapabilitiesOnStartup;
    showModelCacheWarningIfNeeded: typeof showModelCacheWarningIfNeeded;
    showLocalDevToast: typeof showLocalDevToast;
    showVersionToast: typeof showVersionToast;
    runBackgroundUpdateCheck: BackgroundUpdateCheckFn;
    log: typeof log;
    /** Registers the exit-time sandbox refresh for this process (see checker/sandbox-refresh.ts). */
    trackLoadedPluginSandbox?: () => void;
    scheduleTimer?: (callback: () => void, delayMs: number) => () => void;
    periodicCheckIntervalMs?: number;
    retryDelaysMs?: readonly number[];
}
export declare function createAutoUpdateCheckerHook(ctx: PluginInput, options?: AutoUpdateCheckerOptions, deps?: AutoUpdateCheckerDeps): {
    event: (_input: {
        event: {
            type: string;
            properties?: unknown;
        };
    }) => void;
    dispose: () => void;
};
export {};
