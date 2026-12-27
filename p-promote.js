/* صفحة اعتماد التغييرات — تظهر في موقع الاختبار فقط */
PAGES.promote = {
  title: 'اعتماد للموقع الأساسي', roles: ['admin'],
  async render() {
    const d = await api('GET', '/api/promote/status');
    const K = { add: ['b-ok', 'ملف جديد'], change: ['b-wait', 'معدَّل'], remove: ['b-no', 'محذوف'] };
    return html`<div class="callout">${ico('shield')}<div>يُنقل <b>الكود فقط</b> (المزايا والتعديلات). بيانات التجربة هنا لا تنتقل، وبيانات الموقع الأساسي لا تتغير. قبل النقل تُشغَّل الاختبارات الآلية وتُحفظ نسخة احتياطية.</div></div>
    ${d.conflicts.length ? html`<div class="callout red">${ico('alert')}<div>الموقع الأساسي تغيّر بعد إنشاء نسخة الاختبار، فالاعتماد موقوف: ${d.conflicts.join('، ')}</div></div>` : ''}
    <div class="card"><div class="card-h"><h3>التغييرات المنتظرة (${d.changes.length})</h3></div>
    ${table('promo', { rows: d.changes, pageSize: 50, empty: 'موقع الاختبار مطابق للأساسي', cols: [{ k: 'file', t: 'الملف', r: r => html`<span dir="ltr">${r.file}</span>` }, { k: 'kind', t: 'النوع', r: r => html`<span class="badge ${K[r.kind][0]}">${K[r.kind][1]}</span>` }] })}
    <div class="dlg-actions">${d.last_release ? html`<button class="btn ghost" data-act="rollbackRelease">التراجع عن آخر اعتماد</button>` : ''}<button class="btn" data-act="promoteNow" ${d.changes.length && !d.conflicts.length ? '' : 'disabled'}>${ico('check')} اعتماد للموقع الأساسي</button></div></div>`;
  }
};
const promoteAsk = async (title, text, url, done) => {
  await dialog({ title, body: `<p>${esc(text)}</p><label class="fld"><span>كلمة مرورك</span><input type="password" id="prPw" autocomplete="current-password"></label><div class="err" id="dlgErr"></div><div class="dlg-actions"><button type="button" class="btn ghost" data-close>إلغاء</button><button type="button" class="btn" id="prGo">تأكيد</button></div>`, onOpen: d => {
    const go = $('#prGo', d); go.addEventListener('click', async () => {
      go.disabled = true; go.textContent = 'جارٍ التنفيذ… قد يستغرق دقائق'; $('#dlgErr', d).textContent = '';
      try { const r = await api('POST', url, { password: $('#prPw', d).value }); d._done(true); toast(done + (r.restarted ? '' : ' — أعد تشغيل الموقع الأساسي')); render(); }
      catch (e) { $('#dlgErr', d).textContent = e.message; go.disabled = false; go.textContent = 'تأكيد'; }
    });
  } });
};
ACT.promoteNow = () => promoteAsk('اعتماد للموقع الأساسي', 'سيُنقل كود موقع الاختبار إلى الموقع الأساسي ويُعاد تشغيله لثوانٍ.', '/api/promote', 'تم الاعتماد');
ACT.rollbackRelease = () => promoteAsk('التراجع عن آخر اعتماد', 'سيعود كود الموقع الأساسي إلى ما قبل آخر اعتماد. بياناته لا تتغير.', '/api/promote/rollback', 'تم التراجع');
