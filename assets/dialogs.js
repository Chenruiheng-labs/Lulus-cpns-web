// Native dialogs provide the modal layer. Keep keyboard focus inside it and
// return it to the relevant content when a secondary dialog closes.
const UiDialog = (() => {
  const states = new WeakMap();
  const focusable = dialog => [...dialog.querySelectorAll(
    'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
  )].filter(el => !el.hidden && el.getClientRects().length);

  function preserveQuestionGridFocus(dialog) {
    const grid = dialog.querySelector('#tQuestionGrid');
    if (!grid) return;
    let focused = null;
    document.addEventListener('focusin', event => {
      const button = event.target.closest?.('button.question-number');
      focused = grid.contains(button)
        ? {button, index: [...grid.querySelectorAll('button.question-number')].indexOf(button)}
        : null;
    });
    const observer = new MutationObserver(() => {
      const previous = focused;
      if (!previous || grid.contains(previous.button)) return;
      focused = null;
      if (!dialog.open || !grid.isConnected || !document.hasFocus()) return;
      const active = document.activeElement;
      if (active !== document.body && active !== document.documentElement && active !== dialog) return;
      const button = grid.querySelectorAll('button.question-number')[previous.index];
      if (button && !button.disabled && button.getClientRects().length) {
        button.focus({preventScroll: true});
      }
    });
    // Save responses rebuild the grid; restore only its removed focused number.
    observer.observe(grid, {childList: true});
    dialog.addEventListener('close', () => { focused = null; });
  }

  // Programmatic focus (dialog open / focus return) must not draw the
  // focus box — user report 2026-12-30, blue outline on the autofocused
  // button. Mark it until blur or Tab; keyboard focus keeps its ring.
  function focusQuietly(element) {
    if (!element) return;
    element.classList?.add('initial-focus');
    const clear = () => element.classList?.remove('initial-focus');
    element.addEventListener('blur', clear, {once: true});
    element.addEventListener('keydown', event => {
      if (event.key === 'Tab') clear();
    }, {once: true});
    element.focus({preventScroll: true});
  }

  function open(dialog, returnFocus) {
    if (!dialog || dialog.open) return;
    if (!states.has(dialog)) {
      preserveQuestionGridFocus(dialog);
      dialog.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        const items = focusable(dialog);
        const first = items[0], last = items[items.length - 1];
        if (!first) {
          event.preventDefault();
          dialog.focus();
        } else if (event.shiftKey && (document.activeElement === first || !items.includes(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !items.includes(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      });
      dialog.addEventListener('cancel', event => {
        event.preventDefault();
        if (dialog.getAttribute('aria-busy') !== 'true') dialog.close();
      });
      dialog.addEventListener('close', () => {
        const target = states.get(dialog)?.returnFocus;
        const element = typeof target === 'function' ? target() : target;
        if (element?.isConnected && !element.hidden) focusQuietly(element);
      });
    }
    states.set(dialog, {returnFocus: returnFocus || document.activeElement});
    dialog.showModal();
    focusQuietly(dialog.querySelector('[autofocus]') || focusable(dialog)[0] || dialog);
  }

  function close(dialog) {
    if (dialog?.open) dialog.close();
  }

  return {open, close};
})();
