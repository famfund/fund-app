'use strict';
/* لوحة التحكم، الأعضاء، الملف المالي، المجموعات */

/* ===== لوحة التحكم ===== */
PAGES.dash = {
  title: () => isAdmin() ? 'لوحة التحكم' : 'لوحة المجموعة', roles: ['admin', 'supervisor'],
  after() { drawSim(); },
  async render(arg, q) {
    const d = await api('GET', '/api/dashboard' + qs({ group: isAdmin() ? q.group : '' })), st = d.stats, a = d.actions, c = d.charts, adm = isAdmin();
    const chips = [['supchange', 'طلبات تغيير المشرف', '#/supchange'], ['requests_new', 'طلبات قروض جديدة', '#/requests'], ['requests_recommended', adm ? 'بانتظار قرار مجلس الأمناء' : 'أوصيت بها', '#/requests'], ['requests_approved', 'معتمدة بانتظار الصرف', '#/requests'], ['shares', adm ? 'طلبات تغيير الأسهم' : 'طلبات أسهم بانتظار توصيتك', '#/shares'], ['withdrawals', 'طلبات انسحاب', '#/withdrawals'], ['cyclepay', 'دورات بانتظار التسليم', '#/cycles'], ['remittances', 'كشوف بانتظار الاعتماد', '#/monthly'], ['notes_open', 'ملاحظات مفتوحة', '#/notes'], ['overdue', 'أقساط متأخرة', '#/arrears']]
      .filter(x => adm || !['requests_recommended', 'requests_approved'].includes(x[0]));
    const mon = c.savingsByMonth.map(x => ymLabel(x.ym).split(' ')[0].slice(0, 4) + ' ' + x.ym.slice(2, 4));
    const rm = [...new Set([...c.loansByMonth.map(x => x.ym), ...c.repay.map(x => x.ym)])].sort();
    const lm = Object.fromEntries(c.loansByMonth.map(x => [x.ym, x.v])), rp = Object.fromEntries(c.repay.map(x => [x.ym, x]));
    const ie = c.incExp.map(x => ymLabel(x.ym).split(' ')[0]);
    const grp = c.groups.slice().sort((x, y) => y.savings - x.savings);
    return html`
    ${adm ? html`<section class="hero"><div><small>متاح للصرف كقروض</small><div class="big">${st.cash_known ? money(st.available_for_loans) : '—'}<em>${st.cash_known ? 'ريال' : ''}</em></div>${st.cash_known ? '' : html`<small style="color:var(--gold)">⚠ الرصيد الافتتاحي للنقد غير مُدخل — أدخله من الإعدادات ليكتمل المركز المالي</small>`}</div>
      <div class="hero-kp"><div><b>${st.cash_known ? money(st.cash) : '—'}</b><span>النقد حسب السجل</span></div><div><b>${money(st.savings + st.fees)}</b><span>إجمالي المدخرات</span></div><div><b>${money(st.outstanding)}</b><span>قروض قائمة</span></div><div><b>${st.cash_known ? money(st.net_position) : '—'}</b><span>صافي المركز المالي</span></div></div></section>`
    : html`<section class="hero"><div><small>${d.group ? 'المجموعة ' + d.group.name : ''} — المشرف ${d.group ? d.group.supervisor_name : ''}</small><div class="big">${money(st.savings)}<em>ريال مدخرات</em></div></div>
      <div class="hero-kp"><div><b>${fmt(st.active_members)}</b><span>أعضاء نشطون</span></div><div><b>${money(st.monthly_subs)}</b><span>اشتراك شهري</span></div><div><b>${money(st.outstanding)}</b><span>قروض قائمة</span></div><div><b>${money(st.overdue_amount)}</b><span>متأخرات</span></div></div></section>`}
    <div class="actions-bar" aria-label="إجراءات تحتاج متابعة">${chips.map(([k, l, h]) => html`<a class="chip ${a[k] ? '' : 'zero'}" href="${h}">${l} <b>${a[k] || 0}</b></a>`)}</div>
    <div class="grid g4" style="margin-bottom:18px">
      ${stat('users', 'الأعضاء النشطون', fmt(st.active_members), fmt(st.withdrawn_members) + ' منسحب', '', '#/members')}
      ${adm ? stat('layers', 'المجموعات / المشرفون', st.groups + ' / ' + st.supervisors, '', '', '#/groups') : stat('coins', 'إجمالي الأسهم', fmt(st.total_shares), '', '')}
      ${stat('cal', 'المطابقة الشهرية', money(st.recon_expected), 'لشهر ' + ymLabel(st.recon_ym), 'gold', '#/recon?ym=' + st.recon_ym)}
      ${stat('wallet', 'إجمالي المدخرات', money(st.savings + st.fees), 'منها رسوم تأسيس ' + money(st.fees), 'ok')}
      ${stat('coins', 'القروض المصروفة', money(st.loans_disbursed), fmt(st.loans_count) + ' قرضاً', 'navy', '#/loans')}
      ${stat('alert', 'المتبقي على الأعضاء', money(st.outstanding), 'قروض قائمة', st.outstanding ? 'no' : '', '#/loans')}
      ${stat('check', 'الأقساط المحصّلة', money(st.installments_collected), st.installments_migrated ? 'مرحَّل كمسدد: ' + money(st.installments_migrated) : '', 'ok')}
      ${adm ? stat('coins', 'متاح للصرف كقروض', st.cash_known ? money(st.available_for_loans) : '—', st.cash_known ? 'حسب سيولة السجل' : 'يتطلب رصيداً افتتاحياً', 'gold') : stat('alert', 'المتأخرات', money(st.overdue_amount), fmt(st.overdue_count) + ' قسط', st.overdue_count ? 'no' : '', '#/arrears')}
      ${adm ? stat('up', 'إجمالي الإيرادات', money(st.income), 'أرباح استثمار ورسوم ودخل آخر', 'ok', '#/ledger') : ''}
      ${adm ? stat('down', 'إجمالي المصروفات', money(st.expense), '', 'no', '#/ledger') : ''}
      ${adm ? stat('trend', 'الاستثمارات', money(st.investments_active), 'أرباح مُحقَّقة ' + money(st.investments_profit), 'gold', '#/invest') : ''}
      ${adm ? stat('scale', 'صافي المركز المالي', st.cash_known ? money(st.net_position) : '—', 'النقد + القروض + الاستثمار − الالتزامات', 'navy') : ''}
    </div>
    ${d.insights ? insightsHtml(d.insights, c.groups) : ''}
    <div class="grid g-main"><div class="card"><h3>نمو المدخرات عبر الأشهر</h3>${chart({ labels: mon, series: [{ name: 'إجمالي المدخرات', type: 'area', data: c.savingsByMonth.map(x => x.v), color: '#0b8f6b' }] })}</div>
      <div class="card"><h3>الأعضاء الأكثر التزاماً بالسداد</h3>${hbars(c.commit.map(x => ({ label: x.name, v: x.pct, text: x.pct + '% (' + x.ok + '/' + x.total + ')', href: '#/member/' + x.id })), { max: 100, color: '#0b8f6b' })}<p class="hint" style="margin-top:10px">نسبة الأقساط المسددة من المستحق حتى الآن (3 أقساط فأكثر).</p></div></div>
    <div class="grid g2"><div class="card"><h3>تطور القروض والسداد</h3>${chart({ labels: rm.map(ymLabel).map(x => x.split(' ')[0].slice(0, 4) + ' ' + x.slice(-2)), series: [{ name: 'قروض مصروفة', data: rm.map(m => lm[m] || 0), color: '#13335c' }, { name: 'أقساط مستحقة', data: rm.map(m => (rp[m] || {}).sched || 0), color: '#b99a4d' }, { name: 'أقساط محصّلة', type: 'line', data: rm.map(m => (rp[m] || {}).paid || 0), color: '#0b8f6b' }] })}</div>
      ${adm ? html`<div class="card"><h3>الإيرادات والمصروفات</h3>${chart({ labels: ie, series: [{ name: 'إيرادات', data: c.incExp.map(x => x.inc), color: '#0b8f6b' }, { name: 'مصروفات', data: c.incExp.map(x => x.exp), color: '#c0475a' }], empty: 'لا توجد إيرادات أو مصروفات مسجلة بعد' })}</div>`
      : html`<div class="card"><h3>حالة القروض</h3>${donut([{ name: 'محصّل/مسدد', v: st.installments_collected + st.installments_migrated, color: '#0b8f6b' }, { name: 'متبقٍ', v: st.installments_remaining, color: '#b99a4d' }, { name: 'متأخر', v: st.overdue_amount, color: '#c0475a' }], 'الأقساط')}</div>`}</div>
    ${adm ? html`<div class="grid g2"><div class="card"><h3>أداء المجموعات — الادخار</h3>${hbars(grp.map(g => ({ label: g.name, v: g.savings, href: '#/members?group=' + g.id })), { color: '#13335c' })}</div>
      <div class="card"><h3>مقارنة الاشتراكات الشهرية والقروض القائمة</h3>${chart({ labels: c.groups.map(g => g.id), height: 260, series: [{ name: 'اشتراك شهري', data: c.groups.map(g => g.monthly), color: '#b99a4d' }, { name: 'قروض قائمة', data: c.groups.map(g => g.outstanding), color: '#c0475a' }] })}<p class="hint">المحور: رقم المجموعة.</p></div></div>` : ''}`;
  }
};

