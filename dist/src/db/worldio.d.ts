import { Delimiter } from "./tableio";
export type WorldKind = "referees" | "cities" | "stadiums" | "club_competitions" | "nation_competitions" | "nations";
export declare const WORLD_KINDS: WorldKind[];
export interface WorldExportOptions {
    ids?: number[]; /** only the rows of this nation */
    nation?: string;
    delimiter?: Delimiter;
}
export declare function exportWorld(dir: string, kind: WorldKind, file: string, o?: WorldExportOptions): Promise<{
    rows: number;
    file: string;
}>;
export interface WorldReport {
    ok: boolean;
    applied: boolean;
    kind: WorldKind;
    rowsRead: number;
    rowsToChange: number;
    rowsToCreate: number;
    fieldsToChange: number;
    errors: string[];
    notes: string[];
    ignoredColumns: string[];
    backup: string;
    changes: {
        row: number;
        id: number;
        title: string;
        fields: {
            name: string;
            old: string | number;
            new: string | number;
        }[];
    }[];
    creates: {
        row: number;
        title: string;
    }[];
}
export interface WorldImportOptions {
    add?: boolean;
}
/** apply = false: only the report. Both ways do the same work on copies in memory; only apply = true saves it. */
export declare function importWorld(dir: string, kind: WorldKind, file: string, o?: WorldImportOptions, apply?: boolean): Promise<WorldReport>;
