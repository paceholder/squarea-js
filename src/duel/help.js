// Rules and controls shown in the shell's help dialog. Trusted static HTML.
import { pick } from '../i18n.js';

const en = {
  title: 'Plaid Duel',
  html: `
    <p>Two dots walk along the grid lines and leave trails. <b>The first player who cannot make a step loses.</b></p>
    <ul>
      <li>Red plays first. Each player first places a start dot on any free node, then you take turns, one step each.</li>
      <li>A node anybody has visited is blocked: trails are walls.</li>
      <li><b>Colour rule:</b> red may not touch the red border (top and left), blue may not touch the blue one (bottom and right). Walking along the other colour&rsquo;s border is fine. The top-right and bottom-left corners touch both colours, so nobody can use them.</li>
    </ul>
    <h3>Controls</h3>
    <ul>
      <li>Click or tap a node next to your dot, or use the arrow keys or <span class="nowrap"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></span>. On a Colemak keyboard choose <i>W A R S</i> in the <i>Blue keys</i> list.</li>
      <li><i>Computer plays blue</i> on: you play red against the computer (Easy, Medium or Hard). Off: two people share the screen, red with the arrow keys and blue with the letter keys.</li>
    </ul>`
};

const ru = {
  title: 'Дуэль на клетках',
  html: `
    <p>Две точки идут по линиям сетки и оставляют следы. <b>Кто первым не сможет сделать шаг, проигрывает.</b></p>
    <ul>
      <li>Первым ходит красный. Сначала каждый игрок ставит стартовую точку на любой свободный узел, потом ходите по очереди, по одному шагу.</li>
      <li>Узел, в котором кто-то побывал, закрыт: следы — это стены.</li>
      <li><b>Правило цвета:</b> красному нельзя касаться красной границы (сверху и слева), синему — синей (снизу и справа). Идти вдоль границы другого цвета можно. Правый верхний и левый нижний углы касаются обоих цветов, поэтому туда не может зайти никто.</li>
    </ul>
    <h3>Управление</h3>
    <ul>
      <li>Нажми на узел рядом с точкой или используй стрелки или <span class="nowrap"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></span>. На раскладке Colemak выбери <i>W A R S</i> в списке <i>Клавиши синих</i>.</li>
      <li><i>Компьютер играет синими</i> включён: ты играешь красными против компьютера (Лёгкий, Средний или Сложный). Выключен: двое играют за одним экраном, красный — стрелками, синий — буквами.</li>
    </ul>`
};

const de = {
  title: 'Karo-Duell',
  html: `
    <p>Zwei Punkte laufen an den Gitterlinien entlang und hinterlassen Spuren. <b>Wer als Erster keinen Schritt mehr machen kann, verliert.</b></p>
    <ul>
      <li>Rot beginnt. Zuerst setzt jeder Spieler einen Startpunkt auf einen beliebigen freien Gitterpunkt, danach zieht ihr abwechselnd je einen Schritt.</li>
      <li>Ein Gitterpunkt, den schon jemand besucht hat, ist gesperrt: Spuren sind Mauern.</li>
      <li><b>Farbregel:</b> Rot darf den roten Rand (oben und links) nicht berühren, Blau nicht den blauen (unten und rechts). Am Rand der anderen Farbe darfst du entlanggehen. Die Ecken oben rechts und unten links berühren beide Farben, deshalb kann sie niemand nutzen.</li>
    </ul>
    <h3>Steuerung</h3>
    <ul>
      <li>Klicke oder tippe auf einen Gitterpunkt neben deinem Punkt oder nutze die Pfeiltasten oder <span class="nowrap"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></span>. Auf einer Colemak-Tastatur wähle <i>W A R S</i> in der Liste <i>Tasten für Blau</i>.</li>
      <li><i>Computer spielt Blau</i> an: Du spielst Rot gegen den Computer (Leicht, Mittel oder Schwer). Aus: Zwei Personen teilen sich den Bildschirm, Rot mit den Pfeiltasten und Blau mit den Buchstabentasten.</li>
    </ul>`,
};

export const help = pick({ en, ru, de });

/** Every language, for the tests that compare them. */
export const translations = { en, ru, de };
