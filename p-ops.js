'use strict';
/* العمليات: طلبات القروض، القروض، الكشف الشهري، المطابقة، المتأخرات، الانسحاب */
const memberOpts = async (activeOnly = true) => (await api('GET', '/api/members')).members.filter(m => !activeOnly || m.status === 'active').map(m => [m.id + ' — ' + m.name, 'م' + m.group_id]);
const pickId = s => String(s || '').split(' — ')[0].trim();

/* ===== طلبات القروض ===== */
const RQ_STAT = [['pending', 'قيد مراجعة المشرف'], ['recommended', 'موصى بالموافقة'], ['not_recommended', 'موصى بالرفض'], ['approved', 'معتمد بانتظار الصرف'], ['disbursed', 'تم الصرف'], ['rejected', 'مرفوض'], ['cancelled', 'ملغى']];
PAGES.requests = {
  title: 'طلبات القروض', roles: ['admin', 'supervisor', 'member'],
  async render() {
    const { requests: rawRq, summary: sm } = await api('GET', '/api/requests');
    const requests = rawRq.map(r => ({ ...r, eta: sm && r.id in sm.eta ? (sm.eta[r.id] == null ? 'x' : sm.eta[r.id]) : '' }));
    const etaOpts = sm && sm.cash_known ? [['all', 'كل الأشهر المتوقعة']].concat([...new Set(requests.map(r => r.eta).filter(e => e && e !== 'x'))].sort().map(e => [e, (e === sm.cur ? 'هذا الشهر — ' : '') + ymLabel(e)])).concat(requests.some(r => r.eta === 'x') ? [['x', 'يتجاوز 10 سنوات']] : []) : [];
    const etaTxt = id => !sm || !sm.cash_known ? '' : (id in sm.eta ? (sm.eta[id] == null ? 'يتجاوز 10 سنوات' : sm.eta[id] === sm.cur ? 'هذا الشهر — ' + ymLabel(sm.cur) : ymLabel(sm.eta[id])) : '');
    const flow = html`<div class="callout">${ico('shield')}<div><b>مراحل الاعتماد:</b> تقديم الطلب ← توصية المشرف ← اعتماد مجلس الأمناء ← صرف القرض (بدون فوائد). لا يُصرف أي قرض دون اكتمال المراحل، ويُعاد التحقق من السقف عند كل مرحلة.</div></div>`;
    const cards = sm ? html`<div class="grid g5" style="margin-bottom:16px">${stat('coins', 'متاح للصرف كقروض', sm.cash_known ? money(sm.available) : '—', sm.cash_known ? 'حسب سيولة السجل' : 'يتطلب رصيداً افتتاحياً', 'ok')}${stat('alert', 'مستحقات لم يتم سدادها', money(sm.unpaid), 'لشهر ' + ymLabel(sm.unpaid_ym) + ' — ' + sm.unpaid_n + ' عضو', sm.unpaid ? 'no' : 'ok', '#/recon?ym=' + sm.unpaid_ym)}${stat('check', 'معتمد بانتظار الصرف', money(sm.approved.amount), sm.approved.n + ' طلب', 'gold')}${stat('clock', 'قيد مراجعة المشرف', money(sm.pending.amount), sm.pending.n + ' طلب')}${stat('file', 'موصى بالموافقة', money(sm.recommended.amount), sm.recommended.n + ' طلب')}</div>` : '';
    return html`${flow}${cards}<div class="card">${table('requests', { rows: requests, sort: 'id', dir: -1, pageSize: 20, exportName: 'طلبات القروض', placeholder: 'بحث باسم العضو أو الرقم',
      filters: [{ k: 'status', label: 'الحالة', opts: isMember() ? RQ_STAT.filter(x => !x[0].includes('recommended')).concat([['sent', 'تم الإرسال لمجلس الأمناء']]) : RQ_STAT }, ...(etaOpts.length ? [{ k: 'eta', label: 'الشهر المتوقع للصرف', opts: etaOpts, match: (r, v) => v === 'all' ? !!r.eta && r.eta !== 'x' : r.eta === v }] : [])],
      cols: [{ k: 'id', t: '#' }, { k: 'name', t: 'العضو', r: r => isMember() ? r.name : html`<a class="clicky" href="#/member/${r.member_id}">${r.name}</a>` }, ...(isAdmin() ? [{ k: 'group_id', t: 'المجموعة', r: r => 'م' + r.group_id }] : []),
        { k: 'amount', t: 'المبلغ', num: true }, { k: 'months', t: 'الأشهر', num: true }, { k: 'installment', t: 'القسط', num: true, r: r => html`${fmt(r.installment)}${r.last_installment !== r.installment ? html`<div class="hint">الأخير ${fmt(r.last_installment)}</div>` : ''}` }, { k: 'created_at', t: 'التاريخ', r: r => ddate(r.created_at) }, ...(sm ? [{ k: 'eta', t: 'الشهر المتوقع للصرف', r: r => etaTxt(r.id) ? html`<b>${etaTxt(r.id)}</b>` : '' }] : []),
        { k: 'status', t: 'الحالة', r: r => html`${badge(r.status)}${r.sup_note ? html`<div class="hint">المشرف: ${r.sup_note}</div>` : ''}${r.admin_note ? html`<div class="hint">مجلس الأمناء: ${r.admin_note}</div>` : ''}` },
        { k: 'act', t: 'إجراء', sort: false, r: r => {
          const b = (a, l, cls = '') => html`<button class="btn sm ${cls}" data-act="${a}" data-id="${r.id}">${l}</button> `;
          if (isMember()) return r.status === 'pending' ? b('rqCancel', 'إلغاء', 'ghost') : '';
          if (isSup()) return r.status === 'pending' ? html`${b('rqRec', 'توصية بالموافقة', 'primary')}${b('rqNoRec', 'توصية بالرفض', 'ghost')}` : '';
          if (r.status === 'pending') return html`${b('rqApprove', 'اعتماد (تخطي المشرف)', 'ghost')}${b('rqReject', 'رفض', 'ghost')}`;
          if (r.status === 'recommended' || r.status === 'not_recommended') return html`${b('rqApprove', 'اعتماد', 'primary')}${b('rqReject', 'رفض', 'ghost')}`;
          if (r.status === 'approved') return html`${b('rqDisburse', 'صرف القرض', 'navy')}${b('rqCancel', 'إلغاء', 'ghost')}`;
          return '';
        } }] })}${sm ? html`<p class="hint" style="margin-top:10px">الشهر المتوقع للصرف تقدير: الأولوية للمعتمدة بأقدمية الاعتماد، ثم الموصى بالموافقة، ثم قيد مراجعة المشرف. إن زاد مبلغ الطلب عن المتوفر يُتجاوز إلى أقدم طلب تالٍ يتسع له المتوفر، ويبقى المتجاوَز ينتظر تحصيل الأقساط والادخار الشهري. لا يشمل مصروفات أو طلبات جديدة قد تغيّر الرصيد.</p>` : ''}</div>`;
  }
};
ACT.rqRec = async el => { const v = await askForm('التوصية بالموافقة', [{ n: 'note', label: 'ملاحظتك (اختياري)', type: 'textarea' }], 'توصية'); if (!v) return; await api('POST', '/api/requests/' + el.dataset.id + '/recommend', { decision: 'recommend', note: v.note || '' }); toast('سُجّلت التوصية'); rerender(); };
ACT.rqNoRec = async el => { const v = await askForm('التوصية بالرفض', [{ n: 'note', label: 'سبب عدم التوصية', type: 'textarea', req: true }], 'تسجيل التوصية'); if (!v) return; await api('POST', '/api/requests/' + el.dataset.id + '/recommend', { decision: 'not_recommend', note: v.note }); toast('سُجّلت التوصية'); rerender(); };
ACT.rqApprove = async el => {
  const skip = el.textContent.includes('تخطي'); const v = await askForm('اعتماد طلب القرض', [{ n: 'note', label: skip ? 'سبب تخطي مرحلة المشرف (إلزامي)' : 'ملاحظة (اختياري)', type: 'textarea', req: skip }], 'اعتماد');
  if (!v) return; await api('POST', '/api/requests/' + el.dataset.id + '/decide', { decision: 'approve', note: v.note, skip_supervisor: skip }); toast('اعتُمد الطلب — بانتظار الصرف'); rerender();
};
ACT.rqReject = async el => { const v = await askForm('رفض طلب القرض', [{ n: 'note', label: 'سبب الرفض', type: 'textarea', req: true }], 'رفض'); if (!v) return; await api('POST', '/api/requests/' + el.dataset.id + '/decide', { decision: 'reject', note: v.note }); toast('رُفض الطلب'); rerender(); };
ACT.rqCancel = async el => { if (!await confirmBox('إلغاء الطلب', 'هل تريد إلغاء هذا الطلب؟', 'إلغاء الطلب')) return; await api('POST', '/api/requests/' + el.dataset.id + '/cancel'); toast('أُلغي الطلب'); rerender(); };
ACT.rqDisburse = async el => {
  const v = await askForm('صرف القرض', [{ n: 'date', label: 'تاريخ الصرف', type: 'date', value: todayStr(), req: true }, { n: 'file', label: 'صورة إيصال التحويل (اختياري)', type: 'file', full: true, hint: 'صورة أو PDF، حتى 4 ميجابايت — تُحفظ مع القرض ويراها العضو ومشرفه.' }], 'تأكيد الصرف', 'سيُسجَّل قيد صرف في السجل المالي، ويُنشأ جدول الأقساط تلقائياً بدون فوائد.');
  if (!v) return; const att = await uploadFile(v.file); const r = await api('POST', '/api/requests/' + el.dataset.id + '/disburse', { date: v.date, attachment_id: att ? att.id : undefined }); toast(r.warning ? 'تم الصرف — ' + r.warning : 'تم صرف القرض وإنشاء جدول الأقساط'); rerender();
};
/* ===== طلب قرض (عضو) ===== */
PAGES.newloan = {
  title: 'طلب قرض', roles: ['member'],
  async render() {
    const f = await api('GET', '/api/members/' + S.user.member_id), s = S.settings, block = !f.eligible ? 'لا يُصرف قرض قبل انقضاء ' + (f.member.rejoined ? s.wait_rejoin_months : s.wait_new_months) + ' أشهر من الالتحاق بالصندوق — يحق لك الاقتراض ابتداءً من ' + ddate(f.eligible_from) + '.' : f.has_open_request ? 'لديك طلب قرض قيد الإجراء حالياً.' : f.overdue_count ? 'لديك أقساط متأخرة — سدّدها قبل تقديم طلب جديد.' : f.cycle_block ? f.cycle_block + '.' : f.available <= 0 ? 'لا يوجد رصيد متاح للاقتراض حالياً.' : '';
    return html`<div class="grid g-main"><div class="card"><h3>تقديم طلب قرض</h3>
      <div class="kv" style="margin-bottom:16px"><div><span>سقف القرض</span><b>${money(f.cap)}</b></div><div><span>المتبقي من قروضك</span><b>${money(f.outstanding)}</b></div><div><span>المتاح لك</span><b class="pos">${money(f.available)}</b></div></div>
      ${block ? html`<div class="callout red">${ico('alert')}<div>${block}</div></div>` : html`<form id="lnForm"><div class="fgrid"><div class="fld"><label>المبلغ المطلوب (ريال)</label><input id="ln_a" type="number" min="${s.min_loan}" max="${f.available}" step="1" required inputmode="decimal"></div>
      <div class="fld"><label>مدة السداد بالأشهر (حتى ${f.max_months})</label><input id="ln_m" type="number" min="1" max="${f.max_months}" value="${f.max_months}" required inputmode="numeric"></div><div class="fld full"><label>سبب الطلب (اختياري)</label><textarea id="ln_r" rows="2"></textarea></div></div>
      <div class="callout green" id="lnHint" style="margin-top:14px">أدخل المبلغ لحساب القسط الشهري</div><button class="btn primary" type="submit">إرسال الطلب</button></form>`}</div>
      <div class="card"><h3>شروط القرض</h3><ul style="padding-inline-start:20px;display:grid;gap:8px"><li><b>بدون أي فوائد</b> — تسدد ما اقترضته فقط.</li><li>مبلغ القرض من ${money(s.min_loan)} ريال حتى ${money(s.share_loan_value)} ريال عن السهم الواحد (سقفك ${money(f.cap)}).</li><li>عدد الطلبات مفتوح — يحدّه فقط رصيدك المتاح للاقتراض (سقفك ناقص قروضك القائمة).</li><li>أقصى مدة سداد لفئتك (${f.tier.name}): ${f.max_months} شهراً (${f.tier.key === 'regular' ? 'سنة' : 'سنة ونصف'}).</li><li>أول قسط في نهاية الشهر التالي للاستلام، ويحق لك السداد المبكر أو دفع مبلغ إضافي.</li><li>يمر الطلب بتوصية المشرف ثم اعتماد مجلس الأمناء ثم الصرف.</li><li>يستمر الاشتراك الشهري (${money(f.monthly)} ريال) مع القسط.</li><li>لا تُقبل طلبات جديدة مع وجود أقساط متأخرة.</li></ul></div></div>
      <div class="card"><h3>طلباتي السابقة</h3>${table('myreqs', { rows: f.requests, search: false, empty: 'لا توجد طلبات', cols: [{ k: 'id', t: '#' }, { k: 'amount', t: 'المبلغ', num: true }, { k: 'months', t: 'الأشهر', num: true }, { k: 'created_at', t: 'التاريخ', r: r => ddate(r.created_at) }, { k: 'status', t: 'الحالة', r: r => badge(r.status) }, { k: 'admin_at', t: 'قرار مجلس الأمناء', r: adminDecision }] })}</div>`;
  },
  after() {
    const form = $('#lnForm'); if (!form) return; const upd = () => { const a = +$('#ln_a').value, m = +$('#ln_m').value; if (a && m) { const p = planInst(a, m); $('#lnHint').textContent = p.last !== p.installment ? `القسط الشهري ${money(p.installment)} ريال لمدة ${p.months - 1} أشهر، والقسط الأخير ${money(p.last)} ريال (إجمالي ${money(a)} ريال بدون فوائد)` : `القسط الشهري ${money(p.installment)} ريال لمدة ${p.months} شهراً (بدون فوائد)`; } else $('#lnHint').textContent = 'أدخل المبلغ لحساب القسط الشهري'; };
    $('#ln_a').addEventListener('input', upd); $('#ln_m').addEventListener('input', upd);
    form.addEventListener('submit', async e => { e.preventDefault(); try { await api('POST', '/api/requests', { amount: +$('#ln_a').value, months: +$('#ln_m').value, reason: $('#ln_r').value }); toast('تم إرسال طلبك'); rerender(); } catch (err) { fail(err); } });
  }
};

