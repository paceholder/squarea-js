// Rules and controls shown in the shell's help dialog. Trusted static HTML.
export const help = {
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
