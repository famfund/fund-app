'use strict';
/* النواة: الحالة، الدخول، الهيكل، التوجيه */
const S = { user: null, settings: {}, badges: {}, unread: 0, menuOpen: false };
const ACT = {}, PAGES = {};
const ROLE_AR = { admin: 'مجلس الأمناء', supervisor: 'مشرف مجموعة', member: 'عضو' };
const isAdmin = () => S.user && S.user.role === 'admin', isSup = () => S.user && S.user.role === 'supervisor', isMember = () => S.user && S.user.role === 'member';

const NAV = {
  admin: [{ sec: 'الرئيسية' }, { k: 'dash', t: 'لوحة التحكم', i: 'home' }, { k: 'members', t: 'الأعضاء', i: 'users' }, { k: 'groups', t: 'المجموعات', i: 'layers' },
    { sec: 'الطلبات' }, { k: 'applications', t: 'طلبات الانتساب', i: 'users', b: 'applications' }, { k: 'requests', t: 'طلبات القروض', i: 'file', b: 'req' }, { k: 'shares', t: 'طلبات الأسهم', i: 'layers', b: 'shares' }, { k: 'withdrawals', t: 'طلبات الانسحاب والتصفية', i: 'exit', b: 'withdrawals' }, { k: 'supchange', t: 'طلبات تغيير المشرف', i: 'users', b: 'supchange' },
    { sec: 'العمليات' }, { k: 'loans', t: 'القروض والأقساط', i: 'coins' }, { k: 'monthly', t: 'الكشف الشهري', i: 'cal', b: 'remittances' }, { k: 'arrears', t: 'المتأخرات', i: 'alert', b: 'overdue' }, { k: 'cycles', t: 'تسليم نهاية الدورة', i: 'coins', b: 'cyclepay' },
    { sec: 'المالية' }, { k: 'ledger', t: 'السجل المالي', i: 'book' }, { k: 'invest', t: 'الاستثمارات', i: 'trend' }, { k: 'recon', t: 'المطابقة الشهرية', i: 'scale' },
    { sec: 'المتابعة' }, { k: 'notes', t: 'الملاحظات والمتابعات', i: 'msg', b: 'notes_open' }, { k: 'letters', t: 'الخطابات', i: 'file' }, { k: 'reports', t: 'مركز التقارير', i: 'chart' }, { k: 'notifs', t: 'الإشعارات', i: 'bell' },
    { sec: 'الإدارة والأمان' }, { k: 'review', t: 'مراجعة البيانات', i: 'shield' }, { k: 'audit', t: 'سجل التدقيق', i: 'clock' }, { k: 'users', t: 'المستخدمون والأمان', i: 'key' }, { k: 'settings', t: 'الإعدادات والنسخ', i: 'cog' }, { k: 'notifset', t: 'إعدادات الإشعارات', i: 'bell' }, { sec: 'المساعدة' }, { k: 'guide', t: 'دليل الاستخدام', i: 'book' }, { k: 'terms', t: 'الشروط والضوابط', i: 'shield' }, { k: 'faq', t: 'الأسئلة الشائعة', i: 'msg' }],
  supervisor: [{ sec: 'مجموعتي' }, { k: 'dash', t: 'لوحة المجموعة', i: 'home' }, { k: 'members', t: 'أعضاء المجموعة', i: 'users' }, { k: 'loans', t: 'القروض والأقساط', i: 'coins' },
    { sec: 'الطلبات' }, { k: 'requests', t: 'طلبات القروض', i: 'file', b: 'req' }, { k: 'shares', t: 'طلبات الأسهم', i: 'layers', b: 'shares' }, { k: 'withdrawals', t: 'طلبات الانسحاب', i: 'exit' },
    { sec: 'المتابعة' }, { k: 'monthly', t: 'الكشف الشهري', i: 'cal' }, { k: 'arrears', t: 'المتأخرات', i: 'alert', b: 'overdue' }, { k: 'cycles', t: 'تسليم نهاية الدورة', i: 'coins' }, { k: 'notes', t: 'الملاحظات والمتابعات', i: 'msg', b: 'notes_open' }, { k: 'recon', t: 'المطابقة الشهرية', i: 'scale' },
    { sec: 'أخرى' }, { k: 'reports', t: 'تقارير المجموعة', i: 'chart' }, { k: 'audit', t: 'سجل إجراءاتي', i: 'clock' }, { k: 'notifs', t: 'الإشعارات', i: 'bell' }, { sec: 'المساعدة' }, { k: 'guide', t: 'دليل الاستخدام', i: 'book' }, { k: 'terms', t: 'الشروط والضوابط', i: 'shield' }, { k: 'faq', t: 'الأسئلة الشائعة', i: 'msg' }],
  member: [{ k: 'me', t: 'حسابي', i: 'home' }, { k: 'newloan', t: 'طلب قرض', i: 'file' }, { k: 'myrequests', t: 'طلباتي', i: 'layers' }, { k: 'statement', t: 'كشف الحساب', i: 'book' }, { k: 'notes', t: 'الملاحظات', i: 'msg' }, { k: 'notifs', t: 'الإشعارات', i: 'bell' }, { sec: 'المساعدة' }, { k: 'guide', t: 'دليل الاستخدام', i: 'book' }, { k: 'terms', t: 'الشروط والضوابط', i: 'shield' }, { k: 'faq', t: 'الأسئلة الشائعة', i: 'msg' }]
};
const navFor = role => S.test_site && role === 'admin' ? [...NAV.admin, { sec: 'موقع الاختبار' }, { k: 'promote', t: 'اعتماد للموقع الأساسي', i: 'check' }] : NAV[role];
const BOTTOM = { admin: ['dash', 'members', 'requests', 'monthly'], supervisor: ['dash', 'members', 'requests', 'monthly'], member: ['me', 'newloan', 'myrequests', 'statement'] };
const HOME = { admin: 'dash', supervisor: 'dash', member: 'me' };

