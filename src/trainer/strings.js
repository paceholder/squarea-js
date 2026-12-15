// Multiplication trainer: all user-visible text. {name}-style placeholders are filled in by fmt().
import { pick } from '../i18n.js';
import { heatStrings } from '../heatstrings.js';

const en = {
  enter: 'Enter',
  pause: 'Pause',
  paused: 'Paused',
  resume: 'Resume',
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
  hintMsg: 'Hint: {h}',
  hints: {
    run: 'Count 5, 6, 7, 8: that is 56 = 7 × 8.',
    nine: 'Take {lo} × 10 = {ten}, then subtract {lo}.',
    fiveEven: 'Half of {hi} is {half}. Then add a 0.',
    fiveOdd: '{hi} × 10 = {ten}. Take half of it.',
    split: '{lo} × 5 = {part}. Then add {lo} × {r}.',
  },
  okHinted: '✓ Right, with a hint. It will come back soon.',
};

const ru = {
  enter: 'Ввод',
  pause: 'Пауза',
  paused: 'Пауза',
  resume: 'Продолжить',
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
  hintMsg: 'Подсказка: {h}',
  hints: {
    run: 'Посчитай 5, 6, 7, 8: это 56 = 7 × 8.',
    nine: 'Возьми {lo} × 10 = {ten} и вычти {lo}.',
    fiveEven: 'Половина от {hi} — это {half}. Допиши 0.',
    fiveOdd: '{hi} × 10 = {ten}. Возьми половину.',
    split: '{lo} × 5 = {part}. Потом прибавь {lo} × {r}.',
  },
  okHinted: '✓ Верно, но с подсказкой. Этот пример скоро повторится.',
};

const de = {
  enter: 'Eingabe',
  pause: 'Pause',
  paused: 'Pause',
  resume: 'Weiter geht’s',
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
  hintMsg: 'Tipp: {h}',
  hints: {
    run: 'Zähle 5, 6, 7, 8: das ist 56 = 7 × 8.',
    nine: 'Nimm {lo} × 10 = {ten} und ziehe {lo} ab.',
    fiveEven: 'Die Hälfte von {hi} ist {half}. Hänge eine 0 an.',
    fiveOdd: '{hi} × 10 = {ten}. Nimm die Hälfte.',
    split: '{lo} × 5 = {part}. Dann addiere {lo} × {r}.',
  },
  okHinted: '✓ Richtig, aber mit Tipp. Die Aufgabe kommt bald wieder.',
};

export const strings = { ...pick({ en, ru, de }), ...heatStrings };
export { fmt } from '../i18n.js';

/** Every language, for the tests that compare them. */
export const translations = { en, ru, de };
