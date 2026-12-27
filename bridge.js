/* يوصل الواجهة الثابتة بخادم Supabase: العنوان، ورمز الجلسة، والملفات المحمية */
(function () {
  if (window.top !== window.self) { document.documentElement.innerHTML = ''; return; } // منع عرض الموقع داخل إطار في موقع آخر
  var KEY = 'fund-session', real = window.fetch.bind(window);
  var get = function () { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  var set = function (v) { try { v && v !== 'none' ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) { /* ignore */ } };
  window.fetch = async function (path, opt) {
    if (typeof path !== 'string' || path.indexOf('/api/') !== 0) return real(path, opt);
    opt = Object.assign({}, opt, { credentials: 'omit' });
    opt.headers = Object.assign({}, opt.headers); var t = get(); if (t) opt.headers['X-Fund-Session'] = t;
    var r; try { r = await real(window.FUND_API + path + (window.FUND_REGION ? (path.indexOf('?') < 0 ? '?' : '&') + 'forceFunctionRegion=' + window.FUND_REGION : ''), opt); } catch (e) { throw new Error('تعذّر الاتصال بالخادم — تحقق من الإنترنت وأعد المحاولة'); }
    var s = r.headers.get('x-fund-session'); if (s) set(s); return r;
  };
  /* الصور المحمية تحتاج رمز الجلسة، فتُحمَّل ثم تُعرض */
  var load = async function (img) {
    var u = img.getAttribute('data-api-src'); img.removeAttribute('data-api-src');
    try { var r = await window.fetch(u); if (!r.ok) return; var b = URL.createObjectURL(await r.blob()); img.onload = function () { URL.revokeObjectURL(b); }; img.src = b; } catch (e) { /* ignore */ }
  };
  new MutationObserver(function () { document.querySelectorAll('img[data-api-src]').forEach(load); }).observe(document.documentElement, { childList: true, subtree: true });
  /* روابط التنزيل (النسخ والتصدير) */
  document.addEventListener('click', async function (e) {
    var a = e.target.closest && e.target.closest('a[href^="/api/"]'); if (!a) return;
    if (!a.hasAttribute('download') && /^\/api\/(attachments|bank-accounts)\//.test(a.getAttribute('href')) && !(e.ctrlKey || e.metaKey || e.shiftKey)) return; // تعرضها نافذة المرفقات
    e.preventDefault(); e.stopPropagation();
    try {
      var r = await window.fetch(a.getAttribute('href')); if (!r.ok) throw new Error((await r.json()).error || 'تعذّر التنزيل');
      var cd = r.headers.get('content-disposition') || '', m = cd.match(/filename\*=UTF-8''([^;]+)/) || cd.match(/filename="([^"]+)"/), l = document.createElement('a');
      l.href = URL.createObjectURL(await r.blob()); l.download = m ? decodeURIComponent(m[1]) : (a.getAttribute('download') || 'file'); l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); }, 30000);
    } catch (x) { window.toast ? window.toast(x.message, 'err') : alert(x.message); }
  }, true);
})();
