import { TrainerUI } from './ui.js';

/** Mount the multiplication trainer into `container` (which needs a definite height). */
export function mount(container) {
  const ui = new TrainerUI(container);
  return {
    activate: () => ui.activate(),
    deactivate: () => ui.deactivate(),
    _ui: ui, // internal: used by tests and the screenshot script
  };
}

// Rules text for the shell's help dialog.
export { help } from './help.js';
