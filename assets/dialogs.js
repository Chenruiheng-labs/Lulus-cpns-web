// Native dialogs provide the modal layer. Keep keyboard focus inside it and
// return it to the relevant content when a secondary dialog closes.
const UiDialog = (() => {
  const states = new WeakMap();
  const focusable = dialog => [...dialog.querySelectorAll(
    'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
  )].filter(el => !el.hidden && el.getClientRects().length);

  function open(dialog, returnFocus) {
    if (!dialog || dialog.open) return;
    if (!states.has(dialog)) {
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
        if (element?.isConnected && !element.hidden) element.focus({preventScroll: true});
      });
    }
    states.set(dialog, {returnFocus: returnFocus || document.activeElement});
    dialog.showModal();
    (dialog.querySelector('[autofocus]') || focusable(dialog)[0] || dialog).focus({preventScroll: true});
  }

  function close(dialog) {
    if (dialog?.open) dialog.close();
  }

  return {open, close};
})();
