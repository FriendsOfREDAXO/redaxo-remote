let container = null;

function ensureContainer() {
  if (container) return container;
  container = document.createElement('div');
  container.className = 'rr-toasts';
  document.body.append(container);
  return container;
}

function show(kind, message) {
  const box = ensureContainer();
  const node = document.createElement('div');
  node.className = `rr-toast rr-toast--${kind}`;
  node.textContent = message;
  box.append(node);
  requestAnimationFrame(() => node.classList.add('rr-toast--visible'));
  setTimeout(() => {
    node.classList.remove('rr-toast--visible');
    setTimeout(() => node.remove(), 250);
  }, 4000);
}

export const toast = {
  success: (msg) => show('success', msg),
  error: (msg) => show('error', msg),
  info: (msg) => show('info', msg),
};
