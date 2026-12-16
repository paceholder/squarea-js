// Rules and controls shown in the shell's help dialog. Trusted static HTML.
import { pick } from '../i18n.js';

const en = {
  title: 'Multiplication Trainer',
  html: `
    <p>Plain times-table practice: the big line shows a product such as <b>7 &times; 8 =</b> and you type the answer.</p>
    <ul>
      <li>Type the number and press <kbd>Enter</kbd>. A right answer moves straight on to the next question.</li>
      <li>After a wrong answer, or <b>I don&rsquo;t know</b>, the right answer is shown. Press <kbd>Enter</kbd> to continue.</li>
      <li>Questions are not random: products you got wrong, products you answer slowly (about 9 seconds or more on average) and products you have rarely seen come up more often. When nearly all products are green, the ones you have answered fewer times come up more often.</li>
      <li>The numbers at the top are for this visit: right and wrong answers, the current streak and the average time of a right answer. <b>Mastered</b> counts the products that are green on the heat map.</li>
    </ul>
    <h3>Controls</h3>
    <ul>
      <li><kbd>Enter</kbd> checks the answer, and continues after a mistake. <kbd>Esc</kbd> is <b>I don&rsquo;t know</b>.</li>
      <li><b>Tables up to</b> limits the factors to 5, 7 or 10.</li>
      <li><b>Heat map</b> shows every product from the 10 &times; 10 table: grey means never asked. Right answers on different days move a product to light green, green and dark green (dark green needs quick ones); mistakes move it back, to yellow and red. A long break slowly fades green towards light green. 7×8 and 8×7 are separate: after a mistake, the swapped one is asked a little later. It is the same data that Area Duel uses, so what you practise here shows up there, and the other way round.</li>
    </ul>`,
};

const ru = {
  title: 'Тренажёр умножения',
  html: `
    <p>Обычная тренировка таблицы умножения: на большой строке написан пример, например <b>7 &times; 8 =</b>, а ты вводишь ответ.</p>
    <ul>
      <li>Введи число и нажми <kbd>Enter</kbd>. После верного ответа сразу идёт следующий пример.</li>
      <li>После ошибки или кнопки <b>Не знаю</b> показывается правильный ответ. Нажми <kbd>Enter</kbd>, чтобы продолжить.</li>
      <li>Примеры выбираются не наугад: чаще выпадают те, где ты ошибался, где отвечал долго (в среднем примерно 9 секунд и больше) и которые тебе редко попадались. Когда почти все примеры зелёные, чаще выпадают те, на которые ты отвечал меньше раз.</li>
      <li>Цифры сверху относятся к этому занятию: верные ответы и ошибки, текущая серия и среднее время верного ответа. <b>Выучено</b> — это число примеров, которые на карте зелёные.</li>
    </ul>
    <h3>Управление</h3>
    <ul>
      <li><kbd>Enter</kbd> проверяет ответ, а после ошибки идёт дальше. <kbd>Esc</kbd> — то же, что <b>Не знаю</b>.</li>
      <li><b>Таблица до</b> ограничивает множители числом 5, 7 или 10.</li>
      <li><b>Карта</b> показывает все примеры таблицы 10 &times; 10: серый — пример ещё не спрашивали. Верные ответы в разные дни двигают его к светло-зелёному, зелёному и тёмно-зелёному (для тёмно-зелёного нужны быстрые), ошибки отодвигают назад, к жёлтому и красному. После долгого перерыва зелёный понемногу бледнеет до светло-зелёного. 7×8 и 8×7 считаются отдельно: после ошибки чуть позже спрашивается пример с переставленными числами. Данные те же, что в Дуэли площадей: что ты тренируешь здесь, видно там, и наоборот.</li>
    </ul>`,
};

const de = {
  title: 'Einmaleins-Trainer',
  html: `
    <p>Ganz normales Üben des Einmaleins: Die große Zeile zeigt eine Aufgabe wie <b>7 &times; 8 =</b>, und du tippst die Antwort ein.</p>
    <ul>
      <li>Tippe die Zahl und drücke <kbd>Enter</kbd>. Nach einer richtigen Antwort geht es sofort mit der nächsten Aufgabe weiter.</li>
      <li>Nach einer falschen Antwort oder nach <b>Weiß ich nicht</b> wird die richtige Antwort angezeigt. Drücke <kbd>Enter</kbd>, um weiterzumachen.</li>
      <li>Die Aufgaben sind nicht zufällig: Aufgaben, die du falsch beantwortet hast, bei denen du langsam bist (im Schnitt etwa 9 Sekunden oder mehr) und die du selten gesehen hast, kommen häufiger dran. Sind fast alle Aufgaben grün, kommen die häufiger dran, die du seltener beantwortet hast.</li>
      <li>Die Zahlen oben gelten für diesen Besuch: richtige und falsche Antworten, die aktuelle Serie und die Durchschnittszeit einer richtigen Antwort. <b>Gelernt</b> zählt die Aufgaben, die in der Heatmap grün sind.</li>
    </ul>
    <h3>Steuerung</h3>
    <ul>
      <li><kbd>Enter</kbd> prüft die Antwort und geht nach einem Fehler weiter. <kbd>Esc</kbd> bedeutet <b>Weiß ich nicht</b>.</li>
      <li><b>Einmaleins bis</b> beschränkt die Faktoren auf 5, 7 oder 10.</li>
      <li><b>Heatmap</b> zeigt alle Aufgaben des 10 &times; 10-Einmaleins: Grau heißt: noch nie gefragt. Richtige Antworten an verschiedenen Tagen bewegen eine Aufgabe zu Hellgrün, Grün und Dunkelgrün (für Dunkelgrün müssen sie schnell sein), Fehler setzen sie zurück, bis zu Gelb und Rot. Nach einer langen Pause verblasst Grün langsam zu Hellgrün. 7×8 und 8×7 zählen getrennt: Nach einem Fehler wird etwas später die vertauschte Aufgabe gefragt. Es sind dieselben Daten wie im Flächenduell: Was du hier übst, siehst du dort, und umgekehrt.</li>
    </ul>`,
};

export const help = pick({ en, ru, de });

/** Every language, for the tests that compare them. */
export const translations = { en, ru, de };