/* ===== القروض والأقساط ===== */
PAGES.loans = {
  title: 'القروض والأقساط', roles: ['admin', 'supervisor'],
  async render() {
    const [{ loans }, groups, sch] = await Promise.all([api('GET', '/api/loans'), isAdmin() ? loadGroups() : [], api('GET', '/api/loans-schedule')]);
    const cnt = k => loans.filter(l => l.state === k).length;
    return html`<div class="grid g4" style="margin-bottom:16px">${stat('coins', 'إجمالي القروض', loans.length, money(loans.reduce((a, l) => a + l.principal, 0)) + ' ريال')}${stat('clock', 'قائمة', cnt('active'), '', 'gold')}${stat('alert', 'متأخرة', cnt('late'), '', cnt('late') ? 'no' : '')}${stat('check', 'مسددة', cnt('closed'), '', 'ok')}</div>
    <div class="card">${table('loans', { rows: loans, pageSize: 20, sort: 'start_date', dir: -1, exportName: 'القروض', placeholder: 'بحث باسم المقترض',
      filters: [{ k: 'state', label: 'الحالة', opts: [['active', 'قائم'], ['late', 'متأخر'], ['closed', 'مسدد']] }, ...(isAdmin() ? [{ k: 'group_id', label: 'المجموعة', opts: groups.map(g => [g.id, g.name]) }] : []), { k: 'source', label: 'المصدر', opts: [['legacy', 'مرحَّل'], ['new', 'جديد']] }],
      totals: rows => ['الإجمالي', '', '', fmt(rows.reduce((a, r) => a + r.principal, 0)), '', '', '', '', fmt(rows.reduce((a, r) => a + r.repaid, 0)), fmt(rows.reduce((a, r) => a + r.remaining, 0)), '', ''],
      rowAttr: r => `data-act="loanOpen" data-id="${r.id}"`, rowCls: r => 'clk ' + (r.state === 'late' ? 'late-row' : ''),
      cols: [{ k: 'id', t: '#' }, { k: 'name', t: 'المقترض', r: r => html`<a class="clicky" href="#/member/${r.member_id}">${r.name}</a>` }, { k: 'group_id', t: 'م', r: r => r.group_id }, { k: 'principal', t: 'المبلغ', num: true }, { k: 'months', t: 'الأشهر', num: true }, { k: 'installment', t: 'القسط', num: true, r: r => html`${fmt(r.installment)}${r.last_installment != null && r.last_installment !== r.installment && r.months > 1 ? html`<div class="hint">الأخير ${fmt(r.last_installment)}</div>` : ''}` },
        { k: 'start_date', t: 'الصرف', r: r => ddate(r.start_date) }, { k: 'end_month', t: 'ينتهي', r: r => ymLabel(r.end_month) }, { k: 'repaid', t: 'المسدد', num: true }, { k: 'remaining', t: 'المتبقي', num: true }, { k: 'next_due', t: 'القسط التالي', r: r => r.next_due ? ymLabel(r.next_due) : '—' },
        { k: 'state', t: 'الحالة', r: r => badge(r.state === 'closed' ? 'closed' : r.state === 'late' ? 'late' : 'active', r.state === 'closed' ? 'مسدد' : r.state === 'late' ? 'متأخر' : 'قائم') }] })}
      ${sch.rows.length ? html`<h3 style="margin:22px 0 10px">الأقساط المستحقة بالأشهر والادخار وإجمالي المطلوب</h3><div class="twrap"><table><thead><tr><th>الشهر</th><th class="num">عدد الأقساط</th><th class="num">أقساط القروض</th><th class="num">الادخار</th><th class="num">إجمالي المطلوب</th></tr></thead><tbody>${sch.rows.map(r => html`<tr class="${r.ym === 'late' ? 'late-row' : ''}"><td>${r.ym === 'late' ? 'متأخرة من أشهر سابقة' : ymLabel(r.ym)}</td><td class="num">${r.n}</td><td class="num">${fmt(r.amt)}</td><td class="num">${r.ym === 'late' ? '—' : fmt(r.savings)}</td><td class="num"><b>${fmt(r.total)}</b></td></tr>`)}</tbody><tfoot><tr><th>الإجمالي</th><th class="num">${sch.total.n}</th><th class="num">${fmt(sch.total.amt)}</th><th class="num">${fmt(sch.total.savings)}</th><th class="num">${fmt(sch.total.total)}</th></tr></tfoot></table></div><p class="hint">الادخار = أسهم الأعضاء النشطين × الاشتراك الشهري، ويُحسب للأشهر القادمة بافتراض بقاء الأسهم الحالية.</p>` : ''}
      <p class="hint" style="margin-top:10px">الأقساط التي استحقت قبل بداية التشغيل (${ymLabel(S.settings.golive_month)}) رُحِّلت كمسددة وفق قاعدة الزمن المعتمدة في النظام القديم — راجع «مراجعة البيانات».</p></div>`;
  }
};
ACT.loanOpen = async (el, e) => {
  if (e.target.closest('a')) return; const r = await api('GET', '/api/loans/' + el.dataset.id), l = r.loan, cur = curYM();
  await dialog({ title: `قرض #${l.id} — ${r.member.name}`, wide: true, body: `<div class="kv" style="margin-bottom:14px"><div><span>المبلغ</span><b>${money(l.principal)}</b></div><div><span>المدة</span><b>${l.months} شهراً</b></div><div><span>القسط</span><b>${money(l.installment)}</b></div>${r.schedule.length > 1 && r.schedule[r.schedule.length - 1].amount !== l.installment ? `<div><span>القسط الأخير</span><b>${money(r.schedule[r.schedule.length - 1].amount)}</b></div>` : ''}<div><span>الصرف</span><b>${ddate(l.start_date)}</b></div></div>${r.receipt ? `<p style="margin-bottom:12px"><a class="btn sm ghost" target="_blank" href="/api/attachments/${r.receipt.id}">${ico('clip').s} إيصال الصرف</a></p>` : ''}
    <div class="twrap sched"><table><thead><tr><th>#</th><th>الاستحقاق</th><th class="num">المبلغ</th><th>الحالة</th></tr></thead><tbody>${r.schedule.map(i => { const late = i.status === 'due' && i.due_month < cur; return `<tr class="${late ? 'late-row' : ''}"><td>${i.no}</td><td>${esc(ymLabel(i.due_month))}</td><td class="num">${money(i.amount)}</td><td>${(late ? badge('late') : badge(i.status)).s}</td></tr>`; }).join('')}</tbody></table></div>
    <div class="dlg-actions"><a class="btn ghost" href="#/member/${esc(l.member_id)}" data-close>ملف العضو</a><button class="btn primary" data-close>إغلاق</button></div>` });
};

