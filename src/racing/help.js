// Rules and controls shown in the shell's help dialog. Trusted static HTML.
export const help = {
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