const root = () => $('#root');
const parseHash = () => { const h = location.hash.replace(/^#\/?/, ''); const [p, q] = h.split('?'); const [page, ...arg] = p.split('/'); return { page: page || HOME[S.user && S.user.role] || 'dash', arg: arg.join('/'), q: Object.fromEntries(new URLSearchParams(q || '')) }; };
const nav = (page, arg = '', q = '') => { location.hash = '#/' + page + (arg ? '/' + arg : '') + (q ? '?' + q : ''); };

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el) { const lk = e.target.closest('a[href]'); if (lk && lk !== el && el.contains(lk)) return; const f = ACT[el.dataset.act]; if (f) { if (!(el.tagName === 'A' && el.getAttribute('href'))) e.preventDefault(); Promise.resolve().then(() => f(el, e)).catch(fail); } return; }
  const hr = e.target.closest('[data-href]'); if (hr && !e.target.closest('a,button,input,select')) location.hash = hr.dataset.href;
});

/* ---- الدخول ---- */
function loginView(msg = '', prefill = '') {
  root().innerHTML = html`<div class="login">
    <section class="login-brand"><div class="logo"><div class="logo-mark img"><img src="icons/icon-192.png?v=2" alt=""></div><div>صندوق الأسرة التعاوني<br><small style="opacity:.7;font-weight:400">محفظة للادخار والإقراض التعاوني</small></div></div>
      <div><h1>إدارة مالية دقيقة بشفافية كاملة</h1><p>قروض بدون فوائد، ادخار منظّم، وسجل مالي لا يُمحى — لكل عضو ومشرف ومجلس الأمناء صلاحياته الخاصة.</p>
      <div class="login-pts"><div>${ico('check')} كل عملية موثّقة بالتاريخ والمنفّذ</div><div>${ico('check')} سقف القرض وجدول الأقساط يُحتسبان تلقائياً</div><div>${ico('check')} كل مشرف يرى مجموعته فقط</div></div></div>
      <small style="opacity:.6">© ${new Date().getFullYear()} صندوق الأسرة التعاوني</small></section>
    <section class="login-form"><form class="login-card" id="loginForm" autocomplete="on"><h2>تسجيل الدخول</h2><p>أدخل رقم العضوية أو رقم الهوية وكلمة المرور.</p>
      ${msg ? html`<div class="err" role="alert">${msg}</div>` : ''}
      <div class="fld"><label for="lu">رقم العضوية / رقم الهوية</label><input id="lu" name="username" autocomplete="username" inputmode="text" required autofocus value="${prefill}"></div>
      <div class="fld"><label for="lp">كلمة المرور</label><input id="lp" name="password" type="password" autocomplete="current-password" required></div>
      <button class="btn primary block" type="submit" id="loginBtn">دخول</button>
      ${msg ? html`<button class="btn ghost block" type="button" data-act="forgotPw" style="margin-top:12px">${ico('key')} استعادة كلمة المرور</button>` : ''}
      <div class="reg-box" id="regBox" hidden><div class="reg-or"><span>ليس لديك حساب؟</span></div>
        <button class="btn block" type="button" data-act="regOpen">${ico('plus')} تسجيل عضو جديد</button>
        <button class="btn ghost block" type="button" data-act="regTrack" style="margin-top:8px">متابعة طلب الانتساب</button></div></form></section></div>`;
  api('GET', '/api/public-config').then(c => { if (c.open && $('#regBox')) $('#regBox').hidden = false; REG.cfg = c; }).catch(() => {});
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('#loginBtn'); b.disabled = true;
    try { const r = await api('POST', '/api/auth/login', { username: $('#lu').value, password: $('#lp').value }); S.user = r.user; await afterLogin(); }
    catch (err) { loginView(err.message, $('#lu').value); } finally { b.disabled = false; }
  });
}
/* ---- تسجيل عضو جديد من شاشة الدخول (طلب انتساب يعتمده مجلس الأمناء) ---- */
const REG = { cfg: null };
ACT.regOpen = async () => {
  S.settings = Object.assign({}, REG.cfg || {}, S.settings);
  const groups = (REG.cfg && REG.cfg.groups) || [];
  const v = await askForm('تسجيل عضو جديد', [
    { n: 'name', label: 'الاسم الثلاثي (أو الرباعي)', req: true, full: true },
    { n: 'group_id', label: 'المجموعة (مشرفك)', type: 'select', req: true, full: true, opts: [['', '— اختر المجموعة —'], ...groups.map(g => [g.id, g.name + ' — المشرف: ' + (g.supervisor_name || '—')])] },
    { n: 'national_id', label: 'رقم الهوية', req: true, hint: '10 أرقام تبدأ بـ 1 أو 2' },
    { n: 'phone', label: 'رقم الجوال', req: true, hint: 'مثال: 05XXXXXXXX' },
    { n: 'birth_date', label: 'تاريخ الميلاد', type: 'dateparts' },
    { n: 'email', label: 'البريد الإلكتروني', type: 'email', req: true },
    { n: 'iban', label: 'رقم الآيبان', req: true, full: true, scan: true, hint: 'SA متبوعة بـ 22 رقماً. أو أضف صورة الآيبان (اختياري) ليُقرأ الرقم منها على جهازك دون رفعها' },
    { ...bankField(), req: true },
    sharesField(1),
    { n: 'note', label: 'ملاحظة لمجلس الأمناء (اختياري)', type: 'textarea', full: true }],
  'إرسال طلب الانتساب', 'يُراجع طلبك من مجلس الأمناء، وعند الاعتماد يُخصَّص لك رقم عضوية وكلمة مرور مؤقتة. لا يُحصَّل أي مبلغ عبر هذه الشاشة؛ تُسدَّد رسوم التأسيس عبر مشرف مجموعتك.',
  v => api('POST', '/api/apply', { name: v.name, group_id: v.group_id, national_id: v.national_id, phone: v.phone, birth_date: v.birth_date, email: v.email, iban: v.iban, bank: v.bank, shares: +v.shares, note: v.note }));
  if (!v) return; const r = v._result;
  await dialog({ title: 'تم استلام طلبك', body: `<div class="callout green">${ico('check').s}<div>رقم طلبك: <b dir="ltr" style="user-select:all">${esc(r.id)}</b> · الفئة: <b>${esc(r.tier)}</b> · رسوم التأسيس: <b>${esc(r.fee)}</b> ريال<br><small>احتفظ برقم الطلب ورقم جوالك لمتابعة الحالة من «متابعة طلب الانتساب». بعد الاعتماد يصلك رقم العضوية وكلمة المرور المؤقتة بالبريد الإلكتروني أو من مجلس الأمناء.</small></div></div><div class="dlg-actions"><button class="btn primary" data-close>تم</button></div>` });
};
ACT.regTrack = async () => {
  const v = await askForm('متابعة طلب الانتساب', [{ n: 'id', label: 'رقم الطلب', req: true }, { n: 'phone', label: 'رقم الجوال المسجّل في الطلب', req: true }], 'عرض الحالة'); if (!v) return;
  try {
    const r = await api('POST', '/api/apply/status', { id: v.id, phone: v.phone });
    const st = r.status === 'approved' ? `<div class="callout green">${ico('check').s}<div><b>تم اعتماد طلبك.</b> رقم عضويتك: <b dir="ltr" style="user-select:all">${esc(r.member_id)}</b><br><small>تصلك كلمة المرور المؤقتة بالبريد الإلكتروني أو من مجلس الأمناء، وتُغيَّر عند أول دخول. تفقّد مجلد الرسائل غير المرغوبة أيضاً.</small></div></div>`
      : r.status === 'rejected' ? `<div class="callout red"><div><b>لم يُقبل الطلب.</b><br>السبب: ${esc(r.decision_note || '—')}</div></div>` : `<div class="callout"><div><b>طلبك قيد المراجعة</b> لدى مجلس الأمناء.</div></div>`;
    await dialog({ title: 'طلب الانتساب رقم ' + r.id, body: `<p>${esc(r.name)}</p>${st}<div class="dlg-actions"><button class="btn primary" data-close>إغلاق</button></div>` });
  } catch (e) { toast(e.message, 'err'); }
};
function changePwView(forced = true) {
  root().innerHTML = html`<div class="login" style="grid-template-columns:1fr"><section class="login-form"><form class="login-card" id="pwForm"><h2>${forced ? 'تغيير كلمة المرور' : 'تغيير كلمة المرور'}</h2><p>${forced ? 'لحماية حسابك يجب اختيار كلمة مرور جديدة قبل المتابعة.' : 'أدخل كلمة المرور الحالية ثم الجديدة.'}</p>
    <div id="pwErr"></div>
    <div class="fld"><label>كلمة المرور الحالية</label><input id="pw0" type="password" autocomplete="current-password" required></div>
    <div class="fld"><label>كلمة المرور الجديدة</label><input id="pw1" type="password" autocomplete="new-password" minlength="8" required><small>8 خانات على الأقل، تحتوي حروفاً وأرقاماً.</small></div>
    <div class="fld"><label>تأكيد كلمة المرور الجديدة</label><input id="pw2" type="password" autocomplete="new-password" required></div>
    <button class="btn primary block" type="submit">حفظ ومتابعة</button>${forced ? '' : html`<button class="btn ghost block" type="button" data-act="cancelpw" style="margin-top:8px">إلغاء</button>`}
    ${forced ? html`<button class="btn ghost block" type="button" data-act="logout" style="margin-top:8px">تسجيل الخروج</button>` : ''}</form></section></div>`;
  $('#pwForm').addEventListener('submit', async e => {
    e.preventDefault(); const show = m => { $('#pwErr').innerHTML = html`<div class="err">${m}</div>`.s; };
    if ($('#pw1').value !== $('#pw2').value) return show('كلمتا المرور غير متطابقتين');
    try { await api('POST', '/api/auth/change-password', { current: $('#pw0').value, password: $('#pw1').value }); S.user.must_change = false; toast('تم تغيير كلمة المرور'); await afterLogin(); } catch (err) { show(err.message); }
  });
}
ACT.cancelpw = () => render();
ACT.logout = async () => { try { await api('POST', '/api/auth/logout'); } catch (e) { /* ignore */ } S.user = null; location.hash = ''; loginView(); };
async function afterLogin() {
  if (S.user.must_change) return changePwView(true);
  const me = await api('GET', '/api/auth/me'); S.user = me.user; S.settings = me.settings; S.test_members = me.test_members || 0; S.test_site = !!me.test_site; window.FUND_NAME = me.settings.fund_name;
  if (!location.hash || location.hash === '#/') location.hash = '#/' + HOME[S.user.role];
  shell(); await refreshBadges(); render();
}

