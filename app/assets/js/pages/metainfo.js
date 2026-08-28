import { t } from '../i18n.js';
import { clearMetainfoFieldsCache } from '../metainfo-shared.js';
import { unwrapList } from '../api-shape.js';

export default {
  id: 'metainfo',
  title: 'nav.metainfo',
  needsInstance: true,

  async mount(container, ctx) {
    const { ui, proxy, toast } = ctx;
    const s = { page: 1, types: [] };

    try {
      const typesRes = await proxy.get('metainfo/types');
      s.types = Array.isArray(typesRes) ? typesRes : (typesRes.data || []);
    } catch { /* type select falls back to a plain number input */ }

    const newBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'button', onClick: () => openEditor(null) }, t('metainfo.newField'));
    container.append(ui.el('div', { class: 'rr-page-header' }, [ui.el('h1', {}, t('metainfo.title')), newBtn]));
    const body = ui.el('div', { class: 'rr-page-body' });
    container.append(body);

    function typeLabel(typeId) {
      const found = s.types.find((ty) => String(ty.id ?? ty.type_id) === String(typeId));
      return found ? (found.name || found.label || typeId) : typeId;
    }

    async function reload() {
      body.innerHTML = '';
      body.append(ui.el('p', { class: 'rr-empty' }, t('common.loadingList')));
      let res;
      try {
        res = unwrapList(await proxy.get('metainfo/fields', { per_page: 50, page: s.page }));
      } catch (err) {
        body.innerHTML = '';
        body.append(ui.el('p', { class: 'rr-empty' }, err.message));
        return;
      }
      body.innerHTML = '';
      ui.renderTable(body, {
        columns: [
          { key: 'id', label: 'ID' },
          { key: 'name', label: t('metainfo.fieldName') },
          { key: 'title', label: t('metainfo.fieldTitle') },
          { key: 'type_id', label: t('metainfo.type'), render: (r) => typeLabel(r.type_id) },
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
                  await proxy.del(`metainfo/fields/${row.id}`);
                  clearMetainfoFieldsCache();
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

    function openEditor(row) {
      const typeOptions = s.types.length
        ? s.types.map((ty) => ({ value: String(ty.id ?? ty.type_id), label: ty.name || ty.label }))
        : [{ value: '1', label: '1' }];

      const fields = [
        { name: 'name', label: t('metainfo.fieldName'), required: !row, value: row?.name, help: t('metainfo.nameHelp'), placeholder: 'art_subtitle' },
        { name: 'title', label: t('metainfo.fieldTitle'), required: true, value: row?.title },
        { name: 'priority', label: t('structure.priority'), type: 'number', value: row?.priority ?? 0 },
        { name: 'attributes', label: 'Attributes', value: row?.attributes },
        { name: 'default', label: 'Default', value: row?.default },
        { name: 'params', label: 'Params', value: row?.params },
        { name: 'validate', label: 'Validate', value: row?.validate },
        { name: 'restrictions', label: 'Restrictions', value: row?.restrictions },
        { name: 'callback', label: 'Callback', value: row?.callback },
      ];
      if (!row) {
        fields.splice(1, 0, { name: 'type_id', label: t('metainfo.type'), type: 'select', options: typeOptions, value: typeOptions[0]?.value });
      }

      const form = ui.buildForm(fields);
      const saveBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'submit' }, t('common.save'));
      const cancelBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.cancel'));
      form.el.append(ui.el('div', { class: 'rr-form__actions' }, [cancelBtn, saveBtn]));

      form.el.addEventListener('submit', async (e) => {
        e.preventDefault();
        const values = form.getValues();
        try {
          if (row) {
            const { name, type_id, ...editable } = values;
            await proxy.put(`metainfo/fields/${row.id}`, editable);
          } else {
            await proxy.post('metainfo/fields', { ...values, type_id: Number(values.type_id) });
          }
          clearMetainfoFieldsCache();
          ui.closeModal();
          toast.success(t('toast.saved'));
          reload();
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
        }
      });

      ui.openModal({ title: row ? row.name : t('metainfo.newField'), wide: true, body: form.el });
    }

    await reload();
  },
};