/* ===== الأعضاء ===== */
let GROUPS = [];
async function loadGroups() { if (!GROUPS.length) GROUPS = (await api('GET', '/api/groups')).groups; return GROUPS; }
PAGES.members = {
  title: () => isAdmin() ? 'الأعضاء' : 'أعضاء المجموعة', roles: ['admin', 'supervisor'],
  async render(arg, q) {
    const [{ members }, groups] = await Promise.all([api('GET', '/api/members'), loadGroups()]);
    const f = {}; if (q.group) f.group = q.group; if (q.flt) f.flt = q.flt; TBL.members = Object.assign(TBL.members || {}, { f, keep: false, q: '', page: 0 });
    const tot = rows => [`المجموع (${fmt(rows.length)})`, '', ...(isAdmin() ? ['', ''] : ['']), '', fmt(rows.reduce((a, r) => a + r.monthly, 0)), fmt(rows.reduce((a, r) => a + r.savings, 0)), fmt(rows.reduce((a, r) => a + r.fee, 0)), fmt(rows.reduce((a, r) => a + r.cap, 0)), fmt(rows.reduce((a, r) => a + r.active_loans, 0)), fmt(rows.reduce((a, r) => a + r.outstanding, 0)), '', '', ''];
    return html`<div class="card">${table('members', {
      rows: members, placeholder: 'بحث بالاسم أو رقم العضوية', exportName: 'الأعضاء', pageSize: 30, sort: 'id', totals: tot,
      filters: [...(isAdmin() ? [{ k: 'group', label: 'المجموعة', get: r => r.group_id, opts: groups.map(g => [g.id, g.name]) }] : []), { k: 'status', label: 'الحالة', opts: [['active', 'نشط'], ['withdrawn', 'منسحب']] },
        { k: 'tier', label: 'الفئة', opts: [['regular', 'عادية'], ['silver', 'فضية'], ['gold', 'ذهبية']] }, { k: 'flt', label: 'الحالة المالية', get: r => r.overdue_amount > 0 ? 'late' : r.outstanding > 0 ? 'debt' : r.shares === 0 ? 'zero' : 'ok', opts: [['late', 'متأخرون'], ['debt', 'عليهم قروض'], ['zero', 'بلا أسهم'], ['ok', 'بلا مديونية']] }],
      toolbar: isAdmin() ? html`<button class="btn primary sm" data-act="newMember">${ico('plus')} عضو جديد</button>` : '',
      cols: [{ k: 'id', t: 'العضوية', cls: 'nowrap' }, { k: 'name', t: 'الاسم', cls: 'nowrap', r: r => html`<a class="clicky" href="#/member/${r.id}">${r.name}</a>${r.is_test ? html` <span class="badge b-gold">اختبار</span>` : ''}${r.open_notes ? html` <span class="badge b-wait" title="ملاحظات مفتوحة">${r.open_notes}</span>` : ''}` },
        ...(isAdmin() ? [{ k: 'group_id', t: 'المجموعة', r: r => 'م' + r.group_id }] : []),
        { k: 'shares', t: 'الأسهم', num: true }, { k: 'tier_name', t: 'الفئة', r: r => r.shares ? badge('tier_' + r.tier) : '—' }, { k: 'monthly', t: 'الاشتراك', num: true }, { k: 'savings', t: 'الادخار', num: true, r: r => html`<span class="pos">${fmt(r.savings)}</span>` }, { k: 'fee', t: 'رسوم التأسيس', num: true }, { k: 'cap', t: 'سقف القرض', num: true },
        { k: 'active_loans', t: 'القروض القائمة', num: true, r: r => r.active_loans ? fmt(r.active_loans) : '0' },
        { k: 'outstanding', t: 'المتبقي عليه', num: true, r: r => r.outstanding ? html`<span class="neg">${fmt(r.outstanding)}</span>` : '0' },
        { k: 'overdue_amount', t: 'متأخر', num: true, r: r => r.overdue_amount ? badge('late', fmt(r.overdue_amount)) : '—' },
        { k: 'status', t: 'الحالة', r: r => badge(r.status) }, { k: 'id2', t: '', sort: false, r: r => html`<a class="btn sm ghost" href="#/member/${r.id}">الملف</a>` }]
    })}</div>`;
  }
};
const idFields = (m = {}) => [
  { n: 'national_id', label: 'رقم الهوية', value: m.national_id || '', hint: '10 أرقام تبدأ بـ 1 أو 2' },
  { n: 'birth_date', label: 'تاريخ الميلاد', type: 'dateparts', value: m.birth_date || '' },
  { n: 'phone', label: 'رقم الجوال', req: true, value: m.phone || '', hint: 'مثال: 05XXXXXXXX' },
  { n: 'email', label: 'البريد الإلكتروني', type: 'email', value: m.email || '' },
  { n: 'iban', label: 'رقم الآيبان', value: m.iban || '', full: true, hint: 'SA متبوعة بـ 22 رقماً' }];
ACT.newMember = async () => {
  const groups = await loadGroups();
  const v = await askForm('إضافة عضو جديد', [{ n: 'name', label: 'الاسم الكامل', req: true, full: true }, ...idFields().map(f => (f.n === 'email' || f.n === 'iban') ? { ...f, req: true } : f), { n: 'group_id', label: 'المجموعة', type: 'select', opts: groups.map(g => [g.id, g.name + ' — ' + g.supervisor_name]), req: true },
    sharesField(1), { n: 'join_date', label: 'تاريخ الالتحاق', type: 'date', value: todayStr() }], 'إضافة', 'رسوم التأسيس تُحدَّد تلقائياً: 300 ريال حتى 10 أسهم، و500 ريال من 11 إلى 30 سهماً. الاشتراك الشهري 100 ريال للسهم.');
  if (!v) return;
  const r = await api('POST', '/api/members', { name: v.name, group_id: v.group_id, shares: +v.shares, join_date: v.join_date, phone: v.phone, national_id: v.national_id, birth_date: v.birth_date, email: v.email, iban: v.iban });
  await dialog({ title: 'تمت الإضافة', body: `<div class="callout green">${ico('check').s}<div>رقم العضوية: <b>${esc(r.id)}</b> · الفئة: <b>${esc(r.tier)}</b> · رسوم التأسيس: <b>${r.fee}</b> ريال<br>كلمة المرور المؤقتة: <b dir="ltr" style="user-select:all">${esc(r.initial_password)}</b><br><small>تُعرض مرة واحدة فقط، وسيُطلب منه تغييرها عند أول دخول. لا يُصرف له قرض قبل مرور ${S.settings.wait_new_months || 3} أشهر على التحاقه.${mailLine(r.mail)}</small></div></div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>` });
  nav('member', r.id);
};

