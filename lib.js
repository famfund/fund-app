'use strict';
/* مكتبة الواجهة: القوالب الآمنة، الجداول الذكية، الرسوم البيانية، التصدير */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---- قوالب آمنة ضد XSS: كل قيمة تُهرَّب تلقائياً إلا إن لُفّت بـ raw ---- */
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = s => new Raw(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = v => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(val).join('') : esc(v);
const html = (s, ...v) => new Raw(s.reduce((a, x, i) => a + x + (i < v.length ? val(v[i]) : ''), ''));

/* ---- تنسيق ---- */
const fmt = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
const money = n => fmt(n);
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const ymLabel = ym => ym ? MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4) : '—';
const dtime = iso => { if (!iso) return '—'; const d = new Date(iso); return d.toLocaleDateString('en-GB') + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
const ddate = s => { if (!s) return '—'; s = String(s); if (s.length > 10 && !isNaN(new Date(s))) s = new Date(s).toLocaleDateString('en-CA', { timeZone: 'Asia/Riyadh' }); return s.slice(0, 10).split('-').reverse().join('/'); };
const todayStr = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Riyadh' });
const curYM = () => todayStr().slice(0, 7);
const addYM = (ym, n) => { const [y, m] = ym.split('-').map(Number); const t = y * 12 + m - 1 + n; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); };

/* ---- أيقونات موحّدة (خطية) ---- */
const IC = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6', users: 'M16 20v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 10a4 4 0 100-8 4 4 0 000 8zM22 20v-2a4 4 0 00-3-3.9M16 2.1a4 4 0 010 7.8',
  layers: 'M12 2l10 5-10 5L2 7l10-5zM2 17l10 5 10-5M2 12l10 5 10-5', file: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M8 13h8M8 17h5',
  coins: 'M12 6c4.4 0 8-1.1 8-2.5S16.4 1 12 1 4 2.1 4 3.5 7.6 6 12 6zM4 3.5v4C4 8.9 7.6 10 12 10s8-1.1 8-2.5v-4M4 7.5v4c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-4M4 11.5v4c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-4', cal: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',
  book: 'M4 19.5A2.5 2.5 0 016.5 17H20V2H6.5A2.5 2.5 0 004 4.5zM4 19.5A2.5 2.5 0 006.5 22H20v-5', trend: 'M3 17l6-6 4 4 8-8M15 7h6v6', exit: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
  msg: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z', chart: 'M3 3v18h18M7 14v4M12 8v10M17 11v7', scale: 'M12 3v18M5 21h14M5 7h14M5 7l-3 8a4 4 0 006 0zM19 7l-3 8a4 4 0 006 0z',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4', bell: 'M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0', clock: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2',
  key: 'M21 2l-2 2m-7.6 7.6a5.5 5.5 0 11-7.8 7.8 5.5 5.5 0 017.8-7.8zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3', cog: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  sun: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4', moon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z', menu: 'M3 6h18M3 12h18M3 18h18',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3', plus: 'M12 5v14M5 12h14', check: 'M20 6L9 17l-5-5', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', x: 'M18 6L6 18M6 6l12 12', download: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3',
  printer: 'M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z', clip: 'M21.4 11l-9.2 9.2a6 6 0 01-8.5-8.5l9.2-9.2a4 4 0 015.7 5.7l-9.2 9.2a2 2 0 01-2.8-2.8l8.5-8.5', alert: 'M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0zM12 9v4M12 17h.01',
  wallet: 'M21 12V7a2 2 0 00-2-2H5a2 2 0 000 4h16v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7M16 14h2', user: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z', up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M19 12l-7 7-7-7',
  left: 'M15 18l-6-6 6-6', eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 100-6 3 3 0 000 6z', refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0114.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0020.5 15', db: 'M12 8c4.4 0 8-1.1 8-2.5S16.4 3 12 3 4 4.1 4 5.5 7.6 8 12 8zM4 5.5v13C4 19.9 7.6 21 12 21s8-1.1 8-2.5v-13', more: 'M5 12h.01M12 12h.01M19 12h.01', lock: 'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4', edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z', star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3L8 14.2l-5-4.9 6.9-1z'
};
const ico = (n, cls = '') => raw(`<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n] || IC.file}"/></svg>`);

