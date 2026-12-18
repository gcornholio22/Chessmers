// Small DOM helpers shared by all screens.

/** Hyperscript: h('div', {class:'x', onclick: fn}, 'text', childNode, [more]) */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  const add = (c) => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function toast(msg, kind = '') {
  let box = document.getElementById('toasts');
  if (!box) { box = h('div', { id: 'toasts', 'aria-live': 'polite' }); document.body.appendChild(box); }
  const t = h('div', { class: `toast ${kind}` }, msg);
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
}

/** Opens a modal dialog. Returns {el, close}. */
export function openModal(content, { onClose, wide = false, label = '' } = {}) {
  const back = h('div', { class: 'modal-back' });
  const box = h('div', { class: `modal ${wide ? 'wide' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, content);
  back.appendChild(box);
  document.body.appendChild(back);
  const prevFocus = document.activeElement;
  let closed = false;
  const close = (val) => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    back.remove();
    prevFocus?.focus?.();
    onClose?.(val);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  back.addEventListener('pointerdown', (e) => { if (e.target === back) close(); });
  setTimeout(() => box.querySelector('button, input')?.focus?.(), 30);
  return { el: box, close };
}

export function confirmDialog({ title, message, ok = 'Yes', cancel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    let m;
    const done = (v) => { resolve(v); m.close(v); };
    m = openModal(h('div', { class: 'confirm' },
      h('h2', {}, title),
      h('p', {}, message),
      h('div', { class: 'row end' },
        h('button', { class: 'btn ghost', onclick: () => done(false) }, cancel),
        h('button', { class: `btn ${danger ? 'danger' : 'primary'}`, onclick: () => done(true) }, ok))),
    { onClose: (v) => resolve(!!v), label: title });
  });
}

export function segmented(options, value, onChange) {
  const wrap = h('div', { class: 'seg', role: 'radiogroup' });
  const render = (val) => {
    wrap.innerHTML = '';
    for (const [v, label] of options) {
      wrap.appendChild(h('button', {
        class: `seg-btn ${v === val ? 'on' : ''}`, role: 'radio', 'aria-checked': v === val ? 'true' : 'false',
        onclick: () => { render(v); onChange(v); },
      }, label));
    }
  };
  render(value);
  return wrap;
}

export function toggle(value, onChange, label) {
  const b = h('button', { class: `switch ${value ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!value), 'aria-label': label || 'toggle' }, h('span', { class: 'knob' }));
  b.addEventListener('click', () => {
    const v = !b.classList.contains('on');
    b.classList.toggle('on', v);
    b.setAttribute('aria-checked', String(v));
    onChange(v);
  });
  return b;
}
