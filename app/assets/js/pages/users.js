import { t } from '../i18n.js';
import { unwrapList } from '../api-shape.js';

export default {
  id: 'users',
  title: 'nav.users',
  needsInstance: true,

  async mount(container, ctx) {
    const { ui, proxy, toast } = ctx;
    const s = { tab: 'users', page: 1 };

    container.append(ui.el('div', { class: 'rr-page-header' }, [ui.el('h1', {}, t('users.title'))]));

    const tabs = ui.el('div', { class: 'rr-tabs' });
    const usersTab = ui.el('button', { class: 'rr-tab rr-tab--active', type: 'button' }, t('users.title'));
    const rolesTab = ui.el('button', { class: 'rr-tab', type: 'button' }, t('users.roles'));
    tabs.append(usersTab, rolesTab);

    const toolbar = ui.el('div', { class: 'rr-toolbar' });
    const body = ui.el('div', { class: 'rr-page-body' });
    container.append(tabs, toolbar, body);

    usersTab.addEventListener('click', () => { s.tab = 'users'; s.page = 1; render(); });
    rolesTab.addEventListener('click', () => { s.tab = 'roles'; s.page = 1; render(); });

    function setActiveTab() {
      usersTab.classList.toggle('rr-tab--active', s.tab === 'users');
      rolesTab.classList.toggle('rr-tab--active', s.tab === 'roles');
    }

    function render() {
      setActiveTab();
      toolbar.innerHTML = '';
      const newBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'button' }, s.tab === 'users' ? t('users.newUser') : t('users.newRole'));
      newBtn.addEventListener('click', () => (s.tab === 'users' ? openUserEditor(null) : openRoleEditor(null)));
      toolbar.append(newBtn);
      if (s.tab === 'users') loadUsers(); else loadRoles();
    }

    async function loadUsers() {
      body.innerHTML = '';
      body.append(ui.el('p', { class: 'rr-empty' }, t('common.loadingList')));
      let res;
      try {
        res = unwrapList(await proxy.get('users', { per_page: 30, page: s.page }));
      } catch (err) {
        body.innerHTML = '';
        body.append(ui.el('p', { class: 'rr-empty' }, err.message));
        return;
      }
      body.innerHTML = '';
      ui.renderTable(body, {
        columns: [
          { key: 'id', label: 'ID' },
          { key: 'login', label: t('users.login') },
          { key: 'name', label: t('common.name') },
          { key: 'admin', label: t('users.admin'), render: (r) => (Number(r.admin) ? t('common.yes') : t('common.no')) },
          { key: 'status', label: t('common.status'), render: (r) => (Number(r.status) ? t('common.active') : t('common.inactive')) },
          {
            key: 'actions',
            label: t('common.actions'),
            render: (row) => {
              const roles = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button' }, t('users.roles'));
              roles.addEventListener('click', () => openUserRoles(row));
              const edit = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button' }, t('common.edit'));
              edit.addEventListener('click', () => openUserEditor(row));
              const del = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--danger', type: 'button' }, t('common.delete'));
              del.addEventListener('click', async () => {
                const ok = await ui.confirmModal(t('common.confirmDelete', { name: row.login }));
                if (!ok) return;
                try {
                  await proxy.del(`users/${row.id}`);
                  toast.success(t('toast.deleted'));
                  render();
                } catch (err) {
                  toast.error(t('toast.error', { message: err.message }));
                }
              });
              return ui.el('span', {}, [roles, ' ', edit, ' ', del]);
            },
          },
        ],
        rows: res.data,
        pagination: res.meta.pages > 1 ? { page: res.meta.page || s.page, pages: res.meta.pages, onPage: (p) => { s.page = p; loadUsers(); } } : null,
      });
    }

    async function loadRoles() {
      body.innerHTML = '';
      body.append(ui.el('p', { class: 'rr-empty' }, t('common.loadingList')));
      let res;
      try {
        res = unwrapList(await proxy.get('users/roles', { per_page: 30, page: s.page }));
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
          { key: 'description', label: t('users.description') },
          {
            key: 'actions',
            label: t('common.actions'),
            render: (row) => {
              const dup = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button' }, t('users.duplicateRole'));
              dup.addEventListener('click', async () => {
                try {
                  await proxy.post(`users/roles/${row.id}/duplicate`, {});
                  toast.success(t('toast.saved'));
                  render();
                } catch (err) {
                  toast.error(t('toast.error', { message: err.message }));
                }
              });
              const edit = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button' }, t('common.edit'));
              edit.addEventListener('click', () => openRoleEditor(row));
              const del = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--danger', type: 'button' }, t('common.delete'));
              del.addEventListener('click', async () => {
                const ok = await ui.confirmModal(t('common.confirmDelete', { name: row.name }));
                if (!ok) return;
                try {
                  await proxy.del(`users/roles/${row.id}`);
                  toast.success(t('toast.deleted'));
                  render();
                } catch (err) {
                  toast.error(t('toast.error', { message: err.message }));
                }
              });
              return ui.el('span', {}, [dup, ' ', edit, ' ', del]);
            },
          },
        ],
        rows: res.data,
        pagination: res.meta.pages > 1 ? { page: res.meta.page || s.page, pages: res.meta.pages, onPage: (p) => { s.page = p; loadRoles(); } } : null,
      });
    }

    function openUserEditor(row) {
      const fields = [
        { name: 'name', label: t('common.name'), required: true, value: row?.name },
        { name: 'email', label: t('users.email'), value: row?.email },
        { name: 'admin', label: t('users.admin'), type: 'checkbox', value: row?.admin ?? 0 },
        { name: 'status', label: t('common.active'), type: 'checkbox', value: row ? row.status : 1 },
      ];
      if (!row) {
        fields.unshift({ name: 'login', label: t('users.login'), required: true });
        fields.push({ name: 'password', label: t('users.password'), type: 'password', required: true });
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
            await proxy.put(`users/${row.id}`, { name: values.name, status: values.status });
          } else {
            await proxy.post('users', values);
          }
          ui.closeModal();
          toast.success(t('toast.saved'));
          render();
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
        }
      });

      ui.openModal({ title: row ? row.login : t('users.newUser'), body: form.el });
    }

    function openRoleEditor(row) {
      const form = ui.buildForm([
        { name: 'name', label: t('common.name'), required: true, value: row?.name },
        { name: 'description', label: t('users.description'), value: row?.description },
        { name: 'perms', label: t('users.perms'), type: 'textarea', rows: 6, value: row?.perms ? JSON.stringify(row.perms) : '[]' },
      ]);
      const saveBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'submit' }, t('common.save'));
      const cancelBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.cancel'));
      form.el.append(ui.el('div', { class: 'rr-form__actions' }, [cancelBtn, saveBtn]));

      form.el.addEventListener('submit', async (e) => {
        e.preventDefault();
        const values = form.getValues();
        let perms = [];
        try {
          perms = values.perms ? JSON.parse(values.perms) : [];
        } catch {
          form.setErrors({ perms: 'Ungültiges JSON' });
          return;
        }
        try {
          if (row) {
            await proxy.put(`users/roles/${row.id}`, { name: values.name, description: values.description, perms });
          } else {
            await proxy.post('users/roles', { name: values.name, description: values.description, perms });
          }
          ui.closeModal();
          toast.success(t('toast.saved'));
          render();
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
        }
      });

      ui.openModal({ title: row ? row.name : t('users.newRole'), body: form.el });
    }

    async function openUserRoles(user) {
      let assigned = [];
      let allRoles = [];
      try {
        const [assignedRes, allRolesRes] = await Promise.all([
          proxy.get(`users/${user.id}/role`),
          proxy.get('users/roles', { per_page: 200 }),
        ]);
        assigned = unwrapList(assignedRes).data;
        allRoles = unwrapList(allRolesRes).data;
      } catch (err) {
        toast.error(err.message);
        return;
      }

      const assignedIds = new Set(assigned.map((r) => r.id));
      const list = ui.el('div', { class: 'rr-role-list' });
      for (const role of allRoles) {
        const checkbox = ui.el('input', { type: 'checkbox', checked: assignedIds.has(role.id) });
        checkbox.addEventListener('change', async () => {
          try {
            if (checkbox.checked) {
              await proxy.post(`users/${user.id}/role/${role.id}`, {});
            } else {
              await proxy.del(`users/${user.id}/role/${role.id}`);
            }
            toast.success(t('toast.saved'));
          } catch (err) {
            checkbox.checked = !checkbox.checked;
            toast.error(t('toast.error', { message: err.message }));
          }
        });
        list.append(ui.el('label', { class: 'rr-form__checkbox-label' }, [checkbox, ' ' + role.name]));
      }

      ui.openModal({ title: `${t('users.roles')} — ${user.login}`, body: list });
    }

    render();
  },
};