/* ---- شارات الحالة ---- */
const BADGE = {
  active: ['info', 'نشط'], withdrawn: ['muted', 'منسحب'], pending: ['wait', 'قيد المراجعة'], recommended: ['info', 'موصى بالموافقة'], not_recommended: ['no', 'موصى بالرفض'], sent: ['info', 'تم الإرسال لمجلس الأمناء'], approved: ['ok', 'معتمد'], rejected: ['no', 'مرفوض'],
  disbursed: ['ok', 'تم الصرف'], cancelled: ['muted', 'ملغى'], paid: ['ok', 'مسدد'], migrated: ['muted', 'مرحَّل'], due: ['wait', 'مستحق'], late: ['no', 'متأخر'], closed: ['muted', 'مغلق'], open: ['wait', 'مفتوح'], submitted: ['info', 'مُرسل لمجلس الأمناء'],
  forwarded: ['info', 'مرفوع لمجلس الأمناء'], tier_gold: ['gold', 'ذهبية'], tier_silver: ['info', 'فضية'], tier_regular: ['muted', 'عادية'], unpaid: ['wait', 'لم يسدد'], marked: ['info', 'مسجّل سداده'], posted: ['ok', 'مرحَّل'], ended: ['ok', 'منتهٍ'], void: ['muted', 'ملغى']
};
/* قرار مجلس الأمناء كما يراه العضو: النتيجة دون الملاحظة */
const adminDecision = r => !r.admin_at ? '—' : r.status === 'rejected' ? badge('rejected') : ['approved', 'disbursed'].includes(r.status) ? badge('approved') : '—';
const badge = (k, label) => { const b = BADGE[k] || ['muted', k]; return raw(`<span class="badge b-${b[0]}">${esc(label || b[1])}</span>`); };
/* ---- خطة الأقساط: تقريب القسط لأعلى لأقرب عشرة، والقسط الأخير هو المتبقي (مطابقة لحساب الخادم) ---- */
function planInst(principal, months) {
  principal = Math.round(principal * 100) / 100; months = Math.max(1, Math.floor(months) || 1);
  const installment = Math.min(principal, Math.max(10, Math.ceil(principal / months / 10 - 1e-9) * 10)), n = Math.max(1, Math.min(months, Math.ceil(principal / installment - 1e-9)));
  return { installment, months: n, last: Math.round((principal - installment * (n - 1)) * 100) / 100 };
}
const instText = (inst, last) => last && Math.abs(last - inst) > 0.004 ? money(inst) + ' (الأخير ' + money(last) + ')' : money(inst);
/* ---- فئات الأسهم ورسوم التأسيس (القواعد من إعدادات الخادم) ---- */
const TIER_DEF = [['regular', 'عادية', 1, 10], ['silver', 'فضية', 11, 20], ['gold', 'ذهبية', 21, 30]];
const tierOf = n => { const t = TIER_DEF.find(x => n >= x[2] && n <= x[3]); return t ? { key: t[0], name: t[1], min: t[2], max: t[3] } : { key: 'none', name: '—', min: 0, max: 0 }; };
const feeFor = n => { const s = (typeof S !== 'undefined' && S.settings) || {}; return n <= 0 ? 0 : n <= 10 ? (s.fee_regular ?? 300) : (s.fee_premium ?? 500); };
const maxMonthsFor = n => { const s = (typeof S !== 'undefined' && S.settings) || {}; return tierOf(n).key === 'regular' ? (s.max_months || 12) : (s.max_months_premium || 18); };
/* حقل اختيار عدد الأسهم 1–30 مع إظهار الفئة والرسوم والاشتراك الشهري فور الاختيار */
const sharesField = (value, label = 'عدد الأسهم') => {
  const s = (typeof S !== 'undefined' && S.settings) || {}, mx = s.max_shares || 30;
  return { n: 'shares', label, type: 'select', req: true, value: value || 1, opts: Array.from({ length: mx }, (_, i) => [i + 1, (i + 1) + ' — ' + tierOf(i + 1).name]),
    live: v => { v = +v; const t = tierOf(v); return 'الفئة: ' + t.name + ' (' + t.min + ' إلى ' + t.max + ' سهماً) · رسوم التأسيس: ' + feeFor(v) + ' ريال · الاشتراك الشهري: ' + (v * (s.share_monthly || 100)).toLocaleString('en-US') + ' ريال'; } };
};
const CATS = { general: 'عامة', financial: 'مالية', admin: 'إدارية', alert: 'تنبيه', followup: 'متابعة' };
const IMPS = { normal: 'عادية', high: 'مهمة', urgent: 'عاجلة' };
const KINDS = { cycle_payout: 'تسليم نهاية الدورة', opening_saving: 'ادخار افتتاحي', opening_fee: 'رسوم تأسيس افتتاحية', opening_loan: 'قرض مرحَّل', migrated_installment: 'قسط مرحَّل', saving_deposit: 'ادخار شهري', installment: 'سداد قسط', loan_disbursement: 'صرف قرض', subscription_fee: 'رسوم تأسيس', fee_alignment: 'مواءمة رسوم التأسيس', fee_refund: 'ردّ فرق رسوم التأسيس', withdrawal_settlement: 'تصفية انسحاب', investment_out: 'استثمار', investment_principal: 'استرداد أصل', investment_profit: 'ربح استثمار', investment_loss: 'خسارة استثمار', income_other: 'إيراد', expense_other: 'مصروف', reversal: 'عكس قيد', adjustment: 'تسوية' };
const CATL = { income: 'إيراد', expense: 'مصروف', transfer: 'تحويل', opening: 'افتتاحي' };

/* ---- واجهة برمجية ---- */
async function api(method, path, body) {
  const r = await fetch(path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fund' }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch (e) { /* ignore */ }
  if (!r.ok) { const e = new Error(j.error || 'حدث خطأ غير متوقع'); e.status = r.status; e.must_change = j.must_change; throw e; }
  return j;
}
const qs = o => { const p = new URLSearchParams(); Object.entries(o || {}).forEach(([k, v]) => { if (v !== '' && v != null) p.set(k, v); }); const s = p.toString(); return s ? '?' + s : ''; };

/* ---- إشعارات منبثقة خفيفة ---- */
function toast(msg, kind = 'ok') {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'toast t-' + kind; t.textContent = msg; box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, kind === 'err' ? 5200 : 2800);
}
const fail = e => toast(e.message || String(e), 'err');