/* ===== الكشف الشهري ===== */
const MON = { ym: '', group: '' };
PAGES.monthly = {
  title: 'الكشف الشهري والتحصيل', roles: ['admin', 'supervisor'],
  async render(arg, q) {
    const gl = S.settings.golive_month, cur = curYM(); if (!MON.ym || MON.ym < gl) MON.ym = cur; if (q.ym) MON.ym = q.ym; if (q.group != null && q.group !== '') MON.group = q.group; if (q.group === '') MON.group = '';
    const months = []; for (let m = gl; m <= cur; m = addYM(m, 1)) months.push(m); if (!months.includes(MON.ym)) MON.ym = cur;
    const g = isSup() ? S.user.group_id : MON.group, pills = html`<div class="pills" role="tablist">${months.slice(-18).reverse().map(m => html`<a class="pill ${m === MON.ym ? 'on' : ''}" href="#/monthly?ym=${m}${isAdmin() ? '&group=' + (MON.group || '') : ''}">${ymLabel(m)}</a>`)}</div>`;
    const v = await api('GET', '/api/monthly' + qs({ ym: MON.ym, group: g }));
    if (!g) return html`${pills}<div class="callout">${ico('cal')}<div>اختر مجموعة لمراجعة كشفها. يُسجَّل السداد من المشرف، ثم يُرسل الكشف لمجلس الأمناء، وتعتمده فيُرحَّل إلى السجل المالي (لا تُحذف القيود عند الإلغاء — تُعكس بقيد موثّق).</div></div>
      <div class="card">${table('mon-over', { rows: v.groups, search: false, pageSize: 20, rowAttr: r => `data-href="#/monthly?ym=${MON.ym}&group=${r.id}"`, rowCls: () => 'clk', exportName: 'الكشف الشهري ' + MON.ym,
        totals: rows => ['الإجمالي', '', fmt(rows.reduce((a, r) => a + r.total, 0)), fmt(rows.reduce((a, r) => a + r.collected, 0)), '', ''],
        cols: [{ k: 'name', t: 'المجموعة' }, { k: 'supervisor_name', t: 'المشرف' }, { k: 'total', t: 'المستحق', num: true }, { k: 'collected', t: 'المسجّل سداده', num: true }, { k: 'pct', t: 'الإنجاز', s: r => r.total ? r.collected / r.total : 0, r: r => html`<div style="min-width:90px"><div class="prog"><i style="width:${r.total ? Math.round(r.collected / r.total * 100) : 0}%"></i></div></div>` }, { k: 'status', t: 'الحالة', r: r => r.status === 'approved' ? badge('approved', 'معتمد') : r.status === 'submitted' ? badge('submitted') : badge('open', 'قيد التحصيل') }] })}</div>`;
    const rem = v.remittance, st = rem.status, editable = st === 'open';
    const groups = isAdmin() ? await loadGroups() : [];
    return html`${pills}${isAdmin() ? html`<div class="actions-bar"><a class="btn ghost" href="#/monthly?ym=${MON.ym}&group=">${ico('left')} كل المجموعات</a></div>` : ''}
    <div class="grid g4" style="margin-bottom:16px">${stat('coins', 'إجمالي المستحق', money(v.total), ymLabel(MON.ym))}${stat('check', 'المسجّل سداده', money(v.collected), v.rows.filter(r => r.state !== 'unpaid').length + ' من ' + v.rows.length + ' عضو', 'ok')}${stat('clock', 'المتبقي تحصيله', money(v.total - v.collected), '', v.total - v.collected ? 'gold' : '')}${stat('shield', 'حالة الكشف', st === 'approved' ? 'معتمد' : st === 'submitted' ? 'مُرسل لمجلس الأمناء' : 'مفتوح', rem.approved_at ? 'اعتُمد ' + dtime(rem.approved_at) : '', st === 'approved' ? 'ok' : 'navy')}</div>
    ${rem.note && st === 'open' ? html`<div class="callout red">${ico('alert')}<div>أُعيد الكشف من مجلس الأمناء: ${rem.note}</div></div>` : ''}
    <div class="card"><div class="card-h"><h3>${groups.length ? groups.find(x => x.id === g).name : 'كشف المجموعة'} — ${ymLabel(MON.ym)}</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${editable ? html`<button class="btn sm" data-act="markAll" data-paid="1">${ico('check')} تحديد الجميع</button><button class="btn sm ghost" data-act="markAll" data-paid="0">إلغاء الجميع</button><button class="btn sm primary" data-act="submitRem">${ico('file')} إرسال لمجلس الأمناء</button>` : ''}
      ${isAdmin() && st === 'submitted' ? html`<button class="btn sm primary" data-act="approveRem">${ico('check')} اعتماد وترحيل</button><button class="btn sm ghost" data-act="returnRem">إرجاع للمشرف</button>` : ''}${isAdmin() && st === 'approved' ? html`<button class="btn sm danger" data-act="reopenRem">إعادة فتح (عكس القيود)</button>` : ''}
      ${v.att ? html`<a class="btn sm ghost" target="_blank" href="/api/attachments/${v.att.id}">${ico('clip')} الحوالة</a>` : ''}</div></div>
      ${table('mon-det', { rows: v.rows, pageSize: 40, placeholder: 'بحث بالاسم', exportName: 'كشف ' + g + ' ' + MON.ym, sort: 'id',
        totals: rows => ['الإجمالي', '', '', fmt(rows.reduce((a, r) => a + r.savings, 0)), fmt(rows.reduce((a, r) => a + r.inst_amt, 0)), fmt(rows.reduce((a, r) => a + r.total, 0)), '', ''],
        cols: [{ k: 'id', t: 'العضوية' }, { k: 'name', t: 'الاسم', r: r => html`<a class="clicky" href="#/member/${r.id}">${r.name}</a>` }, { k: 'shares', t: 'أسهم', num: true }, { k: 'savings', t: 'ادخار', num: true }, { k: 'inst_amt', t: 'أقساط', num: true, r: r => html`${fmt(r.inst_amt)}${r.carried ? html` <span class="badge b-no" title="أقساط مرحَّلة من أشهر سابقة">+${r.carried} متأخر</span>` : ''}` }, { k: 'total', t: 'الإجمالي', num: true },
          { k: 'state', t: 'الحالة', r: r => html`${badge(r.state)}${r.notice ? html`<span class="badge gold" title="أشعر العضو بالسداد">أشعر بالسداد</span>${r.notice.attachment_id ? html` <a class="btn sm ghost" target="_blank" href="/api/attachments/${r.notice.attachment_id}">${ico('clip')} عرض الإيصال</a>` : ''}` : ''}` },
          { k: 'act', t: 'تسجيل', sort: false, r: r => !editable ? '' : r.state === 'unpaid' ? html`<button class="btn sm primary" data-act="mark" data-id="${r.id}" data-paid="1">${ico('check')} سدّد</button>` : html`<button class="btn sm ghost" data-act="mark" data-id="${r.id}" data-paid="0">تراجع</button>` }] })}
      <p class="hint" style="margin-top:12px">لا يُسجَّل سداد قبل بداية التشغيل أو لشهر مستقبلي. الأقساط المتأخرة تُرحَّل تلقائياً إلى أول كشف يُعدّ بعدها. بعد الإرسال لا يمكن تعديل الكشف إلا بإرجاعه من مجلس الأمناء.</p></div>`;
  }
};
const monBody = o => ({ ym: MON.ym, group: isSup() ? S.user.group_id : MON.group, ...o });
ACT.mark = async el => { await api('POST', '/api/collections/mark', monBody({ member_id: el.dataset.id, paid: el.dataset.paid === '1' })); rerender(); };
ACT.markAll = async el => { const r = await api('POST', '/api/collections/mark-all', monBody({ paid: el.dataset.paid === '1' })); toast(el.dataset.paid === '1' ? 'سُجّل سداد ' + r.n + ' عضواً' : 'أُلغي التحديد'); rerender(); };
ACT.submitRem = async () => {
  const v = await askForm('إرسال الكشف لمجلس الأمناء', [{ n: 'file', label: 'صورة الحوالة / الإيصال', req: true, full: true, type: 'file', hint: 'إجباري — PNG أو JPG أو PDF حتى 4 ميجابايت' }], 'إرسال', 'بعد الإرسال لن تتمكن من تعديل الكشف.'); if (!v) return;
  const att = await uploadFile(v.file); await api('POST', '/api/remittances/submit', monBody({ attachment_id: att ? att.id : undefined })); toast('أُرسل الكشف لمجلس الأمناء'); rerender();
};
ACT.approveRem = async () => { if (!await confirmBox('اعتماد الكشف', 'سيُرحَّل الادخار والأقساط المسجّلة إلى السجل المالي وتُحدَّث أرصدة الأعضاء. المتابعة؟', 'اعتماد وترحيل')) return; const r = await api('POST', '/api/remittances/approve', monBody({})); toast(`اعتُمد الكشف — ${money(r.total)} ريال لـ ${r.members} عضواً`); rerender(); };
ACT.returnRem = async () => { const v = await askForm('إرجاع الكشف للمشرف', [{ n: 'note', label: 'سبب الإرجاع', type: 'textarea', req: true }], 'إرجاع'); if (!v) return; await api('POST', '/api/remittances/reject', monBody(v)); toast('أُعيد الكشف'); rerender(); };
ACT.reopenRem = async () => { const v = await askForm('إعادة فتح كشف معتمد', [{ n: 'reason', label: 'السبب (يُسجَّل في التدقيق)', type: 'textarea', req: true }], 'عكس وإعادة فتح', 'ستُعكس قيود الشهر بقيود موثّقة ولن يُمحى أي سجل، وتعود الأقساط مستحقة.'); if (!v) return; const r = await api('POST', '/api/remittances/reopen', monBody(v)); toast('عُكست ' + r.reversed + ' قيداً'); rerender(); };

