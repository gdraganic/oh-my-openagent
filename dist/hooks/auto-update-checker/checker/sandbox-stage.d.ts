import { runBunInstallWithDetails } from "../../../cli/config-manager";
import { log as defaultLog } from "../../../shared/logger";
export interface StagePluginSandboxOptions {
    readonly sandboxDir: string;
    readonly currentVersion: string;
    readonly targetVersion: string;
    readonly cacheDir?: string;
    readonly pid?: number;
    readonly runBunInstall?: typeof runBunInstallWithDetails;
    readonly log?: typeof defaultLog;
}
export type StagePluginSandboxResult = {
    readonly status: "staged";
    readonly installedVersion: string;
    readonly sandboxDir: string;
} | {
    readonly status: "already-staged";
    readonly installedVersion: string;
} | {
    readonly status: "not-sandbox";
} | {
    readonly status: "failed";
    readonly reason: string;
};
export declare function stagePluginSandboxUpdate(options: StagePluginSandboxOptions): Promise<StagePluginSandboxResult>;
