// Multiplication trainer: all user-visible text. {name}-style placeholders are filled in by fmt().
import { pick } from '../i18n.js';
import { heatStrings } from '../heatstrings.js';

const en = {
  right: 'Right',
  wrong: 'Wrong',
  streak: 'Streak',
  avg: 'Avg time',
  mastered: 'Mastered',
  seconds: '{s} s',
  tables: 'Tables up to {n}',
  heatBtn: 'Heat map',
  skip: 'I don’t know',
  next: 'Next',
  hint: 'Type the answer and press Enter',
  okMsg: '✓ Right! {s} s',
  okSlow: '✓ Right, but slow: {s} s. Try to be quicker.',
  wrongMsg: '✗ Not quite: you typed {typed}. Press Enter to continue.',
  skipMsg: 'That one is {p}. Press Enter to continue.',
  answerLabel: 'Your answer',
};

const ru = {
  right: 'Верно',
  wrong: 'Ошибки',
  streak: 'Серия',
  avg: 'Среднее время',
  mastered: 'Выучено',
  seconds: '{s} с',
  tables: 'Таблица до {n}',
  heatBtn: 'Карта',
  skip: 'Не знаю',
  next: 'Дальше',
  hint: 'Введи ответ и нажми Enter',
  okMsg: '✓ Верно! {s} с',
  okSlow: '✓ Верно, но долго: {s} с. Попробуй быстрее.',
  wrongMsg: '✗ Неверно: ты ввёл {typed}. Нажми Enter, чтобы продолжить.',
  skipMsg: 'Правильный ответ: {p}. Нажми Enter, чтобы продолжить.',
  answerLabel: 'Твой ответ',
};

const de = {
  right: 'Richtig',
  wrong: 'Falsch',
  streak: 'Serie',
  avg: 'Ø Zeit',
  mastered: 'Gelernt',
  seconds: '{s} s',
  tables: 'Einmaleins bis {n}',
  heatBtn: 'Heatmap',
  skip: 'Weiß ich nicht',
  next: 'Weiter',
  hint: 'Tippe die Antwort ein und drücke Enter',
  okMsg: '✓ Richtig! {s} s',
  okSlow: '✓ Richtig, aber langsam: {s} s. Versuche, schneller zu sein.',
  wrongMsg: '✗ Leider falsch: Du hast {typed} eingegeben. Drücke Enter, um weiterzumachen.',
  skipMsg: 'Das ist {p}. Drücke Enter, um weiterzumachen.',
  answerLabel: 'Deine Antwort',
};

export const strings = { ...pick({ en, ru, de }), ...heatStrings };
export { fmt } from '../i18n.js';

/** Every language, for the tests that compare them. */
export const translations = { en, ru, de };
