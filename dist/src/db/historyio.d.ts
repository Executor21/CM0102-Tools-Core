import { Delimiter } from "./tableio";
export type HistoryKind = "comp_history" | "award_history" | "career_history";
/** add: seasons that are not there are added, those that are there are changed, an empty cell keeps what is there, nothing goes. replace: every competition, award or person of the file has afterwards exactly the rows of the file */
export type HistoryMode = "add" | "replace";
export interface HistoryIoOptions {
    mode?: HistoryMode; /** leave rows with a problem out instead of refusing the file */
    skipProblems?: boolean;
}
export interface HistoryIoReport {
    ok: boolean;
    applied: boolean;
    kind: HistoryKind;
    rowsRead: number;
    added: number;
    changed: number;
    removed: number; /** competitions, awards or people */
    groups: number;
    errors: string[];
    errorCount: number;
    skipped: string[];
    skippedCount: number;
    notes: string[];
    lines: {
        title: string;
        old: string;
        new: string;
    }[];
    backup: string;
}
export declare const HISTORY_COLS: Record<HistoryKind, string[]>;
export declare function exportHistory(dir: string, kind: HistoryKind, file: string, delimiter?: Delimiter, filter?: {
    nation?: string;
    club?: string;
}): Promise<number>;
/** what a file holds: rows of this module, a list of winners for Import History, or neither */
export declare function historyFileKind(file: string): Promise<HistoryKind | "winners">;
export declare function importHistoryRows(dir: string, file: string, opt: HistoryIoOptions, apply: boolean): Promise<HistoryIoReport>;
