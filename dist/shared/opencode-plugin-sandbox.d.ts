export interface ParsedVersionedSandboxName {
    readonly spec: string;
    readonly kind: "gen" | "retired";
}
export declare function getPluginSandboxRoot(cacheDir: string): string;
/**
 * The spec OpenCode installs for a config plugin entry. A bare package name
 * becomes `<name>@latest`, mirroring OpenCode's own plugin-target resolution.
 * Returns null for entries that are not this plugin (`file:` dev entries and
 * third-party plugins).
 */
export declare function toPluginSandboxSpec(entry: string): string | null;
export declare function getPluginSandboxDir(cacheDir: string, entry: string): string | null;
export declare function parseVersionedPluginSandboxName(dirName: string): ParsedVersionedSandboxName | null;
export declare function canonicalizeSandboxPath(path: string): string;
export declare function getPluginSandboxSpecForDir(dir: string, cacheDir: string): string | null;
export declare function getActivePluginSandboxEntryDir(dir: string, cacheDir: string): string | null;
/**
 * Guards every removal and mutation: true only for a direct child of
 * `<cacheDir>/packages` named after one of this plugin's package specs, or a
 * hidden versioned/retired sibling directory belonging to one of those specs.
 */
export declare function isPluginSandboxDir(dir: string, cacheDir: string): boolean;
export declare function isOpenCodeManagedSandboxPath(dir: string): boolean;
export declare function isPluginSandboxSymlink(dir: string): boolean;
export declare function unlinkSymlinkOrJunction(linkPath: string): void;
export declare function readPluginSandboxVersion(sandboxDir: string): string | null;
/**
 * Removes the whole sandbox directory (or only the symlink entry when the
 * sandbox is backed by a versioned generation directory).
 *
 * A real directory is renamed aside before it is deleted so a partial failure
 * (EBUSY/EPERM on Windows, EACCES) never leaves a half-deleted copy that
 * OpenCode would load on next start.
 */
export declare function removePluginSandbox(dir: string, cacheDir: string): boolean;
/**
 * Requests a refresh of our sandbox; the next exit handler that sees it
 * removes the sandbox. The marker records the requesting pid and, once an
 * exit handler could not act on it, why - so the next start can say so
 * instead of promising "restart to apply" forever.
 */
export declare function markPluginSandboxStale(dir: string, cacheDir: string, reason?: string, pid?: number): boolean;
export declare function describeUnappliedPluginSandboxRefresh(dir: string, pid?: number): string | null;
export declare function isPluginSandboxMarkedStale(dir: string): boolean;
export declare function acquirePluginSandboxLease(dir: string, pid?: number): void;
export declare function releasePluginSandboxLease(dir: string, pid?: number): void;
export declare function isProcessAlive(pid: number): boolean;
export declare function hasAnyLivePluginSandboxLease(dir: string): boolean;
export declare function hasOtherLivePluginSandboxLease(dir: string, pid?: number): boolean;
