import { Database } from "./database";
export declare const QUALIFIERS = "qualifiers";
export interface QualifiersPatch {
    id: string;
    note: string;
    bytes: {
        at: number;
        old: string;
        new: string;
    }[]; /** nations that the zones have now, for the checks */
    zones: Record<string, number>;
}
/** nations that did not exist in the year of the database leave their continent; the rows stay, because the exe looks for the names. Gives back who left */
export declare function hideNations(db: Database, names: string[]): string[];
/** the numbers of the exe for the nations of this database; null = those of the game are right */
export declare function qualifiersPatch(db: Database): QualifiersPatch | null;