/* ===== الملف المالي للعضو ===== */
const memberTitle = arg => 'الملف المالي للعضو ' + arg;
PAGES.member = { title: memberTitle, roles: ['admin', 'supervisor'], render: (arg) => profile(arg), after: bindProfile };
PAGES.me = { title: 'حسابي', roles: ['member'], render: () => profile(S.user.member_id), after: bindProfile };
let PF = null;
function schedCard(sch) {
  if (!sch || !sch.rows.length) return '';
  return html`<div class="card" style="margin-bottom:14px"><h3 style="margin-bottom:10px">الأقساط المستحقة بالأشهر والادخار وإجمالي المطلوب</h3><div class="twrap"><table><thead><tr><th>الشهر</th><th class="num">عدد الأقساط</th><th class="num">أقساط القروض</th><th class="num">الادخار</th><th class="num">إجمالي المطلوب</th></tr></thead><tbody>${sch.rows.map(r => html`<tr class="${r.ym === 'late' ? 'late-row' : ''}"><td>${r.ym === 'late' ? 'متأخرة من أشهر سابقة' : ymLabel(r.ym)}</td><td class="num">${r.n}</td><td class="num">${fmt(r.amt)}</td><td class="num">${r.ym === 'late' ? '—' : fmt(r.savings)}</td><td class="num"><b>${fmt(r.total)}</b></td></tr>`)}</tbody><tfoot><tr><th>الإجمالي</th><th class="num">${sch.total.n}</th><th class="num">${fmt(sch.total.amt)}</th><th class="num">${fmt(sch.total.savings)}</th><th class="num">${fmt(sch.total.total)}</th></tr></tfoot></table></div><p class="hint">الادخار = أسهم العضو × الاشتراك الشهري، بافتراض بقاء الأسهم الحالية.</p></div>`;
}
const feeCell = v => v ? html`<span class="${v > 0 ? 'pos' : 'neg'}">${fmt(v)}</span>` : '';
/* بطاقات رسوم التأسيس: المحصّلة والمطلوبة لفئة العضو والفرق */
const feeCards = f => html`<div class="grid g3" style="margin-bottom:16px">${stat('scale', 'رسوم التأسيس المحصّلة', money(f.fee), 'الرصيد الحالي بعد كل الحركات', 'gold')}${stat('shield', 'رسوم التأسيس المطلوبة', money(f.required_fee), f.member.shares + ' سهم — الفئة ' + f.tier.name, 'navy')}${stat('cal', 'فرق رسوم التأسيس', f.fee_gap ? money(f.fee_gap) : '0', f.fee_gap > 0 ? 'ناقص عن المطلوب لفئتك' : f.fee_gap < 0 ? 'زائد عن المطلوب' : 'مطابقة للقاعدة ✓', f.fee_gap ? 'no' : 'ok')}</div>`;
/* متابعة طلبات الأسهم: مراحل الطلب بالترتيب */
function shrSteps(r) {
  const rej = r.status === 'rejected', supRej = rej && !r.admin_at, can = r.status === 'cancelled';
  const st = (t, done, cur, bad, d, note) => html`<li class="${bad ? 'bad' : done ? 'done' : cur ? 'cur' : ''}"><i></i><div><b>${t}</b>${d ? html` <small>${ddate(d)}</small>` : ''}${note ? html`<div class="hint">${note}</div>` : ''}</div></li>`;
  return html`<ol class="steps">${st('تقديم الطلب', true, false, false, r.created_at, r.reason || '')}
    ${st(supRej ? 'رفض المشرف' : !isMember() ? 'توصية المشرف' : r.sup_at ? 'تم الإرسال لمجلس الأمناء' : 'الإرسال لمجلس الأمناء', !!r.sup_at && !supRej, r.status === 'pending', supRej, r.sup_at, r.sup_note || (r.status === 'pending' ? 'بانتظار المشرف' : ''))}
    ${can ? st('أُلغي الطلب', false, false, true) : st(r.status === 'approved' ? 'اعتماد مجلس الأمناء' : rej && !supRej ? 'رفض مجلس الأمناء' : 'قرار مجلس الأمناء', r.status === 'approved', r.status === 'forwarded', rej && !supRej, r.admin_at, r.admin_note || (r.status === 'forwarded' ? 'بانتظار قرار مجلس الأمناء' : ''))}</ol>`;
}
const shrTrack = (list, me) => html`<div class="card"><div class="card-h"><h3>متابعة طلبات الأسهم</h3>${PF.f.member.status === 'active' ? html`<button class="btn sm primary" data-act="reqShares">${ico('plus')} طلب جديد</button>` : ''}</div>
  ${list.length ? list.map(r => html`<div class="shr-card"><div class="card-h"><h4>طلب #${r.id}: ${r.from_shares} ← ${r.to_shares} سهم <small>(${r.to_shares > r.from_shares ? 'زيادة' : 'تخفيض'} — الفئة ${tierOf(r.to_shares).name})</small></h4><span>${badge(r.status === 'pending' ? 'pending' : r.status, r.status === 'pending' ? 'بانتظار المشرف' : r.status === 'forwarded' ? (isMember() ? 'تم الإرسال لمجلس الأمناء' : 'لدى مجلس الأمناء') : undefined)}</span></div>${shrSteps(r)}${r.status === 'pending' || r.status === 'forwarded' ? html`<div class="actions-bar" style="margin:8px 0 0"><button class="btn sm ghost" data-act="shrCancel" data-id="${r.id}">إلغاء الطلب</button></div>` : ''}</div>`) : html`<div class="empty">لا توجد طلبات أسهم</div>`}
  <p class="hint" style="margin-top:10px">باب الطلبات مفتوح ${shrWinText()}. يمر الطلب بالمشرف ثم قرار مجلس الأمناء، ويصلك إشعار عند كل مرحلة.</p></div>`;
ACT.shrCancel = async el => { if (!await confirmBox('إلغاء طلب الأسهم', 'هل تريد إلغاء هذا الطلب؟', 'إلغاء الطلب')) return; await api('POST', '/api/share-requests/' + el.dataset.id + '/cancel'); toast('أُلغي الطلب'); rerender(); };
async function profile(id) {
  const [f, st, nt, shq] = await Promise.all([api('GET', '/api/members/' + id), api('GET', '/api/members/' + id + '/statement'), api('GET', '/api/notes?member=' + id), api('GET', '/api/share-requests')]);
  const shr = shq.requests.filter(r => r.member_id === id), shrOpen = shr.find(r => r.status === 'pending' || r.status === 'forwarded');
  PF = { f, st, nt: nt.notes, id, shr }; const m = f.member, me = isMember(), cur = curYM();
  const ov = f.overdue_count, loanBox = l => {
    const paid = l.schedule.filter(i => i.status !== 'due').reduce((a, i) => a + i.amount, 0), pct = Math.round(paid / l.principal * 100);
    return html`<div class="card" style="box-shadow:none"><div class="card-h"><h3>قرض #${l.id} — ${money(l.principal)} ريال / ${l.months} شهراً</h3><span>${l.status === 'closed' ? badge('closed', 'مسدد بالكامل') : badge('active', 'قائم')} ${l.source === 'legacy' ? badge('muted', 'مرحَّل') : ''}</span></div>
      <div class="kv"><div><span>تاريخ الصرف</span><b>${ddate(l.start_date)}</b></div><div><span>القسط الشهري</span><b>${money(l.installment)}</b></div>${l.schedule.length > 1 && l.schedule[l.schedule.length - 1].amount !== l.installment ? html`<div><span>القسط الأخير</span><b>${money(l.schedule[l.schedule.length - 1].amount)}</b></div>` : ''}<div><span>المسدد</span><b class="pos">${money(paid)}</b></div><div><span>المتبقي</span><b class="neg">${money(l.principal - paid)}</b></div></div>
      <div class="prog" style="margin:12px 0"><i style="width:${pct}%"></i></div>${l.receipt_id ? html`<p style="margin-bottom:10px"><a class="btn sm ghost" target="_blank" href="/api/attachments/${l.receipt_id}">${ico('clip')} إيصال صرف القرض</a></p>` : ''}
      ${isAdmin() && l.status === 'active' ? html`<div class="actions-bar" style="margin:0 0 10px"><button class="btn sm" data-act="prepay" data-id="${l.id}" data-mode="extra">سداد مبلغ إضافي</button><button class="btn sm primary" data-act="prepay" data-id="${l.id}" data-mode="full" data-rem="${l.principal - paid}">سداد مبكر لكامل القرض</button></div>` : ''}
      <details><summary class="clicky">جدول الأقساط (${l.schedule.length})</summary><div class="twrap sched" style="margin-top:8px"><table><thead><tr><th>#</th><th>الاستحقاق</th><th class="num">المبلغ</th><th>الحالة</th>${isAdmin() ? '<th></th>' : ''}</tr></thead><tbody>${l.schedule.map(i => {
        const late = i.status === 'due' && i.due_month < cur; return html`<tr class="${late ? 'late-row' : ''}"><td>${i.no}</td><td>${ymLabel(i.due_month)}</td><td class="num">${money(i.amount)}</td><td>${late ? badge('late') : badge(i.status)}</td>${isAdmin() ? html`<td>${i.status === 'migrated' ? html`<button class="btn sm ghost" data-act="reopenInst" data-id="${i.id}">إعادة فتح</button>` : ''}</td>` : ''}</tr>`; })}</tbody></table></div></details></div>`;
  };
  const tabs = [['ov', 'نظرة عامة'], ['loans', 'القروض والأقساط'], ['sub', 'الاشتراكات والادخار'], ...(me ? [] : [['req', 'طلبات القروض'], ['shr', 'طلبات الأسهم' + (shr.length ? ' (' + shr.length + ')' : '')]]), ['stmt', 'كشف الحساب'], ['notes', 'الملاحظات (' + nt.notes.filter(n => n.status === 'open').length + ')']].concat(me ? [] : [['log', 'سجل التغييرات']]);
  return html`
  <div class="mcard tier-${f.tier.key}">${f.tier.key === 'gold' ? html`<span class="tier-tag">★ عضوية ذهبية</span>` : f.tier.key === 'silver' ? html`<span class="tier-tag">✦ عضوية فضية</span>` : ''}<div class="id">بطاقة عضوية رقم ${m.id} · ${f.group.name} · المشرف: ${f.group.supervisor_name || '—'} ${m.status === 'withdrawn' ? '· (منسحب)' : ''}</div><div class="nm">${m.name}</div>
    <div class="mgrid"><div><span>عدد الأسهم</span><b>${m.shares} · ${f.tier.name}</b></div><div><span>الاشتراك الشهري</span><b>${money(f.monthly)}</b></div><div><span>إجمالي الادخار</span><b>${money(f.savings)}</b></div><div><span>رسوم التأسيس</span><b>${money(f.fee)}</b></div><div><span>سقف القرض</span><b>${money(f.cap)}</b></div><div><span>المتاح للاقتراض</span><b>${money(f.available)}</b></div><div><span>القروض القائمة</span><b>${f.open_loans}</b></div></div></div>
  ${(f.cycle_closures || []).filter(x => x.status === 'open').map(x => html`<div class="callout red">${ico('alert')}<div>عجز مستحقات نهاية الدورة (${ymLabel(x.end_ym)}): الالتزامات <b>${money(x.obligations)}</b> تفوق المستحق <b>${money(x.payout)}</b> بفارق <b>${money(x.deficit)}</b> ريال — لا يُمنح قرض جديد حتى سداد الفرق، ما لم يقرر مجلس الأمناء خلاف ذلك. ${isAdmin() ? html`<div class="actions-bar" style="margin:8px 0 0"><button class="btn sm" data-act="cycleResolve" data-id="${x.id}" data-a="settled">تسجيل سداد الفرق</button><button class="btn sm" data-act="cycleResolve" data-id="${x.id}" data-a="waived">قرار المجلس بالاستثناء</button></div>` : ''}</div></div>`)}
  ${(f.cycle_closures || []).filter(x => x.delivered_at).map(x => html`<div class="callout green">${ico('coins')}<div>تسليم نهاية الدورة (${ymLabel(x.end_ym)}): المستحق <b>${money(x.entitlement)}</b>، خُصم للقرض <b>${money(x.offset_amount)}</b>، وصُرف <b>${money(x.net_paid)}</b> ريال. ${x.receipt_id ? html`<a class="btn sm ghost" href="/api/attachments/${x.receipt_id}">${ico('clip')} الحوالة</a>` : ''}</div></div>`)}
  ${ov ? html`<div class="callout red">${ico('alert')}<div>لدى العضو <b>${ov}</b> قسط متأخر بمجموع <b>${money(f.overdue_amount)}</b> ريال. ${f.member.status === 'active' && !me ? 'لا يمكنه تقديم طلب قرض جديد قبل السداد.' : 'يرجى السداد لتتمكن من الاقتراض مجدداً.'}</div></div>` : ''}
  ${m.status === 'active' ? html`<div class="actions-bar">${me ? html`<a class="btn primary" href="#/newloan">${ico('file')} طلب قرض</a><button class="btn" data-act="reqShares">${ico('coins')} طلب تغيير الأسهم</button><button class="btn" data-act="reqSup">${ico('users')} طلب تغيير مشرف</button><button class="btn danger" data-act="startWd">${ico('exit')} طلب انسحاب</button>` : html`
    <button class="btn" data-act="reqShares">${ico('coins')} طلب تغيير الأسهم</button>
    <button class="btn primary" data-act="reqOnBehalf">${ico('file')} طلب قرض لهذا العضو</button>
    <button class="btn" data-act="addNote" data-et="member" data-eid="${m.id}">${ico('msg')} إضافة ملاحظة</button>
    <button class="btn danger" data-act="startWd">${ico('exit')} تسجيل انسحاب</button>
    ${isAdmin() ? html`<button class="btn" data-act="editMember">${ico('edit')} تعديل البيانات</button><button class="btn" data-act="resetPw">${ico('key')} كلمة مرور جديدة</button>` : ''}`}
    <button class="btn ghost" data-act="printStmt">${ico('printer')} PDF</button><button class="btn ghost" data-act="xlsStmt">${ico('download')} Excel</button></div>` : (isAdmin() ? html`<div class="actions-bar"><button class="btn primary" data-act="rejoinMember">${ico('users')} إعادة تسجيل العضو</button></div>` : '')}
  <div class="tabs" role="tablist">${tabs.map((t, i) => html`<button role="tab" class="${i ? '' : 'on'}" data-act="ptab" data-t="${t[0]}">${t[1]}</button>`)}</div>
  <section data-p="ov">${shrOpen ? html`<div class="callout">${ico('layers')}<div><b>طلب تغيير الأسهم قيد الإجراء:</b> من ${shrOpen.from_shares} إلى ${shrOpen.to_shares} سهماً — ${shrOpen.status === 'pending' ? 'بانتظار توصية المشرف' : (isMember() ? 'تم الإرسال لمجلس الأمناء، بانتظار القرار' : 'مرفوع لمجلس الأمناء بانتظار القرار')}. ${me ? html`<a class="btn sm ghost" href="#/myrequests">متابعة الطلب</a>` : html`<button class="btn sm ghost" data-act="ptab" data-t="shr">متابعة الطلب</button>`}</div></div>` : ''}<div class="grid g4" style="margin-bottom:16px">${stat('cal', 'المستحق لشهر ' + monthName(f.cur_ym), html`${money(f.paid_now ? f.due_now.total - f.past_due.inst : f.due_now.total + f.past_due.savings)}${f.paid_now ? html`<span class="paid-stamp">${ico('check')} تم السداد</span>` : ''}`, (f.paid_now ? 'سُدّد: ' : '') + 'ادخار ' + money(f.due_now.savings) + ' + أقساط ' + money(f.due_now.inst_amt - f.past_due.inst) + (f.past_due.total ? (f.paid_now ? ' · باقٍ' : ' +') + ' مستحقات سابقة ' + money(f.past_due.total) + ' (' + f.past_due.months.map(monthName).join('، ') + ')' : ''), f.paid_now ? 'ok paid' : f.past_due.total ? 'no' : 'gold', '', me ? 'payNotice' : '')}${stat('wallet', 'الادخار', money(f.savings), '', 'ok')}${stat('coins', 'المتبقي من القروض', money(f.outstanding), f.loans.filter(l => l.status === 'active').length + ' قرض قائم', f.outstanding ? 'no' : '')}${stat('scale', 'التصفية لو انسحب اليوم', html`<span class="${f.net_settlement < 0 ? 'neg' : 'pos'}">${f.net_settlement < 0 ? 'عليه ' : 'له '}${money(Math.abs(f.net_settlement))}</span>`, f.net_settlement < 0 ? 'القروض القائمة أكبر من الادخار + الرسوم' : 'ادخار + رسوم التأسيس − قروض', 'navy')}</div>
    ${raw(recCompare(f))}<div class="card"><h3>بيانات العضوية</h3><div class="kv"><div><span>رقم العضوية</span><b>${m.id}</b></div><div><span>المجموعة</span><b>${f.group.name}</b></div><div><span>المشرف</span><b>${f.group.supervisor_name || '—'}</b></div><div><span>تاريخ الالتحاق</span><b>${ddate(m.join_date)}${m.rejoined ? ' (أُعيد تسجيله)' : ''}</b></div><div><span>الحالة</span><b>${m.status === 'active' ? 'نشط' : 'منسحب'}</b></div><div><span>الفئة</span><b>${f.tier.name}</b></div><div><span>الاقتراض متاح ابتداءً من</span><b>${f.eligible ? 'متاح' : ddate(f.eligible_from)}${m.is_founder ? ' (عضو مؤسس)' : ''}</b></div><div><span>رقم الجوال</span><b dir="ltr">${m.phone || '—'}</b></div><div><span>رقم الهوية</span><b>${m.national_id || '—'}</b></div><div><span>تاريخ الميلاد</span><b>${m.birth_date ? ddate(m.birth_date) : '—'}</b></div><div><span>البريد الإلكتروني</span><b dir="ltr">${m.email || '—'}</b></div><div><span>الآيبان</span><b dir="ltr">${m.iban || '—'}</b></div>
      </div></div></section>
  <section data-p="loans" class="hide">${schedCard(f.due_schedule)}${f.loans.length ? f.loans.slice().reverse().map(loanBox) : html`<div class="card empty">لا توجد قروض مسجلة</div>`}</section>
  <section data-p="sub" class="hide"><div class="card"><h3>سجل الاشتراكات والادخار</h3>${table('pf-sub', { rows: f.deposits, search: false, pageSize: 12, empty: 'لا توجد دفعات ادخار بعد', cols: [{ k: 'date', t: 'التاريخ', r: r => ddate(r.date) }, { k: 'description', t: 'البيان' }, { k: 'amount', t: 'المبلغ', num: true }] })}
    <h3 style="margin-top:22px">حالة الأشهر</h3>${table('pf-col', { rows: f.collections, search: false, pageSize: 12, empty: 'لا توجد أشهر مسجلة بعد', cols: [{ k: 'ym', t: 'الشهر', r: r => ymLabel(r.ym) }, { k: 'savings_amt', t: 'ادخار', num: true }, { k: 'inst_amt', t: 'أقساط', num: true }, { k: 'state', t: 'الحالة', r: r => badge(r.state) }] })}</div></section>
  ${me ? '' : html`<section data-p="req" class="hide"><div class="card"><h3>سجل طلبات القروض</h3>${table('pf-req', { rows: f.requests, search: false, empty: 'لا توجد طلبات', cols: [{ k: 'id', t: '#' }, { k: 'amount', t: 'المبلغ', num: true }, { k: 'months', t: 'المدة', num: true }, { k: 'created_at', t: 'التاريخ', r: r => ddate(r.created_at) }, { k: 'status', t: 'الحالة', r: r => badge(r.status) }, { k: 'sup_note', t: 'توصية المشرف', r: r => r.sup_note || '—' }, { k: 'admin_note', t: 'قرار مجلس الأمناء', r: r => r.admin_note || '—' }] })}</div></section>
  <section data-p="shr" class="hide">${shrTrack(shr, me)}</section>`}
  <section data-p="stmt" class="hide">${feeCards(f)}<div class="card"><div class="card-h"><h3>كشف الحساب الزمني</h3></div>${table('pf-stmt', { rows: st.rows, pageSize: 20, placeholder: 'بحث في الحركات', sort: 'id', dir: -1, exportName: 'كشف حساب ' + m.id,
    cols: [{ k: 'date', t: 'التاريخ', r: r => ddate(r.date) }, { k: 'kind', t: 'النوع', r: r => KINDS[r.kind] || r.kind }, { k: 'description', t: 'البيان' }, { k: 'savings_delta', t: 'الادخار (+/−)', num: true, r: r => r.savings_delta ? html`<span class="${r.savings_delta > 0 ? 'pos' : 'neg'}">${fmt(r.savings_delta)}</span>` : '' }, { k: 'loan_delta', t: 'القروض (+/−)', num: true, r: r => r.loan_delta ? html`<span class="${r.loan_delta > 0 ? 'neg' : 'pos'}">${fmt(r.loan_delta)}</span>` : '' }, { k: 'fee_delta', t: 'رسوم التأسيس (+/−)', num: true, r: r => feeCell(r.fee_delta) }, { k: 'savings_bal', t: 'رصيد الادخار', num: true }, { k: 'fee_bal', t: 'رصيد الرسوم', num: true }, { k: 'loan_bal', t: 'رصيد القروض', num: true }] })}
    <p class="hint" style="margin-top:10px">الحركات الافتتاحية مصدرها ملف الإكسل الأصلي. لا تُحذف الحركات — التصحيح يكون بقيد عكسي موثّق.</p></div></section>
  <section data-p="notes" class="hide">${notesBlock(nt.notes, !me, m.id)}</section>
  ${me ? '' : html`<section data-p="log" class="hide"><div class="card"><h3>سجل التغييرات والعمليات</h3>${table('pf-log', { rows: f.history, search: false, pageSize: 15, empty: 'لا توجد تغييرات', cols: [{ k: 'ts', t: 'الوقت', r: r => dtime(r.ts) }, { k: 'username', t: 'المنفّذ' }, { k: 'action', t: 'الإجراء', r: r => html`<b>${audAction(r.action)}</b>` }, { k: 'details', t: 'التفاصيل', r: r => html`<span style="white-space:normal;line-height:1.7">${audDetails(r.action, r.details)}</span>` }] })}</div></section>`}`;
}
function bindProfile() { }
ACT.ptab = el => { $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === el.dataset.t)); $$('[data-p]').forEach(s => s.classList.toggle('hide', s.dataset.p !== el.dataset.t)); };
ACT.cycleResolve = async el => { const w = el.dataset.a === 'waived'; const v = await askForm(w ? 'قرار المجلس بالاستثناء' : 'تسجيل سداد الفرق', [{ n: 'note', label: w ? 'رقم / ملخص قرار المجلس' : 'بيان السداد', type: 'textarea', req: true, full: true }], 'تأكيد', 'سيُرفع المنع عن القروض الجديدة لهذا العضو.'); if (!v) return; await api('POST', '/api/cycle-closures/' + el.dataset.id + '/resolve', { action: el.dataset.a, note: v.note }); toast('تم'); rerender(); };
ACT.reopenInst = async el => { const v = await askForm('إعادة فتح قسط مرحَّل', [{ n: 'reason', label: 'السبب', type: 'textarea', req: true }], 'إعادة الفتح', 'سيعود القسط مستحقاً ويُسجَّل قيد عكسي للترحيل.'); if (!v) return; await api('POST', '/api/installments/' + el.dataset.id + '/reopen', v); toast('تمت إعادة فتح القسط'); rerender(); };
ACT.reqOnBehalf = async () => {
  const f = PF.f, v = await askForm('طلب قرض — ' + f.member.name, [{ n: 'amount', label: 'المبلغ (المتاح ' + money(f.available) + ')', type: 'number', min: S.settings.min_loan, max: f.available, req: true }, { n: 'months', label: 'عدد الأشهر (حتى ' + f.max_months + ')', type: 'number', min: 1, max: f.max_months, value: f.max_months, req: true }, { n: 'reason', label: 'السبب', type: 'textarea', full: true }], 'تقديم الطلب');
  if (!v) return; await api('POST', '/api/requests', { member_id: f.member.id, amount: +v.amount, months: +v.months, reason: v.reason }); toast('تم تقديم الطلب'); nav('requests');
};
ACT.prepay = async el => {
  const full = el.dataset.mode === 'full';
  const v = full ? await askForm('سداد مبكر لكامل القرض', [{ n: 'date', label: 'تاريخ السداد', type: 'date', value: todayStr(), req: true }], 'تسجيل السداد', 'سيُسجَّل قيد سداد بكامل المتبقي (' + money(el.dataset.rem) + ' ريال) ويُغلق القرض.') : await askForm('سداد مبلغ إضافي', [{ n: 'amount', label: 'المبلغ الإضافي (ريال)', type: 'number', min: 1, req: true }, { n: 'date', label: 'تاريخ السداد', type: 'date', value: todayStr(), req: true }], 'تسجيل السداد', 'يُخصم من آخر الأقساط فتقصر مدة السداد، ولا يتغير القسط الشهري الحالي.');
  if (!v) return; await api('POST', '/api/loans/' + el.dataset.id + '/prepay', { mode: el.dataset.mode, amount: v.amount ? +v.amount : undefined, date: v.date }); toast('تم تسجيل السداد'); rerender();
};
/* كشف مستحقات الانسحاب قبل تسجيل الطلب: ما له وما عليه والصافي */
const monthName = ym => MONTHS[+ym.slice(5) - 1];
ACT.payNotice = async () => {
  let i; try { i = await api('GET', '/api/me/pay-info'); } catch (e) { return toast(e.message, 'err'); }
  const mname = new Date(i.ym + '-01T00:00:00').toLocaleDateString('ar-SA-u-nu-latn', { month: 'long', year: 'numeric' });
  const head = `<div class="callout"><div>المستحق لشهر <b>${monthName(i.ym)}</b>: <b>${money(i.total)} ريال</b><br><small>ادخار ${money(i.savings)} + أقساط ${money(i.inst_amt - i.past.inst)}${i.past.total ? ' + مستحقات سابقة ' + money(i.past.total) + ' (' + i.past.months.map(monthName).join('، ') + ')' : ''}</small></div></div>`;
  let body;
  if (i.paid) body = head + '<div class="callout green" style="margin-top:12px"><div><b>تم السداد</b> — اعتُمد سداد هذا الشهر في كشف المجموعة.</div></div><div class="dlg-actions"><button type="button" class="btn" data-close>إغلاق</button></div>';
  else if (i.total <= 0) body = head + '<p class="hint">لا يوجد مستحق عليك هذا الشهر.</p><div class="dlg-actions"><button type="button" class="btn" data-close>إغلاق</button></div>';
  else {
    const ibanBox = i.accounts.length ? `<p style="margin-top:12px"><b>حسابات المشرف: ${esc(i.supervisor_name)}</b></p>` + i.accounts.map(a => `<div class="bank-card"><div class="bank-i"><b>${esc(a.bank)}</b><span>${esc(a.holder || '')}</span><b dir="ltr" class="payIban" style="user-select:all">${esc(a.iban)}</b><button type="button" class="btn ghost sm payCopy" data-iban="${esc(a.iban)}">${ico('copy').s} نسخ الآيبان</button></div>${a.has_qr ? `<a href="/api/bank-accounts/${a.id}/qr" target="_blank"><img class="bank-qr" alt="باركود ${esc(a.bank)}" data-api-src="/api/bank-accounts/${a.id}/qr"></a>` : ''}</div>`).join('')
      : '<div class="callout red" style="margin-top:12px"><div>لم يُسجَّل حساب بنكي لمشرف مجموعتك بعد — تواصل مع المشرف أو مجلس الأمناء.</div></div>';
    body = head + ibanBox + (i.notice
      ? '<div class="callout green" style="margin-top:12px"><div><b>تم إشعار المشرف</b> بالسداد وهو قيد المراجعة والاعتماد.</div></div><div class="dlg-actions"><button type="button" class="btn" data-close>إغلاق</button></div>'
      : `<p class="hint" style="margin-top:12px">حوّل المبلغ إلى الآيبان أعلاه عبر تطبيق البنك، ثم أشعر المشرف هنا وأرفق صورة الإيصال.</p>
      <label class="fld"><span>صورة الإيصال (اختياري — PNG أو JPG أو PDF)</span><input type="file" id="payFile" accept="image/png,image/jpeg,application/pdf"></label>
      <label class="fld"><span>ملاحظة (اختياري)</span><textarea id="payNote" maxlength="300" rows="2"></textarea></label>
      <div class="err" id="dlgErr"></div>
      <div class="dlg-actions"><button type="button" class="btn ghost" data-close>إلغاء</button><button type="button" class="btn" id="payGo">${ico('check').s} أشعر المشرف بالسداد</button></div>`);
  }
  await dialog({ title: 'سداد المستحق — ' + mname, body, onOpen: d => {
    d.querySelectorAll('.payCopy').forEach(cp => cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(cp.dataset.iban); toast('تم نسخ الآيبان'); } catch (_) { const r = document.createRange(); r.selectNodeContents(cp.parentElement.querySelector('.payIban')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('حدد الآيبان وانسخه'); } }));
    const go = $('#payGo', d); if (go) go.addEventListener('click', async () => {
      go.disabled = true; const er = $('#dlgErr', d); er.textContent = '';
      try { const f = $('#payFile', d).files[0]; const att = f ? await uploadFile(f) : null; await api('POST', '/api/me/pay-notice', { attachment_id: att ? att.id : undefined, note: $('#payNote', d).value }); d._done(true); toast('أُشعر المشرف بالسداد'); }
      catch (e) { er.textContent = e.message; go.disabled = false; }
    });
  } });
};
const SA_BANK_CODES = { '05': 'مصرف الإنماء', '10': 'البنك الأهلي السعودي (SNB)', '15': 'بنك البلاد', '20': 'بنك الرياض', '30': 'البنك العربي الوطني', '45': 'البنك السعودي الأول (ساب)', '55': 'البنك السعودي الفرنسي', '60': 'بنك الجزيرة', '65': 'البنك السعودي للاستثمار', '80': 'مصرف الراجحي' };
ACT.bankAcc = async el => {
  const gid = el && el.dataset && el.dataset.id;
  for (;;) {
    let r; try { r = await api('GET', '/api/bank-accounts' + (gid ? '?group=' + encodeURIComponent(gid) : '')); } catch (e) { return toast(e.message, 'err'); }
    const list = r.accounts.length ? r.accounts.map(a => `<div class="bank-card"><div class="bank-i"><b>${esc(a.bank)}</b><span>${esc(a.holder || '')}</span><b dir="ltr">${esc(a.iban)}</b></div>${a.has_qr ? `<img class="bank-qr" alt="باركود" data-api-src="/api/bank-accounts/${a.id}/qr">` : ''}<button type="button" class="btn sm danger" data-del="${a.id}">حذف</button></div>`).join('') : '<p class="hint">لا توجد حسابات مضافة بعد.</p>';
    const body = `${list}<h4 style="margin:16px 0 8px">إضافة حساب بنكي</h4>
      <label class="fld"><span>البنك</span><select id="baBank">${r.banks.map(b => `<option>${esc(b)}</option>`).join('')}</select></label>
      <label class="fld"><span>اسم صاحب الحساب</span><input id="baHolder" maxlength="80"></label>
      <label class="fld"><span>رقم الآيبان (SA…)</span><input id="baIban" dir="ltr" maxlength="34" placeholder="SA00 0000 0000 0000 0000 0000"></label>
      <label class="fld"><span>صورة باركود البنك / QR (اختياري — PNG أو JPG)</span><input type="file" id="baQr" accept="image/png,image/jpeg,image/webp"></label>
      <div class="err" id="dlgErr"></div>
      <div class="dlg-actions"><button type="button" class="btn ghost" data-close>إغلاق</button><button type="button" class="btn" id="baAdd">${ico('plus').s} إضافة الحساب</button></div>`;
    const act = await dialog({ title: 'الحسابات البنكية لاستقبال السداد', body, onOpen: d => {
      const er = $('#dlgErr', d);
      $('#baIban', d).addEventListener('input', e => { const v = e.target.value.replace(/\s/g, '').toUpperCase(); const nm = SA_BANK_CODES[v.slice(4, 6)]; if (nm && /^SA\d{4}/.test(v)) $('#baBank', d).value = nm; });
      d.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => { if (!(await confirmBox('حذف حساب بنكي', 'حذف هذا الحساب البنكي؟'))) return; try { await api('POST', '/api/bank-accounts/' + b.dataset.del + '/delete'); d._done('again'); } catch (e) { er.textContent = e.message; } }));
      $('#baAdd', d).addEventListener('click', async () => {
        er.textContent = '';
        try {
          const f = $('#baQr', d).files[0]; let qr = {};
          if (f) { if (f.size > 1024 * 1024) throw new Error('صورة الباركود كبيرة — الحد الأقصى 1 ميجابايت'); qr = { qr_mime: f.type, qr_data: await blobB64(f) }; }
          await api('POST', '/api/bank-accounts', { group_id: gid || undefined, bank: $('#baBank', d).value, holder: $('#baHolder', d).value, iban: $('#baIban', d).value, ...qr });
          d._done('again'); toast('أُضيف الحساب البنكي');
        } catch (e) { er.textContent = e.message; }
      });
    } });
    if (act !== 'again') return;
  }
};
function recCompare(f) {
  const p = f.prev_record; if (!p) return '';
  const m = f.member, cs = f.member.status === 'active' ? m.shares : null, tn = n => n ? tierOf(n).name : '—';
  const num = v => v == null ? '—' : money(v);
  const diff = (a, b, unit = '') => { if (a == null || b == null) return '—'; const d = b - a; return d === 0 ? 'بلا فرق' : '<span class="' + (d > 0 ? 'pos' : 'neg') + '" dir="ltr">' + (d > 0 ? '+' : '−') + money(Math.abs(d)) + unit + '</span>'; };
  const row = (l, a, b, d) => '<tr><td>' + l + '</td><td>' + a + '</td><td>' + b + '</td><td>' + d + '</td></tr>';
  const active = m.status === 'active';
  return '<div class="card" style="margin-top:16px"><h3>السجل السابق والسجل الحالي</h3>'
    + '<div class="callout">' + ico('layers').s + '<div>عضو <b>منسحب سابقاً</b>: انسحب بتاريخ <b>' + ddate(p.withdrawn_at) + '</b>' + (p.reason ? ' (' + esc(p.reason) + ')' : '') + (active ? '، وأُعيد تسجيله بتاريخ <b>' + ddate(m.join_date) + '</b>. السجل الحالي يبدأ من إعادة التسجيل بحسابات جديدة.' : '، وهو حالياً غير نشط.') + '</div></div>'
    + '<div class="twrap" style="margin-top:12px"><table><thead><tr><th>البند</th><th>السجل السابق (حتى الانسحاب)</th><th>' + (active ? 'السجل الحالي' : 'الحالي') + '</th><th>الفرق</th></tr></thead><tbody>'
    + row('تاريخ الالتحاق', p.join_date ? ddate(p.join_date) : '—', active ? ddate(m.join_date) : '—', '—')
    + row('عدد الأسهم / الفئة', p.shares ? p.shares + ' · ' + tn(p.shares) : '—', active ? m.shares + ' · ' + tn(m.shares) : '—', active && p.shares ? diff(p.shares, m.shares, ' سهم') : '—')
    + row('الادخار', num(p.savings), active ? num(f.savings) : '—', active ? diff(p.savings, f.savings) : '—')
    + row('رسوم التأسيس', num(p.fee), active ? num(f.fee) : '—', active ? diff(p.fee, f.fee) : '—')
    + row('القروض القائمة', num(p.loans_out), active ? num(f.outstanding) : '—', active ? diff(p.loans_out, f.outstanding) : '—')
    + row('صافي التصفية عند الانسحاب', '<b class="' + (p.net >= 0 ? 'pos' : 'neg') + '">' + (p.net >= 0 ? 'له ' : 'عليه ') + num(Math.abs(p.net || 0)) + '</b>', '—', '—')
    + '</tbody></table></div>' + (f.fee_receipt ? '<p style="margin-top:10px"><a class="btn sm ghost" href="/api/attachments/' + f.fee_receipt.id + '">' + ico('clip').s + ' حوالة رسوم التأسيس عند إعادة التسجيل</a></p>' : '') + '<p class="hint" style="margin-top:8px">قيود السجل السابق مغلقة بتصفية الانسحاب ولا تدخل في أرصدة السجل الحالي.</p></div>';
}
async function wdConfirm(f, name) {
  const sv = f.savings, fee = f.fee, ln = Math.max(0, f.outstanding), net = f.net_settlement, row = (l, v, cls = '') => `<tr><td>${l}</td><td class="num ${cls}">${money(v)} ريال</td></tr>`;
  const body = `<p><b>${esc(name)}</b> — عضوية ${esc(f.member.id)}</p><div class="twrap"><table><tbody>
    <tr><th colspan="2" class="pos">له</th></tr>${row('إجمالي الادخار', sv, 'pos')}${row('رسوم التأسيس', fee, 'pos')}${row('مجموع ما له', sv + fee, 'pos')}
    <tr><th colspan="2" class="neg">عليه</th></tr>${row('القروض القائمة', ln, 'neg')}
    <tr><th>الصافي</th><th class="num ${net >= 0 ? 'pos' : 'neg'}">${money(Math.abs(net))} ريال</th></tr></tbody></table></div>
    <div class="callout ${net >= 0 ? 'green' : 'red'}" style="margin-top:12px"><div>${net >= 0 ? 'صافي مستحق <b>يُصرف للعضو</b> عند اعتماد مجلس الأمناء.' : 'صافٍ <b>يُحصَّل من العضو</b> لصالح الصندوق عند التصفية.'}<br><small>الصافي = الادخار + رسوم التأسيس − القروض القائمة. تُسوّى المستحقات خلال مدة أقصاها ${S.settings.refund_max_months || 2} شهر من تاريخ الطلب، وعند الاعتماد يصبح العضو منسحباً ويُغلق حسابه.</small></div></div>
    <div class="dlg-actions"><button type="button" class="btn ghost" data-close>إلغاء</button><button type="button" class="btn danger" id="wdOk">تأكيد تسجيل طلب الانسحاب</button></div>`;
  const needFile = net < 0 && !isMember(), fileReq = needFile && isSup();
  const extra = needFile ? `<div id="wdFileBox" style="margin-top:12px"><label class="fld"><span>صورة حوالة المستحقات على العضو (${fileReq ? 'إجباري على المشرف' : 'اختياري لمجلس الأمناء'} — PNG أو JPG أو PDF)</span><input type="file" id="wdFile" accept="image/png,image/jpeg,application/pdf"></label><div class="err" id="dlgErr"></div></div>` : (net < 0 ? '<p class="hint" style="margin-top:10px">سيرفق المشرف حوالة المستحقات قبل اعتماد مجلس الأمناء للتصفية.</p>' : '');
  return dialog({ title: 'مستحقات الانسحاب', body: body.replace('<div class="dlg-actions">', extra + '<div class="dlg-actions">'), onOpen: d => $('#wdOk', d).addEventListener('click', () => {
    const file = needFile ? $('#wdFile', d).files[0] || null : null;
    if (fileReq && !file) { $('#dlgErr', d).textContent = 'إرفاق صورة الحوالة إجباري لتسجيل الطلب'; return; }
    d._done({ file });
  }) });
}
ACT.startWd = async () => {
  const f = PF.f, wc = await wdConfirm(f, f.member.name); if (!wc) return;
  const reason = await askForm('سبب الانسحاب', [{ n: 'reason', label: 'السبب (اختياري)', type: 'textarea' }], 'إرسال'); if (!reason) return;
  const att = await uploadFile(wc.file);
  await api('POST', '/api/withdrawals', { member_id: f.member.id, reason: reason.reason, attachment_id: att ? att.id : undefined }); toast('أُرسل طلب الانسحاب لمجلس الأمناء'); nav(isMember() ? 'myrequests' : 'withdrawals');
};
ACT.editMember = async () => {
  const m = PF.f.member, groups = await loadGroups();
  const v = await askForm('تعديل بيانات العضو', [{ n: 'name', label: 'الاسم الكامل', value: m.name, req: true, full: true }, ...idFields(m), sharesField(m.shares), { n: 'group_id', label: 'المجموعة', type: 'select', value: m.group_id, opts: groups.map(g => [g.id, g.name]) }, { n: 'join_date', label: 'تاريخ الالتحاق', type: 'date', value: m.join_date }, { n: 'is_founder', label: 'عضو مؤسس (مستحق للقروض من بداية الصندوق)', type: 'select', value: m.is_founder ? '1' : '0', opts: [['0', 'لا'], ['1', 'نعم']] },
    { n: 'reason', label: 'سبب التعديل (إلزامي عند تغيير الأسهم أو المجموعة)', type: 'textarea', full: true }], 'حفظ', 'رقم العضوية لا يتغير أبداً، وكل تعديل يُسجَّل في سجل التدقيق بالقيمة قبل وبعد. زيادة الأسهم إلى فئة أعلى تُحمّل فرق رسوم التأسيس.');
  if (!v) return; await api('PATCH', '/api/members/' + m.id, { name: v.name, phone: v.phone, national_id: v.national_id, birth_date: v.birth_date, email: v.email, iban: v.iban, shares: +v.shares, group_id: v.group_id, join_date: v.join_date, is_founder: v.is_founder === '1', reason: v.reason }); toast('تم الحفظ'); rerender();
};
ACT.rejoinMember = async el => {
  const m = el && el.dataset && el.dataset.id ? (await api('GET', '/api/members/' + el.dataset.id)).member : PF.f.member;
  const v = await askForm('إعادة تسجيل عضو منسحب', [sharesField(m.shares || 1), { n: 'phone', label: 'رقم الجوال', req: true, value: m.phone || '' }, { n: 'file', label: 'حوالة رسوم التأسيس (اختياري — PNG أو JPG أو PDF)', type: 'file', full: true }], 'إعادة التسجيل', 'يعود العضو نشطاً بتاريخ التحاق جديد ورسوم تأسيس جديدة، ولا يُصرف له قرض إلا بعد ' + (S.settings.wait_rejoin_months || 6) + ' أشهر.', async v => { const att = await uploadFile(v.file); return api('POST', '/api/members/' + m.id + '/rejoin', { shares: +v.shares, phone: v.phone, attachment_id: att ? att.id : undefined }); });
  if (!v) return; const r = v._result;
  await dialog({ title: 'تمت إعادة التسجيل', body: `<div class="callout green">${ico('check').s}<div>كلمة المرور المؤقتة: <b dir="ltr" style="user-select:all">${esc(r.initial_password)}</b><br><small>يحق له الاقتراض ابتداءً من ${ddate(r.eligible_from)}.${mailLine(r.mail)}</small></div></div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>` });
  rerender();
};
ACT.reqShares = async () => {
  const m = PF.f.member, st = await api('GET', '/api/share-requests');
  const v = await askForm('طلب زيادة أو تخفيض الأسهم', [sharesField(m.shares, 'عدد الأسهم المطلوب'), { n: 'reason', label: 'السبب', type: 'textarea', full: true }], 'إرسال الطلب', st.window_open ? 'الباب مفتوح الآن. يُرفع الطلب عبر المشرف إلى مجلس الأمناء. الزيادة تُعامل كدفعة مستقلة في احتساب نهاية الدورة.' : 'تنبيه: باب الطلبات مفتوح ' + shrWinText() + ' فقط (مجلس الأمناء وحده يستطيع التسجيل خارج الفترة).');
  if (!v) return; await api('POST', '/api/share-requests', { member_id: m.id, to_shares: +v.shares, reason: v.reason }); toast('أُرسل طلب الأسهم'); rerender();
};
ACT.adjustMember = async () => {
  const m = PF.f.member, v = await askForm('تسوية رصيد الادخار', [{ n: 'amount', label: 'المبلغ (+ إضافة / − خصم)', type: 'number', step: '0.01', req: true }, { n: 'reason', label: 'السبب والمستند', type: 'textarea', req: true, full: true }], 'تسجيل التسوية', 'تُسجَّل كقيد مستقل بلا حركة نقد، ولا تعدّل الأرقام السابقة.');
  if (!v) return; await api('POST', '/api/members/' + m.id + '/adjust', { amount: +v.amount, reason: v.reason }); toast('تم تسجيل التسوية'); rerender();
};
ACT.resetPw = async () => {
  const m = PF.f.member, ok = await confirmBox('كلمة مرور جديدة', 'سيُنشأ رمز مؤقت جديد وتُنهى جلسات العضو الحالية. المتابعة؟'); if (!ok) return;
  const us = (await api('GET', '/api/users')).users.find(u => u.member_id === m.id); if (!us) throw new Error('لا يوجد حساب لهذا العضو');
  const r = await api('POST', '/api/users/' + us.id + '/reset');
  await dialog({ title: 'كلمة المرور المؤقتة', body: `<div class="callout green">${ico('key').s}<div>اسم المستخدم: <b>${esc(r.username)}</b><br>كلمة المرور: <b dir="ltr" style="user-select:all">${esc(r.password)}</b><br><small>تُعرض مرة واحدة فقط.${mailLine(r.mail)}</small></div></div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>` });
};
const stmtRows = () => PF.st.rows.map(r => [ddate(r.date), KINDS[r.kind] || r.kind, r.description, r.savings_delta || '', r.fee_delta || '', r.loan_delta || '', r.savings_bal, r.fee_bal, r.loan_bal]);
const stmtCols = ['التاريخ', 'النوع', 'البيان', 'الادخار (+/−)', 'رسوم التأسيس (+/−)', 'القروض (+/−)', 'رصيد الادخار', 'رصيد الرسوم', 'رصيد القروض'];
const stmtSum = () => [['العضو', PF.f.member.name + ' — ' + PF.f.member.id], ['المجموعة', PF.f.group.name], ['الادخار', PF.f.savings], ['رسوم التأسيس المحصّلة', PF.f.fee], ['رسوم التأسيس المطلوبة', PF.f.required_fee], ['فرق رسوم التأسيس', PF.f.fee_gap], ['المتبقي من القروض', PF.f.outstanding], ['المتأخرات', PF.f.overdue_amount]];
ACT.printStmt = () => printReport('كشف حساب عضو — ' + PF.f.member.name, stmtCols, stmtRows(), stmtSum(), 'عضوية ' + PF.id);
ACT.xlsStmt = () => exportXlsx('كشف-حساب-' + PF.id, 'كشف حساب — ' + PF.f.member.name, stmtCols, stmtRows(), stmtSum());
ACT.tblx = el => { const id = el.dataset.id, o = TBL[id].o, x = tableRowsExport(id); exportXlsx(o.exportName, o.exportName, x.cols, x.rows); };

/* ===== المجموعات ===== */
PAGES.groups = {
  title: 'المجموعات والمشرفون', roles: ['admin'],
  async render() {
    GROUPS = []; const g = await loadGroups();
    const sups = (await api('GET', '/api/supervisors')).supervisors;
    return html`<div class="card-h" style="margin-bottom:12px"><div class="hint">كل مشرف جديد يُنشأ معه مجموعة جديدة برقمها التالي، وتبدأ أرقام عضوية أعضائها بهذا الرقم. نقل الأعضاء إليها من «تعديل البيانات» في ملف العضو.</div><button class="btn primary" data-act="addSup">${ico('plus')} إضافة مشرف جديد</button></div><div class="card">${table('groups', { rows: g, search: false, exportName: 'المجموعات', pageSize: 20,
      totals: rows => ['الإجمالي', '', fmt(rows.reduce((a, r) => a + r.members, 0)), fmt(rows.reduce((a, r) => a + r.shares, 0)), fmt(rows.reduce((a, r) => a + r.monthly, 0)), fmt(rows.reduce((a, r) => a + r.savings, 0)), fmt(rows.reduce((a, r) => a + r.outstanding, 0)), fmt(rows.reduce((a, r) => a + r.overdue, 0)), ''],
      cols: [{ k: 'name', t: 'المجموعة', r: r => html`<a class="clicky" href="#/members?group=${r.id}">${r.name}</a>` }, { k: 'supervisor_name', t: 'المشرف' }, { k: 'members', t: 'الأعضاء', num: true }, { k: 'shares', t: 'الأسهم', num: true }, { k: 'monthly', t: 'الاشتراك الشهري', num: true }, { k: 'savings', t: 'الادخار', num: true }, { k: 'outstanding', t: 'قروض قائمة', num: true }, { k: 'overdue', t: 'متأخرات', num: true, r: r => r.overdue ? badge('late', fmt(r.overdue)) : '—' }, { k: 'x', t: '', sort: false, r: r => html`<button class="btn sm ghost" data-act="editSup" data-id="${r.id}">تعديل المشرف</button> <button class="btn sm ghost" data-act="bankAcc" data-id="${r.id}">الحسابات البنكية</button>` }] })}</div>
    <div class="card" style="margin-top:16px"><div class="card-h"><h3>حسابات المشرفين</h3></div>${table('sups', { rows: sups, pageSize: 20, placeholder: 'بحث', exportName: 'حسابات المشرفين', cols: [{ k: 'username', t: 'اسم المستخدم' }, { k: 'display_name', t: 'الاسم' }, { k: 'group_name', t: 'المجموعة' }, { k: 'last_login', t: 'آخر دخول', r: r => r.last_login ? dtime(r.last_login) : 'لم يدخل بعد' }, { k: 'active', t: 'الحالة', r: r => r.active ? badge('ok', 'مفعّل') : badge('no', 'موقوف') }, { k: 'x', t: '', sort: false, r: r => html`<button class="btn sm danger" data-act="delSup" data-id="${r.id}" data-g="${r.group_id}" data-n="${r.display_name}">حذف المشرف</button>` }] })}<p class="hint" style="margin-top:8px">إعادة تعيين كلمة المرور أو إيقاف الحساب من «المستخدمون والأمان».</p></div>`;
  }
};
ACT.addSup = async () => {
  const groups = await loadGroups(), nums = groups.map(g => parseInt(g.id, 10)).filter(Number.isFinite), nextNo = String((nums.length ? Math.max(...nums) : 0) + 1).padStart(2, '0');
  const v = await askForm('إضافة مشرف جديد', [{ n: 'name', label: 'الاسم الكامل للمشرف', req: true, full: true },
    { n: 'group_name', label: 'اسم المجموعة الجديدة (اختياري)', hint: 'يُولَّد تلقائياً إن تُرك فارغاً (المجموعة رقم ' + nextNo + ')', value: '' },
    { n: 'username', label: 'اسم المستخدم (اختياري)', hint: 'يُولَّد تلقائياً مثل sup' + nextNo + ' إن تُرك فارغاً', value: '' }], 'إضافة المشرف والمجموعة',
    'يُنشأ مع المشرف مجموعة جديدة رقمها ' + nextNo + ' (أرقام عضويتها تبدأ بـ ' + nextNo + ')، وحساب مشرف بصلاحية مجموعته فقط، بكلمة مرور مؤقتة تُعرض مرة واحدة.');
  if (!v) return; const r = await api('POST', '/api/supervisors', { name: v.name, group_name: v.group_name, username: v.username });
  GROUPS = [];
  await dialog({ title: 'تمت إضافة المشرف والمجموعة', body: `<div class="callout green">${ico('check').s}<div>المجموعة الجديدة: <b>${esc(r.group)}</b> (رقم ${esc(r.group_id)})<br>اسم المستخدم: <b dir="ltr" style="user-select:all">${esc(r.username)}</b><br>كلمة المرور المؤقتة: <b dir="ltr" style="user-select:all">${esc(r.initial_password)}</b><br><small>تُعرض مرة واحدة فقط — سلّمها للمشرف. يُطلب منه تغييرها عند أول دخول.</small></div></div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>` });
  rerender();
};
ACT.editSup = async el => { const g = GROUPS.find(x => x.id === el.dataset.id); const v = await askForm('مشرف ' + g.name, [{ n: 'supervisor_name', label: 'اسم المشرف', value: g.supervisor_name, req: true }, { n: 'supervisor_phone', label: 'رقم جوال المشرف', value: g.supervisor_phone || '', hint: 'اختياري — يُستخدم لربط حسابه بـ Telegram. مثال: 05XXXXXXXX' }], 'حفظ'); if (!v) return; await api('PATCH', '/api/groups/' + g.id, v); toast('تم التحديث'); rerender(); };

/* ===== طلباتي (العضو): طلبات القروض والأسهم والانسحاب ===== */
PAGES.myrequests = {
  title: 'طلباتي', roles: ['member'],
  async render() {
    const id = S.user.member_id, [f, shq, wq] = await Promise.all([api('GET', '/api/members/' + id), api('GET', '/api/share-requests'), api('GET', '/api/withdrawals')]);
    const sq = await api('GET', '/api/supervisor-requests');
    const shr = shq.requests.filter(r => r.member_id === id); PF = { f, id, shr }; const active = f.member.status === 'active';
    const wdTxt = { pending: 'بانتظار اعتماد مجلس الأمناء', approved: 'معتمد — تمت التصفية', rejected: 'مرفوض' };
    return html`<div class="tabs" role="tablist"><button role="tab" class="on" data-act="ptab" data-t="loan">طلبات القروض (${f.requests.length})</button><button role="tab" data-act="ptab" data-t="shr">طلبات الأسهم (${shr.length})</button><button role="tab" data-act="ptab" data-t="wd">طلبات الانسحاب (${wq.withdrawals.length})</button><button role="tab" data-act="ptab" data-t="sup">تغيير المشرف (${sq.requests.length})</button></div>
    <section data-p="sup" class="hide"><div class="card"><div class="card-h"><h3>طلبات تغيير المشرف</h3>${active && !sq.requests.some(r => r.status === 'pending') ? html`<button class="btn sm primary" data-act="reqSup">${ico('plus')} طلب تغيير مشرف</button>` : ''}</div>${table('my-sup', { rows: sq.requests, search: false, empty: 'لا توجد طلبات', cols: [{ k: 'id', t: '#' }, { k: 'created_at', t: 'التاريخ', r: r => ddate(r.created_at) }, { k: 'from_supervisor', t: 'المشرف السابق', r: r => r.from_supervisor || r.from_name }, { k: 'to_supervisor', t: 'المشرف المطلوب', r: r => r.to_supervisor || r.to_name }, { k: 'reason', t: 'السبب' }, { k: 'status', t: 'الحالة', r: r => badge(r.status) }, { k: 'x', t: '', sort: false, r: r => r.status === 'pending' ? html`<button class="btn sm ghost" data-act="supCancel" data-id="${r.id}">إلغاء</button>` : '' }] })}</div></section>
    <section data-p="loan"><div class="card"><div class="card-h"><h3>طلبات القروض</h3>${active ? html`<a class="btn sm primary" href="#/newloan">${ico('plus')} طلب قرض جديد</a>` : ''}</div>${table('my-req', { rows: f.requests, search: false, empty: 'لا توجد طلبات قروض', cols: [{ k: 'id', t: '#' }, { k: 'amount', t: 'المبلغ', num: true }, { k: 'months', t: 'المدة', num: true }, { k: 'created_at', t: 'التاريخ', r: r => ddate(r.created_at) }, { k: 'status', t: 'الحالة', r: r => badge(r.status) }, { k: 'admin_at', t: 'قرار مجلس الأمناء', r: adminDecision }] })}</div></section>
    <section data-p="shr" class="hide">${shrTrack(shr, true)}</section>
    <section data-p="wd" class="hide"><div class="card"><div class="card-h"><h3>طلبات الانسحاب</h3>${active && !wq.withdrawals.some(w => w.status === 'pending') ? html`<button class="btn sm danger" data-act="startWd">${ico('exit')} طلب انسحاب</button>` : ''}</div>${table('my-wd', { rows: wq.withdrawals, search: false, empty: 'لا توجد طلبات انسحاب', cols: [{ k: 'id', t: '#' }, { k: 'requested_at', t: 'التاريخ', r: r => ddate(r.requested_at) }, { k: 'net', t: 'الصافي المتوقع', num: true, r: r => html`<b class="${r.net >= 0 ? 'pos' : 'neg'}">${fmt(r.net)}</b>` }, { k: 'status', t: 'الحالة', r: r => badge(r.status, wdTxt[r.status]) }] })}<p class="hint" style="margin-top:10px">الصافي = الادخار + رسوم التأسيس − القروض القائمة، وتُسوّى المستحقات خلال المدة المحددة من تاريخ الطلب.</p></div></section>`;
  }
};

/* ===== طلب تغيير المشرف ===== */
ACT.reqSup = async () => {
  const q = await api('GET', '/api/supervisor-requests'), me = await api('GET', '/api/members/' + S.user.member_id);
  const opts = q.groups.filter(g => g.id !== me.member.group_id).map(g => [g.id, (g.supervisor_name || '—') + ' — ' + g.name]);
  const v = await askForm('طلب تغيير مشرف', [{ n: 'group_id', label: 'المشرف الجديد', type: 'select', req: true, full: true, opts: [['', '— اختر المشرف —'], ...opts] }, { n: 'reason', label: 'سبب الطلب', type: 'textarea', req: true, full: true }], 'إرسال الطلب', 'يُرفع الطلب إلى مجلس الأمناء، وعند اعتماده تنتقل إلى مجموعة المشرف الجديد ويبقى رقم عضويتك كما هو.',
    v => api('POST', '/api/supervisor-requests', { group_id: v.group_id, reason: v.reason }));
  if (!v) return; toast('أُرسل الطلب إلى مجلس الأمناء'); rerender();
};
ACT.supCancel = async el => { if (!await confirmBox('إلغاء الطلب', 'سيُلغى طلب تغيير المشرف.')) return; await api('POST', '/api/supervisor-requests/' + el.dataset.id + '/cancel', {}); toast('أُلغي الطلب'); rerender(); };

/* ===== حذف مشرف بعد تحويل أعضائه ===== */
ACT.delSup = async el => {
  GROUPS = [];
  const g = el.dataset.g, [groups, mm, sq] = await Promise.all([loadGroups(), api('GET', '/api/members?group=' + g), api('GET', '/api/supervisors')]);
  const shared = sq.supervisors.filter(s => s.group_id === g).length > 1, members = shared ? [] : mm.members;
  const opts = groups.filter(x => x.id !== g).map(x => [x.id, (x.supervisor_name || '—') + ' — ' + x.name]);
  if (members.length && !opts.length) return toast('أضف مشرفاً آخر أولاً لتحويل الأعضاء إليه');
  const fields = members.length ? [{ n: 'all', label: 'تحويل جميع الأعضاء إلى', type: 'select', full: true, opts: [['', '— أو حدّد لكل عضو أدناه —'], ...opts] },
    ...members.map(m => ({ n: 'm_' + m.id, label: m.name + ' (' + m.id + ')' + (m.status === 'withdrawn' ? ' — منسحب' : ''), type: 'select', opts: [['', '— حسب «تحويل الجميع» —'], ...opts] }))] : [];
  const map = v => Object.fromEntries(members.map(m => [m.id, v['m_' + m.id] || v.all]));
  const v = await askForm('حذف ' + el.dataset.n, fields, 'تحويل الأعضاء وحذف المشرف',
    members.length ? 'يجب تحويل أعضاء المجموعة (' + members.length + ') إلى مشرفين آخرين قبل الحذف. يُحذف حساب المشرف وحساباته البنكية نهائياً، ويبقى السجل المالي.' : 'سيُحذف حساب المشرف نهائياً.',
    v => api('POST', '/api/supervisors/' + el.dataset.id + '/delete', { transfers: map(v) }));
  if (!v) return; GROUPS = []; toast('حُذف المشرف' + (v._result.moved ? ' وحُوِّل ' + v._result.moved + ' عضو' : '')); rerender();
};
