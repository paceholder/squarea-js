import { AreaUI } from './ui.js';

/**
 * Mount Area Duel into `container` (which needs a definite height).
 * Returns { activate, deactivate } for the tab shell.
 */
export function mount(container) {
  const ui = new AreaUI(container);
  return {
    activate: () => ui.activate(),
    deactivate: () => ui.deactivate(),
    _ui: ui, // internal: used by tests and the screenshot script
  };
}

// Rules text for the shell's help dialog.
export { help } from './help.js';
