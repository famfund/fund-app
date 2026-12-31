'use strict';
/* قراءة رقم الآيبان من صورة داخل جهاز المستخدم. الصورة لا تُرفع ولا تُحفظ. مكتبة القراءة (public/ocr) تُحمَّل عند أول استعمال فقط */
const IbanOcr = (() => {
  const LOOK = { O: '0', Q: '0', D: '0', U: '0', I: '1', L: '1', Z: '2', A: '4', S: '5', G: '6', T: '7', B: '8' }; // حروف تلتبس بالأرقام
  const valid = v => { if (!/^SA\d{22}$/.test(v)) return false; let r = 0; for (const c of v.slice(4) + '2810' + v.slice(2, 4)) r = (r * 10 + +c) % 97; return r === 1; };
  /* يعيد كل آيبان سعودي اجتاز رقم التحقق، فلا يُقبل رقم قُرئ خطأً */
  function find(text) {
    const s = String(text).toUpperCase().replace(/[^A-Z0-9]/g, ''), out = new Set();
    const digits = t => [...t].map(c => /\d/.test(c) ? c : LOOK[c] || 'x').join('');
    for (let i = 0; i + 24 <= s.length; i++) if (/^[S5$][A4]/.test(s.slice(i, i + 2))) { const raw = s.slice(i + 2, i + 24); if (raw.replace(/\D/g, '').length < 16) continue; const v = 'SA' + digits(raw); if (valid(v)) out.add(v); }
    if (!out.size) for (const m of String(text).matchAll(/(?:\d[ \t]*){22}/g)) { const v = 'SA' + m[0].replace(/\D/g, ''); if (valid(v) && bankOfIban(v)) out.add(v); }
    return [...out];
  }

  const base = new URL('ocr/', document.querySelector('script[src*="iban-ocr.js"]').src).href;
  let lib = null, worker = null, idle = 0;
  const load = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = base + 'tesseract.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('load')); }; document.head.append(s); }));
  async function start() {
    if (worker) return worker;
    await load(); const r = await fetch(base + 'eng.json'); if (!r.ok) throw new Error('load');
    const data = Uint8Array.from(atob((await r.json()).data), c => c.charCodeAt(0));
    return worker = await Tesseract.createWorker([{ code: 'eng', data }], 1, { workerPath: base + 'worker.min.js', corePath: base + 'core.js', workerBlobURL: false, cacheMethod: 'none', errorHandler: () => {} });
  }
  const stop = () => { if (worker) worker.terminate(); worker = null; };

  /* تدرج رمادي بخلفية فاتحة ومقاس مناسب. bw: أبيض وأسود بحسب محيط كل نقطة، للصور ذات الإضاءة المتفاوتة */
  function prepare(img, bw) {
    const w0 = img.width, h0 = img.height, k = Math.min(Math.max(1, 1600 / w0), 3, 2400 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), p = im.data, g = new Float32Array(w * h); let sum = 0;
    for (let i = 0; i < g.length; i++) sum += g[i] = 0.3 * p[i * 4] + 0.59 * p[i * 4 + 1] + 0.11 * p[i * 4 + 2];
    if (sum / g.length < 115) for (let i = 0; i < g.length; i++) g[i] = 255 - g[i];
    if (bw) {
      const I = new Float64Array((w + 1) * (h + 1)), R = Math.max(12, Math.round(w / 60)), o = new Float32Array(g.length);
      for (let y = 0; y < h; y++) { let row = 0; for (let q = 0; q < w; q++) { row += g[y * w + q]; I[(y + 1) * (w + 1) + q + 1] = I[y * (w + 1) + q + 1] + row; } }
      for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const a = Math.max(0, q - R), b = Math.min(w, q + R + 1), t = Math.max(0, y - R), e = Math.min(h, y + R + 1), m = (I[e * (w + 1) + b] - I[t * (w + 1) + b] - I[e * (w + 1) + a] + I[t * (w + 1) + a]) / ((b - a) * (e - t)); o[y * w + q] = g[y * w + q] < m - 12 ? 0 : 255; }
      g.set(o);
    }
    for (let i = 0; i < g.length; i++) p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = g[i];
    x.putImageData(im, 0, 0); return c;
  }

  /* صورة التُقطت على جنبها */
  const turn = (c, dir) => { const o = document.createElement('canvas'); o.width = c.height; o.height = c.width; const x = o.getContext('2d'); x.translate(o.width / 2, o.height / 2); x.rotate(dir * Math.PI / 2); x.drawImage(c, -c.width / 2, -c.height / 2); return o; };

  async function read(file) {
    let img; try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (_) { throw new Error('تعذّر فتح الصورة. استخدم صورة JPG أو PNG'); }
    clearTimeout(idle); let timer;
    try {
      const work = (async () => {
        const w = await start(), gray = prepare(img, false); let bw = null;
        for (const [k, psm, dir] of [[0, '11'], [0, '6'], [1, '6'], [1, '11'], [1, '6', 1], [1, '6', -1], [0, '11', 1], [0, '11', -1]]) {
          if (k && !bw) bw = prepare(img, true);
          await w.setParameters({ tessedit_pageseg_mode: psm });
          const got = find((await w.recognize(dir ? turn(k ? bw : gray, dir) : k ? bw : gray)).data.text); if (got.length) return got;
        }
        return [];
      })();
      return await Promise.race([work, new Promise((_, no) => { timer = setTimeout(() => no(new Error('slow')), 90e3); })]);
    } catch (e) { stop(); throw new Error(e && e.message === 'slow' ? 'استغرقت القراءة وقتاً طويلاً. اكتب الآيبان يدوياً' : 'تعذّر تشغيل قارئ الصور على هذا الجهاز. اكتب الآيبان يدوياً'); }
    finally { clearTimeout(timer); idle = setTimeout(stop, 120e3); }
  }

  /* زر بجانب خانة الآيبان */
  const html = id => `<button type="button" class="btn" id="${id}_scan">${ico('plus').s} صورة الآيبان</button><input type="file" id="${id}_img" accept="image/*" hidden>`;
  function attach(d, id) {
    const inp = $('#' + id, d), btn = $('#' + id + '_scan', d), pick = $('#' + id + '_img', d), out = $('#' + id + '_msg', d), say = (m, c = '') => { out.textContent = m; out.style.color = c; };
    btn.addEventListener('click', () => pick.click());
    pick.addEventListener('change', async e => {
      e.stopPropagation(); const f = pick.files[0]; pick.value = ''; if (!f) return;
      if (f.size > 20e6) return say('الصورة أكبر من 20 ميجابايت', 'var(--no)');
      btn.disabled = true; say('جارٍ قراءة الصورة… قد تستغرق أول مرة أكثر من المعتاد');
      try {
        const got = await read(f);
        if (got.length === 1) { inp.value = got[0].replace(/(.{4})(?=.)/g, '$1 '); inp.dispatchEvent(new Event('input', { bubbles: true })); say('قُرئ الآيبان من الصورة. تأكد من مطابقته قبل الإرسال', 'var(--em)'); }
        else say(got.length ? 'في الصورة أكثر من آيبان. قصّ الصورة على الآيبان المطلوب ثم أعد المحاولة' : 'لم أجد آيباناً واضحاً. قرّب الصورة على الرقم أو اكتبه يدوياً', 'var(--no)');
      } catch (x) { say(x.message, 'var(--no)'); } finally { btn.disabled = false; }
    });
  }
  return { find, read, html, attach };
})();
