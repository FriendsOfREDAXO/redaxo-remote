import { t } from '../i18n.js';
import { unwrapList } from '../api-shape.js';

export default {
  id: 'modules',
  title: 'nav.modules',
  needsInstance: true,

  async mount(container, ctx) {
    const { ui, proxy, toast } = ctx;
    const s = { page: 1 };

    const newBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'button', onClick: () => openEditor(null) }, t('common.new'));
    container.append(ui.el('div', { class: 'rr-page-header' }, [ui.el('h1', {}, t('modules.title')), newBtn]));
    const body = ui.el('div', { class: 'rr-page-body' });
    container.append(body);

    async function reload() {
      body.innerHTML = '';
      body.append(ui.el('p', { class: 'rr-empty' }, t('common.loadingList')));
      let res;
      try {
        res = unwrapList(await proxy.get('modules', { per_page: 30, page: s.page }));
      } catch (err) {
        body.innerHTML = '';
        body.append(ui.el('p', { class: 'rr-empty' }, err.message));
        return;
      }
      body.innerHTML = '';
      ui.renderTable(body, {
        columns: [
          { key: 'id', label: 'ID' },
          { key: 'name', label: t('common.name') },
          { key: 'key', label: t('modules.key') },
          {
            key: 'actions',
            label: t('common.actions'),
            render: (row) => {
              const edit = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button' }, t('common.edit'));
              edit.addEventListener('click', () => openEditor(row));
              const del = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--danger', type: 'button' }, t('common.delete'));
              del.addEventListener('click', async () => {
                const ok = await ui.confirmModal(t('common.confirmDelete', { name: row.name }));
                if (!ok) return;
                try {
                  await proxy.del(`modules/${row.id}`);
                  toast.success(t('toast.deleted'));
                  reload();
                } catch (err) {
                  toast.error(t('toast.error', { message: err.message }));
                }
              });
              return ui.el('span', {}, [edit, ' ', del]);
            },
          },
        ],
        rows: res.data,
        pagination: res.meta.pages > 1 ? { page: res.meta.page || s.page, pages: res.meta.pages, onPage: (p) => { s.page = p; reload(); } } : null,
      });
    }

    async function openEditor(row) {
      let full = row;
      if (row) {
        try { full = await proxy.get(`modules/${row.id}`); } catch { /* keep row */ }
      }
      const form = ui.buildForm([
        { name: 'name', label: t('common.name'), required: true, value: full?.name },
        { name: 'key', label: t('modules.key'), required: true, value: full?.key },
        { name: 'input', label: t('modules.input'), type: 'textarea', rows: 10, value: full?.input },
        { name: 'output', label: t('modules.output'), type: 'textarea', rows: 10, value: full?.output },
      ]);
      const saveBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'submit' }, t('common.save'));
      const cancelBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.cancel'));
      form.el.append(ui.el('div', { class: 'rr-form__actions' }, [cancelBtn, saveBtn]));

      form.el.addEventListener('submit', async (e) => {
        e.preventDefault();
        const values = form.getValues();
        try {
          if (row) {
            await proxy.put(`modules/${row.id}`, values);
          } else {
            await proxy.post('modules', values);
          }
          ui.closeModal();
          toast.success(t('toast.saved'));
          reload();
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
        }
      });

      ui.openModal({ title: row ? row.name : t('common.new'), wide: true, body: form.el });
    }

    await reload();
  },
};
