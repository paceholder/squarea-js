// Text of the heat-map page, shared by Area Duel and the trainer. {name}-style placeholders are filled in by fmt().
import { pick } from './i18n.js';

const en = {
  statsTitle: 'Your multiplication table',
  statsHelp: 'Each cell is a product with its right / wrong answers. Weak spots, and products that were rarely asked, come up more often. Row and column 1 are never asked.',
  legendNew: 'Not asked yet',
  legendWeak: 'Weak spot',
  legendShaky: 'Getting there',
  legendGood: 'Good',
  tipCounts: '{r} × {c} = {p}: {ok} right, {fail} wrong',
  tipTurn: ', {s} s per right answer in Area Duel',
  tipDrill: ', {s} s per right answer in the trainer',
  weakLine: 'Coming up more often: {list}',
  weakNone: 'No weak spots yet. Keep practising and they will show up here.',
  back: 'Back',
  resetStats: 'Reset statistics',
  resetConfirm: 'Really erase everything? Click again',
  statsTotal: '{n} answers recorded, {wrong} wrong. Saved in this browser.',
  statsEmpty: 'No answers recorded yet. They are saved in this browser between visits.',
};

const ru = {
  statsTitle: 'Твоя таблица умножения',
  statsHelp: 'В каждой клетке — произведение и ответы верно / с ошибкой. Слабые места и редко встречавшиеся примеры выпадают чаще. Строка и столбец 1 не задаются.',
  legendNew: 'Ещё не было',
  legendWeak: 'Слабое место',
  legendShaky: 'Почти получается',
  legendGood: 'Хорошо',
  tipCounts: '{r} × {c} = {p}: верно {ok}, с ошибкой {fail}',
  tipTurn: ', {s} с на верный ответ в Дуэли площадей',
  tipDrill: ', {s} с на верный ответ в тренажёре',
  weakLine: 'Будут выпадать чаще: {list}',
  weakNone: 'Слабых мест пока нет. Занимайся дальше — они появятся здесь.',
  back: 'Назад',
  resetStats: 'Сбросить статистику',
  resetConfirm: 'Стереть всё? Нажми ещё раз',
  statsTotal: 'Записано ответов: {n}, из них с ошибкой: {wrong}. Хранится в этом браузере.',
  statsEmpty: 'Ответов пока нет. Они сохраняются в этом браузере между визитами.',
};

export const heatStrings = pick({ en, ru });