/* ---- نافذة حوار موحّدة (نماذج وتأكيدات) ---- */
/* عرض المرفقات في نافذة منبثقة بدل صفحة جديدة */
async function viewFile(url, title) {
  let blobUrl = '';
  const d = document.createElement('dialog'); d.className = 'wide viewer-dlg';
  d.innerHTML = '<form method="dialog" class="dlg-in"><header><h3>' + esc(title || 'عرض المرفق') + '</h3><button type="button" class="icon-btn" data-close aria-label="إغلاق">' + ico('x') + '</button></header><div class="dlg-body"><div class="viewer" id="vwBody"><p class="hint">جاري التحميل…</p></div></div></form>';
  document.body.appendChild(d);
  d.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === d) d.close(); });
  d.addEventListener('close', () => { if (blobUrl) URL.revokeObjectURL(blobUrl); d.remove(); });
  d.showModal();
  const box = d.querySelector('#vwBody');
  try {
    const r = await fetch(url, { credentials: 'same-origin' }); if (!r.ok) { let m = 'تعذّر فتح الملف'; try { m = (await r.json()).error || m; } catch (_) { /* ignore */ } throw new Error(m); }
    const type = (r.headers.get('Content-Type') || '').split(';')[0], blob = await r.blob(); blobUrl = URL.createObjectURL(blob);
    const dl = '<p style="margin-top:10px"><a class="btn sm ghost" download href="' + blobUrl + '">تنزيل الملف</a></p>';
    if (type.startsWith('image/')) box.innerHTML = '<img class="viewer-img" alt="" src="' + blobUrl + '">' + dl;
    else if (type === 'application/pdf') box.innerHTML = '<iframe class="viewer-pdf" title="عرض الملف" src="' + blobUrl + '"></iframe>' + dl;
    else box.innerHTML = '<p>لا يمكن عرض هذا النوع من الملفات داخل النافذة.</p>' + dl;
  } catch (e) { box.innerHTML = '<div class="err">' + esc(e.message) + '</div>'; }
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="/api/attachments/"], a[href^="/api/bank-accounts/"]');
  if (!a || a.hasAttribute('download') || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); viewFile(a.getAttribute('href'), (a.textContent || '').trim() || a.getAttribute('title') || 'عرض المرفق');
});
/* نتيجة إرسال بيانات الدخول إلى بريد العضو (داخل نافذة كلمة المرور) */
const mailLine = m => !m ? '' : '<br>' + (m.status === 'sent' ? `<b>${m.redirected ? 'موقع الاختبار — أُرسلت إلى بريد الصندوق بدل العضو:' : 'أُرسلت إلى بريد العضو:'}</b> <span dir="ltr">${esc(m.to)}</span>` : m.status === 'failed' ? `<b style="color:var(--no)">لم تُرسل بالبريد:</b> ${esc(m.error)} — سلّمها للعضو بنفسك.` : m.status === 'none' ? 'لا يوجد بريد مسجّل للعضو — سلّمها له بنفسك.' : 'لم تُرسل بالبريد: اربط بريد الصندوق من «إعدادات الإشعارات» ليصل العضو تلقائياً.');
function dialog({ title, body, actions = true, wide = false, onOpen }) {
  return new Promise(resolve => {
    let d = $('#dlg'); if (d) d.remove();
    d = document.createElement('dialog'); d.id = 'dlg'; d.className = wide ? 'wide' : '';
    d.innerHTML = `<form method="dialog" class="dlg-in"><header><h3>${esc(title)}</h3><button type="button" class="icon-btn" data-close aria-label="إغلاق">${ico('x')}</button></header><div class="dlg-body">${body}</div></form>`;
    document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === d) { d.close(); } });
    d.addEventListener('close', () => { resolve(d._result); d.remove(); });
    d.showModal(); d._done = v => { d._result = v; d.close(); };
    if (onOpen) onOpen(d);
    const f = $('input,select,textarea', d); if (f) f.focus();
  });
}
/* نموذج حقول: fields = [{n,label,type,opts,req,value,hint}] — يعيد القيم أو undefined عند الإلغاء */
/* البنوك: القائمة مطابقة لقائمة الخادم، ورمز البنك هو الخانتان الخامسة والسادسة من الآيبان */
const BANK_LIST = ['البنك الأهلي السعودي (SNB)', 'مصرف الراجحي', 'بنك الرياض', 'البنك السعودي الأول (ساب)', 'مصرف الإنماء', 'بنك البلاد', 'البنك العربي الوطني', 'بنك الجزيرة', 'البنك السعودي الفرنسي', 'البنك السعودي للاستثمار', 'بنك الخليج الدولي', 'stc bank', 'أخرى'];
const SA_BANK_CODES = { '05': 'مصرف الإنماء', '10': 'البنك الأهلي السعودي (SNB)', '15': 'بنك البلاد', '20': 'بنك الرياض', '30': 'البنك العربي الوطني', '45': 'البنك السعودي الأول (ساب)', '55': 'البنك السعودي الفرنسي', '60': 'بنك الجزيرة', '65': 'البنك السعودي للاستثمار', '80': 'مصرف الراجحي' };
const bankOfIban = v => { v = String(v || '').replace(/[\s\-\u2010-\u2015\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).toUpperCase(); return /^SA\d{4}/.test(v) ? SA_BANK_CODES[v.slice(4, 6)] || '' : ''; };
const bankField = (m = {}) => ({ n: 'bank', label: 'البنك', type: 'select', full: true, value: m.bank || bankOfIban(m.iban), opts: [['', '— اختر البنك —'], ...BANK_LIST.map(b => [b, b])], hint: 'يُحدَّد تلقائياً من الآيبان عند معرفة رمزه، ويمكنك تغييره', follow: ['iban', bankOfIban] });
function askForm(title, fields, submit = 'تأكيد', note = '', check = null) {
  const body = `${note ? `<p class="hint">${esc(note)}</p>` : ''}<div class="fgrid">${fields.map(f => {
    const id = 'f_' + f.n, v = f.value == null ? '' : f.value;
    let inp;
    if (f.type === 'select') inp = `<select id="${id}" ${f.req ? 'required' : ''}>${f.opts.map(o => `<option value="${esc(o[0])}" ${String(o[0]) === String(v) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
    else if (f.type === 'textarea') inp = `<textarea id="${id}" rows="3" ${f.req ? 'required' : ''} maxlength="${f.max || 500}">${esc(v)}</textarea>`;
    else if (f.type === 'check') inp = `<label class="chk"><input id="${id}" type="checkbox" ${v ? 'checked' : ''}> ${esc(f.label2 || '')}</label>`;
    else if (f.type === 'list') inp = `<input id="${id}" list="dl_${id}" value="${esc(v)}" ${f.req ? 'required' : ''} autocomplete="off" placeholder="${esc(f.placeholder || '')}"><datalist id="dl_${id}">${f.opts.map(o => `<option value="${esc(o[0])}">${esc(o[1] || '')}</option>`).join('')}</datalist>`;
    else if (f.type === 'dateparts') { const [yy, mm, dd] = String(v).split('-'), ny = new Date().getFullYear(), MN = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'], op = (a, sel) => a.map(o => `<option value="${o[0]}" ${String(o[0]) === String(sel) ? 'selected' : ''}>${o[1]}</option>`).join('');
      inp = `<input id="${id}" type="hidden" value="${esc(v)}"><div class="dparts"><select id="${id}_d" aria-label="اليوم"><option value="">اليوم</option>${op(Array.from({ length: 31 }, (_, i) => [String(i + 1).padStart(2, '0'), i + 1]), dd)}</select><select id="${id}_m" aria-label="الشهر"><option value="">الشهر</option>${op(MN.map((n, i) => [String(i + 1).padStart(2, '0'), n]), mm)}</select><select id="${id}_y" aria-label="السنة"><option value="">السنة</option>${op(Array.from({ length: ny - 1929 }, (_, i) => [ny - i, ny - i]), yy)}</select></div>`; }
    else if (f.type === 'file') inp = `<input id="${id}" type="file" accept="image/png,image/jpeg,image/webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx">`;
    else inp = `<input id="${id}" type="${f.type || 'text'}" value="${esc(v)}" ${f.req ? 'required' : ''} ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''} ${f.step ? `step="${f.step}"` : ''} ${f.type === 'password' ? 'autocomplete="new-password"' : ''} inputmode="${f.type === 'number' ? 'decimal' : 'text'}">`;
    if (f.scan) inp = `<div class="scan-row">${inp}${IbanOcr.html(id)}</div><small id="${id}_msg" aria-live="polite"></small>`;
    return `<div class="fld ${f.full ? 'full' : ''}"><label for="${id}">${esc(f.label)}${f.req ? ' <b class="req">*</b>' : ''}</label>${inp}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}${f.live ? `<small class="live" id="lv_${f.n}"></small>` : ''}</div>`;
  }).join('')}</div><div class="err" id="dlgErr" role="alert" hidden></div><div class="dlg-actions"><button type="button" class="btn ghost" data-close>إلغاء</button><button type="submit" class="btn primary" id="dlgOk">${esc(submit)}</button></div>`;
  return dialog({ title, body, onOpen: d => {
    for (const f of fields) if (f.type === 'dateparts') { const h = $('#f_' + f.n, d), ps = ['d', 'm', 'y'].map(k => $('#f_' + f.n + '_' + k, d)), u = () => { const [dd, mm, yy] = ps.map(p => p.value); h.value = dd && mm && yy ? yy + '-' + mm + '-' + dd : ''; }; ps.forEach(p => p.addEventListener('change', u)); }
    for (const f of fields) if (f.follow) { const el = $('#f_' + f.n, d); $('#f_' + f.follow[0], d).addEventListener('input', e => { const v = f.follow[1](e.target.value); if (v) el.value = v; }); }
    for (const f of fields) if (f.scan) IbanOcr.attach(d, 'f_' + f.n);
    for (const f of fields) if (f.live) { const el = $('#f_' + f.n, d), out = $('#lv_' + f.n, d), u = () => { out.textContent = f.live(el.value); }; el.addEventListener('input', u); el.addEventListener('change', u); u(); }
    /* رسالة الخطأ تخص آخر محاولة إرسال، فتُخفى عند تعديل أي خانة */
    for (const ev of ['input', 'change']) $('form', d).addEventListener(ev, () => { $('#dlgErr', d).hidden = true; });
    $('form', d).addEventListener('submit', async e => {
      e.preventDefault(); const out = {};
      for (const f of fields) { const el = $('#f_' + f.n, d); out[f.n] = f.type === 'check' ? el.checked : f.type === 'file' ? (el.files[0] || null) : el.value.trim(); }
      const er = $('#dlgErr', d), showErr = m => { er.textContent = m; er.hidden = !m; if (m) er.scrollIntoView({ block: 'nearest' }); };
      for (const f of fields) if (f.req && (out[f.n] === '' || out[f.n] == null)) { showErr(f.label + ' مطلوب'); return; }
      if (check) { const b = $('#dlgOk', d); b.disabled = true; try { out._result = await check(out); } catch (err) { showErr(err.message || String(err)); b.disabled = false; return; } }
      d._done(out);
    });
  } });
}
const confirmBox = (title, msg, ok = 'تأكيد') => dialog({ title, body: `<p>${esc(msg)}</p><div class="dlg-actions"><button type="button" class="btn ghost" data-close>إلغاء</button><button type="button" class="btn primary" id="cfOk">${esc(ok)}</button></div>`, onOpen: d => $('#cfOk', d).addEventListener('click', () => d._done(true)) });
function fileToB64(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); }); }
async function uploadFile(file) {
  if (!file) return null; if (file.size > 4 * 1024 * 1024) throw new Error('الحد الأقصى لحجم المرفق 4 ميجابايت');
  return api('POST', '/api/attachments', { filename: file.name, mime: file.type, data: await fileToB64(file) });
}

