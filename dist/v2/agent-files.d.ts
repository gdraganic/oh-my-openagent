export type WrittenAgent = {
    name: string;
    id: string;
    path: string;
    changed: boolean;
};
/** Drops agents the loader read back from files the adapter generated. */
export declare function excludeGeneratedAgents<T>(agents: Record<string, T>, directory?: string): Record<string, T>;
export declare function syncAgentFiles(input: {
    directory: string;
    /** The project directory whose plugin instance produced `agents`. */
    owner: string;
    agents: Record<string, unknown>;
}): WrittenAgent[];
