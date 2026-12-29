export interface ActivateStagedPluginSandboxResult {
    readonly activated: boolean;
    readonly retiredDir?: string;
    readonly reason?: string;
}
export interface PruneRetiredPluginSandboxesOptions {
    readonly releasingPid?: number;
}
export declare function activateStagedPluginSandbox(entryDir: string, stagedDir: string, cacheDir: string, pid?: number): ActivateStagedPluginSandboxResult;
export declare function pruneRetiredPluginSandboxes(cacheDir: string, spec: string, options?: PruneRetiredPluginSandboxesOptions): readonly string[];