/* ---- الهيكل ---- */
function shell() {
  const role = S.user.role, items = navFor(role), init = (S.user.display_name || '؟').trim().charAt(0);
  const link = it => it.sec ? html`<div class="nav-sec">${it.sec}</div>` : html`<a href="#/${it.k}" data-k="${it.k}" data-act="closemenu">${ico(it.i)}<span>${it.t}</span>${it.b ? html`<span class="cnt hide" data-b="${it.b}"></span>` : ''}</a>`;
  root().innerHTML = html`<div class="shell"><aside class="side" id="side" aria-label="القائمة الرئيسية"><div class="logo"><div class="logo-mark img"><img src="icons/icon-192.png?v=2" alt=""></div><div>${S.settings.fund_name || 'الصندوق'}<small>${ROLE_AR[role]}${role === 'supervisor' ? ' — ' + S.user.group_id : ''}</small></div></div>
    <nav class="nav">${items.map(link)}</nav><div class="side-foot">${S.user.display_name}<br>${ico('lock')} جلسة آمنة<span class="ver-in">${window.VER || ''}</span></div></aside>
    <div class="main"><header class="top"><button class="icon-btn menu-btn" data-act="menu" aria-label="القائمة">${ico('menu')}</button><h1 id="pageTitle"></h1>
      <button class="icon-btn" data-act="theme" aria-label="تبديل الوضع الليلي" id="themeBtn">${ico(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>
      <a class="icon-btn" href="#/notifs" aria-label="الإشعارات">${ico('bell')}<span class="dot hide" id="bellDot"></span></a>
      <div class="userchip" data-act="usermenu" tabindex="0" role="button" aria-label="قائمة المستخدم">${avatarEl(init)}<div><b>${(S.user.display_name || '').split(' ').slice(0, 3).join(' ')}</b><small>${ROLE_AR[role]}</small></div></div></header>
    ${S.test_site ? html`<div class="test-banner">${ico('alert')} موقع الاختبار — ما تفعله هنا لا يغيّر الموقع الأساسي</div>` : ''}
    ${S.test_members && role === 'admin' ? html`<a class="test-banner" href="#/settings">${ico('alert')} يوجد بيانات اختبار تجريبية (${S.test_members} عضو) — ليست بيانات حقيقية. يمكن حذفها من «الإعدادات والنسخ».</a>` : ''}
    <main class="page" id="page" tabindex="-1"></main></div>
    <nav class="bnav" aria-label="تنقل سريع">${BOTTOM[role].map(k => { const it = items.find(x => x.k === k); return html`<a href="#/${k}" data-k="${k}">${ico(it.i)}<span>${it.t.length > 9 ? it.t.split(' ')[0] : it.t}</span></a>`; })}<button data-act="menu">${ico('menu')}<span>المزيد</span></button></nav></div><div class="scrim hide" id="scrim" data-act="closemenu"></div>`;
}
ACT.menu = () => { $('#side').classList.toggle('open'); $('#scrim').classList.toggle('hide', !$('#side').classList.contains('open')); };
ACT.closemenu = () => { $('#side') && $('#side').classList.remove('open'); $('#scrim') && $('#scrim').classList.add('hide'); };
ACT.theme = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('fund-theme', t); } catch (e) { /* ignore */ } $('#themeBtn').innerHTML = ico(t === 'dark' ? 'sun' : 'moon').s; };
/* ---- الصورة الشخصية ---- */
const avatarEl = (init, big = false) => S.user.avatar ? html`<img class="avatar ${big ? 'avatar-lg' : ''}" data-api-src="/api/me/avatar?v=${encodeURIComponent(S.user.avatar)}" alt="">` : html`<span class="avatar ${big ? 'avatar-lg' : ''}">${init || (S.user.display_name || '؟').trim().charAt(0)}</span>`;
const syncAvatar = () => { $$('.userchip .avatar').forEach(el => { el.outerHTML = avatarEl().s; }); };
/* قص الصورة مربعة وتصغيرها إلى 256px ثم إعادة ترميزها (يزيل أي محتوى مخفي ويقلل الحجم) */
function squareJpeg(file) {
  return new Promise((res, rej) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return rej(new Error('اختر صورة بصيغة PNG أو JPG أو WebP'));
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const n = Math.min(im.width, im.height), cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.drawImage(im, (im.width - n) / 2, (im.height - n) / 2, n, n, 0, 0, 256, 256); URL.revokeObjectURL(url); cv.toBlob(b => b ? res(b) : rej(new Error('تعذّرت معالجة الصورة')), 'image/jpeg', 0.88); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('تعذّر قراءة الصورة')); }; im.src = url;
  });
}
const blobB64 = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(blob); });
ACT.usermenu = async () => {
  const r = await dialog({ title: S.user.display_name, body: `<div style="text-align:center;margin-bottom:12px"><div id="umAv">${avatarEl('', true).s}</div><p class="hint" style="margin-top:8px">${esc(ROLE_AR[S.user.role])} · ${esc(S.user.username)}</p></div>
    <input type="file" id="umFile" accept="image/png,image/jpeg,image/webp" hidden><div id="umErr" class="err" role="alert" hidden></div>
    <div style="display:grid;gap:10px"><button class="btn" id="umPic">${ico('plus').s} ${S.user.avatar ? 'تغيير الصورة الشخصية' : 'رفع صورة شخصية'}</button>${S.user.avatar ? `<button class="btn ghost" id="umDel">حذف الصورة الشخصية</button>` : ''}${S.user.role === 'supervisor' ? `<button class="btn" id="umBank">${ico('coins').s} حساباتي البنكية</button>` : ''}<button class="btn" id="umTg">${ico('msg').s} ربط Telegram</button><button class="btn" id="um1">${ico('key').s} تغيير كلمة المرور</button><button class="btn danger" id="um2">${ico('exit').s} تسجيل الخروج</button></div>`,
    onOpen: d => {
      const err = m => { const e = $('#umErr', d); e.textContent = m; e.hidden = !m; };
      $('#um1', d).onclick = () => d._done('pw'); $('#umTg', d).onclick = () => d._done('tg'); const ub = $('#umBank', d); if (ub) ub.onclick = () => d._done('bank'); $('#um2', d).onclick = () => d._done('out');
      $('#umPic', d).onclick = () => $('#umFile', d).click();
      $('#umFile', d).onchange = async e => { const f = e.target.files[0]; if (!f) return; err('');
        try { const blob = await squareJpeg(f), r = await api('POST', '/api/me/avatar', { mime: 'image/jpeg', data: await blobB64(blob) }); S.user.avatar = r.avatar; syncAvatar(); d._done('avatar'); toast('تم تحديث الصورة الشخصية'); } catch (x) { err(x.message); } };
      const del = $('#umDel', d); if (del) del.onclick = async () => { try { await api('POST', '/api/me/avatar/remove'); S.user.avatar = null; syncAvatar(); d._done('avatar'); toast('تم حذف الصورة الشخصية'); } catch (x) { err(x.message); } };
    } });
  if (r === 'tg') ACT.tgLink(); if (r === 'bank') ACT.bankAcc({ dataset: {} }); if (r === 'pw') changePwView(false); if (r === 'out') ACT.logout();
};
async function refreshBadges() {
  try {
    const [n, b] = await Promise.all([api('GET', '/api/notifications'), S.user.role === 'member' ? Promise.resolve({ actions: {} }) : api('GET', '/api/badges')]);
    S.unread = n.unread; S.badges = b.actions || {};
  } catch (e) { return; }
  const dot = $('#bellDot'); if (dot) { dot.textContent = S.unread > 99 ? '99+' : S.unread; dot.classList.toggle('hide', !S.unread); }
  const B = S.badges, map = { req: S.user.role === 'admin' ? (B.requests_recommended || 0) + (B.requests_approved || 0) + (B.requests_new || 0) : (B.requests_new || 0), remittances: B.remittances, withdrawals: B.withdrawals, shares: B.shares, overdue: B.overdue, cyclepay: B.cyclepay, notes_open: B.notes_open, applications: B.applications, supchange: B.supchange };
  $$('[data-b]').forEach(el => { const v = map[el.dataset.b] || 0; el.textContent = v; el.classList.toggle('hide', !v); });
}

