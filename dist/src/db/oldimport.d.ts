import { Report } from "./api";
export interface OldImportOptions {
    /** "missing" = only people who are not here are added, nobody who is here changes. "merge" = people who are here also take the values of the file */
    mode: "missing" | "merge";
    /** also add people who are probably here already under another date of birth (same name and nation, and a date missing on one side or the years at most one apart) */
    addSimilar?: boolean;
    /** years added to the start and the end of every contract of the file (98/99 into 01/02: 3) */
    contractYears?: number;
    /** clubs that have another name here: club|normalised name of the file -> name in the database */
    aliases?: Record<string, string>;
}
export interface OldReport extends Report {
    /** people of the file who are here already, as the same kind of person */ here: number;
    /** players of the file who are staff here, or the other way round */ otherRole: number;
    /** left out as probably the same person */ similar: {
        row: number;
        name: string;
        dob: string;
        here: string;
        id: number;
    }[];
    similarCount: number;
    /** they come without a club, or stay in the club they have here */ noClub: number;
    /** no free place in the club */ noPlace: {
        row: number;
        name: string;
        club: string;
        stays: boolean;
    }[];
    noPlaceCount: number;
}
export declare function importOldPeople(dir: string, kind: "players" | "nonplayers", file: string, opt: OldImportOptions, apply: boolean): Promise<OldReport>;
export declare function dropOldImport(): void;
/** Clubs of another game or database: cash, attendances, reputation and the other values of clubs that are here. The divisions stay, because the leagues of the game have fixed sizes. */
export declare function importOldClubs(dir: string, file: string, apply: boolean): Promise<Report & {
    notHere: number;
}>;