/* ---- بطاقات الإحصاء ---- */
const stat = (icon, label, value, sub = '', tone = '', href = '', act = '') => html`<${raw(href ? 'a' : 'div')} class="stat ${tone}${act ? ' clickable' : ''}" ${raw(href ? `href="${esc(href)}"` : '')} ${raw(act ? `data-act="${act}" role="button" tabindex="0"` : '')}><div class="stat-ic">${ico(icon)}</div><div class="stat-b"><div class="stat-l">${label}</div><div class="stat-v">${value}</div>${sub ? html`<div class="stat-s">${sub}</div>` : ''}</div></${raw(href ? 'a' : 'div')}>`;

/* ---- الجدول الذكي: بحث + ترتيب + تصفية + ترقيم ---- */
const TBL = {};
function table(id, o) {
  const prev = TBL[id]; const st = TBL[id] = Object.assign({ q: '', sort: o.sort || null, dir: o.dir || 1, page: 0, f: (prev && prev.f) || {} }, prev && prev.keep ? prev : {});
  st.keep = true; st.o = o; return raw(`<div class="tbl" data-tbl="${esc(id)}">${tableInner(id)}</div>`);
}
function tableInner(id) {
  const st = TBL[id], o = st.o, size = o.pageSize || 25;
  let rows = o.rows.slice();
  if (st.q) { const q = st.q.toLowerCase(); rows = rows.filter(r => o.cols.some(c => String((c.s ? c.s(r) : r[c.k]) ?? '').toLowerCase().includes(q))); }
  for (const f of (o.filters || [])) { const v = st.f[f.k]; if (v) rows = rows.filter(r => f.match ? f.match(r, v) : String(f.get ? f.get(r) : r[f.k]) === v); }
  if (st.sort) { const c = o.cols.find(x => x.k === st.sort); if (c) rows.sort((a, b) => { const x = c.s ? c.s(a) : a[c.k], y = c.s ? c.s(b) : b[c.k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'ar')) * st.dir; }); }
  const pages = Math.max(1, Math.ceil(rows.length / size)); st.page = Math.min(st.page, pages - 1);
  const view = rows.slice(st.page * size, st.page * size + size);
  const tot = o.totals ? o.totals(rows) : null;
  return `<div class="tbl-bar">${o.search === false ? '' : `<div class="search">${ico('search')}<input data-tq="${esc(id)}" value="${esc(st.q)}" placeholder="${esc(o.placeholder || 'بحث...')}" aria-label="بحث"></div>`}
    ${(o.filters || []).map(f => `<select data-tf="${esc(id)}" data-fk="${esc(f.k)}" aria-label="${esc(f.label)}"><option value="">${esc(f.label)}: الكل</option>${f.opts.map(op => `<option value="${esc(op[0])}" ${st.f[f.k] === String(op[0]) ? 'selected' : ''}>${esc(op[1])}</option>`).join('')}</select>`).join('')}
    <span class="tbl-count">${fmt(rows.length)} سجل</span>${o.exportName ? `<button class="btn sm ghost" data-act="tblx" data-id="${esc(id)}">${ico('download')} Excel</button>` : ''}${o.toolbar || ''}</div>
    <div class="twrap"><table><thead><tr>${o.cols.map(c => `<th class="${c.num ? 'num' : ''} ${c.sort === false ? '' : 'sortable'}" ${c.sort === false ? '' : `data-ts="${esc(id)}" data-sk="${esc(c.k)}"`}>${esc(c.t)}${st.sort === c.k ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
    <tbody>${view.length ? view.map(r => `<tr ${o.rowAttr ? o.rowAttr(r) : ''} class="${o.rowCls ? o.rowCls(r) : ''}">${o.cols.map(c => `<td class="${c.num ? 'num' : ''} ${c.cls || ''}" data-l="${esc(c.t)}">${c.r ? val(c.r(r)) : esc(c.num ? fmt(r[c.k]) : r[c.k] ?? '—')}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${o.cols.length}" class="empty">${esc(o.empty || 'لا توجد بيانات مطابقة')}</td></tr>`}</tbody>
    ${tot ? `<tfoot><tr>${tot.map((x, i) => `<td class="${o.cols[i] && o.cols[i].num ? 'num' : ''}">${val(x)}</td>`).join('')}</tr></tfoot>` : ''}</table></div>
    ${pages > 1 ? `<div class="pager"><button class="btn sm ghost" data-tp="${esc(id)}" data-d="-1" ${st.page === 0 ? 'disabled' : ''}>السابق</button><span>${st.page + 1} / ${pages}</span><button class="btn sm ghost" data-tp="${esc(id)}" data-d="1" ${st.page >= pages - 1 ? 'disabled' : ''}>التالي</button></div>` : ''}`;
}
function tableRefresh(id) {
  const box = $(`[data-tbl="${CSS.escape(id)}"]`); if (!box) return;
  const a = document.activeElement, keep = a && a.dataset && a.dataset.tq === id ? a.selectionStart : null;
  box.innerHTML = tableInner(id);
  if (keep != null) { const i = $(`[data-tq="${CSS.escape(id)}"]`, box); i.focus(); i.setSelectionRange(keep, keep); }
}
function tableRowsExport(id) {
  const st = TBL[id], o = st.o; let rows = o.rows.slice();
  if (st.q) { const q = st.q.toLowerCase(); rows = rows.filter(r => o.cols.some(c => String((c.s ? c.s(r) : r[c.k]) ?? '').toLowerCase().includes(q))); }
  for (const f of (o.filters || [])) { const v = st.f[f.k]; if (v) rows = rows.filter(r => f.match ? f.match(r, v) : String(f.get ? f.get(r) : r[f.k]) === v); }
  return { cols: o.cols.map(c => c.t), rows: rows.map(r => o.cols.map(c => c.x ? c.x(r) : (c.s ? c.s(r) : r[c.k]))) };
}
document.addEventListener('input', e => { const i = e.target.closest('[data-tq]'); if (i) { TBL[i.dataset.tq].q = i.value; TBL[i.dataset.tq].page = 0; tableRefresh(i.dataset.tq); } });
document.addEventListener('change', e => { const s = e.target.closest('[data-tf]'); if (s) { TBL[s.dataset.tf].f[s.dataset.fk] = s.value; TBL[s.dataset.tf].page = 0; tableRefresh(s.dataset.tf); } });
document.addEventListener('click', e => {
  const th = e.target.closest('[data-ts]'); if (th) { const st = TBL[th.dataset.ts]; if (st.sort === th.dataset.sk) st.dir *= -1; else { st.sort = th.dataset.sk; st.dir = 1; } tableRefresh(th.dataset.ts); }
  const pg = e.target.closest('[data-tp]'); if (pg) { TBL[pg.dataset.tp].page += +pg.dataset.d; tableRefresh(pg.dataset.tp); }
});

/* ---- الرسوم البيانية (SVG بلا اعتماديات) ---- */
const PAL = ['#0b8f6b', '#13335c', '#b99a4d', '#4a7fb5', '#c0475a', '#7a8aa0'];
const niceMax = v => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
const short = n => { n = Math.abs(n); return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'K' : String(Math.round(n)); };
function chart({ labels, series, height = 240, empty = 'لا توجد بيانات كافية بعد' }) {
  if (!labels.length) return html`<div class="chart-empty">${empty}</div>`;
  const W = 640, H = height, pl = 44, pr = 12, pt = 14, pb = 34, iw = W - pl - pr, ih = H - pt - pb;
  const all = series.flatMap(s => s.data), mx = niceMax(Math.max(...all, 0)), mn = Math.min(0, ...all), lo = mn < 0 ? -niceMax(-mn) : 0, rng = mx - lo || 1;
  const y = v => pt + ih - (v - lo) / rng * ih, n = labels.length, step = iw / n;
  const bars = series.filter(s => (s.type || 'bar') === 'bar'), lines = series.filter(s => s.type === 'line' || s.type === 'area');
  const bw = Math.min(26, step / (bars.length + 0.8));
  let g = '';
  for (let i = 0; i <= 4; i++) { const v = lo + rng * i / 4, yy = y(v); g += `<line x1="${pl}" x2="${W - pr}" y1="${yy}" y2="${yy}" class="grid"/><text x="${pl - 6}" y="${yy + 4}" class="axis" text-anchor="end">${short(v)}</text>`; }
  const skip = Math.ceil(n / 9);
  labels.forEach((l, i) => { if (i % skip === 0) g += `<text x="${pl + step * i + step / 2}" y="${H - 10}" class="axis" text-anchor="middle">${esc(l)}</text>`; });
  bars.forEach((s, bi) => s.data.forEach((v, i) => { const x = pl + step * i + step / 2 - (bars.length * bw) / 2 + bi * bw; const y0 = y(Math.max(0, lo)), y1 = y(v); g += `<rect x="${x}" y="${Math.min(y0, y1)}" width="${bw - 2}" height="${Math.max(1, Math.abs(y0 - y1))}" rx="3" fill="${s.color || PAL[series.indexOf(s)]}" data-tip="${esc(labels[i] + ' — ' + s.name + ': ' + fmt(v))}"/>`; }));
  lines.forEach(s => {
    const c = s.color || PAL[series.indexOf(s)], pts = s.data.map((v, i) => [pl + step * i + step / 2, y(v)]), d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
    if (s.type === 'area') g += `<path d="${d}L${pts[pts.length - 1][0]} ${y(Math.max(0, lo))}L${pts[0][0]} ${y(Math.max(0, lo))}Z" fill="${c}" opacity=".12"/>`;
    g += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>`;
    pts.forEach((p, i) => { g += `<circle cx="${p[0]}" cy="${p[1]}" r="${n > 24 ? 2 : 3.5}" fill="var(--surface)" stroke="${c}" stroke-width="2" data-tip="${esc(labels[i] + ' — ' + s.name + ': ' + fmt(s.data[i]))}"/>`; });
  });
  const legend = series.length > 1 ? `<div class="legend">${series.map((s, i) => `<span><i style="background:${s.color || PAL[i]}"></i>${esc(s.name)}</span>`).join('')}</div>` : '';
  return raw(`<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" preserveAspectRatio="xMidYMid meet" direction="ltr">${g}</svg>${legend}</div>`);
}
function hbars(items, { color = PAL[0], unit = '', max } = {}) {
  if (!items.length) return html`<div class="chart-empty">لا توجد بيانات كافية بعد</div>`;
  const mx = max || Math.max(...items.map(i => i.v), 1);
  return raw(`<div class="hbars">${items.map(i => `<div class="hb" ${i.href ? `data-href="${esc(i.href)}"` : ''}><div class="hb-l" title="${esc(i.label)}">${esc(i.label)}</div><div class="hb-t"><i style="width:${Math.max(2, i.v / mx * 100)}%;background:${i.color || color}" data-tip="${esc(i.label + ': ' + fmt(i.v) + unit)}"></i></div><div class="hb-v">${esc(i.text != null ? i.text : fmt(i.v) + unit)}</div></div>`).join('')}</div>`);
}
function donut(parts, label = '') {
  const tot = parts.reduce((a, p) => a + p.v, 0); if (!tot) return html`<div class="chart-empty">لا توجد بيانات</div>`;
  let a0 = -Math.PI / 2, g = ''; const R = 52, r = 34;
  parts.forEach((p, i) => { const a1 = a0 + p.v / tot * Math.PI * 2 - 0.0001, big = a1 - a0 > Math.PI ? 1 : 0; const pt = (rr, a) => [(60 + rr * Math.cos(a)).toFixed(2), (60 + rr * Math.sin(a)).toFixed(2)];
    const [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1), [x2, y2] = pt(r, a1), [x3, y3] = pt(r, a0);
    g += `<path d="M${x0} ${y0}A${R} ${R} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${big} 0 ${x3} ${y3}Z" fill="${p.color || PAL[i]}" data-tip="${esc(p.name + ': ' + fmt(p.v))}"/>`; a0 = a1; });
  return raw(`<div class="donut"><svg viewBox="0 0 120 120">${g}<text x="60" y="63" text-anchor="middle" class="dt">${esc(label)}</text></svg><div class="legend col">${parts.map((p, i) => `<span><i style="background:${p.color || PAL[i]}"></i>${esc(p.name)} <b>${fmt(p.v)}</b></span>`).join('')}</div></div>`);
}
document.addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]'); let tip = $('#tip'); if (!t) { if (tip) tip.style.display = 'none'; return; } if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip); } tip.textContent = t.dataset.tip; tip.style.display = 'block'; });
document.addEventListener('mousemove', e => { const tip = $('#tip'); if (tip && tip.style.display === 'block') { tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 12) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; } });

