// Plaid Racing: entry point for the tabbed page.
import { RacingUI } from './ui.js';

/**
 * Build the game inside `container`.
 *
 * The game is live after mount(). The page hides it with display:none while another tab is
 * showing, and should then call deactivate() (cancels every pending timer: the computer's
 * move, the refit after a resize) and activate() when it is shown again (resizes the canvas and
 * resumes a computer's turn).
 *
 * The container needs a definite height (e.g. a flex child or `height: calc(100vh - ...)`);
 * with an auto height the game falls back to a minimum of 560px.
 */
export function mount(container) {
  const ui = new RacingUI(container);
  return {
    activate: () => ui.activate(),
    deactivate: () => ui.deactivate(),
    destroy: () => ui.destroy(),
    _ui: ui, // internal: used by the tests and the screenshot script
  };
}

// Rules text for the shell's help dialog.
export { help } from './help.js';
