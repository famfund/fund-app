'use strict';
/* المحاسبة، الاستثمارات، الملاحظات، التقارير، المراجعة، التدقيق، الأمان، الإعدادات */

/* ===== السجل المالي ===== */
const LED = { from: '', to: '' }; let LED_CASH = 0;
PAGES.ledger = {
  title: 'السجل المالي', roles: ['admin'],
  async render() {
    const [r, d] = await Promise.all([api('GET', '/api/ledger' + qs(LED)), api('GET', '/api/dashboard')]), st = d.stats, ch = r.chain; LED_CASH = r.cash;
    const chain = ch.ledger.ok && ch.audit.ok ? badge('ok', 'سلسلة الدفتر والتدقيق سليمة ✓') : badge('no', 'تحذير: كُشف عبث في السجل!');
    return html`<div class="grid g4" style="margin-bottom:16px">${stat('wallet', 'النقد حسب السجل', money(r.cash), r.opening_cash_set ? 'شامل الرصيد الافتتاحي' : 'بدون رصيد افتتاحي', 'navy')}${stat('up', 'إيرادات تشغيلية', money(st.income), 'أرباح استثمار ودخل آخر', 'ok')}${stat('down', 'مصروفات تشغيلية', money(st.expense), '', 'no')}${stat('scale', 'صافي التشغيل', money(st.income - st.expense), '', 'gold')}</div>
    <div class="callout">${ico('book')}<div><b>مبدأ السجل:</b> كل حركة مسجّلة بمنفّذها وتاريخها ومعرّف فريد يمنع تكرارها، ولا تُعدَّل أو تُحذف. التصحيح يتم بقيد عكسي موثّق. <b>التمييز:</b> «إيراد» و«مصروف» يؤثران على المركز المالي، أما «تحويل» (ادخار، أقساط، صرف قروض، استثمار الأصل) فيحرّك النقد دون أن يكون ربحاً أو خسارة. ${chain}</div></div>
    <div class="card"><div class="card-h"><h3>الحركات</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary sm" data-act="addLedger">${ico('plus')} إيراد / مصروف</button></div></div>
    <form class="tbl-bar" id="ledFilter"><label class="hint">من</label><input type="date" id="lf" value="${LED.from}" style="width:auto;min-height:40px"><label class="hint">إلى</label><input type="date" id="lt" value="${LED.to}" style="width:auto;min-height:40px"><button class="btn sm" type="submit">تطبيق</button></form>
    ${table('ledger', { rows: r.rows, pageSize: 30, sort: 'id', dir: -1, exportName: 'السجل المالي', placeholder: 'بحث في البيان أو العضو',
      filters: [{ k: 'category', label: 'التصنيف', opts: Object.entries(CATL) }, { k: 'kind', label: 'النوع', opts: Object.entries(KINDS) }],
      rowCls: r => r.kind === 'reversal' || r.reversed_by ? 'mut' : '',
      cols: [{ k: 'id', t: '#' }, { k: 'date', t: 'التاريخ', r: r => ddate(r.date) }, { k: 'kind', t: 'النوع', r: r => KINDS[r.kind] || r.kind }, { k: 'category', t: 'التصنيف', r: r => html`<span class="badge ${r.category === 'income' ? 'b-ok' : r.category === 'expense' ? 'b-no' : r.category === 'opening' ? 'b-muted' : 'b-info'}">${CATL[r.category]}</span>` },
        { k: 'description', t: 'البيان', r: r => html`${r.description}${r.reversed_by ? html` <span class="badge b-muted">معكوس بقيد #${r.reversed_by}</span>` : ''}`, cls: 'wrapc' }, { k: 'member_name', t: 'العضو', r: r => r.member_id ? html`<a class="clicky" href="#/member/${r.member_id}">${r.member_name}</a>` : '' },
        { k: 'cash_delta', t: 'حركة النقد', num: true, r: r => r.cash_delta ? html`<span class="${r.cash_delta > 0 ? 'pos' : 'neg'}">${r.cash_delta > 0 ? '+' : ''}${fmt(r.cash_delta)}</span>` : '—' }, { k: 'created_by', t: 'المنفّذ' },
        { k: 'x', t: '', sort: false, r: r => ['income_other', 'expense_other', 'adjustment'].includes(r.kind) && !r.reversed_by ? html`<button class="btn sm ghost" data-act="revTx" data-id="${r.id}">عكس</button>` : '' }] })}</div>`;
  },
  after() { $('#ledFilter').addEventListener('submit', e => { e.preventDefault(); LED.from = $('#lf').value; LED.to = $('#lt').value; rerender(); }); }
};
ACT.addLedger = async () => {
  const v = await askForm('تسجيل إيراد / مصروف', [{ n: 'type', label: 'النوع', type: 'select', opts: [['expense', 'مصروف'], ['income', 'إيراد']], req: true }, { n: 'amount', label: 'المبلغ (ريال)', type: 'number', min: 0.01, step: '0.01', req: true }, { n: 'label', label: 'التصنيف (مثال: إداري، تبرع)' }, { n: 'date', label: 'التاريخ', type: 'date', value: todayStr(), req: true }, { n: 'description', label: 'البيان', type: 'textarea', req: true, full: true }], 'تسجيل', 'النقد المتوفر الآن: ' + money(Math.max(0, LED_CASH)) + ' ريال — لا يمكن تسجيل مصروف أكبر منه.');
  if (!v) return; await api('POST', '/api/ledger', { ...v, amount: +v.amount }); toast('سُجّلت الحركة'); rerender();
};
ACT.revTx = async el => { const v = await askForm('عكس قيد #' + el.dataset.id, [{ n: 'reason', label: 'سبب العكس', type: 'textarea', req: true }], 'عكس', 'يُنشأ قيد عكسي مرتبط، ويبقى القيد الأصلي ظاهراً.'); if (!v) return; await api('POST', '/api/ledger/' + el.dataset.id + '/reverse', v); toast('تم العكس'); rerender(); };

/* ===== الاستثمارات ===== */
let INV_AVAIL = 0;
PAGES.invest = {
  title: 'المشاريع والاستثمارات', roles: ['admin'],
  async render() {
    const { rows, available, cash_known } = await api('GET', '/api/investments'); INV_AVAIL = available; const act = rows.filter(r => r.status === 'active'), end = rows.filter(r => r.status === 'ended'), profit = end.reduce((a, r) => a + r.end_amount - r.amount, 0);
    return html`<div class="grid g4" style="margin-bottom:16px">${stat('wallet', 'المتاح للاستثمار', money(available), cash_known ? 'من النقد حسب السجل' : 'الرصيد الافتتاحي غير مُدخل', available > 0 ? 'ok' : 'no')}${stat('trend', 'مشاريع نشطة', act.length, money(act.reduce((a, r) => a + r.amount, 0)) + ' ريال مستثمر', 'gold')}${stat(profit >= 0 ? 'up' : 'down', 'صافي أرباح المنتهية', money(profit), end.length + ' مشروع', profit >= 0 ? 'ok' : 'no')}${stat('coins', 'إجمالي المستثمر تاريخياً', money(rows.filter(r => r.status !== 'void').reduce((a, r) => a + r.amount, 0)))}</div>
    <div class="card"><div class="card-h"><h3>المشاريع</h3><button class="btn primary sm" data-act="addInv">${ico('plus')} مشروع جديد</button></div>${table('inv', { rows, search: false, pageSize: 20, exportName: 'الاستثمارات', empty: 'لا توجد مشاريع بعد',
      cols: [{ k: 'name', t: 'المشروع' }, { k: 'amount', t: 'المبلغ', num: true }, { k: 'start_date', t: 'البدء', r: r => ddate(r.start_date) }, { k: 'status', t: 'الحالة', r: r => badge(r.status) }, { k: 'end_amount', t: 'المبلغ النهائي', num: true, r: r => r.end_amount != null ? fmt(r.end_amount) : '—' },
        { k: 'pl', t: 'ربح/خسارة', num: true, s: r => r.status === 'ended' ? r.end_amount - r.amount : 0, r: r => r.status === 'ended' ? html`<span class="${r.end_amount >= r.amount ? 'pos' : 'neg'}">${fmt(r.end_amount - r.amount)} (${Math.round((r.end_amount - r.amount) / r.amount * 100)}%)</span>` : '—' },
        { k: 'x', t: '', sort: false, r: r => r.status === 'active' ? html`<button class="btn sm primary" data-act="endInv" data-id="${r.id}">إنهاء</button> <button class="btn sm ghost" data-act="voidInv" data-id="${r.id}">إلغاء</button>` : '' }] })}
    <p class="hint" style="margin-top:10px">عند إضافة مشروع يُخصم أصله من النقد (تحويل لا مصروف). عند إنهائه يعود الأصل للنقد، ويُسجَّل الفرق إيراداً (ربح) أو مصروفاً (خسارة).</p></div>`;
  }
};
ACT.addInv = async () => { const v = await askForm('مشروع استثماري جديد', [{ n: 'name', label: 'اسم المشروع', req: true, full: true }, { n: 'amount', label: 'المبلغ', type: 'number', min: 1, req: true }, { n: 'date', label: 'تاريخ البدء', type: 'date', value: todayStr() }, { n: 'note', label: 'ملاحظات', type: 'textarea', full: true }], 'إضافة', 'المتاح للاستثمار الآن: ' + money(INV_AVAIL) + ' ريال — لا يمكن إنشاء مشروع بمبلغ أكبر منه.'); if (!v) return; await api('POST', '/api/investments', { ...v, amount: +v.amount }); toast('أُضيف المشروع'); rerender(); };
ACT.endInv = async el => { const v = await askForm('إنهاء المشروع', [{ n: 'end_amount', label: 'المبلغ النهائي المسترد', type: 'number', min: 0, step: '0.01', req: true }, { n: 'date', label: 'التاريخ', type: 'date', value: todayStr() }], 'إنهاء وتسجيل'); if (!v) return; const r = await api('POST', '/api/investments/' + el.dataset.id + '/end', { end_amount: +v.end_amount, date: v.date }); toast((r.profit >= 0 ? 'ربح ' : 'خسارة ') + money(Math.abs(r.profit))); rerender(); };
ACT.voidInv = async el => { const v = await askForm('إلغاء مشروع', [{ n: 'reason', label: 'السبب', type: 'textarea', req: true }], 'إلغاء وعكس القيد'); if (!v) return; await api('POST', '/api/investments/' + el.dataset.id + '/void', v); toast('أُلغي المشروع'); rerender(); };

