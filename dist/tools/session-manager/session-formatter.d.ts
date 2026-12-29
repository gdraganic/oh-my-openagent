import type { SessionInfo, SessionMessage, SearchResult, SessionMetadata } from "./types";
export declare function formatSessionList(sessionIDs: string[], signal?: AbortSignal): Promise<string>;
export declare function formatSessionMessages(messages: SessionMessage[], includeTodos?: boolean, todos?: Array<{
    id?: string;
    content: string;
    status: string;
}>): string;
export declare function formatSessionInfo(info: SessionInfo): string;
export declare function formatSearchResults(results: SearchResult[]): string;
export declare function filterSessionsByUpdatedDate(sessions: SessionMetadata[], fromDate?: string, toDate?: string): SessionMetadata[];
export declare function searchInSession(sessionID: string, query: string, caseSensitive?: boolean, maxResults?: number, signal?: AbortSignal): Promise<SearchResult[]>;
