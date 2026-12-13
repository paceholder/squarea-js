import { DuelUI } from './ui.js';

/**
 * Mount Plaid Duel into `container`.
 * Returns { activate, deactivate } for the tab shell.
 */
export function mount(container) {
  const ui = new DuelUI(container);
  return { activate: () => ui.activate(), deactivate: () => ui.deactivate() };
}

// Rules text for the shell's help dialog.
export { help } from './help.js';