/* ---- التصدير: Excel حقيقي (xlsx) بدون مكتبات، و PDF عبر الطباعة ---- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
function zip(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  const u16 = n => [n & 255, n >> 8 & 255], u32 = n => [n & 255, n >> 8 & 255, n >> 16 & 255, n >>> 24 & 255];
  for (const [name, content] of files) {
    const nb = enc.encode(name), data = enc.encode(content), crc = CRC(data);
    const head = new Uint8Array([0x50, 0x4b, 3, 4, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nb.length), 0, 0]);
    parts.push(head, nb, data);
    central.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nb.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(off)]), nb);
    off += head.length + nb.length + data.length;
  }
  const cs = central.reduce((a, b) => a + b.length, 0);
  const end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), 0, 0]);
  return new Blob([...parts, ...central, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const xesc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
function downloadBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function exportXlsx(name, title, cols, rows, summary = []) {
  const all = []; if (title) all.push([title]); summary.forEach(s => all.push(s)); if (summary.length || title) all.push([]); all.push(cols); rows.forEach(r => all.push(r));
  const hdrRow = (title ? 1 : 0) + summary.length + (summary.length || title ? 1 : 0) + 1;
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><cols>${cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(12, Math.min(48, String(c).length * 2 + 4))}" customWidth="1"/>`).join('')}</cols><sheetData>${all.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => { const ref = colName(ci) + (ri + 1), st = ri + 1 === hdrRow ? ' s="1"' : (ri === 0 && title ? ' s="2"' : ''); return typeof v === 'number' && isFinite(v) ? `<c r="${ref}"${st}><v>${v}</v></c>` : `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${xesc(v ?? '')}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const files = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="التقرير" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF0C2340"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0C2340"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf fontId="2" applyFont="1"/></cellXfs></styleSheet>'],
    ['xl/worksheets/sheet1.xml', sheet]
  ];
  downloadBlob(zip(files), name.replace(/[\\/:*?"<>|]/g, '_') + '.xlsx');
}
/* PDF: عرض قابل للطباعة داخل الصفحة نفسها ثم window.print() (حفظ كـ PDF) — لا نوافذ منبثقة */
function printReport(title, cols, rows, summary = [], meta = '') {
  let a = $('#printArea'); if (!a) { a = document.createElement('div'); a.id = 'printArea'; document.body.appendChild(a); }
  a.innerHTML = `<div class="pr-head"><div><h1>${esc(window.FUND_NAME || 'صندوق الأسرة التعاوني')}</h1><h2>${esc(title)}</h2></div><div class="pr-meta">${esc(meta)}<br>تاريخ الإصدار: ${esc(new Date().toLocaleDateString('en-GB'))}</div></div>
    ${summary.length ? `<div class="pr-sum">${summary.map(s => `<div><span>${esc(s[0])}</span><b>${esc(typeof s[1] === 'number' ? fmt(s[1]) : s[1])}</b></div>`).join('')}</div>` : ''}
    <table><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${esc(typeof v === 'number' ? fmt(v) : v ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table><div class="pr-foot">وثيقة مولّدة آلياً من المنصة — للتحقق راجع السجل المالي</div>`;
  document.body.classList.add('printing'); const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done); setTimeout(() => window.print(), 80);
}

