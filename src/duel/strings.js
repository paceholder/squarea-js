// Plaid Duel: all user-visible text. {name}-style placeholders are filled in by t().
import { pick } from '../i18n.js';

const en = {
  red: 'Red',
  blue: 'Blue',
  computer: 'Computer plays blue',
  level: 'Level',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  keys: 'Blue keys',
  keysWasd: 'W A S D',
  keysWars: 'W A R S (Colemak)',
  newGame: 'New game',
  place: '{name}: place your starting dot (not on your own colour’s border)',
  aiPlacing: 'Blue (computer) is placing…',
  play: '{name}’s move — click a neighbour or use {keys}',
  keysAny: 'the arrow keys or {set}',
  keysArrows: 'the arrow keys',
  keysSet: '{set}',
  over: '{loser} cannot move — {winner} wins!',
};

const ru = {
  red: 'Красный',
  blue: 'Синий',
  computer: 'Компьютер играет синими',
  level: 'Уровень',
  easy: 'Лёгкий',
  medium: 'Средний',
  hard: 'Сложный',
  keys: 'Клавиши синих',
  keysWasd: 'W A S D',
  keysWars: 'W A R S (Colemak)',
  newGame: 'Новая игра',
  place: '{name}: поставь стартовую точку (не на границе своего цвета)',
  aiPlacing: 'Синий (компьютер) ставит точку…',
  play: 'Ходит {name} — нажми соседний узел или используй {keys}',
  keysAny: 'стрелки или {set}',
  keysArrows: 'стрелки',
  keysSet: '{set}',
  over: '{loser} не может ходить — побеждает {winner}!',
};

const de = {
  red: 'Rot',
  blue: 'Blau',
  computer: 'Computer spielt Blau',
  level: 'Stufe',
  easy: 'Leicht',
  medium: 'Mittel',
  hard: 'Schwer',
  keys: 'Tasten für Blau',
  keysWasd: 'W A S D',
  keysWars: 'W A R S (Colemak)',
  newGame: 'Neues Spiel',
  place: '{name}: Setze deinen Startpunkt (nicht auf den Rand deiner eigenen Farbe)',
  aiPlacing: 'Blau (Computer) setzt seinen Punkt…',
  play: '{name} ist am Zug — klicke auf einen Nachbarpunkt oder nutze {keys}',
  keysAny: 'die Pfeiltasten oder {set}',
  keysArrows: 'die Pfeiltasten',
  keysSet: '{set}',
  over: '{loser} kann nicht ziehen — {winner} gewinnt!',
};

export const strings = pick({ en, ru, de });

export function t(key, params = {}) {
  return strings[key].replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '');
}

/** Every language, for the tests that compare them. */
export const translations = { en, ru, de };
