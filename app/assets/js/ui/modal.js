import { t } from '../i18n.js';
import { el } from './helpers.js';

let overlayEl = null;

function ensureOverlay() {
  if (overlayEl) return overlayEl;
  overlayEl = el('div', { class: 'rr-modal-overlay' });
  overlayEl.addEventListener('click', (e) => {
    if (e.target === overlayEl) closeModal();
  });
  document.body.append(overlayEl);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlayEl.classList.contains('rr-modal-overlay--open')) closeModal();
  });
  return overlayEl;
}

/**
 * Slides a panel ("Layer", matching REDAXO's own backend interaction
 * pattern) in from the right, rather than a centered dialog box.
 *
 * @param {{title: string, body: Node|string, actions?: Node[], wide?: boolean}} opts
 */
export function openModal({ title, body, actions = [], wide = false }) {
  const overlay = ensureOverlay();
  overlay.innerHTML = '';

  const card = el('div', { class: wide ? 'rr-modal rr-modal--wide' : 'rr-modal' });
  const header = el('div', { class: 'rr-modal__header' }, [
    el('h2', {}, title),
    el('button', { class: 'rr-modal__close', type: 'button', 'aria-label': t('common.close'), onClick: closeModal }, '×'),
  ]);
  const bodyEl = el('div', { class: 'rr-modal__body' }, body);
  card.append(header, bodyEl);

  if (actions.length) {
    card.append(el('div', { class: 'rr-modal__footer' }, actions));
  }

  overlay.append(card);

  // Force a style flush with display:flex still in its closed transform
  // before adding the open class, otherwise the browser collapses the
  // display:none -> flex + transform change into a single paint (no slide).
  overlay.classList.add('rr-modal-overlay--visible');
  // eslint-disable-next-line no-unused-expressions
  overlay.offsetHeight;
  requestAnimationFrame(() => overlay.classList.add('rr-modal-overlay--open'));

  return { overlay, card, close: closeModal };
}

export function closeModal() {
  if (!overlayEl || !overlayEl.classList.contains('rr-modal-overlay--open')) return;

  const card = overlayEl.querySelector('.rr-modal');
  overlayEl.classList.remove('rr-modal-overlay--open');

  const finish = () => {
    overlayEl.classList.remove('rr-modal-overlay--visible');
    overlayEl.innerHTML = '';
  };

  if (card) {
    const onEnd = (e) => {
      if (e.target !== card || e.propertyName !== 'transform') return;
      card.removeEventListener('transitionend', onEnd);
      finish();
    };
    card.addEventListener('transitionend', onEnd);
    // Safety net in case the transitionend event doesn't fire (e.g. display change mid-flight).
    setTimeout(finish, 300);
  } else {
    finish();
  }
}

export function confirmModal(message) {
  return new Promise((resolve) => {
    const yes = el('button', { class: 'rr-btn rr-btn--danger', type: 'button' }, t('common.delete'));
    const no = el('button', { class: 'rr-btn', type: 'button' }, t('common.cancel'));
    yes.addEventListener('click', () => {
      closeModal();
      resolve(true);
    });
    no.addEventListener('click', () => {
      closeModal();
      resolve(false);
    });
    openModal({
      title: t('common.confirmDeleteGeneric'),
      body: el('p', {}, message),
      actions: [no, yes],
    });
  });
}