/* ===== عرض سجل التدقيق بالعربية الواضحة ===== */
const AUD_ACT = {
  'auth.login': 'تسجيل دخول', 'auth.login_failed': 'محاولة دخول فاشلة', 'auth.logout': 'تسجيل خروج', 'auth.forgot': 'طلب استعادة كلمة المرور', 'auth.password_changed': 'تغيير كلمة المرور',
  'application.submit': 'تقديم طلب انتساب', 'application.approve': 'قبول طلب انتساب', 'application.reject': 'رفض طلب انتساب',
  'attachment.upload': 'رفع مرفق', 'backup.create': 'إنشاء نسخة احتياطية', 'backup.download': 'تنزيل نسخة احتياطية', 'backup.restore': 'استعادة نسخة احتياطية',
  'bank_account.add': 'إضافة حساب بنكي', 'bank_account.delete': 'حذف حساب بنكي',
  'collection.mark': 'تأشير سداد عضو', 'collection.unmark': 'إلغاء تأشير سداد عضو', 'collection.mark_all': 'تأشير سداد المجموعة', 'collection.unmark_all': 'إلغاء تأشير سداد المجموعة',
  'cycle.deliver': 'تسليم نهاية الدورة', 'cycle.settled': 'تسوية عجز نهاية الدورة', 'cycle.waived': 'إسقاط عجز نهاية الدورة',
  'demo.generate': 'توليد بيانات تجريبية', 'demo.remove': 'حذف البيانات التجريبية', 'export.full': 'تصدير كامل للبيانات', 'fees.align': 'مواءمة رسوم التأسيس', 'group.update': 'تعديل بيانات مجموعة',
  'installment.reopen': 'إعادة فتح قسط', 'investment.create': 'إضافة استثمار', 'investment.end': 'إنهاء استثمار', 'investment.void': 'إلغاء استثمار',
  'ledger.manual': 'قيد مالي يدوي', 'ledger.reverse': 'قيد عكسي', 'letter.create': 'إضافة خطاب', 'letter.update': 'تعديل خطاب', 'letter.delete': 'حذف خطاب',
  'loan.disburse': 'صرف قرض', 'loan.prepay': 'سداد مبكر لقرض', 'member.adjust': 'تسوية مالية لعضو', 'member.create': 'إضافة عضو', 'member.pay_notice': 'إشعار سداد من عضو', 'member.rejoin': 'إعادة تسجيل عضو',
  'member.shares': 'تغيير عدد الأسهم', 'member.update': 'تعديل بيانات عضو', 'members.renumber': 'إعادة ترقيم الأعضاء', 'migration.import': 'استيراد بيانات النظام القديم',
  'note.create': 'إضافة ملاحظة', 'note.edit': 'تعديل ملاحظة', 'note.reply': 'رد على ملاحظة', 'note.close': 'إغلاق ملاحظة', 'note.reopen': 'إعادة فتح ملاحظة',
  'notify.send': 'إرسال رسالة', 'notify.whatsapp_link': 'فتح رابط واتساب',
  'remittance.submit': 'رفع كشف التحصيل', 'remittance.approve': 'اعتماد كشف التحصيل', 'remittance.return': 'إرجاع كشف التحصيل', 'remittance.reopen': 'إعادة فتح كشف معتمد',
  'request.create': 'تقديم طلب قرض', 'request.recommend': 'توصية المشرف بطلب قرض', 'request.approve': 'اعتماد طلب قرض', 'request.reject': 'رفض طلب قرض', 'request.cancel': 'إلغاء طلب قرض',
  'rules.v2': 'تطبيق قواعد الصندوق الجديدة', 'settings.notify': 'تعديل إعدادات الإشعارات', 'settings.update': 'تعديل إعدادات الصندوق',
  'shares.request': 'تقديم طلب تغيير أسهم', 'shares.forward': 'رفع طلب الأسهم لمجلس الأمناء', 'shares.approve': 'اعتماد طلب تغيير أسهم', 'shares.reject': 'رفض طلب تغيير أسهم', 'shares.cancel': 'إلغاء طلب تغيير أسهم',
  'supervisor.create': 'إضافة مشرف', 'supervisor.delete': 'حذف مشرف', 'admin.create': 'إنشاء حساب مجلس الأمناء', 'supervisor_change.request': 'طلب تغيير مشرف', 'supervisor_change.approve': 'اعتماد تغيير مشرف', 'supervisor_change.reject': 'رفض تغيير مشرف', 'supervisor_change.cancel': 'إلغاء طلب تغيير مشرف', 'system.reset': 'البدء من جديد (مسح البيانات)', 'mail.config': 'ربط بريد الصندوق', 'mail.remove': 'إزالة بريد الصندوق', 'telegram.config': 'ضبط بوت Telegram', 'telegram.invite': 'إرسال دعوة Telegram', 'telegram.remove': 'فصل حساب Telegram',
  'user.avatar_set': 'تغيير الصورة الشخصية', 'user.avatar_remove': 'حذف الصورة الشخصية', 'user.disable': 'تعطيل مستخدم', 'user.enable': 'تفعيل مستخدم', 'user.reset_password': 'إعادة تعيين كلمة مرور',
  'withdrawal.request': 'طلب انسحاب', 'withdrawal.approve': 'اعتماد انسحاب', 'withdrawal.reject': 'رفض انسحاب', 'withdrawal.dues_receipt': 'إصدار سند مستحقات الانسحاب'
};
const AUD_ENT = { member: 'عضو', members: 'الأعضاء', group: 'مجموعة', user: 'مستخدم', request: 'طلب قرض', share_request: 'طلب أسهم', loan: 'قرض', transaction: 'قيد مالي', investment: 'استثمار', letter: 'خطاب', note: 'ملاحظة', application: 'طلب انتساب', attachment: 'مرفق', backup: 'نسخة احتياطية', settings: 'الإعدادات', system: 'النظام', installment: 'قسط', remittance: 'كشف تحصيل' };
const AUD_KEY = { name: 'الاسم', shares: 'الأسهم', from: 'من', to: 'إلى', tier: 'الفئة', fee: 'رسوم التأسيس', extra_fee: 'رسوم إضافية', fee_reversed: 'رسوم مردودة نقداً', savings_effective_from: 'سريان الادخار من', reason: 'السبب', note: 'ملاحظة', request: 'رقم الطلب', member: 'العضو', amount: 'المبلغ', months: 'المدة (شهر)', ym: 'الشهر', n: 'العدد', total: 'الإجمالي', members: 'الأعضاء', loans: 'القروض', size: 'الحجم (بايت)', bank: 'البنك', qr: 'رمز QR', id: 'الرقم', title: 'العنوان', date: 'التاريخ', before: 'قبل', after: 'بعد', attachment: 'المرفق', receipt: 'السند', failed: 'لم تصل', mode: 'نوع السداد', tx: 'رقم القيد', net: 'الصافي', savings: 'الادخار', username: 'اسم المستخدم', group: 'المجموعة', group_name: 'اسم المجموعة', new_group: 'مجموعة جديدة', channel: 'القناة', length: 'طول الرسالة', by: 'بواسطة', kind: 'النوع', desc: 'البيان', reversal: 'القيد العكسي', reversed: 'قيود معكوسة', amt: 'المبلغ', end: 'مبلغ الإنهاء', type: 'النوع', eid: 'المرتبط به', category: 'التصنيف', importance: 'الأهمية', skipped_supervisor: 'تجاوز المشرف', phone_changed: 'تغيّر الجوال', aligned: 'تمت مواءمتهم', skipped: 'تُخطّي', bot: 'البوت', backup: 'النسخة الاحتياطية', is_founder: 'عضو مؤسس', rejoined: 'أُعيد تسجيله', status: 'الحالة', phone: 'الجوال', iban: 'الآيبان', email: 'البريد', national_id: 'رقم الهوية', birth_date: 'تاريخ الميلاد', group_id: 'المجموعة', join_date: 'تاريخ الالتحاق', opening_cash: 'الرصيد الافتتاحي', opening_cash_set: 'تثبيت الرصيد الافتتاحي', changes: 'التغييرات', history_from: 'بيانات من', collections: 'التحصيلات', requests: 'الطلبات', golive: 'بداية التشغيل', application: 'طلب الانتساب', loan: 'القرض', paid: 'المسدد', method: 'الطريقة' };
const audVal = (k, v) => {
  if (v === true) return 'نعم'; if (v === false) return 'لا'; if (v === null || v === undefined || v === '') return '—';
  if (Array.isArray(v)) return v.length > 4 ? v.length + ' عنصراً' : v.map(x => Array.isArray(x) ? x.join('←') : x).join('، ');
  if (typeof v === 'object') return audObj(v);
  if (['amount', 'amt', 'total', 'net', 'fee', 'extra_fee', 'fee_reversed', 'savings', 'loans'].includes(k) && typeof v === 'number') return fmt(v) + ' ريال';
  if (k === 'mode') return ({ extra: 'دفعة إضافية', full: 'سداد كامل', early: 'سداد مبكر' })[v] || v;
  if (k === 'by') return ROLE_AR[v] || v; if (k === 'channel') return ({ inapp: 'داخل التطبيق', email: 'البريد', sms: 'SMS', whatsapp: 'واتساب', telegram: 'Telegram' })[v] || v;
  const s = String(v); return s.length > 80 ? s.slice(0, 80) + '…' : s;
};
const audObj = o => Object.entries(o).filter(([, v]) => !(v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)).map(([k, v]) => (AUD_KEY[k] || k) + ': ' + audVal(k, v)).join('، ');
const audAction = a => AUD_ACT[a] || a;
const audEntity = (e, id) => ((AUD_ENT[e] || e || '') + (id ? ' ' + id : '')).trim() || '—';
const audDetails = (a, d) => {
  let o; try { o = typeof d === 'string' ? JSON.parse(d) : d; } catch (e) { return String(d || ''); }
  if (!o || typeof o !== 'object') return String(d || '—'); if (!Object.keys(o).length) return '—';
  if (o.before && o.after && typeof o.before === 'object') { const ks = Object.keys(o.after), rest = Object.fromEntries(Object.entries(o).filter(([k]) => !['before', 'after'].includes(k) && o[k] !== '' && o[k] != null));
    return ks.map(k => (AUD_KEY[k] || k) + ': ' + audVal(k, o.before[k]) + ' ← ' + audVal(k, o.after[k])).join('، ') + (Object.keys(rest).length ? ' — ' + audObj(rest) : ''); }
  return audObj(o);
};

/* فترتا طلب زيادة/تخفيض الأسهم كما حددها مجلس الأمناء */
const shrWinText = () => [1, 2].map(n => { const a = (S.settings || {})['shr_w' + n + '_from'] || (n === 1 ? '06-01' : '12-01'), b = (S.settings || {})['shr_w' + n + '_to'] || (n === 1 ? '06-21' : '12-21'), d = v => +v.slice(3), mo = v => MONTHS[+v.slice(0, 2) - 1]; return a.slice(0, 2) === b.slice(0, 2) ? 'من ' + d(a) + ' إلى ' + d(b) + ' ' + mo(a) : 'من ' + d(a) + ' ' + mo(a) + ' إلى ' + d(b) + ' ' + mo(b); }).join('، و');