/* ===== الملاحظات والمتابعات ===== */
const NF = { status: 'open', category: '', importance: '', q: '' };
const ET = { member: 'عضو', loan: 'قرض', request: 'طلب قرض', payment: 'سداد / قسط', withdrawal: 'طلب انسحاب', group: 'مجموعة', finance: 'عملية مالية' };
const VIS = { admin: 'مجلس الأمناء فقط', group: 'مجلس الأمناء والمشرف', member: 'ويراها العضو' };
function noteCard(n) {
  const canClose = !isMember(), canEdit = isAdmin() || (S.user && n.author_id === S.user.id);
  const link = n.member_id && !isMember() ? html`<a class="clicky" href="#/member/${n.member_id}">${n.member_name || n.member_id}</a>` : '';
  return html`<article class="note cat-${n.category} ${n.status}"><div class="note-h"><span class="badge b-info">${CATS[n.category]}</span><span class="${n.importance !== 'normal' ? 'imp-' + n.importance : ''}">${n.importance !== 'normal' ? '● ' + IMPS[n.importance] : ''}</span><span>${ET[n.entity_type] || n.entity_type}${n.entity_id && n.entity_type !== 'member' && n.entity_type !== 'finance' ? ' #' + n.entity_id : ''}</span>${link}<span>· ${n.author_name} · ${dtime(n.created_at)}${n.edited_at ? ' (معدّلة)' : ''}</span><span class="badge b-muted">${VIS[n.visibility]}</span>${n.status === 'closed' ? badge('closed', 'أُغلقت') : badge('open', 'مفتوحة')}</div>
    <div class="note-b">${n.body}</div>${n.attachment ? html`<p style="margin-top:8px"><a class="btn sm ghost" target="_blank" href="/api/attachments/${n.attachment.id}">${ico('clip')} ${n.attachment.filename}</a></p>` : ''}
    ${n.close_note ? html`<div class="hint" style="margin-top:6px">المعالجة (${n.closed_by}): ${n.close_note}</div>` : ''}
    ${(n.replies || []).map(r => html`<div class="reply"><div class="hint">${r.author_name} · ${dtime(r.created_at)}</div>${r.body}${r.attachment ? html` <a class="clicky" target="_blank" href="/api/attachments/${r.attachment.id}">${ico('clip')} ${r.attachment.filename}</a>` : ''}</div>`)}
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">${n.status === 'open' ? html`<button class="btn sm" data-act="replyNote" data-id="${n.id}">رد</button>` : ''}${canClose ? (n.status === 'open' ? html`<button class="btn sm ghost" data-act="closeNote" data-id="${n.id}">إغلاق بعد المعالجة</button>` : html`<button class="btn sm ghost" data-act="reopenNote" data-id="${n.id}">إعادة فتح</button>`) : ''}${canEdit ? html`<button class="btn sm ghost" data-act="editNote" data-id="${n.id}">تعديل</button>` : ''}</div></article>`;
}
function notesBlock(notes, canAdd, memberId) {
  return html`<div class="card"><div class="card-h"><h3>الملاحظات والمتابعات</h3>${canAdd ? html`<button class="btn primary sm" data-act="addNote" data-et="member" data-eid="${memberId}">${ico('plus')} ملاحظة</button>` : ''}</div>${notes.length ? notes.map(noteCard) : html`<div class="empty">لا توجد ملاحظات</div>`}<p class="hint">الملاحظات لا تُحذف تلقائياً — تُغلق بعد المعالجة وتبقى محفوظة للرجوع.</p></div>`;
}
let NOTES_CACHE = [];
const findNote = id => (PF && PF.nt.find(n => n.id == id)) || NOTES_CACHE.find(n => n.id == id);
PAGES.notes = {
  title: 'الملاحظات والمتابعات', roles: ['admin', 'supervisor', 'member'],
  async render() {
    const { notes } = await api('GET', '/api/notes'); NOTES_CACHE = notes;
    const q = NF.q.trim().toLowerCase(), list = notes.filter(n => (!NF.status || n.status === NF.status) && (!NF.category || n.category === NF.category) && (!NF.importance || n.importance === NF.importance) && (!q || (n.body + ' ' + (n.member_name || '') + ' ' + n.author_name).toLowerCase().includes(q)));
    const cnt = (k, v) => notes.filter(n => n[k] === v).length;
    const sel = (k, opts, lab) => html`<select data-nf="${k}" aria-label="${lab}"><option value="">${lab}: الكل</option>${Object.entries(opts).map(([v, l]) => html`<option value="${v}" ${NF[k] === v ? 'selected' : ''}>${l}</option>`)}</select>`;
    return html`<div class="grid g4" style="margin-bottom:16px">${stat('msg', 'مفتوحة', cnt('status', 'open'), '', 'gold')}${stat('alert', 'عاجلة مفتوحة', notes.filter(n => n.status === 'open' && n.importance === 'urgent').length, '', 'no')}${stat('check', 'مغلقة', cnt('status', 'closed'), '', 'ok')}${stat('clock', 'متابعات', notes.filter(n => n.category === 'followup' && n.status === 'open').length)}</div>
    <div class="tbl-bar"><div class="search">${ico('search')}<input data-nf="q" value="${NF.q}" placeholder="بحث في الملاحظات"></div>${sel('status', { open: 'مفتوحة', closed: 'مغلقة' }, 'الحالة')}${sel('category', CATS, 'التصنيف')}${sel('importance', IMPS, 'الأهمية')}<span class="tbl-count">${list.length} ملاحظة</span>
      ${isMember() ? '' : html`<button class="btn primary sm" data-act="addNote">${ico('plus')} ملاحظة جديدة</button>`}</div>
    ${list.length ? list.map(noteCard) : html`<div class="card empty">لا توجد ملاحظات مطابقة</div>`}`;
  }
};
document.addEventListener('change', e => { const s = e.target.closest('select[data-nf]'); if (s) { NF[s.dataset.nf] = s.value; rerender(); } });
document.addEventListener('input', e => { const s = e.target.closest('input[data-nf]'); if (s) { NF.q = s.value; clearTimeout(NF.t); NF.t = setTimeout(async () => { const p = $('#page'); const pos = s.selectionStart; await render(); const i = $('input[data-nf]'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }, 350); } });
ACT.addNote = async el => {
  let et = el && el.dataset.et, eid = el && el.dataset.eid, mems = [];
  const fields = [];
  if (!et) { mems = await memberOpts(false); fields.push({ n: 'et', label: 'مرتبطة بـ', type: 'select', opts: Object.entries(ET).filter(([k]) => isAdmin() || k !== 'finance'), value: 'member', req: true }, { n: 'eid', label: 'المعرّف (رقم العضوية للعضو، رقم القرض/الطلب/القسط/الانسحاب، رمز المجموعة مثل 01)', type: 'list', opts: mems, req: true, full: true, placeholder: 'اكتب رقم العضوية أو اسمه' }); }
  fields.push({ n: 'body', label: 'نص الملاحظة', type: 'textarea', req: true, full: true, max: 3000 }, { n: 'category', label: 'التصنيف', type: 'select', opts: Object.entries(CATS) }, { n: 'importance', label: 'الأهمية', type: 'select', opts: Object.entries(IMPS) }, { n: 'visibility', label: 'من يراها', type: 'select', opts: Object.entries(VIS), value: 'group' }, { n: 'file', label: 'مرفق (صورة أو مستند)', type: 'file' });
  const v = await askForm('إضافة ملاحظة', fields, 'حفظ الملاحظة', 'يُسجَّل اسمك وتاريخ ووقت الملاحظة تلقائياً.'); if (!v) return;
  const att = await uploadFile(v.file); let type = et || v.et, id = eid || v.eid; if (!et && type === 'member') id = pickId(id); if (type === 'finance') id = 'general';
  await api('POST', '/api/notes', { entity_type: type, entity_id: id, body: v.body, category: v.category, importance: v.importance, visibility: v.visibility, attachment_id: att ? att.id : undefined }); toast('أُضيفت الملاحظة'); rerender();
};
ACT.replyNote = async el => { const v = await askForm('رد على الملاحظة', [{ n: 'body', label: 'الرد', type: 'textarea', req: true, full: true }, { n: 'file', label: 'مرفق (اختياري)', type: 'file' }], 'إرسال'); if (!v) return; const att = await uploadFile(v.file); await api('POST', '/api/notes', { parent_id: +el.dataset.id, body: v.body, attachment_id: att ? att.id : undefined }); toast('أُضيف الرد'); rerender(); };
ACT.closeNote = async el => { const v = await askForm('إغلاق الملاحظة', [{ n: 'close_note', label: 'ما تمت معالجته', type: 'textarea', req: true }], 'إغلاق'); if (!v) return; await api('PATCH', '/api/notes/' + el.dataset.id, { action: 'close', close_note: v.close_note }); toast('أُغلقت الملاحظة'); rerender(); };
ACT.reopenNote = async el => { await api('PATCH', '/api/notes/' + el.dataset.id, { action: 'reopen' }); toast('أُعيد فتحها'); rerender(); };
ACT.editNote = async el => { const n = findNote(el.dataset.id); const v = await askForm('تعديل الملاحظة', [{ n: 'body', label: 'النص', type: 'textarea', value: n ? n.body : '', req: true, full: true }], 'حفظ', 'يُحفظ النص السابق في سجل التدقيق.'); if (!v) return; await api('PATCH', '/api/notes/' + el.dataset.id, { action: 'edit', body: v.body }); toast('تم التعديل'); rerender(); };

/* ===== التقارير ===== */
const REPS = [['fund', 'تقرير شامل للصندوق', ['admin', 'supervisor'], []], ['groups', 'تقرير المجموعات', ['admin', 'supervisor'], []], ['member', 'تقرير عضو (كشف حساب)', ['admin', 'supervisor', 'member'], ['member', 'dates']], ['loans', 'تقرير القروض', ['admin', 'supervisor'], ['group', 'member', 'dates']],
  ['installments', 'تقرير الأقساط', ['admin', 'supervisor'], ['group', 'member', 'dates', 'istatus']], ['arrears', 'تقرير المتأخرات', ['admin', 'supervisor'], ['group']], ['ledger', 'الإيرادات والمصروفات', ['admin'], ['group', 'dates', 'cat']], ['investments', 'تقرير الاستثمارات', ['admin'], []],
  ['withdrawals', 'تقرير الانسحابات', ['admin', 'supervisor'], ['group']], ['cycle', 'تسليم نهاية دورة الأسهم', ['admin', 'supervisor'], ['group']], ['deficits', 'عجز مستحقات نهاية الدورة', ['admin', 'supervisor'], ['group']], ['notes', 'الملاحظات والمتابعات', ['admin', 'supervisor'], ['group', 'dates', 'nstatus']], ['monthly', 'المطابقة الشهرية', ['admin', 'supervisor'], ['ym']]];
const REP = { type: 'fund', group: '', member: '', from: '', to: '', status: '', ym: '', res: null };
PAGES.reports = {
  title: 'مركز التقارير', roles: ['admin', 'supervisor', 'member'],
  async render() {
    const types = REPS.filter(r => r[2].includes(S.user.role)); if (!types.find(t => t[0] === REP.type)) REP.type = types[0][0];
    const groups = isAdmin() ? await loadGroups() : [], cur = types.find(t => t[0] === REP.type), fl = cur[3];
    const f = (lab, inner) => html`<div class="fld"><label>${lab}</label>${inner}</div>`;
    return html`<div class="card"><h3>إعداد التقرير</h3><div class="pills">${types.map(t => html`<button class="pill ${t[0] === REP.type ? 'on' : ''}" data-act="repType" data-t="${t[0]}">${t[1]}</button>`)}</div>
      <div class="fgrid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
      ${fl.includes('group') && isAdmin() ? f('المجموعة', html`<select id="r_group"><option value="">كل المجموعات</option>${groups.map(g => html`<option value="${g.id}" ${REP.group === g.id ? 'selected' : ''}>${g.name}</option>`)}</select>`) : ''}
      ${fl.includes('member') && !isMember() ? f('العضو (رقم العضوية)', html`<input id="r_member" value="${REP.member}" placeholder="مثال: 0103">`) : ''}
      ${fl.includes('dates') ? html`${f('من تاريخ', html`<input id="r_from" type="date" value="${REP.from}">`)}${f('إلى تاريخ', html`<input id="r_to" type="date" value="${REP.to}">`)}` : ''}
      ${fl.includes('istatus') ? f('الحالة', html`<select id="r_status"><option value="">الكل</option><option value="due" ${REP.status === 'due' ? 'selected' : ''}>مستحق</option><option value="paid" ${REP.status === 'paid' ? 'selected' : ''}>مسدد</option><option value="migrated" ${REP.status === 'migrated' ? 'selected' : ''}>مرحَّل</option></select>`) : ''}
      ${fl.includes('nstatus') ? f('الحالة', html`<select id="r_status"><option value="">الكل</option><option value="open">مفتوحة</option><option value="closed">مغلقة</option></select>`) : ''}
      ${fl.includes('cat') ? f('التصنيف', html`<select id="r_status"><option value="">الكل</option><option value="income">إيراد</option><option value="expense">مصروف</option><option value="transfer">تحويل</option></select>`) : ''}
      ${fl.includes('ym') ? f('الشهر', html`<input id="r_ym" type="month" value="${REP.ym || curYM()}">`) : ''}</div>
      <button class="btn primary" data-act="runRep">${ico('chart')} عرض التقرير</button></div><div id="repOut"></div>`;
  }
};
ACT.repType = el => { REP.type = el.dataset.t; REP.res = null; rerender(); };
const repVal = (id, k) => { const e = $('#' + id); if (e) REP[k] = e.value.trim(); else REP[k] = ''; };
ACT.runRep = async () => {
  repVal('r_group', 'group'); repVal('r_member', 'member'); repVal('r_from', 'from'); repVal('r_to', 'to'); repVal('r_status', 'status'); repVal('r_ym', 'ym');
  const r = await api('GET', '/api/reports/' + REP.type + qs({ group: REP.group, member: REP.member, from: REP.from, to: REP.to, status: REP.status, ym: REP.ym })); REP.res = r;
  const title = REPS.find(x => x[0] === REP.type)[1], cols = r.columns.map((c, i) => ({ k: 'c' + i, t: c, s: row => row[i], r: row => { const v = row[i]; return typeof v === 'number' ? fmt(v) : (v === '' || v == null ? '—' : v); }, num: r.rows.length && typeof r.rows[0][i] === 'number' }));
  $('#repOut').innerHTML = html`<div class="card"><div class="card-h"><h3>${title}</h3><div style="display:flex;gap:8px"><button class="btn sm" data-act="repX">${ico('download')} Excel</button><button class="btn sm" data-act="repP">${ico('printer')} PDF / طباعة</button></div></div>
    ${r.summary.length ? html`<div class="kv" style="margin-bottom:14px">${r.summary.map(s => html`<div><span>${s[0]}</span><b>${typeof s[1] === 'number' ? fmt(s[1]) : s[1]}</b></div>`)}</div>` : ''}
    ${table('rep-' + REP.type, { rows: r.rows, cols, pageSize: 30, placeholder: 'بحث داخل التقرير', empty: 'لا توجد بيانات ضمن هذه المعايير' })}<p class="hint" style="margin-top:8px">أُعدّ بواسطة ${r.by} · ${dtime(r.generated_at)}</p></div>`.s;
};
const repTitle = () => REPS.find(x => x[0] === REP.type)[1];
ACT.repX = () => exportXlsx('تقرير-' + REP.type + '-' + todayStr(), repTitle(), REP.res.columns, REP.res.rows, REP.res.summary);
ACT.repP = () => printReport(repTitle(), REP.res.columns, REP.res.rows, REP.res.summary, Object.entries(REP.res.filters).filter(([, v]) => v).map(([k, v]) => k + ': ' + v).join(' · '));

/* ===== كشف حساب العضو (واجهة العضو) ===== */
PAGES.statement = {
  title: 'كشف الحساب', roles: ['member'],
  async render() {
    const id = S.user.member_id, [f, st] = await Promise.all([api('GET', '/api/members/' + id), api('GET', '/api/members/' + id + '/statement')]); PF = { f, st, nt: [], id };
    return html`<div class="actions-bar"><button class="btn" data-act="printStmt">${ico('printer')} PDF / طباعة</button><button class="btn" data-act="xlsStmt">${ico('download')} Excel</button></div>
    <div class="grid g3" style="margin-bottom:16px">${stat('wallet', 'الادخار', money(f.savings), '', 'ok')}${stat('coins', 'المتبقي من القروض', money(f.outstanding), '', f.outstanding ? 'no' : '')}${stat('layers', 'الأسهم', f.member.shares, 'الفئة ' + f.tier.name, 'navy')}</div>${feeCards(f)}
    <div class="card"><h3>كشف الحساب الزمني</h3>${table('my-stmt', { rows: st.rows, pageSize: 25, sort: 'id', dir: -1, exportName: 'كشف حسابي', placeholder: 'بحث في الحركات',
      cols: [{ k: 'date', t: 'التاريخ', r: r => ddate(r.date) }, { k: 'kind', t: 'النوع', r: r => KINDS[r.kind] || r.kind }, { k: 'description', t: 'البيان' }, { k: 'savings_delta', t: 'الادخار (+/−)', num: true, r: r => r.savings_delta ? fmt(r.savings_delta) : '' }, { k: 'loan_delta', t: 'القروض (+/−)', num: true, r: r => r.loan_delta ? fmt(r.loan_delta) : '' }, { k: 'fee_delta', t: 'رسوم التأسيس (+/−)', num: true, r: r => feeCell(r.fee_delta) }, { k: 'savings_bal', t: 'رصيد الادخار', num: true }, { k: 'fee_bal', t: 'رصيد الرسوم', num: true }, { k: 'loan_bal', t: 'رصيد القروض', num: true }] })}</div>`;
  }
};

/* ===== مراجعة البيانات والترحيل ===== */
PAGES.review = {
  title: 'مراجعة البيانات والترحيل', roles: ['admin'],
  async render() {
    const r = await api('GET', '/api/data-review'), mt = r.mismatch_totals, sec = (t, n, body, tone = '') => html`<div class="card"><div class="card-h"><h3>${t}</h3>${n ? badge(tone || 'wait', n + ' حالة') : badge('ok', 'لا توجد مشكلات')}</div>${body}</div>`;
    const tb = (id, rows, cols) => rows.length ? table(id, { rows, search: false, pageSize: 12, cols }) : '';
    return html`<div class="callout green">${ico('shield')}<div><b>الترحيل تم دون المساس بالأرقام:</b> 215 عضواً، أرقام العضوية والأسماء والمجموعات والمشرفون كما وردت. أُنشئت نسخة احتياطية قبل الترحيل. الأرصدة الافتتاحية (الادخار، قيمة الاشتراك، القروض) سُجّلت كقيود افتتاحية بمصدرها «ملف الإكسل». ${r.chains.ledger.ok && r.chains.audit.ok ? 'سلسلتا الدفتر والتدقيق سليمتان ✓' : 'تحذير: سلسلة مكسورة!'}</div></div>
    <div class="callout">${ico('alert')}<div><b>قاعدة مهمة تحتاج اعتمادك:</b> في النظام القديم لم يكن هناك تتبّع للسداد الفعلي — كان القرض يُعدّ «منتهياً» بمرور الزمن فقط، وكان السقف لا يتحرر أبداً. في المنصة الجديدة رُحِّلت <b>${fmt(r.migrated_installments.n)}</b> قسطاً (${money(r.migrated_installments.v)} ريال) استحقت قبل ${ymLabel(S.settings.golive_month)} كـ«مسددة (مرحَّلة)»، ويمكنك إعادة فتح أي قسط منها من ملف العضو إن لم يكن مسدداً فعلياً. من الآن يُحتسب السداد فعلياً عبر الكشف الشهري.</div></div>
    ${sec('فرق «المتبقي» في ملف الإكسل عن سجل القروض', r.owed_mismatch.length, html`<p class="hint" style="margin-bottom:10px">إجمالي «المتبقي» بالإكسل: <b>${money(mt.legacy_owed)}</b> — مجموع القروض المسجّلة: <b>${money(mt.register_loans)}</b> — المتبقي حالياً بعد الأقساط: <b>${money(mt.outstanding_now)}</b>. لم يُعدَّل أي رقم؛ المرجع المعتمد للأقساط هو سجل القروض (60 قرضاً). راجع الفروقات يدوياً أو سجّل تسوية عبر «تسوية رصيد».</p>${tb('rv-owed', r.owed_mismatch, [{ k: 'id', t: 'العضوية' }, { k: 'name', t: 'الاسم', r: x => html`<a class="clicky" href="#/member/${x.id}">${x.name}</a>` }, { k: 'legacy_owed', t: 'المتبقي (إكسل)', num: true }, { k: 'register_loans', t: 'قروض مسجلة', num: true }, { k: 'outstanding_now', t: 'المتبقي الآن', num: true }, { k: 'diff', t: 'الفرق', num: true }])}`)}
    ${sec('أرقام عضوية غير منتظمة', r.irregular_ids.length, html`<p class="hint" style="margin-bottom:10px">القاعدة: رقم العضوية = رقم المجموعة + تسلسل العضو. صُحّحت الأرقام الشاذة السابقة بقرار موثّق (محفوظة في جدول member_id_history).</p>${tb('rv-ids', r.irregular_ids, [{ k: 'id', t: 'الرقم الحالي' }, { k: 'name', t: 'الاسم' }, { k: 'group', t: 'المجموعة' }, { k: 'issue', t: 'المشكلة' }])}`)}
    ${sec('فجوات وأرقام شاذة في التسلسل', r.sequence_gaps.length, html`${r.sequence_gaps.map(g => html`<p>المجموعة ${g.group}: ${g.missing.length ? 'أرقام غير مستخدمة: ' + g.missing.join('، ') : ''} ${g.out_of_range.length ? ' — أرقام خارج النطاق المعتاد: ' + g.out_of_range.join('، ') + ' (مثل 0472 و0589 المحتمل أنها 0422 و0509)' : ''}</p>`)}`)}
    ${sec('أسماء مكررة', r.duplicate_names.length, tb('rv-dup', r.duplicate_names.map(d => ({ name: d.name, ids: d.ids.join('، ') })), [{ k: 'name', t: 'الاسم' }, { k: 'ids', t: 'أرقام العضوية' }]))}
    ${sec('أعضاء نشطون بلا أسهم', r.zero_share_active.length, html`<p class="hint">لا اشتراك شهري ولا سقف قرض لهم — تحقق إن كانوا فعلاً أعضاء أم سجلات تحتاج تنظيفاً.</p>${tb('rv-zero', r.zero_share_active, [{ k: 'id', t: 'العضوية' }, { k: 'name', t: 'الاسم' }, { k: 'group', t: 'المجموعة' }])}`)}
    ${sec('رسوم تأسيس لا تطابق القاعدة الجديدة (300 حتى 10 أسهم، 500 من 11 إلى 30)', (r.fee_mismatch || []).length, html`<p class="hint" style="margin-bottom:10px">الرسوم القديمة كانت 150/500 بحسب النظام القديم. «المواءمة» تحوّل الفرق داخلياً بين رسوم التأسيس والادخار بقيد موثّق: <b>لا يتغير النقد ولا صافي التصفية</b>. من لا يكفي ادخاره يبقى للتحصيل.</p>${(r.fee_mismatch || []).length ? html`<div class="actions-bar" style="margin-bottom:10px"><button class="btn primary" data-act="alignFees">${ico('scale')} مواءمة الرسوم الآن</button></div>` : ''}${tb('rv-fee', r.fee_mismatch || [], [{ k: 'id', t: 'العضوية' }, { k: 'name', t: 'الاسم' }, { k: 'shares', t: 'الأسهم', num: true }, { k: 'tier', t: 'الفئة' }, { k: 'current_fee', t: 'الحالية', num: true }, { k: 'required_fee', t: 'المطلوبة', num: true }, { k: 'diff', t: 'الفرق', num: true }, { k: 'can_apply', t: 'الحالة', r: x => x.can_apply ? badge('ok', 'قابلة للمواءمة') : badge('no', 'الادخار لا يكفي') }])}`)}
    ${sec('قروض مرحَّلة خارج القواعد الجديدة', (r.loans_off_rules || []).length, html`<p class="hint" style="margin-bottom:10px">قروض قديمة نشطة تتجاوز السقف أو المدة الجديدة. تبقى كما هي دون تعديل (لا تُغيَّر عقود قائمة)، ولا تُصرف قروض جديدة لهؤلاء إلا ضمن القواعد.</p>${tb('rv-off', r.loans_off_rules || [], [{ k: 'member', t: 'العضوية' }, { k: 'name', t: 'الاسم' }, { k: 'principal', t: 'الأصل', num: true }, { k: 'months', t: 'المدة', num: true }, { k: 'issue', t: 'المخالفة' }])}`)}
    ${sec('بيانات عضوية ناقصة (جوال / هوية / آيبان)', (r.missing_contact || []).length, html`<p class="hint" style="margin-bottom:10px">الجوال إلزامي للأعضاء الجدد؛ أكمل بيانات الأعضاء الحاليين من «تعديل البيانات» في ملف كل عضو.</p>${tb('rv-contact', r.missing_contact || [], [{ k: 'id', t: 'العضوية' }, { k: 'name', t: 'الاسم' }, { k: 'group', t: 'المجموعة' }, { k: 'missing', t: 'الناقص' }])}`)}
    ${sec('أسهم بلا اشتراك', r.shares_without_subscription.length, tb('rv-nosub', r.shares_without_subscription, [{ k: 'id', t: 'العضوية' }, { k: 'name', t: 'الاسم' }, { k: 'shares', t: 'الأسهم', num: true }, { k: 'issue', t: 'الملاحظة' }]))}
    ${sec('منسحبون بقيت عليهم أرصدة في الملف الأصلي', r.withdrawn_with_balances.length, tb('rv-wd', r.withdrawn_with_balances, [{ k: 'id', t: 'العضوية' }, { k: 'name', t: 'الاسم' }, { k: 'legacy_saving', t: 'ادخار (إكسل)', num: true }, { k: 'legacy_owed', t: 'متبقٍ (إكسل)', num: true }, { k: 'issue', t: 'الملاحظة' }]))}
    ${sec('قروض تتجاوز السقف أو لم تُطابق عضواً', r.loans_over_cap.length + r.unmatched_loans.length, html`<p class="hint">قروض تتجاوز السقف: ${r.loans_over_cap.length}، قروض لم تُطابق عضواً: ${r.unmatched_loans.length}</p>`)}`;
  }
};

/* ===== الإشعارات ===== */
const NI = { late: 'alert', due: 'cal', soon: 'clock', request: 'file', finance: 'coins', note: 'msg', withdrawal: 'exit' };
/* ===== طلبات زيادة/تخفيض الأسهم ===== */
PAGES.shares = {
  title: 'طلبات الأسهم', roles: ['admin', 'supervisor'],
  async render() {
    const r = await api('GET', '/api/share-requests'), adm = isAdmin();
    return html`<div class="callout ${r.window_open ? 'green' : ''}">${ico('cal')}<div><b>${r.window_open ? 'باب الطلبات مفتوح الآن' : 'باب الطلبات مغلق'}</b> — يُفتح مرتين في السنة: ${shrWinText()}. يُرفع الطلب عبر المشرف إلى مجلس الأمناء. كل زيادة تُعامل كدفعة مستقلة عند حساب تسليم نهاية الدورة.</div></div>
    <div class="card">${table('shr', { rows: r.requests, placeholder: 'بحث بالاسم أو الرقم', pageSize: 20, sort: 'id', dir: -1, exportName: 'طلبات الأسهم',
      cols: [{ k: 'id', t: '#' }, { k: 'name', t: 'العضو', r: x => html`<a class="clicky" href="#/member/${x.member_id}">${x.name}</a>` }, { k: 'rtype', t: 'نوع الطلب', r: x => x.to_shares > x.from_shares ? html`<span class="badge b-ok">زيادة</span>` : html`<span class="badge b-wait">تخفيض</span>` }, { k: 'from_shares', t: 'من', num: true }, { k: 'to_shares', t: 'إلى', num: true, r: x => html`<b>${x.to_shares}</b> <small>(${tierOf(x.to_shares).name})</small>` }, { k: 'created_at', t: 'التاريخ', r: x => ddate(x.created_at) }, { k: 'reason', t: 'السبب', r: x => x.reason || '—' },
        { k: 'status', t: 'الحالة', r: x => badge(x.status) }, { k: 'act', t: 'إجراء', sort: false, r: x => x.status === 'pending' ? html`<button class="btn sm primary" data-act="shrFwd" data-id="${x.id}">رفع لمجلس الأمناء</button> <button class="btn sm ghost" data-act="shrRej" data-id="${x.id}" data-sup="1">رفض</button>` : x.status === 'forwarded' && adm ? html`<button class="btn sm primary" data-act="shrOk" data-id="${x.id}">اعتماد</button> <button class="btn sm ghost" data-act="shrRej" data-id="${x.id}">رفض</button>` : '' }] })}</div>`;
  }
};
ACT.shrFwd = async el => { const v = await askForm('رفع الطلب لمجلس الأمناء', [{ n: 'note', label: 'ملاحظة (اختياري)', type: 'textarea' }], 'رفع'); if (!v) return; await api('POST', '/api/share-requests/' + el.dataset.id + '/forward', { decision: 'forward', note: v.note }); toast('رُفع الطلب'); rerender(); };
ACT.shrOk = async el => { const v = await askForm('اعتماد طلب الأسهم', [{ n: 'note', label: 'ملاحظة (اختياري)', type: 'textarea' }], 'اعتماد', 'سيُحدَّث عدد الأسهم فوراً، ويُحمَّل فرق رسوم التأسيس عند الانتقال لفئة أعلى أو يُردّ للعضو نقداً عند الانتقال لفئة أقل، ويسري الادخار الشهري الجديد من الشهر التالي.'); if (!v) return; await api('POST', '/api/share-requests/' + el.dataset.id + '/decide', { decision: 'approve', note: v.note }); toast('اعتُمد الطلب'); rerender(); };
ACT.shrRej = async el => { const v = await askForm('رفض طلب الأسهم', [{ n: 'note', label: 'السبب', type: 'textarea', req: true }], 'رفض'); if (!v) return; const adm = !el.dataset.sup; await api('POST', '/api/share-requests/' + el.dataset.id + (adm ? '/decide' : '/forward'), adm ? { decision: 'reject', note: v.note } : { decision: 'reject', note: v.note }); toast('رُفض الطلب'); rerender(); };
PAGES.notifs = {
  title: 'مركز الإشعارات', roles: ['admin', 'supervisor', 'member'],
  async render() {
    const { rows, unread } = await api('GET', '/api/notifications');
    return html`<div class="card"><div class="card-h"><h3>الإشعارات ${unread ? badge('wait', unread + ' جديد') : ''}</h3>${unread ? html`<button class="btn sm" data-act="readAll">تعليم الكل كمقروء</button>` : ''}</div>
    ${rows.length ? rows.map(n => html`<div class="notif k-${n.kind} ${n.is_read ? '' : 'unread'}" data-act="openNotif" data-id="${n.id}" data-link="${n.link}"><div class="ni">${ico(NI[n.kind] || 'bell')}</div><div style="flex:1"><b>${n.title}</b><div class="hint">${n.body}</div></div><small class="hint">${dtime(n.created_at)}</small></div>`) : html`<div class="empty">لا توجد إشعارات</div>`}</div>`;
  }
};
ACT.readAll = async () => { await api('POST', '/api/notifications/read'); rerender(); };
ACT.openNotif = async el => { await api('POST', '/api/notifications/read', { id: el.dataset.id }); const l = el.dataset.link; if (l && l.startsWith('#/')) location.hash = l; else rerender(); };

/* ===== سجل التدقيق ===== */
const AUD = { action: '' };
PAGES.audit = {
  title: () => isAdmin() ? 'سجل التدقيق' : 'سجل إجراءاتي', roles: ['admin', 'supervisor'],
  async render() {
    const r = await api('GET', '/api/audit' + qs(AUD));
    return html`${r.chain ? html`<div class="callout ${r.chain.ok ? 'green' : 'red'}">${ico('shield')}<div>${r.chain.ok ? `سلسلة التدقيق سليمة — ${fmt(r.chain.count)} سجلاً مترابطاً بالتجزئة، ولا يمكن تعديل أي سجل أو حذفه (محمي على مستوى قاعدة البيانات).` : 'تحذير: انكسرت سلسلة التدقيق عند السجل #' + r.chain.brokenAt}</div></div>` : ''}
    <div class="card">${table('audit', { rows: r.rows, pageSize: 30, exportName: 'سجل التدقيق', placeholder: 'بحث', toolbar: html`<select id="audAct" style="width:auto;min-height:40px"><option value="">كل الإجراءات</option>${[['auth', 'الدخول والخروج'], ['member', 'الأعضاء'], ['request', 'طلبات القروض'], ['shares', 'طلبات الأسهم'], ['loan', 'القروض'], ['collection', 'التحصيل'], ['remittance', 'كشوف التحصيل'], ['withdrawal', 'الانسحاب'], ['ledger', 'السجل المالي'], ['investment', 'الاستثمارات'], ['note', 'الملاحظات'], ['user', 'المستخدمون'], ['settings', 'الإعدادات'], ['backup', 'النسخ الاحتياطي'], ['installment', 'الأقساط'], ['cycle', 'نهاية الدورة'], ['letter', 'الخطابات']].map(([a, t]) => html`<option value="${a}" ${AUD.action === a ? 'selected' : ''}>${t}</option>`)}</select>`,
      cols: [{ k: 'id', t: '#' }, { k: 'ts', t: 'الوقت', r: r => dtime(r.ts) }, { k: 'username', t: 'المنفّذ', r: r => r.username + ' (' + (ROLE_AR[r.role] || r.role) + ')' }, { k: 'action', t: 'الإجراء', r: r => html`<b>${audAction(r.action)}</b>` }, { k: 'entity', t: 'يخص', r: r => audEntity(r.entity, r.entity_id) }, { k: 'details', t: 'التفاصيل', r: r => html`<span style="white-space:normal;line-height:1.7">${audDetails(r.action, r.details)}</span>` }] })}</div>`;
  },
  after() { const s = $('#audAct'); if (s) s.addEventListener('change', () => { AUD.action = s.value; rerender(); }); }
};

/* ===== المستخدمون والأمان ===== */
PAGES.users = {
  title: 'المستخدمون والأمان', roles: ['admin'],
  async render() {
    const { users } = await api('GET', '/api/users'), RL = { admin: 'مجلس الأمناء', supervisor: 'مشرف', member: 'عضو' };
    return html`<div class="callout">${ico('lock')}<div>كلمات المرور مخزّنة مجزّأة بخوارزمية <b>scrypt</b> مع ملح خاص بكل مستخدم — لا يمكن لأحد (حتى مجلس الأمناء) رؤيتها. القفل التلقائي 15 دقيقة بعد 5 محاولات خاطئة. تُغيَّر كلمة المرور المؤقتة إلزامياً عند أول دخول. ملف كلمات المرور الأولية <code>data/INITIAL_CREDENTIALS.csv</code> يُسلَّم ثم يُحذف من الخادم.</div></div>
    <div class="actions-bar" style="margin-bottom:12px"><button class="btn primary" data-act="addAdmin">${ico('plus')} إنشاء حساب مجلس الأمناء</button></div>
    <div class="card">${table('users', { rows: users, pageSize: 30, exportName: 'المستخدمون', placeholder: 'بحث بالاسم أو اسم المستخدم', filters: [{ k: 'role', label: 'الدور', opts: Object.entries(RL) }, { k: 'active', label: 'الحالة', opts: [['1', 'مفعّل'], ['0', 'معطّل']] }, { k: 'member_status', label: 'حالة العضوية', opts: [['withdrawn', 'منسحب'], ['active', 'نشط']] }],
      cols: [{ k: 'username', t: 'اسم المستخدم' }, { k: 'display_name', t: 'الاسم' }, { k: 'role', t: 'الدور', r: r => RL[r.role] }, { k: 'group_id', t: 'المجموعة' }, { k: 'last_login', t: 'آخر دخول', r: r => r.last_login ? dtime(r.last_login) : 'لم يدخل بعد' }, { k: 'active', t: 'الحالة', r: r => r.member_status === 'withdrawn' ? badge('late', 'منسحب') : r.locked_until && r.locked_until > new Date().toISOString() ? badge('no', 'مقفل') : r.active ? badge('ok', 'مفعّل') : badge('muted', 'معطّل') },
        { k: 'x', t: '', sort: false, r: r => r.username === 'admin' && S.user.username !== 'admin' ? html`<span class="hint">الحساب الأساسي — محمي</span>` : html`<button class="btn sm ghost" data-act="uReset" data-id="${r.id}">كلمة مرور جديدة</button> ${r.member_status === 'withdrawn' ? html`<button class="btn sm primary" data-act="rejoinMember" data-id="${r.member_id}">إعادة تسجيل العضو</button>` : html`<button class="btn sm ghost" data-act="uToggle" data-id="${r.id}" data-on="${r.active ? 0 : 1}">${r.active ? 'تعطيل' : 'تفعيل'}</button>`}` }] })}</div>`;
  }
};
ACT.uReset = async el => { if (!await confirmBox('كلمة مرور جديدة', 'سيُنشأ رمز مؤقت جديد ويُلزم المستخدم بتغييره، وتُنهى جلساته.')) return; const r = await api('POST', '/api/users/' + el.dataset.id + '/reset'); await dialog({ title: 'كلمة المرور المؤقتة', body: `<div class="callout green">${ico('key').s}<div>اسم المستخدم: <b>${esc(r.username)}</b><br>كلمة المرور: <b dir="ltr" style="user-select:all">${esc(r.password)}</b><br><small>تُعرض مرة واحدة فقط.${mailLine(r.mail)}</small></div></div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>` }); };
ACT.uToggle = async el => { await api('POST', '/api/users/' + el.dataset.id + '/active', { active: el.dataset.on === '1' }); toast('تم التحديث'); rerender(); };

/* ===== الإعدادات والنسخ الاحتياطي ===== */
PAGES.settings = {
  title: 'الإعدادات والنسخ الاحتياطي', roles: ['admin'],
  async render() {
    const [{ settings: s }, { backups }, led, st] = await Promise.all([api('GET', '/api/settings'), api('GET', '/api/backups'), api('GET', '/api/ledger'), api('GET', '/api/admin/status')]);
    const sw = (k, l, h) => html`<label class="chk" style="margin-bottom:10px"><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}> <span><b>${l}</b><br><small class="hint">${h}</small></span></label>`;
    return html`<div class="grid g2"><div class="card"><h3>القواعد المالية</h3><form id="setForm"><div class="fgrid"><div class="fld"><label>اسم الصندوق</label><input id="s_fund_name" value="${s.fund_name}"></div><div class="fld"><label for="s_golive_month">شهر بداية التشغيل</label><input id="s_golive_month" type="month" dir="ltr" placeholder="YYYY-MM" value="${s.golive_month}"><small class="hint">أول شهر يُحصَّل فيه. لا يمكن تغييره بعد تسجيل أي تحصيل.</small></div><div class="fld"><label>أقصى مبلغ قرض للسهم الواحد</label><input id="s_share_loan_value" type="number" value="${s.share_loan_value}"></div>
      <div class="fld"><label>الاشتراك الشهري للسهم</label><input id="s_share_monthly" type="number" value="${s.share_monthly}"></div><div class="fld"><label>أقصى سداد — الفئة العادية (شهراً)</label><input id="s_max_months" type="number" value="${s.max_months}"></div><div class="fld"><label>أقصى سداد — الفضية والذهبية (شهراً)</label><input id="s_max_months_premium" type="number" value="${s.max_months_premium}"></div><div class="fld"><label>رسوم التأسيس (حتى 10 أسهم)</label><input id="s_fee_regular" type="number" value="${s.fee_regular}"></div><div class="fld"><label>رسوم التأسيس (11 إلى 30 سهماً)</label><input id="s_fee_premium" type="number" value="${s.fee_premium}"></div><div class="fld"><label>انتظار القرض — عضو جديد (أشهر)</label><input id="s_wait_new_months" type="number" value="${s.wait_new_months}"></div><div class="fld"><label>انتظار القرض — منسحب أُعيد تسجيله (أشهر)</label><input id="s_wait_rejoin_months" type="number" value="${s.wait_rejoin_months}"></div><div class="fld"><label>أقصى مدة لتسوية الانسحاب (أشهر)</label><input id="s_refund_max_months" type="number" value="${s.refund_max_months}"></div><div class="fld"><label>مدة دورة الصندوق (سنوات)</label><input id="s_cycle_years" type="number" value="${s.cycle_years}"></div><div class="fld"><label>تسليم نهاية الدورة لكل سهم (ريال)</label><input id="s_cycle_payout_per_share" type="number" value="${s.cycle_payout_per_share}"></div><div class="fld"><label>الحد الأدنى للقرض</label><input id="s_min_loan" type="number" value="${s.min_loan}"></div><div class="fld"><label>مدة الجلسة (ساعات)</label><input id="s_session_hours" type="number" value="${s.session_hours}"></div><div class="fld"><label>تحديث شهر المطابقة بعد (يوم من بداية الشهر)</label><input id="s_recon_roll_day" type="number" min="1" max="28" value="${s.recon_roll_day}"><small class="hint">تعرض بطاقة «المطابقة الشهرية» الشهر السابق حتى هذا اليوم، ثم تنتقل للشهر الجاري.</small></div></div>
      ${sw('block_if_overdue', 'منع القروض عن المتأخرين', 'لا يُقبل طلب قرض مع وجود قسط متأخر')}${sw('require_full_collection', 'اشتراط اكتمال التحصيل قبل إرسال الكشف', 'كما في النظام القديم')}${sw('enforce_liquidity', 'منع الصرف عند عدم كفاية السيولة', 'يتطلب إدخال الرصيد الافتتاحي للنقد')}${sw('new_members_founder', 'عضو مؤسس', 'عند تفعيله يُسجَّل كل عضو جديد «عضواً مؤسساً» (لا تسري عليه مدة الانتظار للاقتراض). لا يشمل إعادة تسجيل المنسحبين')}${sw('open_registration', 'السماح بتسجيل أعضاء جدد من شاشة الدخول', 'تصل الطلبات إلى «طلبات الانتساب» ويعتمدها مجلس الأمناء')}
      ${[1, 2].map(n => html`<fieldset class="shrper" style="min-width:0;border:1px solid #8884;border-radius:10px;padding:10px 12px;margin:0 0 12px"><legend><b>${n === 1 ? 'الفترة الأولى' : 'الفترة الثانية'} لطلب زيادة أو تخفيض الأسهم</b></legend><div class="fgrid">${[['from', 'من'], ['to', 'إلى']].map(([k, l]) => { const key = 'shr_w' + n + '_' + k, [mm, dd] = String(s[key]).split('-'); return html`<div class="fld"><label>${l}</label><div class="dparts"><select id="s_${key}_d" aria-label="${l} — اليوم">${Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')).map(v => html`<option value="${v}" ${v === dd ? 'selected' : ''}>${+v}</option>`)}</select><select id="s_${key}_m" aria-label="${l} — الشهر">${MONTHS.map((t, i) => { const v = String(i + 1).padStart(2, '0'); return html`<option value="${v}" ${v === mm ? 'selected' : ''}>${t}</option>`; })}</select></div></div>`; })}</div></fieldset>`)}
      <button class="btn primary" type="submit">حفظ الإعدادات</button></form><p class="hint" style="margin-top:10px">بداية التشغيل: <b>${ymLabel(s.golive_month)}</b> — لا كشوف قبلها. كل تغيير في الإعدادات مسجّل في التدقيق.</p></div>
      <div class="card"><h3>الرصيد الافتتاحي للنقد</h3><p class="hint" style="margin-bottom:12px">النقد الفعلي في حساب الصندوق عند بداية التشغيل. لم يكن مسجلاً في النظام القديم، ولذلك لا يُحتسب «النقد» و«المتاح للقروض» بشكل صحيح قبل إدخاله.</p><div class="kv" style="margin-bottom:12px"><div><span>الرصيد الافتتاحي</span><b>${s.opening_cash_set ? money(s.opening_cash) : 'غير مُدخل'}</b></div><div><span>النقد الحالي حسب السجل</span><b>${money(led.cash)}</b></div></div><button class="btn" data-act="setCash">${ico('edit')} إدخال / تعديل الرصيد الافتتاحي</button></div></div>
    <div class="card"><div class="card-h"><h3>النسخ الاحتياطي والاستعادة</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary sm" data-act="mkBackup">${ico('db')} نسخة الآن</button><a class="btn sm" href="/api/export/full">${ico('download')} تصدير كامل (JSON)</a></div></div>
      <p class="hint" style="margin-bottom:10px">تؤخذ نسخة تلقائية يومياً، ونسخة قبل كل استعادة وقبل الترحيل. الاستعادة تتطلب إعادة إدخال كلمة مرورك.</p>
      ${table('bk', { rows: backups, search: false, pageSize: 8, empty: 'لا توجد نسخ', cols: [{ k: 'name', t: 'النسخة' }, { k: 'mtime', t: 'التاريخ', r: r => dtime(r.mtime) }, { k: 'size', t: 'الحجم', r: r => Math.round(r.size / 1024) + ' ك.ب' }, { k: 'x', t: '', sort: false, r: r => html`<a class="btn sm ghost" href="/api/backups/${r.name}">تنزيل</a> <button class="btn sm ghost" data-act="restoreBk" data-n="${r.name}">استعادة</button>` }] })}</div>
    <div class="card danger-zone"><h3>أدوات إدارة البيانات</h3><p class="hint" style="margin:6px 0 12px">كل أداة تأخذ <b>نسخة احتياطية تلقائية</b> قبل التنفيذ وتطلب كلمة مرورك. سجل التدقيق يبقى محفوظاً دائماً. للتراجع: استعد النسخة من جدول النسخ أعلاه.</p>
      <div class="kv" style="margin-bottom:12px"><div><span>أعضاء الاختبار</span><b>${st.test_members}</b></div><div><span>الأعضاء الفعليون</span><b>${st.real_members}</b></div><div><span>بداية التشغيل</span><b>${ymLabel(st.golive_month)}</b></div></div>
      <div class="actions-bar" style="gap:8px;flex-wrap:wrap"><button class="btn" data-act="genDemo">${ico('plus')} إضافة بيانات اختبار عشوائية</button>${st.test_members ? html`<button class="btn" data-act="rmDemo">${ico('x')} حذف بيانات الاختبار فقط</button>` : ''}<button class="btn" style="border-color:var(--no);color:var(--no)" data-act="resetFund">${ico('alert')} مسح البيانات التاريخية والبدء من جديد</button></div></div>
    <div class="card"><h3>سلامة السجلات</h3><p>${led.chain.ledger.ok ? badge('ok', 'السجل المالي سليم') : badge('no', 'السجل المالي: عبث عند #' + led.chain.ledger.brokenAt)} ${led.chain.audit.ok ? badge('ok', 'سجل التدقيق سليم') : badge('no', 'سجل التدقيق: عبث')}</p><p class="hint">${fmt(led.chain.ledger.count)} قيداً مالياً و${fmt(led.chain.audit.count)} سجل تدقيق، كل سجل مرتبط بالسابق بتجزئة SHA-256؛ أي تعديل خارج التطبيق يكسر السلسلة ويظهر هنا.</p></div>`;
  },
  after() {
    $('#setForm').addEventListener('submit', async e => {
      e.preventDefault(); const b = {}; ['fund_name', 'share_loan_value', 'share_monthly', 'max_months', 'max_months_premium', 'fee_regular', 'fee_premium', 'wait_new_months', 'wait_rejoin_months', 'cycle_years', 'cycle_payout_per_share', 'refund_max_months', 'min_loan', 'session_hours', 'recon_roll_day'].forEach(k => { b[k] = $('#s_' + k).value; }); $$('[data-set]').forEach(c => { b[c.dataset.set] = c.checked; });
      ['shr_w1_from', 'shr_w1_to', 'shr_w2_from', 'shr_w2_to'].forEach(k => { b[k] = $('#s_' + k + '_m').value + '-' + $('#s_' + k + '_d').value; });
      const g = $('#s_golive_month'), moved = g.value && g.value !== g.defaultValue; if (moved) b.golive_month = g.value; // لا يُرسل إلا عند تغييره
      try { const r = await api('PATCH', '/api/settings', b); S.settings = { ...S.settings, ...r.settings }; toast('حُفظت الإعدادات'); if (moved) rerender(); } catch (err) { fail(err); }
    });
  }
};
ACT.setCash = async () => { const v = await askForm('الرصيد الافتتاحي للنقد', [{ n: 'v', label: 'المبلغ (ريال)', type: 'number', step: '0.01', req: true }], 'حفظ', 'أدخل النقد الفعلي (حساب بنكي + نقد) عند بداية التشغيل.'); if (!v) return; await api('PATCH', '/api/settings', { opening_cash: +v.v }); toast('حُفظ الرصيد الافتتاحي'); rerender(); };
ACT.mkBackup = async () => { const r = await api('POST', '/api/backups'); toast('أُنشئت النسخة ' + r.name); rerender(); };
ACT.alignFees = async () => {
  const v = await askForm('مواءمة رسوم التأسيس', [{ n: 'password', label: 'كلمة مرورك للتأكيد', type: 'password', req: true }], 'تطبيق المواءمة', 'سيُسجَّل لكل عضو قيد تحويل داخلي موثّق بين رسوم التأسيس والادخار. لا يتغير النقد ولا صافي التصفية.');
  if (!v) return; const r = await api('POST', '/api/admin/align-fees', { password: v.password });
  toast('تمت مواءمة ' + r.aligned + ' عضو' + (r.skipped.length ? ' — وتخطي ' + r.skipped.length + ' (الادخار لا يكفي)' : '')); rerender();
};
ACT.resetFund = async () => {
  const v = await askForm('مسح البيانات التاريخية والبدء من جديد', [
    { n: 'members', label: 'ما الذي يبقى؟', type: 'select', req: true, full: true, value: 'keep', opts: [['keep', 'إبقاء الأعضاء وحساباتهم (تصفير كل الأرصدة والقروض والسجل المالي)'], ['remove', 'مسح الأعضاء أيضاً (تبقى المجموعات والمشرفون ومجلس الأمناء والإعدادات)']] },
    { n: 'fees', type: 'check', label: 'رسوم التأسيس', label2: 'قيد رسوم التأسيس الافتتاحية لكل عضو نشط (300 / 500 حسب الفئة)', value: true, full: true },
    { n: 'golive', label: 'شهر بداية التشغيل (YYYY-MM)', value: new Date().toISOString().slice(0, 7), req: true },
    { n: 'confirm', label: 'اكتب: ابدأ من جديد', req: true, hint: 'عبارة التأكيد' },
    { n: 'password', label: 'كلمة مرورك للتأكيد', type: 'password', req: true }], 'مسح وبدء من جديد',
    'سيُمسح السجل المالي والقروض والأقساط والتحصيل والطلبات (ومنها طلبات الانتساب) والملاحظات والإشعارات والمرفقات والاستثمارات. تُؤخذ نسخة احتياطية قبل ذلك ويمكن استعادتها. سجل التدقيق يبقى.');
  if (!v) return;
  const r = await api('POST', '/api/admin/reset', { members: v.members, fees: v.fees, golive: v.golive, confirm: v.confirm, password: v.password });
  await dialog({ title: 'تم البدء من جديد', body: `<div class="callout green">${ico('check').s}<div>النسخة الاحتياطية: <b dir="ltr">${esc(r.backup)}</b><br>بداية التشغيل: <b>${esc(r.golive)}</b></div></div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>` });
  location.reload();
};
ACT.genDemo = async () => {
  const v = await askForm('إضافة بيانات اختبار عشوائية', [{ n: 'count', label: 'عدد الأعضاء', type: 'number', min: 5, max: 200, value: 30, req: true }, { n: 'months', label: 'أشهر السجل التاريخي', type: 'number', min: 1, max: 24, value: 8, req: true }, { n: 'password', label: 'كلمة مرورك للتأكيد', type: 'password', req: true }], 'توليد',
    'تُنشأ أعضاء وهميون بحقول صالحة (هوية/آيبان/جوال) وفئات متنوعة، مع رسوم وتحصيل شهري وقروض مصروفة ومسدَّدة ومتأخرة وطلبات قروض وأسهم وملاحظات وطلب انسحاب، ومعها: متأخرون (منهم من يستحق المخالصة وفق المادة 7)، وسداد الشهر الحالي وإشعاراته، وحسابات للمشرفين، وطلبات تغيير مشرف وانتساب، وتسليم نهاية دورة. كلهم موسومون «اختبار» ويمكن حذفهم دون المساس بالبيانات الفعلية.');
  if (!v) return; const r = await api('POST', '/api/admin/demo', { count: v.count, months: v.months, password: v.password });
  await dialog({ title: 'تمت إضافة بيانات الاختبار', body: `<div class="callout green">${ico('check').s}<div>أعضاء: <b>${r.members}</b> · قروض: <b>${r.loans}</b> · سدادات شهرية: <b>${r.collections}</b> · طلبات قروض: <b>${r.requests}</b><br>متأخرون: <b>${r.late}</b> (منهم ${r.article7} يستحق المخالصة) <b dir="ltr">${esc(r.late_sample.join('  '))}</b><br>بانتظار الاعتماد هذا الشهر: <b>${r.marked}</b> · إشعارات سداد: <b>${r.notices}</b> · طلبات تغيير مشرف: <b>${r.supervisor_requests}</b> · طلبات انتساب: <b>${r.applications}</b> · تسليم دورة: <b>${r.cycles}</b><br>كلمة مرور كل حسابات الاختبار (تُعرض مرة واحدة): <b dir="ltr" style="user-select:all">${esc(r.password)}</b><br>أمثلة على أرقام الدخول: <b dir="ltr">${esc(r.sample.join('  '))}</b><br>${r.mixed_with_real_data ? '<small>يوجد بيانات فعلية، لذا لم يُنشأ سجل شهري قبل بداية التشغيل (' + esc(r.history_from) + '). للحصول على سجل تاريخي كامل ابدأ من جديد أولاً ثم ولّد البيانات.</small><br>' : ''}<small>يُطلب تغيير كلمة المرور عند أول دخول. النسخة قبل التوليد: ${esc(r.backup)}</small></div></div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>` });
  location.reload();
};
ACT.rmDemo = async () => {
  const v = await askForm('حذف بيانات الاختبار فقط', [{ n: 'password', label: 'كلمة مرورك للتأكيد', type: 'password', req: true }], 'حذف بيانات الاختبار', 'يُحذف الأعضاء الموسومون «اختبار» وكل ما يخصهم (قروض، قيود، ملاحظات…) وتُعاد سلسلة السجل المالي سليمة. البيانات الفعلية لا تُمس.');
  if (!v) return; const r = await api('POST', '/api/admin/demo/remove', { password: v.password }); toast('حُذف ' + r.removed + ' عضو اختبار'); location.reload();
};
ACT.restoreBk = async el => {
  const v = await askForm('استعادة نسخة احتياطية', [{ n: 'password', label: 'كلمة مرورك للتأكيد', type: 'password', req: true }], 'استعادة', 'سيُستبدل كل شيء بمحتوى النسخة «' + el.dataset.n + '» بعد أخذ نسخة من الوضع الحالي. ستحتاج لتسجيل الدخول من جديد.');
  if (!v) return; await api('POST', '/api/backups/restore', { name: el.dataset.n, password: v.password }); S.user = null; toast('تمت الاستعادة — سجّل الدخول من جديد'); loginView();
};

boot();

/* ===== الخطابات (مجلس الأمناء) ===== */
let LETTERS = [];
PAGES.letters = {
  title: 'الخطابات', roles: ['admin'],
  async render() {
    LETTERS = (await api('GET', '/api/letters')).letters;
    return html`<div class="card-h" style="margin-bottom:12px"><div class="hint">أرشيف خطابات الصندوق الصادرة والواردة: اسم الخطاب وتاريخه والملف المرفق. تظهر لمجلس الأمناء فقط.</div><button class="btn primary" data-act="addLetter">${ico('plus')} إضافة خطاب</button></div>
    <div class="card">${table('letters', { rows: LETTERS, pageSize: 20, sort: 'letter_date', dir: -1, exportName: 'الخطابات', placeholder: 'بحث باسم الخطاب', empty: 'لا توجد خطابات بعد — أضف أول خطاب',
      cols: [{ k: 'id', t: '#' }, { k: 'title', t: 'اسم الخطاب' }, { k: 'letter_date', t: 'تاريخ الخطاب', r: r => ddate(r.letter_date) },
        { k: 'filename', t: 'المرفق', r: r => r.attachment_id ? html`<a class="btn sm ghost" target="_blank" href="/api/attachments/${r.attachment_id}">${ico('clip')} ${r.filename}</a>` : '—' },
        { k: 'note', t: 'ملاحظة', r: r => r.note || '—' }, { k: 'created_by', t: 'أضافه' },
        { k: 'act', t: 'إجراء', sort: false, r: r => html`<button class="btn sm ghost" data-act="editLetter" data-id="${r.id}">تعديل</button> <button class="btn sm ghost" data-act="delLetter" data-id="${r.id}">حذف</button>` }] })}</div>`;
  }
};
const letterFields = l => [{ n: 'title', label: 'اسم الخطاب', req: true, full: true, value: l ? l.title : '' }, { n: 'letter_date', label: 'تاريخ الخطاب', type: 'date', req: true, value: l ? l.letter_date : todayStr() },
  { n: 'file', label: l && l.attachment_id ? 'استبدال الملف المرفق (اختياري)' : 'إرفاق ملف', type: 'file', full: true, hint: 'PDF أو صورة أو Word (docx)، حتى 4 ميجابايت' },
  { n: 'note', label: 'ملاحظة (اختياري)', type: 'textarea', full: true, value: l ? l.note || '' : '' }];
ACT.addLetter = async () => {
  const v = await askForm('إضافة خطاب', letterFields(), 'حفظ الخطاب'); if (!v) return;
  const att = await uploadFile(v.file); await api('POST', '/api/letters', { title: v.title, letter_date: v.letter_date, note: v.note, attachment_id: att ? att.id : undefined }); toast('أُضيف الخطاب'); rerender();
};
ACT.editLetter = async el => {
  const l = LETTERS.find(x => String(x.id) === el.dataset.id), v = await askForm('تعديل الخطاب', letterFields(l), 'حفظ'); if (!v) return;
  const att = await uploadFile(v.file); await api('POST', '/api/letters/' + l.id + '/update', { title: v.title, letter_date: v.letter_date, note: v.note, attachment_id: att ? att.id : undefined }); toast('تم الحفظ'); rerender();
};
ACT.delLetter = async el => {
  const l = LETTERS.find(x => String(x.id) === el.dataset.id); if (!await confirmBox('حذف الخطاب', 'سيُحذف الخطاب «' + l.title + '» وملفه المرفق نهائياً (يُسجَّل الحذف في سجل التدقيق). المتابعة؟', 'حذف')) return;
  await api('POST', '/api/letters/' + l.id + '/delete'); toast('حُذف الخطاب'); rerender();
};

/* ===== طلبات الانتساب (تسجيل الأعضاء الجدد من شاشة الدخول) ===== */
let APPS = [];
PAGES.applications = {
  title: 'طلبات الانتساب', roles: ['admin'],
  async render() {
    const [{ applications }, groups] = await Promise.all([api('GET', '/api/applications'), loadGroups()]); APPS = applications;
    const open = S.settings.open_registration;
    return html`<div class="card-h" style="margin-bottom:12px"><div class="hint">طلبات التسجيل الواردة من شاشة الدخول. عند الاعتماد يُنشأ العضو في المجموعة التي تختارها مع رسوم التأسيس وكلمة مرور مؤقتة. فتح/إغلاق التسجيل من «الإعدادات والنسخ».</div></div>
    <div class="card">${table('applications', { rows: APPS, pageSize: 20, sort: 'id', dir: -1, exportName: 'طلبات الانتساب', placeholder: 'بحث بالاسم أو الجوال', empty: 'لا توجد طلبات انتساب',
      cols: [{ k: 'id', t: '#' }, { k: 'name', t: 'الاسم', cls: 'nowrap' }, { k: 'phone', t: 'الجوال', cls: 'nowrap' }, { k: 'national_id', t: 'الهوية', cls: 'nowrap' }, { k: 'group_id', t: 'المجموعة', r: r => r.group_id ? 'م' + r.group_id : '—' },
        { k: 'shares', t: 'الأسهم', num: true, r: r => r.shares + ' — ' + tierOf(r.shares).name }, { k: 'created_at', t: 'التاريخ', r: r => ddate(r.created_at.slice(0, 10)) },
        { k: 'bank', t: 'البنك', r: r => r.bank || '—' }, { k: 'note', t: 'ملاحظة', r: r => r.note || '—' },
        { k: 'status', t: 'الحالة', r: r => r.status === 'pending' ? badge('wait', 'قيد المراجعة') : r.status === 'approved' ? badge('ok', 'معتمد ' + r.member_id) : badge('no', 'مرفوض') },
        { k: 'act', t: 'إجراء', sort: false, r: r => r.status === 'pending' ? html`<button class="btn sm primary" data-act="appApprove" data-id="${r.id}">اعتماد</button> <button class="btn sm ghost" data-act="appReject" data-id="${r.id}">رفض</button>` : (r.decision_note || '—') }] })}</div>`;
  }
};
ACT.appApprove = async el => {
  const a = APPS.find(x => String(x.id) === el.dataset.id), groups = await loadGroups();
  const v = await askForm('اعتماد طلب الانتساب', [{ n: 'group_id', label: 'المجموعة', type: 'select', req: true, full: true, value: a.group_id, opts: groups.map(g => [g.id, g.name + ' — ' + g.supervisor_name]) }],
    'اعتماد وإنشاء العضو', `${a.name} · ${a.shares} سهم (${tierOf(a.shares).name}) · رسوم التأسيس ${feeFor(a.shares)} ريال.`); if (!v) return;
  const r = await api('POST', '/api/applications/' + a.id + '/approve', { group_id: v.group_id });
  await dialog({ title: 'تم اعتماد العضو', body: `<div class="callout green">${ico('check').s}<div>رقم العضوية: <b>${esc(r.id)}</b> · الفئة: <b>${esc(r.tier)}</b> · رسوم التأسيس: <b>${r.fee}</b> ريال<br>كلمة المرور المؤقتة: <b dir="ltr" style="user-select:all">${esc(r.initial_password)}</b><br><small>تُعرض مرة واحدة فقط (جوال العضو: ${esc(a.phone)}).${mailLine(r.mail)}</small></div></div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>` });
  rerender(); refreshBadges();
};
ACT.appReject = async el => {
  const a = APPS.find(x => String(x.id) === el.dataset.id), v = await askForm('رفض طلب الانتساب', [{ n: 'note', label: 'سبب الرفض', type: 'textarea', req: true, full: true }], 'رفض الطلب', a.name); if (!v) return;
  await api('POST', '/api/applications/' + a.id + '/reject', { note: v.note }); toast('تم رفض الطلب'); rerender(); refreshBadges();
};

/* ===== إعدادات الإشعارات ===== */
PAGES.notifset = {
  title: 'إعدادات الإشعارات', roles: ['admin'],
  async render() {
    const [{ prefs, channels, kinds }, { users }, { rows: mlog }, tg, ml] = await Promise.all([api('GET', '/api/notify-settings'), api('GET', '/api/users'), api('GET', '/api/notify-log'), api('GET', '/api/telegram'), api('GET', '/api/mail')]);
    const rcp = users.filter(u => u.active && ['member', 'supervisor'].includes(u.role) && u.member_status !== 'withdrawn'), nm = u => (u.display_name || u.username) + ' — ' + (u.role === 'supervisor' ? 'مشرف' : 'عضو ' + (u.member_id || '')), rcGroups = [...new Set(rcp.filter(u => u.role === 'member' && u.group_id).map(u => u.group_id))].sort();
    const box = (c, k, on) => html`<td class="ck"><label class="sw"><input type="checkbox" data-nc="${c}" ${raw(k ? 'data-nk="' + k + '"' : '')} ${raw(on ? 'checked' : '')}><span></span></label></td>`;
    return html`<div class="callout">${ico('bell')}<div><b>تفعيل أو تعطيل قنوات الإرسال.</b> الصف العلوي مفتاح عام لكل قناة، وبقية الصفوف لكل نوع إشعار. لا يُرسل الإشعار عبر قناة إلا إذا كانت مفعّلة في المفتاح العام وفي صف نوعه. <b>داخل التطبيق</b> يعمل دائماً، و<b>Telegram</b> يعمل بعد ربط البوت أدناه. أما <b>البريد</b> فيعمل بعد ربط بريد الصندوق أدناه: بيانات الدخول تُرسل دائماً، ورسائل «إرسال رسالة» تحتاج تفعيل المفتاح العام للبريد. الإشعارات التلقائية في هذا الجدول لا تُرسل بالبريد بعد. و<b>SMS</b> غير مربوط بعد.</div></div>
    <div class="card"><div class="card-h"><h3>قنوات الإرسال</h3><button class="btn primary sm" data-act="saveNotif">${ico('check')} حفظ</button></div>
    <div class="twrap"><table class="t-table" id="notifTbl"><thead><tr><th>نوع الإشعار</th>${channels.map(c => html`<th class="ck">${c[1]}</th>`)}</tr></thead><tbody>
      <tr class="master"><td><b>تفعيل القناة (مفتاح عام)</b></td>${channels.map(c => box(c[0], '', prefs.channels[c[0]]))}</tr>
      ${kinds.map(k => html`<tr><td>${k[1]}</td>${channels.map(c => box(c[0], k[0], prefs.kinds[k[0]][c[0]]))}</tr>`)}
    </tbody></table></div>
    <p class="hint" style="margin-top:10px">تعطيل «داخل التطبيق» لنوع معيّن يعني ألا يصل هذا النوع إلى مركز الإشعارات ولا إلى الجرس. ننصح بإبقاء إشعارات العمليات المالية والطلبات مفعّلة.</p></div>
    <div class="card"><div class="card-h"><h3>بريد الصندوق</h3>${ml.configured ? badge('ok', 'مفعّل — ' + ml.address) : badge('wait', 'غير مفعّل')}</div>
      <p class="hint" style="margin:0 0 10px">عند تفعيله يصل العضو بريد فيه رقم العضوية وكلمة المرور المؤقتة عند اعتماد عضويته، وعند إصدار كلمة مرور جديدة له. ١) استخدم حساب Gmail خاصاً بالصندوق وفعّل فيه «التحقق بخطوتين». ٢) أنشئ «كلمة مرور تطبيق» من <b dir="ltr">myaccount.google.com/apppasswords</b>. ٣) الصقها هنا؛ تصل رسالة تجريبية إلى البريد نفسه ثم يُحفظ. تُحفظ في الخادم فقط ولا تظهر بعد ذلك.</p>
      ${ml.test_site ? html`<div class="callout" style="margin-bottom:10px"><div>في موقع الاختبار تصل كل الرسائل إلى بريد الصندوق نفسه، لا إلى الأعضاء.</div></div>` : ''}
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end"><div class="fld" style="flex:1;min-width:220px;margin:0"><label for="ml_addr">عنوان Gmail</label><input id="ml_addr" type="email" dir="ltr" autocomplete="off" value="${ml.address}"></div><div class="fld" style="flex:1;min-width:220px;margin:0"><label for="ml_pw">كلمة مرور التطبيق</label><input id="ml_pw" type="password" autocomplete="new-password" placeholder="${ml.configured ? '•••••••• (محفوظة)' : '16 حرفاً'}"></div>
      <button class="btn primary" data-act="saveMail">${ico('check')} تجربة وحفظ</button>${ml.configured ? html`<button class="btn ghost" data-act="rmMail">إزالة</button>` : ''}</div><div id="mlErr" class="callout red" hidden style="margin-top:10px"></div></div>
    <div class="card"><div class="card-h"><h3>ربط Telegram</h3>${tg.configured ? badge('ok', 'مفعّل' + (tg.bot ? ' — @' + tg.bot : '')) : badge('wait', 'غير مفعّل')}</div>
      <p class="hint" style="margin:0 0 10px">١) أنشئ بوتاً من @BotFather في Telegram وانسخ الرمز (Token). ٢) الصقه هنا واحفظ — يُحفظ في الخادم فقط ولا يظهر بعد ذلك. ٣) يربط كل مستخدم حسابه من قائمة اسمه ← «ربط Telegram». المرتبطون حالياً: <b>${fmt(tg.linked)}</b>.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end"><div class="fld" style="flex:1;min-width:260px;margin:0"><label>رمز البوت (Bot Token)</label><input id="tg_tok" type="password" autocomplete="off" placeholder="${tg.configured ? '•••••••• (محفوظ — الصق رمزاً جديداً لتغييره)' : '123456789:AA…'}"></div>
      <button class="btn primary" data-act="saveTg">${ico('check')} حفظ وتفعيل</button>${tg.configured ? html`<button class="btn" data-act="inviteTg">${ico('msg')} إرسال دعوات الربط</button>` : ''}${tg.configured ? html`<button class="btn ghost" data-act="rmTg">إزالة الرمز</button>` : ''}</div><div id="tgErr" class="callout red" hidden style="margin-top:10px"></div></div>
    <div class="card"><h3>إرسال رسالة</h3><div id="nsForm" style="display:grid;gap:12px"><div class="fld" style="margin:0"><label for="ns_msg">نص الرسالة</label><textarea id="ns_msg" rows="3" maxlength="500" placeholder="اكتب نص الرسالة…"></textarea></div>
      <div class="fld" style="margin:0"><label for="rcQ">المستلمون (واحد أو أكثر)</label>
        <div class="rc-bar"><input id="rcQ" type="search" placeholder="بحث بالاسم أو رقم العضوية" autocomplete="off"><select id="rcG" aria-label="تصفية المستلمين"><option value="">الجميع</option><option value="mem">الأعضاء فقط</option><option value="sup">المشرفون فقط</option>${rcGroups.map(g => html`<option value="${g}">أعضاء المجموعة ${g}</option>`)}</select>
          <button type="button" class="btn sm" data-act="rcSel">تحديد كل الظاهرين</button><button type="button" class="btn sm ghost" data-act="rcClr">إلغاء التحديد</button></div>
        <div class="rc-list" id="rcList">${rcp.map(u => html`<label data-r="${u.role}" data-g="${u.group_id || ''}"><input type="checkbox" value="${u.id}"> ${nm(u)}</label>`)}<p class="hint" id="rcNone" hidden>لا توجد نتائج</p></div><small id="rcN" aria-live="polite">لم يُحدد أحد</small></div>
      <div class="rc-send"><div class="fld" style="margin:0"><label for="ns_ch">قناة الإرسال</label><select id="ns_ch">${channels.map(c => html`<option value="${c[0]}">${c[1]}</option>`)}</select></div>
      <button type="button" class="btn primary" data-act="sendNotif">${ico('check')} إرسال</button></div></div>
      <div id="nsErr" class="callout red" hidden style="margin-top:12px"></div></div>
    <div class="card"><h3>سجل الرسائل المرسلة</h3>${table('mlog', { rows: mlog, search: false, pageSize: 15, exportName: 'سجل الرسائل', empty: 'لم تُرسل رسائل بعد',
      cols: [{ k: 'created_at', t: 'التاريخ', cls: 'nowrap', r: r => ddate(r.created_at) }, { k: 'recipient', t: 'المستلم' }, { k: 'channel', t: 'القناة', r: r => (channels.find(c => c[0] === r.channel) || [0, r.channel])[1] }, { k: 'message', t: 'الرسالة', r: r => html`<span style="white-space:pre-wrap">${r.message}</span>` },
        { k: 'status', t: 'الحالة', r: r => r.status === 'sent' ? badge('ok', 'أُرسلت') : r.status === 'manual' ? badge('wait', 'فُتح واتساب للإرسال اليدوي') : html`${badge('no', 'لم تُرسل')}<div class="hint">${r.error || ''}</div>` }, { k: 'sent_by', t: 'بواسطة' }] })}</div>`;
  }
};
ACT.saveNotif = async () => {
  const b = { channels: {}, kinds: {} };
  document.querySelectorAll('#notifTbl input[data-nc]').forEach(i => { const c = i.dataset.nc, k = i.dataset.nk; if (k) { (b.kinds[k] = b.kinds[k] || {})[c] = i.checked; } else b.channels[c] = i.checked; });
  await api('PUT', '/api/notify-settings', b); toast('حُفظت إعدادات الإشعارات');
};

/* قائمة المستلمين: البحث والتصفية يخفيان الأسماء فقط، ويبقى المحدد محدداً */
const rcAll = () => [...document.querySelectorAll('#rcList label')], rcPicked = () => rcAll().filter(l => l.firstElementChild.checked);
const rcCount = () => { const n = rcPicked().length; $('#rcN').textContent = n ? 'المحدد: ' + n : 'لم يُحدد أحد'; };
const rcFilter = () => { const q = $('#rcQ').value.trim(), g = $('#rcG').value; let n = 0; for (const l of rcAll()) { l.hidden = !((!q || l.textContent.includes(q)) && (!g || (g === 'sup' ? l.dataset.r === 'supervisor' : l.dataset.r === 'member' && (g === 'mem' || l.dataset.g === g)))); if (!l.hidden) n++; } $('#rcNone').hidden = n > 0; };
document.addEventListener('input', e => { if (e.target.closest && e.target.closest('#nsForm')) $('#nsErr').hidden = true; if (e.target.id === 'rcQ' || e.target.id === 'rcG') rcFilter(); else if (e.target.closest && e.target.closest('#rcList')) rcCount(); });
ACT.rcSel = () => { for (const l of rcAll()) if (!l.hidden) l.firstElementChild.checked = true; $('#nsErr').hidden = true; rcCount(); };
ACT.rcClr = () => { for (const l of rcAll()) l.firstElementChild.checked = false; rcCount(); };
ACT.sendNotif = async (el) => {
  const err = $('#nsErr'), show = m => { const x = $('#nsErr'); x.textContent = m; x.hidden = false; }; err.hidden = true;
  const picked = rcPicked().map(l => ({ id: +l.firstElementChild.value, name: l.textContent.trim() })), message = $('#ns_msg').value.trim(), channel = $('#ns_ch').value;
  if (!message) return show('اكتب نص الرسالة');
  if (!picked.length) return show('حدّد مستلماً واحداً على الأقل');
  const restore = ids => { $('#ns_msg').value = message; $('#ns_ch').value = channel; for (const l of rcAll()) l.firstElementChild.checked = ids.includes(+l.firstElementChild.value); rcCount(); };
  if (channel === 'whatsapp') return waList(picked, message, show);
  if (picked.length > 1 && !await confirmBox('إرسال الرسالة', 'ستُرسل الرسالة عبر «' + $('#ns_ch').selectedOptions[0].textContent + '». عدد المستلمين: ' + picked.length + '. المتابعة؟', 'إرسال')) return;
  el.disabled = true;
  try {
    const r = await api('POST', '/api/notify-send', { message, channel, user_ids: picked.map(x => x.id) }); await rerender();
    if (r.failed.length) { restore(r.failed.map(x => x.id)); show('وصلت إلى ' + r.sent + '، ولم تصل إلى ' + r.failed.length + ' (بقوا محددين): ' + r.failed.slice(0, 10).map(x => x.name + ' — ' + x.error).join('؛ ') + (r.failed.length > 10 ? '؛ والبقية في سجل الرسائل' : '')); }
    else toast(r.sent === 1 ? 'أُرسلت الرسالة' : 'أُرسلت الرسالة — عدد المستلمين: ' + r.sent);
  } catch (e) { show(e.message); } finally { el.disabled = false; }
};
/* واتساب يفتح محادثة جاهزة لكل مستلم، ويضغط المدير «إرسال» فيها بنفسه */
async function waList(picked, message, show) {
  const open = async id => {
    const w = window.open('', '_blank'); if (w) w.opener = null;
    try { const r = await api('POST', '/api/notify-send', { message, channel: 'whatsapp', user_id: id }); if (w) w.location.href = r.link; else window.open(r.link, '_blank'); } catch (e) { if (w) w.close(); throw e; }
  };
  if (picked.length === 1) { try { await open(picked[0].id); toast('فُتح واتساب برسالة جاهزة — اضغط «إرسال» هناك'); await rerender(); } catch (e) { show(e.message); } return; }
  await dialog({ title: 'إرسال عبر واتساب', body: `<p class="hint">لا يسمح واتساب بالإرسال الجماعي من هنا. افتح محادثة كل مستلم، والرسالة جاهزة فيها، ثم اضغط «إرسال» هناك.</p><div class="rc-list">${picked.map(x => `<div class="wa-row"><span>${esc(x.name)}</span><button type="button" class="btn sm" data-wa="${x.id}">فتح</button></div>`).join('')}</div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>`,
    onOpen: d => d.querySelectorAll('[data-wa]').forEach(b => b.addEventListener('click', async () => { b.disabled = true; try { await open(+b.dataset.wa); b.textContent = 'فُتحت ✓'; } catch (e) { b.previousElementSibling.insertAdjacentHTML('beforeend', `<small style="display:block;color:var(--no)">${esc(e.message)}</small>`); } })) });
  await rerender();
}

ACT.saveMail = async el => {
  const err = $('#mlErr'); err.hidden = true; el.disabled = true;
  try { const r = await api('POST', '/api/mail', { address: $('#ml_addr').value, password: $('#ml_pw').value }); toast('فُعّل البريد — وصلت رسالة تجريبية إلى ' + r.address); await rerender(); }
  catch (e) { err.textContent = e.message; err.hidden = false; } finally { el.disabled = false; }
};
ACT.rmMail = async () => { if (!await confirmBox('إزالة بريد الصندوق', 'لن تصل الأعضاء بيانات الدخول بالبريد حتى يُربط بريد من جديد.', 'إزالة')) return; await api('POST', '/api/mail/remove'); toast('أُزيل البريد'); rerender(); };
ACT.saveTg = async el => {
  const err = $('#tgErr'); err.hidden = true; const token = $('#tg_tok').value.trim();
  if (!token) { err.textContent = 'الصق رمز البوت أولاً'; err.hidden = false; return; }
  el.disabled = true;
  try { const r = await api('POST', '/api/telegram', { token }); toast('فُعّل Telegram — البوت @' + r.bot); await rerender(); }
  catch (e) { err.textContent = e.message; err.hidden = false; } finally { el.disabled = false; }
};
ACT.rmTg = async () => { if (!await confirmBox('إزالة رمز البوت', 'سيتوقف الإرسال عبر Telegram حتى يُدخل رمز جديد. ارتباطات المستخدمين تبقى محفوظة.', 'إزالة')) return; await api('POST', '/api/telegram/remove'); toast('أُزيل الرمز'); rerender(); };

ACT.inviteTg = async () => { if (!await confirmBox('إرسال دعوات الربط', 'سيصل كل عضو نشط ومشرف لم يربط حسابه إشعار داخل المنصة، ويظهر له شريط «ربط الآن» برابطه الشخصي. المتابعة؟', 'إرسال')) return; const r = await api('POST', '/api/telegram/invite'); toast('أُرسلت الدعوات إلى ' + r.invited + ' مستخدم'); rerender(); };

/* ===== طلبات تغيير المشرف (مجلس الأمناء) ===== */
PAGES.supchange = {
  title: 'طلبات تغيير المشرف', roles: ['admin'],
  async render() {
    const q = await api('GET', '/api/supervisor-requests');
    return html`<div class="callout">${ico('users')}<div>عند الاعتماد ينتقل العضو إلى مجموعة المشرف المطلوب، ويبقى رقم عضويته وأرصدته وقروضه كما هي.</div></div>
    <div class="card">${table('supchange', { rows: q.requests, placeholder: 'بحث بالاسم أو الرقم', pageSize: 20, empty: 'لا توجد طلبات', exportName: 'طلبات تغيير المشرف',
      cols: [{ k: 'id', t: '#' }, { k: 'name', t: 'العضو', r: r => html`<a class="clicky" href="#/member/${r.member_id}">${r.name}</a>` }, { k: 'from_supervisor', t: 'المشرف الحالي', r: r => (r.from_supervisor || '—') + ' (' + r.from_group + ')' }, { k: 'to_supervisor', t: 'المشرف المطلوب', r: r => (r.to_supervisor || '—') + ' (' + r.to_group + ')' }, { k: 'created_at', t: 'التاريخ', r: r => ddate(r.created_at) }, { k: 'reason', t: 'السبب' }, { k: 'status', t: 'الحالة', r: r => badge(r.status) },
        { k: 'x', t: 'إجراء', sort: false, r: r => r.status === 'pending' ? html`<button class="btn sm primary" data-act="supOk" data-id="${r.id}">اعتماد</button> <button class="btn sm ghost" data-act="supNo" data-id="${r.id}">رفض</button>` : (r.admin_note || '') }] })}</div>`;
  }
};
ACT.supOk = async el => { const v = await askForm('اعتماد تغيير المشرف', [{ n: 'note', label: 'ملاحظة (اختياري)', type: 'textarea' }], 'اعتماد', 'سينتقل العضو إلى مجموعة المشرف المطلوب فوراً.'); if (!v) return; await api('POST', '/api/supervisor-requests/' + el.dataset.id + '/decide', { decision: 'approve', note: v.note }); toast('تم الاعتماد'); rerender(); };
ACT.supNo = async el => { const v = await askForm('رفض تغيير المشرف', [{ n: 'note', label: 'السبب', type: 'textarea', req: true }], 'رفض'); if (!v) return; await api('POST', '/api/supervisor-requests/' + el.dataset.id + '/decide', { decision: 'reject', note: v.note }); toast('تم الرفض'); rerender(); };

ACT.addAdmin = async () => {
  const v = await askForm('إنشاء حساب مجلس الأمناء', [{ n: 'name', label: 'الاسم الكامل', req: true, full: true }, { n: 'username', label: 'اسم المستخدم', req: true, hint: 'حروف إنجليزية صغيرة وأرقام، مثل admin2' }, { n: 'password', label: 'كلمة مرورك أنت للتأكيد', type: 'password', req: true }], 'إنشاء الحساب',
    'الحساب الجديد له كامل صلاحيات مجلس الأمناء. تُعرض كلمة مروره المؤقتة مرة واحدة ويُلزم بتغييرها عند أول دخول.',
    v => api('POST', '/api/admins', { name: v.name, username: v.username, password: v.password }));
  if (!v) return; const r = v._result;
  await dialog({ title: 'أُنشئ الحساب', body: `<div class="callout green">${ico('check').s}<div>اسم المستخدم: <b dir="ltr" style="user-select:all">${esc(r.username)}</b><br>كلمة المرور المؤقتة: <b dir="ltr" style="user-select:all">${esc(r.initial_password)}</b><br><small>انسخها الآن — لن تظهر مرة أخرى.</small></div></div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>` });
  rerender();
};