/* ===== المطابقة الشهرية ===== */
const REC = { ym: '' };
PAGES.recon = {
  title: 'المطابقة المالية الشهرية', roles: ['admin', 'supervisor'],
  async render(arg, q) {
    const gl = S.settings.golive_month, cur = curYM(); REC.ym = q.ym || REC.ym || cur; const months = []; for (let m = gl; m <= cur; m = addYM(m, 1)) months.push(m);
    const r = await api('GET', '/api/reconciliation?ym=' + REC.ym), t = r.totals;
    return html`<div class="pills">${months.slice(-18).reverse().map(m => html`<a class="pill ${m === REC.ym ? 'on' : ''}" href="#/recon?ym=${m}">${ymLabel(m)}</a>`)}</div>
    <div class="grid g4" style="margin-bottom:16px">${stat('coins', 'المتوقع تحصيله', money(t.expected))}${stat('check', 'المسجّل مدفوعاً', money(t.marked), '', 'ok')}${stat('book', 'المرحَّل بالدفتر', money(t.ledger), '', 'navy')}${stat('alert', 'مجموعات بها فروقات', t.mismatches, '', t.mismatches ? 'no' : 'ok')}</div>
    <div class="callout">${ico('scale')}<div><b>فرق التحصيل</b> = المتوقع − المسجّل سداده (مبالغ لم تُحصَّل بعد). <b>فرق الدفتر</b> = المسجّل سداده − ما رُحِّل فعلاً في السجل المالي بعد الاعتماد (يجب أن يكون صفراً دائماً).</div></div>
    <div class="card">${table('recon', { rows: r.rows, search: false, pageSize: 20, exportName: 'مطابقة ' + REC.ym, totals: rows => ['الإجمالي', '', fmt(t.expected), fmt(t.marked), fmt(t.ledger), '', fmt(rows.reduce((a, x) => a + x.diff_collection, 0)), fmt(rows.reduce((a, x) => a + x.diff_ledger, 0))],
      cols: [{ k: 'name', t: 'المجموعة' }, { k: 'supervisor', t: 'المشرف' }, { k: 'expected', t: 'المتوقع', num: true }, { k: 'marked', t: 'المسجّل مدفوعاً', num: true }, { k: 'ledger', t: 'المرحَّل بالدفتر', num: true }, { k: 'status', t: 'الحالة', r: r => r.status === 'approved' ? badge('approved', 'معتمد') : r.status === 'submitted' ? badge('submitted') : badge('open', 'مفتوح') },
        { k: 'diff_collection', t: 'فرق التحصيل', num: true, r: r => r.diff_collection ? html`<span class="neg">${fmt(r.diff_collection)}</span>` : html`<span class="pos">0</span>` }, { k: 'diff_ledger', t: 'فرق الدفتر', num: true, r: r => r.diff_ledger ? badge('late', fmt(r.diff_ledger)) : html`<span class="pos">0</span>` }] })}</div>`;
  }
};

