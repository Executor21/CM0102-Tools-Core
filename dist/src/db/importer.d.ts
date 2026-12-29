import { Database, Member } from "./database";
export type ImportKind = "players" | "nonplayers" | "staff" | "clubs";
export type InRow = Record<string, string>;
export interface Change {
    name: string;
    old: string | number;
    new: string | number;
    apply: () => void;
}
export interface CreateSpec {
    row: InRow;
    person: "player" | "nonplayer";
    nation1: number;
    nation2: number;
    club: number;
    job: number;
    dob: string;
    first: string;
    second: string;
    common: string;
    futureSid: number;
}
export interface Plan {
    changes: {
        row: number;
        id: number;
        ch: Change[];
    }[];
    creates: {
        row: number;
        spec: CreateSpec;
    }[];
    clubEdits: {
        row: number;
        id: number;
        ch: Change[];
    }[];
    errors: string[];
    fixes: Record<string, number>;
    skipped: string[];
    rowErrors: Map<number, {
        msg: string;
        skipped: boolean;
    }[]>;
    rowFixes: Map<number, string[]>;
    touched: Set<number>;
    sim: Map<number, Member[]>;
    duplicates: DupGroup[];
    dupSkipped: number;
    unknown: Map<string, {
        label: string;
        value: string;
        rows: number[];
    }>;
    notes?: string[];
    /** people of the file who found no free place in their club (option noPlace) */
    noPlace?: {
        row: number;
        name: string;
        club: string;
        stays: boolean;
    }[];
}
export interface DupRow {
    row: number;
    summary: string;
    kept: boolean;
}
export interface DupGroup {
    key: string;
    reason: string;
    rows: DupRow[];
}
export interface ImportOptions {
    allowCreate: boolean;
    matchByName: boolean;
    deriveFromValue: boolean;
    /** repair incomplete rows of NEW people (missing nation / birth date / names, values outside the allowed range) */
    autoFix?: boolean;
    /** ignore the staff_id column: every row creates a new person (for filling a blank database from an export) */
    ignoreStaffId?: boolean;
    /** the numbers of people in the file (staff_id, pref_...) are those of another database */
    otherNumbers?: boolean;
    /** somebody whose job or squad has no free place in the club: undefined = an error, "free" = a new person comes without a club, somebody who is here already stays where he is (`Plan.noPlace`) */
    noPlace?: "free";
    /** rows that still have an error are left out and listed, instead of blocking the whole import */
    skipInvalid?: boolean;
    fallbackNation?: string;
    defaultDob?: string;
    /** file rows (as numbered in Excel) to leave out. Undefined = automatic: of every group of duplicate rows only the first is kept */
    skipRows?: number[];
    /** replacements for names that are not in the database: key = label|normalised name (e.g. club|atl madrid), value = name in the database */
    aliases?: Record<string, string>;
}
export declare const DOB_MIN = "1920-01-01", DOB_MAX = "2020-12-31";
/** names with unknown characters on either side ("Br?ndbyernes" vs "Brondbyernes", "Weiß" vs "Weis") - must be unambiguous */
export declare function fuzzyFind(lookup: Map<string, number>, name: string, guess?: boolean): number | undefined;
export declare function editDistance(a: string, b: string, max: number): number;
/** a name of the file in a list of names of the database: as it is, by letters and digits only, or with a few unknown characters. `guess` = also one or two other letters */
export declare function findByName(lookup: Map<string, number>, name: string, guess: boolean): number | undefined;
export declare function repFromValue(v: number): number;
/** (name key, dob) -> staff ids, for matching sheets that have no staff_id */
export declare function personIndex(db: Database, kind: ImportKind): Map<string, number[]>;
export declare function defaultPlayer(idx: number): Buffer;
export declare function defaultNonPlayer(idx: number): Buffer;
export declare const clubNation: (db: Database, cid: number) => number;
/** Are the staff_ids of the file those of another database? Yes when many of them have another name AND another date of birth here. */
export declare function staffIdsOfAnother(db: Database, rows: InRow[]): boolean;
/** Groups of rows of the file that describe the same person: same staff_id, or same name + date of birth + nation. */
export declare function findFileDuplicates(db: Database, kind: ImportKind, rows: InRow[], opt: ImportOptions): DupGroup[];
export declare function planPeople(db: Database, kind: ImportKind, rows: InRow[], opt: ImportOptions): Plan;
export declare function planClubs(db: Database, rows: InRow[]): Plan;
/** gives existing staff a (default) player record, like attachNonPlayers */
export declare function attachPlayers(db: Database, sids: number[]): void;
export declare function applyPlan(db: Database, plan: Plan): number[];
