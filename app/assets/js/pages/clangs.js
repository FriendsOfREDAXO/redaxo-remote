import { t } from '../i18n.js';
import { openMetainfoValuesEditor } from '../metainfo-shared.js';
import { unwrapList } from '../api-shape.js';

export default {
  id: 'clangs',
  title: 'nav.clangs',
  needsInstance: true,

  async mount(container, ctx) {
    const { ui, proxy, toast } = ctx;

    const newBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'button', onClick: () => openEditor(null) }, t('common.new'));
    container.append(ui.el('div', { class: 'rr-page-header' }, [ui.el('h1', {}, t('clangs.title')), newBtn]));
    const body = ui.el('div', { class: 'rr-page-body' });
    container.append(body);

    async function reload() {
      body.innerHTML = '';
      body.append(ui.el('p', { class: 'rr-empty' }, t('common.loadingList')));
      let res;
      try {
        res = unwrapList(await proxy.get('system/clangs', { per_page: 100 }));
      } catch (err) {
        body.innerHTML = '';
        body.append(ui.el('p', { class: 'rr-empty' }, err.message));
        return;
      }
      body.innerHTML = '';
      ui.renderTable(body, {
        columns: [
          { key: 'id', label: 'ID' },
          { key: 'code', label: t('clangs.code') },
          { key: 'name', label: t('common.name') },
          { key: 'priority', label: t('clangs.priority') },
          { key: 'status', label: t('common.status'), render: (r) => (Number(r.status) ? t('common.active') : t('common.inactive')) },
          {
            key: 'actions',
            label: t('common.actions'),
            render: (row) => {
              const meta = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button' }, t('clangs.metainfo'));
              meta.addEventListener('click', () => openMetainfoValuesEditor(ctx, {
                prefix: 'clang_',
                ownerPath: `system/clangs/${row.id}/metainfo`,
                title: `${t('clangs.metainfo')} — ${row.name}`,
              }));
              const edit = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button' }, t('common.edit'));
              edit.addEventListener('click', () => openEditor(row));
              const del = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--danger', type: 'button' }, t('common.delete'));
              del.addEventListener('click', async () => {
                const ok = await ui.confirmModal(t('common.confirmDelete', { name: row.name }));
                if (!ok) return;
                try {
                  await proxy.del(`system/clangs/${row.id}`);
                  toast.success(t('toast.deleted'));
                  reload();
                } catch (err) {
                  toast.error(t('toast.error', { message: err.message }));
                }
              });
              return ui.el('span', {}, [meta, ' ', edit, ' ', del]);
            },
          },
        ],
        rows: res.data,
      });
    }

    function openEditor(row) {
      const form = ui.buildForm([
        { name: 'code', label: t('clangs.code'), required: true, value: row?.code },
        { name: 'name', label: t('common.name'), required: true, value: row?.name },
        { name: 'priority', label: t('clangs.priority'), type: 'number', value: row?.priority ?? 0 },
        { name: 'status', label: t('common.active'), type: 'checkbox', value: row ? row.status : 1 },
      ]);
      const saveBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'submit' }, t('common.save'));
      const cancelBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.cancel'));
      form.el.append(ui.el('div', { class: 'rr-form__actions' }, [cancelBtn, saveBtn]));

      form.el.addEventListener('submit', async (e) => {
        e.preventDefault();
        const values = form.getValues();
        try {
          if (row) {
            await proxy.put(`system/clangs/${row.id}`, values);
          } else {
            await proxy.post('system/clangs', values);
          }
          ui.closeModal();
          toast.success(t('toast.saved'));
          reload();
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
        }
      });

      ui.openModal({ title: row ? row.name : t('common.new'), body: form.el });
    }

    await reload();
  },
};