/* ---- التوجيه ---- */
let renderSeq = 0;
async function render() {
  if (!S.user) return loginView();
  const { page, arg, q } = parseHash(); const P = PAGES[page];
  const items = navFor(S.user.role).filter(x => x.k);
  if (!P || (P.roles && !P.roles.includes(S.user.role))) { location.hash = '#/' + HOME[S.user.role]; return; }
  $$('.nav a,.bnav a').forEach(a => a.classList.toggle('on', a.dataset.k === page || (page === 'member' && a.dataset.k === 'members')));
  const seq = ++renderSeq, el = $('#page'); $('#pageTitle').textContent = typeof P.title === 'function' ? P.title(arg) : P.title; document.title = $('#pageTitle').textContent + ' — ' + (S.settings.fund_name || '');
  el.innerHTML = '<div class="hint" style="padding:40px;text-align:center">جاري التحميل…</div>';
  try {
    const out = await P.render(arg, q); if (seq !== renderSeq) return;
    const tgb = (page === 'me' || (page === 'dash' && S.user.role === 'supervisor')) ? await tgBanner() : ''; if (seq !== renderSeq) return;
    el.innerHTML = tgb + out.toString(); if (P.after) await P.after(arg, q); window.scrollTo(0, 0);
  } catch (e) {
    if (seq !== renderSeq) return;
    if (e.status === 401) { S.user = null; return loginView('انتهت الجلسة — سجّل الدخول من جديد'); }
    el.innerHTML = html`<div class="card"><div class="callout red">${ico('alert')}<div>${e.message}</div></div></div>`.s;
  }
  refreshBadges();
}
window.addEventListener('hashchange', () => { if (S.user && !S.user.must_change) render(); });
const rerender = () => render();