/* ===== المتأخرات ===== */
PAGES.arrears = {
  title: 'متابعة المتأخرات', roles: ['admin', 'supervisor'],
  async render() {
    const { rows, members } = await api('GET', '/api/arrears'), groups = isAdmin() ? await loadGroups() : [];
    const sum = k => members.reduce((a, r) => a + r[k], 0), a7 = members.filter(r => r.article7).length;
    const gf = isAdmin() ? [{ k: 'group_id', label: 'المجموعة', opts: groups.map(g => [g.id, g.name]) }] : [];
    return html`<div class="grid g4" style="margin-bottom:16px">${stat('users', 'أعضاء متأخرون', members.length, '', members.length ? 'no' : 'ok')}${stat('wallet', 'اشتراكات متأخرة', money(sum('savings')), '', sum('savings') ? 'no' : 'ok')}${stat('coins', 'أقساط متأخرة', money(sum('inst')), rows.length + ' قسط', sum('inst') ? 'no' : 'ok')}${stat('alert', 'يستحق المخالصة', a7, 'المادة 7: شهران متتاليان', a7 ? 'no' : 'ok')}</div>
    <div class="card" style="margin-bottom:16px"><div class="card-h"><h3>المتأخرون (اشتراكات وأقساط)</h3></div>${table('arrmem', { rows: members.map(r => ({ ...r, flag: r.article7 ? 'yes' : 'no' })), pageSize: 25, exportName: 'المتأخرون', sort: 'count', dir: -1, placeholder: 'بحث', filters: [...gf, { k: 'flag', label: 'المادة 7', opts: [['yes', 'يستحق المخالصة'], ['no', 'أقل من ذلك']] }],
      totals: rs => ['الإجمالي', '', '', '', fmt(rs.reduce((a, r) => a + r.savings, 0)), fmt(rs.reduce((a, r) => a + r.inst, 0)), fmt(rs.reduce((a, r) => a + r.total, 0)), ''],
      cols: [{ k: 'name', t: 'العضو', r: r => html`<a class="clicky" href="#/member/${r.member_id}">${r.name}</a>` }, { k: 'group_id', t: 'م', r: r => r.group_id }, { k: 'count', t: 'عدد الأشهر', num: true }, { k: 'months', t: 'الأشهر', sort: false, r: r => r.months.map(ymLabel).join('، ') }, { k: 'savings', t: 'اشتراكات', num: true }, { k: 'inst', t: 'أقساط', num: true }, { k: 'total', t: 'الإجمالي', num: true },
        { k: 'flag', t: 'الإجراء', r: r => r.article7 ? html`<span class="badge b-no">يستحق المخالصة (المادة 7)</span>` : html`<span class="badge b-wait">متابعة</span>` }], empty: 'لا توجد متأخرات 🎉' })}</div>
    <div class="card"><div class="card-h"><h3>تفاصيل الأقساط المتأخرة</h3></div>${table('arrears', { rows, pageSize: 25, exportName: 'المتأخرات', sort: 'months_late', dir: -1, placeholder: 'بحث', filters: isAdmin() ? [{ k: 'group_id', label: 'المجموعة', opts: groups.map(g => [g.id, g.name]) }] : [],
      totals: rs => ['الإجمالي', '', '', '', fmt(rs.reduce((a, r) => a + r.amount, 0)), ''],
      cols: [{ k: 'name', t: 'العضو', r: r => html`<a class="clicky" href="#/member/${r.member_id}">${r.name}</a>` }, { k: 'group_id', t: 'م', r: r => r.group_id }, { k: 'loan_id', t: 'قرض', r: r => '#' + r.loan_id }, { k: 'no', t: 'القسط', num: true }, { k: 'amount', t: 'المبلغ', num: true }, { k: 'due_month', t: 'الاستحقاق', r: r => ymLabel(r.due_month) }, { k: 'months_late', t: 'التأخر', num: true, r: r => badge('late', r.months_late + ' شهر') },
        { k: 'n', t: '', sort: false, r: r => html`<button class="btn sm ghost" data-act="addNote" data-et="payment" data-eid="${r.inst_id}">${ico('msg')} ملاحظة</button>` }], empty: 'لا توجد أقساط متأخرة 🎉' })}</div>`;
  }
};

