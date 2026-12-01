/**
 * Determina si el destino de un evento de teclado (o el elemento actualmente enfocado)
 * corresponde a un campo editable donde el usuario escribe texto.
 */
export function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  const candidates = [target, typeof document !== 'undefined' ? document.activeElement : null];

  for (const candidate of candidates) {
    if (!(candidate instanceof HTMLElement)) continue;

    const tag = candidate.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return true;
    }

    if (candidate.isContentEditable || candidate.closest('[contenteditable="true"]')) {
      return true;
    }
  }

  return false;
}
