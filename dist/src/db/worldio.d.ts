import { Database } from "./database";
import { Row } from "./rows";
import { Delimiter } from "./tableio";
export type WorldKind = "referees" | "cities" | "stadiums" | "club_competitions" | "nation_competitions" | "nations";
export declare const WORLD_KINDS: WorldKind[];
/** one column. set is missing: only for reading (it may stay in the file and is not read back) */
interface Col {
    name: string;
    get: (i: number) => string | number;
    set?: (i: number, v: string) => void;
    help: string;
    allowed: string;
}
/** names of rows of another table, for the cells that point to it. Two rows with one name get their number too: "Newport, Wales (#12)" */
declare class Labels {
    private what;
    readonly text: string[];
    private by;
    private short;
    constructor(full: string[], short: string[], what: string);
    private put;
    label(i: number): string;
    find(v: string): number;
}
export declare class World {
    readonly dir: string;
    readonly kind: WorldKind;
    readonly db: Database;
    readonly files: Map<string, Buffer<ArrayBufferLike>>;
    readonly cols: Col[];
    readonly size: number;
    /** the values that a row of the database has now, for "is it different" and the checks */
    constructor(dir: string, kind: WorldKind);
    load(f: string): Buffer;
    buf(): Buffer;
    count(): number;
    private _cities?;
    private _stadiums?;
    private _nations?;
    cities(): Labels;
    stadiums(): Labels;
    nations(): Labels;
    private _conts?;
    continents(): Labels;
    private text;
    private int;
    private num;
    /** a cell that names a row of another table. none: the number that stands for "nothing"; undefined = the cell cannot be emptied */
    private link;
    private flag;
    private info;
    private columns;
    row(i: number): Row;
    title(i: number): string;
    val(col: string, i: number): string;
    /** what a row is called, to find it in another database */
    key(i: number): string;
    /** a new row at the end, with the values that a record of the game has when nothing is said */
    add(): number;
}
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
export {};
