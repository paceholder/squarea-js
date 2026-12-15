// Rules and controls shown in the shell's help dialog. Trusted static HTML.
import { pick } from '../i18n.js';

const en = {
  title: 'Area Duel',
  html: `
    <p>A multiplication game on a plaid sheet. Each turn you are given an <b>area</b>, for example 12, and you build a rectangle of exactly that area. <b>The player with the most squares at the end wins.</b></p>
    <ul>
      <li>Every player starts at a corner of the sheet. Your start is two short lines along the walls (shown in your colour), and the circles mark where you may start walking.</li>
      <li>Tap a circle, then walk: first across, then up or down. The rectangle you enclose is <i>width &times; height</i>, so 3&times;4 = 12.</li>
      <li>The rectangle must touch your territory (or your start lines) along a side, must lie on free squares, and both sides must be at least 2 and at most the table limit you chose. A walk that is not allowed is drawn grey and hatched, and the panel says why.</li>
      <li>Press <b>Done</b>. If the area is right, the squares are yours. If it is wrong, your turn passes.</li>
      <li>Rectangles take room away from everyone else: block your opponents! A player with nowhere to grow is skipped, and the game ends when nobody can move.</li>
    </ul>
    <h3>Controls</h3>
    <ul>
      <li>Tap or click a circle to start, then tap the board, drag, use the arrow buttons, or press the arrow keys or <span class="nowrap"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></span> to move the end of your walk.</li>
      <li><kbd>Enter</kbd> or <b>Done</b> submits; <kbd>Esc</kbd>, <kbd>Backspace</kbd> or <b>Reset walk</b> starts the walk again.</li>
      <li>Choose humans and computers in the menu. Computers come in Easy, Medium and Hard: harder ones block you better and slip less often. The <b>heat map</b> shows which products you get wrong or answer slowly, and those are asked more often.</li>
    </ul>`,
};

const ru = {
  title: 'Дуэль площадей',
  html: `
    <p>Игра на умножение на клетчатом листе. Каждый ход тебе называют <b>площадь</b>, например 12, и нужно построить прямоугольник ровно такой площади. <b>Побеждает тот, у кого в конце больше клеток.</b></p>
    <ul>
      <li>Каждый игрок начинает в углу листа. Твоя база — две короткие линии вдоль стен (цвета игрока), а кружки показывают, откуда можно начинать путь.</li>
      <li>Нажми на кружок и иди: сначала вбок, потом вверх или вниз. Площадь прямоугольника = <i>ширина &times; высота</i>, например 3&times;4 = 12.</li>
      <li>Прямоугольник должен касаться твоей территории (или базы) стороной, лежать на свободных клетках, а обе стороны должны быть не меньше 2 и не больше выбранной таблицы. Недопустимый путь рисуется серым в штриховку, а справа написана причина.</li>
      <li>Нажми <b>Готово</b>. Если площадь верна, клетки твои. Если нет — ход переходит.</li>
      <li>Прямоугольники отнимают место у остальных: загораживай соперников! Игрок, которому некуда расти, пропускает ход, а игра заканчивается, когда никто не может ходить.</li>
    </ul>
    <h3>Управление</h3>
    <ul>
      <li>Нажми на кружок, чтобы начать, потом нажимай на поле, веди пальцем, используй кнопки-стрелки или клавиши-стрелки и <span class="nowrap"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></span>, чтобы двигать конец пути.</li>
      <li><kbd>Enter</kbd> или <b>Готово</b> — подтвердить; <kbd>Esc</kbd>, <kbd>Backspace</kbd> или <b>Заново</b> — начать путь сначала.</li>
      <li>Людей и компьютеров выбирают в меню. Компьютер бывает Лёгким, Средним и Сложным: сильные загораживают лучше и реже ошибаются. <b>Карта</b> показывает, какие примеры у тебя не получаются или решаются долго, — они выпадают чаще.</li>
    </ul>`,
};

const de = {
  title: 'Flächenduell',
  html: `
    <p>Ein Multiplikationsspiel auf Karopapier. In jedem Zug wird dir eine <b>Fläche</b> genannt, zum Beispiel 12, und du baust ein Rechteck mit genau dieser Fläche. <b>Es gewinnt, wer am Ende die meisten Felder hat.</b></p>
    <ul>
      <li>Jeder Spieler beginnt in einer Ecke des Blatts. Dein Start sind zwei kurze Linien an den Wänden (in deiner Farbe), und die Kreise zeigen, wo du losgehen darfst.</li>
      <li>Tippe auf einen Kreis und gehe los: zuerst zur Seite, dann nach oben oder unten. Das umschlossene Rechteck ist <i>Breite &times; Höhe</i>, also 3&times;4 = 12.</li>
      <li>Das Rechteck muss dein Gebiet (oder deine Startlinien) an einer Seite berühren und auf freien Feldern liegen, und beide Seiten müssen mindestens 2 und höchstens so groß wie das gewählte Einmaleins sein. Ein nicht erlaubter Weg wird grau schraffiert gezeichnet, und das Feld rechts nennt den Grund.</li>
      <li>Drücke <b>Fertig</b>. Stimmt die Fläche, gehören dir die Felder. Stimmt sie nicht, ist der nächste Spieler dran.</li>
      <li>Rechtecke nehmen allen anderen Platz weg: Blockiere deine Gegner! Wer nirgends mehr wachsen kann, wird übersprungen, und das Spiel endet, wenn niemand mehr ziehen kann.</li>
    </ul>
    <h3>Steuerung</h3>
    <ul>
      <li>Tippe oder klicke auf einen Kreis, um zu beginnen. Dann tippe aufs Feld, ziehe, nutze die Pfeil-Schaltflächen oder drücke die Pfeiltasten oder <span class="nowrap"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></span>, um das Ende deines Wegs zu verschieben.</li>
      <li><kbd>Enter</kbd> oder <b>Fertig</b> bestätigt; <kbd>Esc</kbd>, <kbd>Backspace</kbd> oder <b>Weg zurücksetzen</b> beginnt den Weg von vorn.</li>
      <li>Wähle im Menü Menschen und Computer. Computer gibt es in Leicht, Mittel und Schwer: Die stärkeren blockieren dich besser und patzen seltener. Die <b>Heatmap</b> zeigt, welche Produkte du falsch oder langsam beantwortest; sie werden häufiger gefragt.</li>
    </ul>`,
};

export const help = pick({ en, ru, de });

/** Every language, for the tests that compare them. */
export const translations = { en, ru, de };
