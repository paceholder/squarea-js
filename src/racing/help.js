// Rules and controls shown in the shell's help dialog. Trusted static HTML.
import { pick } from '../i18n.js';

const en = {
  title: 'Plaid Racing',
  html: `
    <p>Race along a generated track. <b>The first car over the finish line wins.</b></p>
    <ul>
      <li>Each turn you pick a new heading (straight on, or 45&deg; to either side) and a new speed (one less, the same, or one more, from 1 up to 10). The car then moves that many cells in a straight line. The circles show every move you can make.</li>
      <li>Touch a wall and you crash: the car goes back onto the track at speed 1, and a red &times; marks the spot.</li>
      <li>A car may not move through or onto another car.</li>
    </ul>
    <h3>Players</h3>
    <ul>
      <li><b>1</b> is a time trial. With <b>2</b> or <b>3</b> cars, Red is always a human; the other cars are humans sharing the screen, or computers (Easy, Medium or Hard; they differ in how far they plan ahead, how fast they dare to go and how often they slip).</li>
      <li>Click a circle to move. On a touch screen the first tap previews a move and the second tap plays it. <i>New track</i> makes another track.</li>
    </ul>`
};

const ru = {
  title: 'Гонки по клеточкам',
  html: `
    <p>Гонка по случайной трассе. <b>Побеждает тот, кто первым пересечёт финишную черту.</b></p>
    <ul>
      <li>Каждый ход ты выбираешь новое направление (прямо или под углом 45&deg; в любую сторону) и новую скорость (на единицу меньше, такую же или на единицу больше, от 1 до 10). Машина проезжает столько клеток по прямой. Кружки показывают все возможные ходы.</li>
      <li>Заденешь стену — авария: машина возвращается на трассу со скоростью 1, а место отмечено красным &times;.</li>
      <li>Нельзя проезжать сквозь другую машину или останавливаться на ней.</li>
    </ul>
    <h3>Игроки</h3>
    <ul>
      <li><b>1</b> — заезд на время. При <b>2</b> или <b>3</b> машинах красная всегда за человеком; остальные — люди за одним экраном или компьютеры (Лёгкий, Средний или Сложный: они отличаются тем, как далеко планируют, как быстро решаются ехать и как часто ошибаются).</li>
      <li>Нажми на кружок, чтобы сделать ход. На сенсорном экране первое касание показывает ход, второе — делает его. <i>Новая трасса</i> создаёт другую трассу.</li>
    </ul>`
};

const de = {
  title: 'Karo-Rennen',
  html: `
    <p>Fahre ein Rennen auf einer zufällig erzeugten Strecke. <b>Das erste Auto über der Ziellinie gewinnt.</b></p>
    <ul>
      <li>In jedem Zug wählst du eine neue Richtung (geradeaus oder 45&deg; zu einer Seite) und ein neues Tempo (eins weniger, gleich oder eins mehr, von 1 bis 10). Das Auto fährt dann so viele Felder geradeaus. Die Kreise zeigen alle Züge, die du machen kannst.</li>
      <li>Berührst du eine Wand, verunglückst du: Das Auto kommt mit Tempo 1 zurück auf die Strecke, und ein rotes &times; markiert die Stelle.</li>
      <li>Ein Auto darf weder durch ein anderes Auto noch auf dessen Feld fahren.</li>
    </ul>
    <h3>Spieler</h3>
    <ul>
      <li><b>1</b> ist ein Zeitfahren. Bei <b>2</b> oder <b>3</b> Autos ist Rot immer ein Mensch; die anderen Autos sind Menschen, die sich den Bildschirm teilen, oder Computer (Leicht, Mittel oder Schwer; sie unterscheiden sich darin, wie weit sie vorausplanen, wie schnell sie zu fahren wagen und wie oft sie sich verschätzen).</li>
      <li>Klicke auf einen Kreis, um zu ziehen. Auf einem Touchscreen zeigt das erste Tippen den Zug als Vorschau, das zweite führt ihn aus. <i>Neue Strecke</i> erzeugt eine andere Strecke.</li>
    </ul>`,
};

export const help = pick({ en, ru, de });

/** Every language, for the tests that compare them. */
export const translations = { en, ru, de };
