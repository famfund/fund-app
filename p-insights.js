/* رؤى مجلس الأمناء في لوحة التحكم: محاكي السيولة، أين المال، رحلة النقد، خريطة الأعضاء */
let INS = null, SIM_LEND = 0;

/* الرصيد المتوقع لكل شهر لو أُقرض مبلغ ثابت شهرياً يعود على أقساط متساوية ابتداءً من الشهر التالي */
function simulate(f, lend) {
  let cash = f.cash;
  return f.months.map((m, i) => {
    cash += f.subs + m.inst + lend / f.repay_months * Math.min(i, f.repay_months) - m.payout - lend;
    return { ym: m.ym, payout: m.payout, members: m.members, cash: Math.round(cash) };
  });
}
/* أكبر إقراض شهري لا يهبط بالرصيد تحت الصفر في أي شهر (لأقرب مئة) */
function safeLend(f) {
  const ok = v => simulate(f, v).every(r => r.cash >= 0);
  if (!ok(0)) return 0;
  let lo = 0, hi = 1000;
  while (ok(hi) && hi < 1e9) { lo = hi; hi *= 2; }
  while (hi - lo > 50) { const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
  return Math.floor(lo / 100) * 100;
}

function insightsHtml(x, groups) {
  INS = x; const f = x.forecast, safe = safeLend(f);
  SIM_LEND = f.pace;
  const max = Math.ceil(Math.max(f.pace * 2, safe * 1.5, f.subs * 2, 10000) / 5000) * 5000;
  return html`<h2 class="ins-title">رؤى مجلس الأمناء <span>تُحسب من بيانات الصندوق لحظة فتح الصفحة</span></h2>
  <div class="card ins ins-sim"><div class="card-h"><h3>محاكي السيولة: ماذا لو؟</h3><span class="hint">الـ36 شهراً القادمة</span></div>
    <p class="ins-head" id="simHead" aria-live="polite"></p>
    <div class="sim-ctl"><label for="simLend">الإقراض الشهري الجديد</label><input type="range" id="simLend" min="0" max="${max}" step="100" value="${f.pace}"><output id="simOut" for="simLend"></output>
      <button type="button" class="btn" data-act="simSet" data-v="0">بلا قروض جديدة</button><button type="button" class="btn" data-act="simSet" data-v="${f.pace}">وتيرتنا الحالية</button><button type="button" class="btn" data-act="simSet" data-v="${safe}">أقصى حد آمن</button></div>
    <div class="sim-kpis"><div><span>أقصى إقراض شهري آمن</span><b>${money(safe)}</b><small>لا يهبط معه الرصيد تحت الصفر</small></div><div><span>أدنى رصيد متوقع</span><b id="simMin" dir="ltr"></b><small id="simMinAt"></small></div>
      <div><span>مستحقات دورات تحل خلال الفترة</span><b>${money(f.months.reduce((a, m) => a + m.payout, 0))}</b><small>لعدد ${f.members} عضواً</small></div></div>
    <div id="simChart"></div>
    <div class="ins-key"><span><i style="background:var(--c-blue)"></i>الرصيد النقدي المتوقع</span><span><i style="background:var(--c-gold)"></i>تسليم مستحقات الدورات</span><span><i style="background:var(--c-red)"></i>عجز (تحت الصفر)</span></div>
    <p class="hint">تقدير لا وعد: يفترض سداد الجميع في موعدهم (${money(f.subs)} اشتراك شهري مع الأقساط المجدولة)، ولا انسحابات، ولا يشمل عوائد الاستثمار. القرض الجديد يعود على ${f.repay_months} شهراً. «وتيرتنا الحالية» متوسط آخر ${f.pace_months} أشهر.${x.cash_known ? '' : ' الرصيد الافتتاحي للنقد غير مُدخل.'}</p>
    <details><summary>عرض كجدول</summary><div class="twrap" style="max-height:320px"><table><thead><tr><th>الشهر</th><th class="num">تسليم الدورات</th><th class="num">الرصيد المتوقع</th></tr></thead><tbody id="simRows"></tbody></table></div></details></div>
  <div class="grid g2">${wafflePanel(x.assets)}${flowPanel(x)}</div>
  ${memberMap(x.members, groups)}`;
}

function drawSim(lend = SIM_LEND) {
  const host = $('#simChart'); if (!host || !INS) return;
  SIM_LEND = lend;
  const f = INS.forecast, rows = simulate(f, lend), low = rows.reduce((a, r) => r.cash < a.cash ? r : a), neg = rows.find(r => r.cash < 0);
  const head = $('#simHead');
  head.textContent = neg ? `بإقراض ${money(lend)} ريال شهرياً ينفد النقد في ${ymLabel(neg.ym)}، ويبلغ العجز ${money(-low.cash)} ريال.`
    : `بإقراض ${money(lend)} ريال شهرياً يبقى النقد موجباً طوال 36 شهراً، وأضيق شهر ${ymLabel(low.ym)}.`;
  head.classList.toggle('bad', !!neg);
  $('#simOut').textContent = money(lend); $('#simLend').value = lend;
  $('#simMin').textContent = money(low.cash); $('#simMin').className = low.cash < 0 ? 'neg' : ''; $('#simMinAt').textContent = ymLabel(low.ym);
  $('#simRows').innerHTML = rows.map(r => `<tr><td>${ymLabel(r.ym)}</td><td class="num">${r.payout ? money(r.payout) : '—'}</td><td class="num ${r.cash < 0 ? 'neg' : ''}" dir="ltr">${money(r.cash)}</td></tr>`).join('');

  const W = Math.max(300, host.clientWidth), H = 260, pl = 44, pr = 8, pt = 18, pb = 24, iw = W - pl - pr, ih = H - pt - pb;
  /* تدريج يلائم البيانات: أربع خطوات تقريباً بأرقام مستديرة */
  const hi = Math.max(...rows.map(r => Math.max(r.cash, r.payout)), 1), lowest = Math.min(low.cash, 0), rough = (hi - lowest) / 4, mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const gap = [1, 2, 2.5, 5, 10].find(n => n * mag >= rough) * mag, top = Math.ceil(hi / gap) * gap, bottom = Math.floor(lowest / gap) * gap;
  const y = v => pt + ih - (v - bottom) / (top - bottom) * ih, step = iw / rows.length, x = i => pl + step * i + step / 2;
  const signed = v => (v < 0 ? '-' : '') + short(v);
  let g = `<defs><clipPath id="simUp"><rect x="0" y="0" width="${W}" height="${y(0)}"/></clipPath><clipPath id="simDown"><rect x="0" y="${y(0)}" width="${W}" height="${Math.max(0, H - y(0))}"/></clipPath></defs>`;
  Array.from({ length: Math.round((top - bottom) / gap) + 1 }, (_, i) => bottom + i * gap).forEach(v => { g += `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${signed(v)}</text>`; });
  if (bottom < 0) g += `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" stroke="var(--mut)" stroke-width="1.2"/>`;
  const every = W < 560 ? 12 : 6;
  rows.forEach((r, i) => { if (i % every === 0) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${r.ym.slice(5)}/${r.ym.slice(0, 4)}</text>`; });
  const bw = Math.max(3, Math.min(14, step - 2));
  rows.forEach((r, i) => { if (r.payout) g += `<rect x="${x(i) - bw / 2}" y="${y(r.payout)}" width="${bw}" height="${Math.max(2, y(0) - y(r.payout))}" rx="3" fill="var(--c-gold)"/>`; });
  const line = rows.map((r, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(r.cash).toFixed(1)).join(''), area = `${line}L${x(rows.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`;
  for (const [clip, color] of [['simUp', 'var(--c-blue)'], ['simDown', 'var(--c-red)']]) g += `<g clip-path="url(#${clip})"><path d="${area}" fill="${color}" opacity=".13"/><path d="${line}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/></g>`;
  const li = rows.indexOf(low), anchor = li < 4 ? 'start' : li > rows.length - 5 ? 'end' : 'middle';
  g += `<circle cx="${x(li)}" cy="${y(low.cash)}" r="5" fill="${low.cash < 0 ? 'var(--c-red)' : 'var(--c-blue)'}" stroke="var(--surface)" stroke-width="2"/><text class="lbl" x="${x(li)}" y="${low.cash < 0 ? y(low.cash) + 18 : y(low.cash) - 10}" text-anchor="${anchor}">${signed(low.cash)}</text>`;
  rows.forEach((r, i) => { g += `<rect class="hit" x="${pl + step * i}" y="${pt}" width="${step}" height="${ih}" data-tip="${esc(ymLabel(r.ym) + ' — الرصيد ' + money(r.cash) + (r.payout ? ' · تسليم ' + money(r.payout) + ' لعدد ' + r.members : ''))}"/>`; });
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(head.textContent)}">${g}</svg>`;
}
document.addEventListener('input', e => { if (e.target.id === 'simLend') drawSim(+e.target.value); });
ACT.simSet = el => drawSim(+el.dataset.v);
addEventListener('resize', () => drawSim());

/* أين المال الآن: 100 مربع، كل مربع ريال من كل مئة */
function wafflePanel(a) {
  const parts = [['نقد متاح', Math.max(0, a.cash), 'var(--c-green)'], ['استثمارات قائمة', a.invest, 'var(--c-gold)'], ['قروض لدى الأعضاء (منتظمة)', a.loans_ok, 'var(--c-blue)'], ['أقساط متأخرة', a.loans_late, 'var(--c-red)']];
  const total = parts.reduce((s, p) => s + p[1], 0);
  if (!total) return html`<div class="card ins"><h3>لو كان الصندوق 100 ريال</h3><div class="chart-empty">لا توجد أموال مسجّلة بعد</div></div>`;
  /* أكبر البواقي: مجموع المربعات 100 دائماً */
  const n = parts.map(p => Math.floor(p[1] / total * 100));
  parts.map((p, i) => [p[1] / total * 100 - n[i], i]).sort((x, y) => y[0] - x[0]).slice(0, 100 - n.reduce((s, v) => s + v, 0)).forEach(([, i]) => n[i]++);
  const cells = parts.flatMap((p, i) => Array(n[i]).fill(`<i style="background:${p[2]}" data-tip="${esc(p[0] + ': ' + money(p[1]) + ' ريال')}"></i>`)).join('');
  const working = n[1] + n[2] + n[3];
  return html`<div class="card ins"><h3>لو كان الصندوق 100 ريال</h3>
    <p class="ins-head">${working} منها خارج الخزنة (قروض واستثمار)، و${n[0]} نقد جاهز.</p>
    <div class="waffle-wrap"><div class="waffle" role="img" aria-label="توزيع أموال الصندوق">${raw(cells)}</div>
      <div class="waffle-legend">${parts.map((p, i) => p[1] ? html`<div><i style="background:${p[2]}"></i><span>${p[0]}</span><b>${n[i] || '<1'}</b><small>${money(p[1])} ريال</small></div>` : '')}</div></div>
    <p class="hint" style="margin-top:12px">مجموع ما للصندوق ${money(total)} ريال، وللأعضاء فيه مدخرات ورسوم بقيمة ${money(a.members_money)} ريال.${a.cash < 0 ? ' النقد حسب السجل سالب، راجع الرصيد الافتتاحي.' : ''}</p></div>`;
}

/* رحلة النقد: من الرصيد الافتتاحي إلى رصيد اليوم (شلال أفقي يُقرأ من اليمين) */
function flowPanel(x) {
  let run = x.opening; const steps = x.flow.map(s => { const from = run; run += s.v; return { ...s, from, to: run }; });
  const rows = [...(x.opening ? [{ label: 'رصيد افتتاحي', from: 0, to: x.opening, total: true }] : []), ...steps, { label: 'النقد اليوم', from: 0, to: run, total: true }];
  if (!x.flow.length) return html`<div class="card ins"><h3>رحلة النقد</h3><div class="chart-empty">لا توجد حركة نقدية بعد</div></div>`;
  const lo = Math.min(0, ...rows.map(r => Math.min(r.from, r.to))), hi = Math.max(0, ...rows.map(r => Math.max(r.from, r.to))), span = hi - lo || 1;
  const bar = r => { const a = Math.min(r.from, r.to), w = Math.abs(r.to - r.from); return `right:${(a - lo) / span * 100}%;width:${w / span * 100}%;background:${r.total ? 'var(--mut)' : r.v > 0 ? 'var(--c-blue)' : 'var(--c-red)'}`; };
  const cin = x.flow.filter(s => s.v > 0).reduce((a, s) => a + s.v, 0), cout = x.flow.filter(s => s.v < 0).reduce((a, s) => a - s.v, 0);
  return html`<div class="card ins"><h3>رحلة النقد</h3>
    <p class="ins-head">دخل الخزنة ${money(cin)} ريال وخرج منها ${money(cout)}.</p>
    <div class="wf">${rows.map(r => { const v = r.total ? r.to : r.v, text = (r.total ? (v < 0 ? '-' : '') : v > 0 ? '+' : '-') + money(Math.abs(v));
      return html`<div class="wf-r ${r.total ? 'total' : ''}"><span>${r.label}</span><div class="wf-t"><i style="${raw(bar(r))}" data-tip="${r.label + ': ' + text}"></i></div><b>${text}</b></div>`; })}</div>
    <div class="ins-key"><span><i style="background:var(--c-blue)"></i>داخل</span><span><i style="background:var(--c-red)"></i>خارج</span><span><i style="background:var(--mut)"></i>رصيد</span></div></div>`;
}

/* كل عضو مربع: من بلا قرض، ومن يسدد بانتظام، ومن تأخر */
function memberMap(list, groups) {
  if (!list.length) return '';
  const state = m => m.late > 0 ? 'late' : m.loan > 0 ? 'loan' : 'free', count = k => list.filter(m => state(m) === k).length;
  const cell = m => { const k = state(m), tip = m.name + ' (' + m.id + ') — ' + (k === 'late' ? 'متأخرات ' + money(m.late) + ' من قرض متبقٍ ' + money(m.loan) : k === 'loan' ? 'قرض متبقٍ ' + money(m.loan) : 'بلا قرض') + ' · الأسهم ' + m.shares;
    return html`<a class="mm mm-${k}" href="#/member/${m.id}" data-tip="${tip}" aria-label="${tip}">${k === 'late' ? '!' : ''}</a>`; };
  const late = count('late');
  return html`<div class="card ins"><div class="card-h"><h3>كل عضو مربع</h3><span class="hint">مرّر على المربع، واضغطه لفتح ملف العضو</span></div>
    <p class="ins-head">${count('loan') + late} من ${list.length} عضواً عليهم قرض قائم، ${late ? 'ومنهم ' + late + ' متأخرون.' : 'ولا متأخرين بينهم.'}</p>
    <div class="mmap">${groups.map(g => { const mine = list.filter(m => m.group_id === g.id); return mine.length ? html`<div class="mm-row"><span>${g.name}</span><div class="mm-cells">${mine.map(cell)}</div></div>` : ''; })}</div>
    <div class="ins-key"><span><i style="background:var(--muted-bg);border:1px solid var(--line)"></i>بلا قرض (${count('free')})</span><span><i style="background:var(--c-blue)"></i>قرض منتظم السداد (${count('loan')})</span><span><i style="background:var(--c-red)"></i>متأخر ! (${late})</span></div></div>`;
}
