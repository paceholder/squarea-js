// Interface language: English (default), Russian or German. The choice is kept in localStorage and read once
// when the modules load, so switching reloads the page (the tab in the URL hash survives). No DOM access.
export const LANG_KEY = 'squarea.lang';
export const LANGS = ['en', 'ru', 'de'];

function storedLang() {
  try {
    const l = globalThis.localStorage?.getItem(LANG_KEY);
    return LANGS.includes(l) ? l : 'en';
  } catch {
    return 'en';
  }
}

export const lang = storedLang();

/** The value for the current language from `{ en, ru }`. */
export function pick(byLang) {
  return byLang[lang] ?? byLang.en;
}

/** Remember the language; the caller reloads the page so that every module picks it up. */
export function saveLang(l) {
  try { globalThis.localStorage?.setItem(LANG_KEY, l); } catch { /* storage blocked: reload keeps the old one */ }
}

/**
 * Word form for the count n. Two forms [one, many] follow the English rule (also German); three forms
 * [one, few, many] follow the Russian rule: 1 ход, 2 хода, 5 ходов, 11 ходов, 21 ход.
 */
export function plural(n, forms) {
  if (forms.length === 2) return n === 1 ? forms[0] : forms[1];
  if (n % 10 === 1 && n % 100 !== 11) return forms[0];
  if (n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14)) return forms[1];
  return forms[2];
}

/** Replace {key} placeholders in `text` with values from `params`. */
export function fmt(text, params = {}) {
  return text.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '');
}

/** A number with `digits` decimals in the current language's style: 2.4 in English, 2,4 in Russian and German. */
export function decimal(x, digits = 1) {
  return x.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