async function boot() {
  try { const me = await api('GET', '/api/auth/me'); if (!me.user) return loginView(); S.user = me.user; S.settings = me.settings; S.test_members = me.test_members || 0; S.test_site = !!me.test_site; window.FUND_NAME = me.settings.fund_name; await afterLogin(); }
  catch (e) { if (e.must_change) { S.user = { must_change: true }; changePwView(true); } else loginView(); }
}

/* ربط حساب المستخدم بـ Telegram */
ACT.tgLink = async () => {
  const st = await api('GET', '/api/me/telegram');
  if (!st.configured) { await dialog({ title: 'ربط Telegram', body: '<p>قناة Telegram غير مفعّلة بعد. اطلب من مجلس الأمناء تفعيلها.</p>', onOpen: d => { } }); return; }
  const r = await dialog({ title: 'ربط Telegram', body: `<div id="tgBody"><p>${st.linked ? '✅ حسابك مرتبط بـ Telegram وتصلك الإشعارات هناك.' : 'اربط حسابك لتصلك إشعارات الصندوق على Telegram.'}</p><div id="tgCode"></div><div class="callout" style="margin-top:12px"><div><b>الخيار الثاني: الربط برقم الجوال.</b> افتح البوت${st.bot ? ' @' + st.bot : ''} واضغط /start ثم زر «مشاركة رقم جوالي». يُربط حسابك إذا كان رقمك مسجّلاً في المنصة (للمشرف: يسجّل المدير رقمه من «تعديل المشرف»).${st.bot ? '<br><a class="btn sm" target="_blank" rel="noopener" href="https://t.me/' + esc(st.bot) + '">فتح البوت</a>' : ''}</div></div><div id="tgErr2" class="err" role="alert" hidden></div>
    <div style="display:grid;gap:10px;margin-top:12px"><button type="button" class="btn primary" id="tgNew">${st.linked ? 'ربط حساب Telegram آخر' : 'إنشاء رمز الربط'}</button>${st.linked ? '<button type="button" class="btn danger" id="tgOff">إلغاء الربط</button>' : ''}</div></div>`,
    onOpen: d => {
      const err = m => { const e = $('#tgErr2', d); e.textContent = m; e.hidden = !m; };
      $('#tgNew', d).onclick = async () => { err(''); try { const k = await api('POST', '/api/me/telegram-code'); $('#tgCode', d).innerHTML = `<div class="callout"><div>افتح البوت وأرسل له الرسالة التالية خلال 3 أيام:<br><b dir="ltr" style="font-size:18px;user-select:all">/start ${esc(k.code)}</b>${k.link ? `<br><a class="btn sm" target="_blank" rel="noopener" href="${esc(k.link)}">فتح البوت @${esc(k.bot)}</a>` : ''}</div></div>`; } catch (x) { err(x.message); toast(x.message, 'err'); } };
      const off = $('#tgOff', d); if (off) off.onclick = async () => { try { await api('POST', '/api/me/telegram-unlink'); d._done('off'); toast('أُلغي الربط'); } catch (x) { err(x.message); } };
    } });
};

