// Rules and controls shown in the shell's help dialog. Trusted static HTML.
export const help = {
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
      <li>Choose humans and computers in the menu. Computers come in Easy, Medium and Hard: harder ones block you better and slip less often. The <b>Statistics</b> page shows which products you get wrong, and those are asked more often.</li>
    </ul>`,
};