/* ===== تسليم نهاية الدورة ===== */
PAGES.cycles = {
  title: 'تسليم نهاية الدورة', roles: ['admin', 'supervisor'],
  async render() {
    const rows = await api('GET', '/api/cycle-closures');
    CY = rows;
    const st = r => r.delivered_at ? 'done' : r.member_status !== 'active' ? 'gone' : 'wait';
    return html`<div class="callout">${ico('coins')}<div>عند انتهاء دورة الأسهم (${S.settings.cycle_years} سنوات) يُسلَّم العضو <b>${money(S.settings.cycle_payout_per_share)}</b> ريال عن كل سهم قبل نهاية الشهر التالي، ويُخصم منها المتبقي من قروضه. ما زاد من الاشتراكات يبقى في رصيده حتى انسحابه.</div></div>
    <div class="card"><div class="card-h"><h3>الدورات المنتهية</h3></div>${table('cyc', { rows: rows.map(r => ({ ...r, st: st(r), due: r.delivered_at ? r.entitlement : r.preview ? r.preview.entitlement : 0 })), pageSize: 20, exportName: 'تسليم_نهاية_الدورة', empty: 'لم تنتهِ أي دورة بعد', filters: [{ k: 'st', label: 'التسليم', opts: [['wait', 'بانتظار التسليم'], ['done', 'سُلِّم'], ['gone', 'منسحب']] }],
      cols: [{ k: 'name', t: 'العضو', r: r => html`<a class="clicky" href="#/member/${r.member_id}">${r.name}</a>` }, { k: 'group_id', t: 'م' }, { k: 'start_ym', t: 'بداية الدورة', r: r => ymLabel(r.start_ym) }, { k: 'end_ym', t: 'نهاية الدورة', r: r => ymLabel(r.end_ym) }, { k: 'shares', t: 'الأسهم', num: true }, { k: 'due', t: 'المستحق الفعلي', num: true, r: r => html`${fmt(r.due)}${r.st !== 'gone' && r.due < r.payout ? html`<div class="hint">من ${fmt(r.payout)} — بقدر الادخار</div>` : ''}` },
        { k: 'offset_amount', t: 'خصم القرض', num: true, r: r => fmt(r.delivered_at ? r.offset_amount : r.preview ? r.preview.offset : 0) }, { k: 'net_paid', t: 'الصافي للعضو', num: true, r: r => html`<b class="pos">${fmt(r.delivered_at ? r.net_paid : r.preview ? r.preview.net : 0)}</b>` },
        { k: 'st', t: 'التسليم', r: r => r.st === 'done' ? badge('approved', 'سُلِّم ' + ddate(r.delivered_at)) : r.st === 'gone' ? badge('muted', 'صُفّي بالانسحاب') : html`${badge(r.preview.late ? 'no' : 'pending', r.preview.late ? 'تجاوز الموعد' : 'بانتظار التسليم')}<div class="hint">آخر موعد ${ddate(r.due_by)}</div>` },
        { k: 'act', t: 'إجراء', sort: false, r: r => r.receipt_id ? html`<a class="btn sm ghost" href="/api/attachments/${r.receipt_id}">${ico('clip')} الحوالة</a>` : (isAdmin() && r.st === 'wait' ? html`<button class="btn sm primary" data-act="cycleDeliver" data-id="${r.id}">تسليم</button>` : '') }] })}</div>`;
  }
};
let CY = [];
ACT.cycleDeliver = async el => {
  const id = +el.dataset.id, r = (await api('GET', '/api/cycle-closures')).find(x => x.id === id);
  if (!r || !r.preview) return rerender();
  const p = r.preview;
  const info = 'المستحق ' + money(p.entitlement) + ' ريال' + (p.short > 0 ? ' (أقل من ' + money(r.payout) + ' لأن رصيد الادخار لا يكفي)' : '') + '، يُخصم منه للقرض ' + money(p.offset) + '، والصافي للعضو ' + money(p.net) + ' ريال.' + (p.remaining > 0 ? ' يبقى على العضو ' + money(p.remaining) + ' ريال ويُمنع من قرض جديد حتى سداده.' : '') + ' لا يمكن التراجع بعد الاعتماد.';
  const v = await askForm('تسليم نهاية الدورة — ' + r.name, p.net > 0 ? [{ n: 'file', label: 'صورة الحوالة للعضو', type: 'file', req: true, full: true, hint: 'إجباري — PNG أو JPG أو PDF حتى 4 ميجابايت' }] : [], 'اعتماد التسليم', info);
  if (!v) return;
  const att = v.file ? (await uploadFile(v.file)).id : undefined;
  await api('POST', '/api/cycle-closures/' + id + '/deliver', { attachment_id: att, expected_net: p.net }); toast('تم التسليم — الصافي ' + money(p.net) + ' ريال'); rerender();
};

