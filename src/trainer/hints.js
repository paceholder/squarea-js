// Hints for the multiplication trainer, shown when a player has been stuck for a while. Pure, no DOM.
// Most hints are arithmetic and read the same in every language; a few spoken rhythms belong to one language.

/** Seconds of thinking after which the hint appears. */
export const HINT_AFTER_SECONDS = 8;

/** Spoken-table rhythms that only work in one language, keyed by the product "a×b" with a <= b. */
export const MNEMONICS = {
  en: {},
  ru: {
    '5×5': 'пятью пять — двадцать пять',
    '6×6': 'шестью шесть — тридцать шесть',
    '6×8': 'шестью восемь — сорок восемь',
  },
  de: {},
};

/**
 * A hint for a × b that does not give the answer away (except for 7 × 8, whose trick is the number run),
 * or null when the product is easy enough. It is either { text } (a spoken rhythm, already in the right language)
 * or { key, p }: the name of a sentence in the trainer strings (`hints.<key>`) and the numbers to put into it.
 * `lang` selects the spoken rhythms.
 */
export function hintFor(a, b, lang = 'en') {
  const [lo, hi] = a <= b ? [a, b] : [b, a];
  if (hi === 10) return null; // times ten needs no help
  const spoken = (MNEMONICS[lang] || {})[`${lo}×${hi}`];
  if (spoken) return { text: spoken };
  if (lo === 7 && hi === 8) return { key: 'run', p: {} };
  if (hi === 9) return { key: 'nine', p: { lo, ten: lo * 10 } };                 // 9n = 10n - n
  if (lo === 5) {                                                                  // 5n is half of 10n
    return hi % 2 === 0 ? { key: 'fiveEven', p: { hi, half: hi / 2 } } : { key: 'fiveOdd', p: { hi, ten: hi * 10 } };
  }
  if (hi > 5 && lo > 2) return { key: 'split', p: { lo, part: lo * 5, r: hi - 5 } }; // split the larger factor around the easy 5
  return null;
}
