// The full wordbook: the four hand-written lists, deduplicated into one set.
// v5 adds the extra list, 1,706 words become 2,112.
import { WORDS_A_H } from "./words.js";
import { WORDS_I_P } from "./words2.js";
import { WORDS_Q_Z } from "./words3.js";
import { WORDS_EXTRA } from "./words4.js";

export const WORDS = [...new Set([...WORDS_A_H, ...WORDS_I_P, ...WORDS_Q_Z, ...WORDS_EXTRA])];
export const WORD_SET = new Set(WORDS);
