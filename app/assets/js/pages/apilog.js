import { t } from '../i18n.js';
import { getApiLog, clearApiLog, onApiLog } from '../api-client.js';

let unsubscribe = null;

export default {
  id: 'apilog',
  title: 'nav.apilog',
  needsInstance: false,

  async mount(container, ctx) {
    const { ui } = ctx;

    const clearBtn = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button', onClick: () => { clearApiLog(); renderRows(); } }, t('apilog.clear'));
    container.append(ui.el('div', { class: 'rr-page-header' }, [ui.el('h1', {}, t('apilog.title')), clearBtn]));
    const body = ui.el('div', { class: 'rr-page-body' });
    container.append(body);

    function renderRows() {
      const log = getApiLog();
      ui.renderTable(body, {
        columns: [
          { key: 'time', label: t('apilog.time'), render: (r) => new Date(r.time).toLocaleTimeString() },
          { key: 'method', label: t('apilog.method') },
          { key: 'url', label: t('apilog.path'), render: (r) => decodeURIComponent(r.url.replace(/^.*[?&]path=([^&]*).*$/, '$1') || r.url) },
          { key: 'status', label: t('apilog.status'), render: (r) => (r.status === 0 ? ui.icon('alert-circle', { className: 'rr-icon--danger' }) : r.status) },
          { key: 'elapsed', label: t('apilog.elapsed'), render: (r) => `${r.elapsed} ms` },
        ],
        rows: log,
        emptyText: t('apilog.empty'),
      });
    }

    renderRows();
    unsubscribe = onApiLog(renderRows);
  },

  async unmount() {
    if (unsubscribe) unsubscribe();
    unsubscribe = null;
  },
};
