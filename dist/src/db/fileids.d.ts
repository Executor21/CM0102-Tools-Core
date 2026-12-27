/** the number and name pairs of one kind (clubs, nations, competitions) in a file */
export declare class FilePairs {
    private label;
    private namesOf;
    private lookup;
    private byId;
    private byName;
    private total;
    private agree;
    /** rows where the number and the name did not agree: the name / the number was used */
    usedName: number;
    usedId: number;
    constructor(label: string, rows: Record<string, string>[], cols: string[], namesOf: (id: number) => string[], lookup: Map<string, number>);
    private fits;
    /** a file of another database (enough pairs to say so) */
    get other(): boolean;
    /** the number to use, or null: go by the name. `current` = the record's present number (an existing person or club) */
    pick(id: number, name: string, current?: number): number | null;
    notes(what: string): string[];
}