/* ===== الانسحاب والتصفية ===== */
PAGES.withdrawals = {
  title: 'الانسحاب والتصفية', roles: ['admin', 'supervisor'],
  async render() {
    const { withdrawals } = await api('GET', '/api/withdrawals');
    return html`<div class="callout">${ico('exit')}<div><b>التصفية:</b> تُسوّى خلال مدة أقصاها شهران من تاريخ الطلب (تُضبط من الإعدادات)، <br> الصافي = الادخار + رسوم التأسيس − القروض القائمة. عند الاعتماد يُسجَّل قيد تصفية في السجل المالي، ويصبح العضو منسحباً وتُغلق جلساته. لا يُحذف أي تاريخ مالي.</div></div>
    <div class="card"><div class="card-h"><h3>طلبات الانسحاب</h3><button class="btn primary sm" data-act="newWd">${ico('plus')} تسجيل طلب انسحاب</button></div>${table('wd', { rows: withdrawals, pageSize: 20, sort: 'id', dir: -1, exportName: 'الانسحابات', filters: [{ k: 'status', label: 'الحالة', opts: [['pending', 'قيد المراجعة'], ['approved', 'معتمد'], ['rejected', 'مرفوض']] }],
      cols: [{ k: 'id', t: '#' }, { k: 'name', t: 'العضو', r: r => html`<a class="clicky" href="#/member/${r.member_id}">${r.name}</a>` }, { k: 'group_id', t: 'م', r: r => r.group_id }, { k: 'savings', t: 'له (ادخار)', num: true }, { k: 'sub_fee', t: 'اشتراك', num: true }, { k: 'loans_out', t: 'عليه (قروض)', num: true }, { k: 'net', t: 'الصافي', num: true, r: r => html`<b class="${r.net >= 0 ? 'pos' : 'neg'}">${fmt(r.net)}</b><div class="hint">${r.net >= 0 ? 'يُصرف للعضو' : 'مستحق للصندوق'}</div>` },
        { k: 'requested_at', t: 'التاريخ', r: r => ddate(r.requested_at) }, { k: 'refund_due', t: 'آخر موعد للتسوية', r: r => r.status === 'pending' ? html`${ddate(r.refund_due)} ${r.refund_overdue ? badge('no', 'تجاوز المدة') : ''}` : '—' }, { k: 'status', t: 'الحالة', r: r => badge(r.status) },
        { k: 'rc', t: 'الحوالات', sort: false, r: r => html`${r.dues_receipt_id ? html`<a class="btn sm ghost" href="/api/attachments/${r.dues_receipt_id}">${ico('clip')} حوالة المستحقات</a>` : (r.status === 'pending' && r.net < 0 ? badge('late', 'بانتظار حوالة المشرف') : '')}${r.payout_receipt_id ? html` <a class="btn sm ghost" href="/api/attachments/${r.payout_receipt_id}">${ico('clip')} حوالة التصفية</a>` : ''}` },
        { k: 'act', t: 'إجراء', sort: false, r: r => isAdmin() && r.status === 'pending' ? html`<button class="btn sm primary" data-act="wdOk" data-id="${r.id}">اعتماد</button> <button class="btn sm ghost" data-act="wdNo" data-id="${r.id}">رفض</button>` : (isSup() && r.status === 'pending' && r.net < 0 ? html`<button class="btn sm primary" data-act="wdDues" data-id="${r.id}">${r.dues_receipt_id ? 'استبدال الحوالة' : 'إرفاق الحوالة'}</button>` : '') }] })}</div>`;
  }
};
ACT.newWd = async () => {
  const v = await askForm('تسجيل طلب انسحاب', [{ n: 'm', label: 'العضو (رقم العضوية — الاسم)', type: 'list', opts: await memberOpts(), req: true, full: true, placeholder: 'ابحث بالاسم أو الرقم' }, { n: 'reason', label: 'السبب', type: 'textarea', full: true }], 'عرض المستحقات', 'ستظهر مستحقات العضو (ما له وما عليه والصافي) للمراجعة قبل تسجيل الطلب.');
  if (!v) return; const mid = pickId(v.m), f = await api('GET', '/api/members/' + mid);
  const wc = await wdConfirm(f, f.member.name); if (!wc) return;
  const att = await uploadFile(wc.file);
  const r = await api('POST', '/api/withdrawals', { member_id: mid, reason: v.reason, attachment_id: att ? att.id : undefined }); toast('سُجّل الطلب — الصافي ' + money(r.net) + ' ريال'); rerender();
};
ACT.wdOk = async el => {
  const id = +el.dataset.id; let w, f;
  try { w = (await api('GET', '/api/withdrawals')).withdrawals.find(x => x.id === id); f = await api('GET', '/api/members/' + w.member_id); } catch (e) { return toast(e.message, 'err'); }
  const net = f.net_settlement, warn = 'سيُرحَّل قيد التصفية ويصبح العضو منسحباً وتُعطَّل حساباته. لا يمكن التراجع إلا بتسوية موثّقة.';
  let attId;
  if (net > 0) {
    const v = await askForm('اعتماد التصفية — حوالة للعضو', [{ n: 'file', label: 'صورة حوالة التصفية للعضو', type: 'file', req: true, full: true, hint: 'إجباري — PNG أو JPG أو PDF حتى 4 ميجابايت' }], 'اعتماد التصفية', 'للعضو مستحقات صافية ' + money(net) + ' ريال تُحوَّل له. أرفق صورة الحوالة قبل الاعتماد. ' + warn);
    if (!v) return; attId = (await uploadFile(v.file)).id;
  } else if (net < 0 && !w.dues_receipt_id) {
    const v = await askForm('اعتماد التصفية — حوالة المستحقات', [{ n: 'file', label: 'صورة حوالة المستحقات على العضو', type: 'file', req: true, full: true, hint: 'لم يرفقها المشرف بعد — PNG أو JPG أو PDF' }], 'اعتماد التصفية', 'على العضو ' + money(Math.abs(net)) + ' ريال للصندوق ولم تُرفق حوالتها. ' + warn);
    if (!v) return; attId = (await uploadFile(v.file)).id;
  } else {
    const ok = await dialog({ title: 'اعتماد الانسحاب', body: '<p>' + esc(warn) + '</p>' + (net < 0 ? '<div class="callout green" style="margin:10px 0"><div>على العضو <b>' + money(Math.abs(net)) + ' ريال</b> للصندوق — حوالة المشرف مرفقة: <a class="btn sm ghost" href="/api/attachments/' + w.dues_receipt_id + '">' + ico('clip').s + ' عرض الحوالة</a></div></div>' : '') + '<p>المتابعة؟</p><div class="dlg-actions"><button type="button" class="btn ghost" data-close>إلغاء</button><button type="button" class="btn primary" id="wdGo">اعتماد التصفية</button></div>', onOpen: d => $('#wdGo', d).addEventListener('click', () => d._done(true)) });
    if (!ok) return;
  }
  const r = await api('POST', '/api/withdrawals/' + id + '/decide', { decision: 'approve', attachment_id: attId }); toast('اعتُمدت التصفية — الصافي ' + money(r.net)); rerender();
};
ACT.wdDues = async el => {
  const v = await askForm('إرفاق حوالة المستحقات', [{ n: 'file', label: 'صورة حوالة المستحقات على العضو', type: 'file', req: true, full: true, hint: 'إجباري — PNG أو JPG أو PDF حتى 4 ميجابايت' }], 'إرفاق وإبلاغ مجلس الأمناء', 'ستظهر الحوالة لمجلس الأمناء قبل اعتماد التصفية.');
  if (!v) return; const att = await uploadFile(v.file); await api('POST', '/api/withdrawals/' + el.dataset.id + '/dues-receipt', { attachment_id: att.id }); toast('أُرفقت الحوالة وأُبلغ مجلس الأمناء'); rerender();
};
ACT.wdNo = async el => { const v = await askForm('رفض طلب الانسحاب', [{ n: 'note', label: 'السبب', type: 'textarea', req: true }], 'رفض'); if (!v) return; await api('POST', '/api/withdrawals/' + el.dataset.id + '/decide', { decision: 'reject', note: v.note }); toast('رُفض الطلب'); rerender(); };
