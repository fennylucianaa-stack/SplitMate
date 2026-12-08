// In-page dialogs (alert/confirm/prompt are blocked in many embedded and hosted contexts).
function show({ title, input, ok = 'OK', cancel }) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div'); wrap.className = 'dlg';
    const box = document.createElement('div'); box.className = 'dlg-box'; box.setAttribute('role', 'dialog');
    const p = document.createElement('p'); p.textContent = title; box.appendChild(p);
    let field;
    if (input !== undefined) { field = document.createElement('input'); field.value = input; box.appendChild(field); }
    const row = document.createElement('div'); row.className = 'dlg-row';
    const done = (v) => { wrap.remove(); resolve(v); };
    if (cancel) { const c = document.createElement('button'); c.textContent = cancel; c.onclick = () => done(field ? null : false); row.appendChild(c); }
    const b = document.createElement('button'); b.className = 'dlg-ok'; b.textContent = ok;
    b.onclick = () => done(field ? field.value : true); row.appendChild(b);
    box.appendChild(row); wrap.appendChild(box); document.body.appendChild(wrap);
    if (field) field.onkeydown = (e) => { if (e.key === 'Enter') b.click(); };
    (field || b).focus();
  });
}
export const notify = (t) => show({ title: t });
export const askConfirm = (t, ok = 'Delete') => show({ title: t, ok, cancel: 'Cancel' });
export const askText = (t, v = '') => show({ title: t, input: v, ok: 'Save', cancel: 'Cancel' });
