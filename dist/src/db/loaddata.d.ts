/** names of the competitions that the clean database has history rows for (the game asks the history of such a competition for its last winner) */
export declare const REF_HISTORY_COMPS: string[];
/** Brazilian state championships: the clubs whose reserve division is the state league, as many as the clean database has */
export declare const REF_BRAZIL_STATES: [string, number][];
/** the twelve MLS clubs the exe fixes by name (usa_mls..cpp 1819) */
export declare const REF_MLS_CLUBS: string[];
/** The cups of the clubs below the Football League: a made-up holder comes from the fifth level. With the best club of England as holder the FA Cup counts it twice, and eng_fa_cup.cpp writes past its 152 clubs when an English club is in the Club World Championship too. The FA Trophy began in 1970, so an older season has no winner of its own */
export declare const NON_LEAGUE_CUP: RegExp, FIFTH_LEVEL: RegExp;
