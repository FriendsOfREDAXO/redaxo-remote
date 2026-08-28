import { t } from '../i18n.js';

function instanceFields(instance) {
  return [
    { name: 'name', label: t('instances.name'), required: true, value: instance?.name },
    { name: 'base_url', label: t('instances.baseUrl'), required: true, value: instance?.base_url, placeholder: 'https://cms.example.com', help: t('instances.baseUrlHelp') },
    { name: 'token', label: t('instances.token'), type: 'password', required: !instance, help: instance ? t('instances.tokenKeep') : t('instances.tokenHelp') },
    { name: 'notes', label: t('instances.notes'), type: 'textarea', rows: 2, value: instance?.notes },
    { name: 'color', label: t('instances.color'), type: 'color', value: instance?.color || '#4b9ad9' },
  ];
}

async function openEditor(ctx, container, instance) {
  const { ui, appApi, toast } = ctx;
  const form = ui.buildForm(instanceFields(instance));

  const saveBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'submit' }, t('common.save'));
  const cancelBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.cancel'));
  form.el.append(ui.el('div', { class: 'rr-form__actions' }, [cancelBtn, saveBtn]));

  form.el.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = form.getValues();
    try {
      if (instance) {
        await appApi.updateInstance(instance.id, values);
      } else {
        await appApi.createInstance(values);
      }
      ui.closeModal();
      toast.success(t('toast.saved'));
      await reload(ctx, container);
    } catch (err) {
      form.setErrors({ name: err.message });
      toast.error(t('toast.error', { message: err.message }));
    }
  });

  ui.openModal({
    title: instance ? instance.name : t('instances.new'),
    body: form.el,
  });
}

async function reload(ctx, container) {
  const { appApi, state } = ctx;
  const { instances, active_id } = await appApi.listInstances();
  state.set('instances', instances);
  state.set('activeInstanceId', active_id);
  renderList(ctx, container, instances, active_id);
}

function renderList(ctx, container, instances, activeId) {
  const { ui, appApi, toast, navigate } = ctx;
  const listEl = container.querySelector('.rr-instance-list');
  listEl.innerHTML = '';

  if (!instances.length) {
    listEl.append(ui.el('p', { class: 'rr-empty' }, t('instances.none')));
    return;
  }

  for (const inst of instances) {
    const isActive = inst.id === activeId;

    const activateBtn = ui.el('button', {
      class: isActive ? 'rr-btn rr-btn--sm rr-btn--active' : 'rr-btn rr-btn--sm',
      type: 'button',
      disabled: isActive,
      onClick: async () => {
        await appApi.activateInstance(inst.id);
        await reload(ctx, container);
      },
    }, isActive ? [ui.icon('check', { size: 14 }), ` ${t('instances.active')}`] : t('instances.activate'));

    const testBtn = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button' }, t('instances.test'));
    testBtn.addEventListener('click', async () => {
      testBtn.disabled = true;
      testBtn.textContent = t('instances.testing');
      try {
        const result = await appApi.testInstance(inst.id);
        const count = result?.meta?.endpoint_count ?? (Array.isArray(result?.endpoints) ? result.endpoints.length : 0);
        toast.success(t('instances.testOk', { count }));
      } catch (err) {
        toast.error(t('instances.testFail', { message: err.message }));
      } finally {
        testBtn.disabled = false;
        testBtn.textContent = t('instances.test');
      }
    });

    const editBtn = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button', onClick: () => openEditor(ctx, container, inst) }, t('common.edit'));

    const deleteBtn = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--danger', type: 'button' }, t('common.delete'));
    deleteBtn.addEventListener('click', async () => {
      const ok = await ui.confirmModal(t('common.confirmDelete', { name: inst.name }));
      if (!ok) return;
      try {
        await appApi.deleteInstance(inst.id);
        toast.success(t('toast.deleted'));
        await reload(ctx, container);
      } catch (err) {
        toast.error(t('toast.error', { message: err.message }));
      }
    });

    const card = ui.el('div', { class: 'rr-instance-card', style: `--rr-instance-color: ${inst.color || '#4b9ad9'}` }, [
      ui.el('div', { class: 'rr-instance-card__main' }, [
        ui.el('div', { class: 'rr-instance-card__name' }, inst.name),
        ui.el('div', { class: 'rr-instance-card__url' }, inst.base_url),
        ui.el('div', { class: 'rr-instance-card__token' }, `${t('instances.tokenPreview')}: ${inst.token_preview}`),
        inst.notes ? ui.el('div', { class: 'rr-instance-card__notes' }, inst.notes) : null,
      ]),
      ui.el('div', { class: 'rr-instance-card__actions' }, [activateBtn, testBtn, editBtn, deleteBtn]),
    ]);

    listEl.append(card);
  }
}

export default {
  id: 'instances',
  title: 'nav.instances',
  needsInstance: false,

  async mount(container, ctx) {
    const { ui, state } = ctx;

    const newBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'button', onClick: () => openEditor(ctx, container, null) }, t('instances.new'));

    container.append(
      ui.el('div', { class: 'rr-page-header' }, [
        ui.el('div', {}, [
          ui.el('h1', {}, t('instances.title')),
          ui.el('p', { class: 'rr-page-intro' }, t('instances.intro')),
        ]),
        newBtn,
      ]),
      ui.el('div', { class: 'rr-instance-list' }, ui.el('p', { class: 'rr-empty' }, t('common.loadingList'))),
    );

    renderList(ctx, container, state.get('instances') || [], state.get('activeInstanceId'));
    await reload(ctx, container);
  },
};
