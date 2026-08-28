import { el } from './helpers.js';

/**
 * Declarative form builder used by every create/edit modal.
 *
 * @param {{
 *   name: string, label: string,
 *   type?: 'text'|'textarea'|'number'|'select'|'checkbox'|'password'|'color'|'file'|'hidden',
 *   required?: boolean, help?: string, value?: any,
 *   options?: {value:string, label:string}[], rows?: number, placeholder?: string, accept?: string,
 * }[]} fields
 */
export function buildForm(fields) {
  const formEl = el('form', { class: 'rr-form' });
  const inputs = {};

  for (const field of fields) {
    if (field.type === 'hidden') {
      const input = el('input', { type: 'hidden', name: field.name, value: field.value ?? '' });
      inputs[field.name] = input;
      formEl.append(input);
      continue;
    }

    const rowChildren = [];
    const labelText = field.label + (field.required ? ' *' : '');

    if (field.type === 'checkbox') {
      const input = el('input', { type: 'checkbox', name: field.name, checked: !!field.value });
      inputs[field.name] = input;
      rowChildren.push(el('label', { class: 'rr-form__checkbox-label' }, [input, ' ' + labelText]));
    } else {
      rowChildren.push(el('label', { for: `f_${field.name}`, class: 'rr-form__label' }, labelText));

      let input;
      if (field.type === 'textarea') {
        input = el('textarea', { id: `f_${field.name}`, name: field.name, rows: field.rows || 6, placeholder: field.placeholder || '' });
        input.value = field.value ?? '';
      } else if (field.type === 'select') {
        input = el('select', { id: `f_${field.name}`, name: field.name });
        for (const opt of field.options || []) {
          const optEl = el('option', { value: opt.value }, opt.label);
          if (String(opt.value) === String(field.value)) optEl.selected = true;
          input.append(optEl);
        }
      } else {
        input = el('input', {
          id: `f_${field.name}`,
          name: field.name,
          type: field.type || 'text',
          value: field.value ?? '',
          placeholder: field.placeholder || '',
          required: !!field.required,
          accept: field.accept || undefined,
        });
      }
      inputs[field.name] = input;
      rowChildren.push(input);
    }

    if (field.help) {
      rowChildren.push(el('div', { class: 'rr-form__help' }, field.help));
    }

    formEl.append(el('div', { class: 'rr-form__row' }, rowChildren));
  }

  function getValues() {
    const out = {};
    for (const [name, input] of Object.entries(inputs)) {
      if (input.type === 'checkbox') {
        out[name] = input.checked ? 1 : 0;
      } else if (input.type === 'number') {
        out[name] = input.value === '' ? null : Number(input.value);
      } else if (input.type === 'file') {
        out[name] = input.files && input.files[0] ? input.files[0] : null;
      } else {
        out[name] = input.value;
      }
    }
    return out;
  }

  function setErrors(messages) {
    formEl.querySelectorAll('.rr-form__error').forEach((e) => e.remove());
    for (const [name, message] of Object.entries(messages || {})) {
      const input = inputs[name];
      if (!input) continue;
      input.closest('.rr-form__row')?.append(el('div', { class: 'rr-form__error' }, message));
    }
  }

  return { el: formEl, inputs, getValues, setErrors };
}