/* شريط دعوة ربط Telegram للعضو والمشرف (رابط شخصي بنقرة واحدة) */
async function tgBanner() {
  try {
    if (sessionStorage.getItem('tg-hide')) return '';
    const st = await api('GET', '/api/me/telegram'); if (!st.configured || st.linked || !st.bot) return '';
    const k = await api('POST', '/api/me/telegram-code');
    return `<div class="callout" id="tgBanner">${ico('msg').s}<div style="flex:1"><b>اربط حسابك بـ Telegram</b> لتصلك إشعارات الصندوق على جوالك. اضغط «ربط الآن» ثم زر <b>Start</b> في البوت — ويُربط حسابك تلقائياً.</div><a class="btn sm primary" target="_blank" rel="noopener" href="${esc(k.link)}">ربط الآن</a><button type="button" class="btn sm ghost" data-act="tgHide">إخفاء</button></div>`;
  } catch (e) { return ''; }
}
ACT.tgHide = () => { sessionStorage.setItem('tg-hide', '1'); const b = $('#tgBanner'); if (b) b.remove(); };

/* استعادة كلمة المرور: يصل الطلب لمشرف المجموعة ولمجلس الأمناء */
ACT.forgotPw = async () => {
  const v = await askForm('استعادة كلمة المرور', [{ n: 'id', label: 'رقم العضوية أو رقم الهوية', value: ($('#lu') && $('#lu').value) || '', req: true, full: true }], 'إرسال الطلب', 'سيصل طلبك إلى مشرف مجموعتك وإلى مجلس الأمناء، وتُسلَّم لك كلمة مرور مؤقتة جديدة تُغيَّرها عند أول دخول.');
  if (!v) return; try { const r = await api('POST', '/api/auth/forgot', v); toast(r.message); } catch (e) { toast(e.message, 'err'); }
};

/* رقم الإصدار: بجانب «جلسة آمنة» أسفل القائمة، وأسفل يمين شاشة الدخول */
fetch('/api/version').then(r => r.json()).then(v => {
  if (!v.n) return; window.VER = 'الإصدار 1.' + v.n;
  const e = document.createElement('div'); e.id = 'ver'; e.textContent = window.VER; document.body.appendChild(e); // لشاشة الدخول
  document.querySelectorAll('.ver-in').forEach(x => x.textContent = window.VER);
}).catch(() => {});
