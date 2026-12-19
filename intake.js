/* صفحة بيانات المؤثر. قرار 122: الكود في ملف لحاله، وسياسة المحتوى (CSP) تمنع أي كود أو اتصال من برّا */
if (window.top !== window.self) { document.documentElement.innerHTML = ''; throw new Error('framed'); }
(async function(){
  const C = window.APP_CONFIG, sb = supabase.createClient(C.supabaseUrl, C.supabaseKey);
  const $ = id => document.getElementById(id), token = new URLSearchParams(location.search).get('t') || '';
  const say = t => { $('msg').textContent = t; };
  const b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); };
  const { data, error } = await sb.rpc('intake_get', { p_token: token });
  const slow = e => !!e && (e.code === 'PT429' || /محاولات كثيرة/.test(e.message || ''));   /* حد الطلبات (095) */
  if (slow(error)) return say('محاولات كثيرة ورا بعض. انتظر 5 دقايق وافتح الرابط مرة ثانية.');
  if (error || !data) return say('الرابط غير صحيح أو انتهى. تواصل مع الموظف اللي أرسله لك.');
  say(`هلا ${data.name}، نورتنا. عبّ بياناتك تحت عشان نشحن لك${data.campaign ? ' منتج حملة «' + data.campaign + '»' : ''}.`);
  /* قرار 63: الرابط يطلب البيانات البنكية مع العنوان. لو العنوان انرسل قبل والبنك ناقص، يطلب البنك بس */
  const withBank = !!(data.need_bank && data.bank_pub), bankOnly = data.done && withBank;
  if (data.done && !withBank) { say(`شكراً ${data.name}، بياناتك وصلتنا${data.has_bank ? ' (الحساب البنكي مسجّل ••••' + (data.bank_last4 || '') + ')' : ''}. لو تحتاج تعديل، كلّم الموظف اللي أرسل لك الرابط.`); return; }
  if (bankOnly) say(`هلا ${data.name}، باقي بس الحساب البنكي للتحويل.`);
  $('form').hidden = false; $('shipWrap').hidden = bankOnly; $('bankWrap').hidden = !withBank;
  const BANKS = { '10': 'البنك الأهلي السعودي', '40': 'البنك الأهلي السعودي (سامبا سابقاً)', '80': 'مصرف الراجحي', '20': 'بنك الرياض', '05': 'مصرف الإنماء', '15': 'بنك البلاد', '30': 'البنك العربي الوطني', '45': 'البنك السعودي الأول (ساب)', '50': 'البنك السعودي الأول (الأول سابقاً)', '55': 'البنك السعودي الفرنسي', '60': 'بنك الجزيرة', '65': 'البنك السعودي للاستثمار' };
  const norm = v => String(v || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[\s\u200e\u200f\u202a-\u202e\-]/g, '').toUpperCase();
  const check = v => { const x = norm(v);
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(x)) return { ok: false, msg: 'الآيبان يبدأ بحرفين (SA) ثم أرقام' };
    if (x.startsWith('SA') && !/^SA\d{22}$/.test(x)) return { ok: false, msg: 'الآيبان السعودي 24 خانة (SA و22 رقم)' };
    let m = 0; for (const ch of x.slice(4) + x.slice(0, 4)) { const n = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55); for (const g of n) m = (m * 10 + +g) % 97; }
    if (m !== 1) return { ok: false, msg: 'فيه رقم غلط في الآيبان — راجعه رقم رقم' };
    return { ok: true, iban: x, bank: x.startsWith('SA') ? (BANKS[x.slice(4, 6)] || '') : '', last4: x.slice(-4) }; };
  const toks = v => String(v || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(w => w.length > 1 && !['ال', 'بن', 'بنت', 'ابو', 'bin', 'al', 'abu'].includes(w));
  const names = (data.infl_names || [data.name]).filter(Boolean);
  const matches = h => { const s = new Set(toks(h)); return !names.length || names.some(n => toks(n).some(w => s.has(w))); };
  let bankTouched = false; $('bank').oninput = () => { bankTouched = true; };
  const recheck = () => { const v = $('iban').value.trim(), c = v ? check(v) : null; $('ibanChk').textContent = !c ? '' : c.ok ? '✓ الآيبان سليم' + (c.bank ? ' · ' + c.bank : '') : c.msg; $('ibanChk').style.color = c && !c.ok ? '#b42318' : '';
    if (c && c.ok && c.bank && !bankTouched) $('bank').value = c.bank; const h = $('holder').value.trim(); $('noteWrap').hidden = !h || matches(h); };
  $('iban').oninput = recheck; $('holder').oninput = recheck;
  $('country').onchange = () => { $('country2').hidden = !!$('country').value; };   /* قرار 113 */
  $('send').onclick = async () => {
    const p = {}; ['rcv_name','rcv_phone','rcv_city','address','short_code','country'].forEach(k => p[k] = $(k).value.trim());
    if (!p.country) p.country = $('country2').value.trim();
    if (!bankOnly && !data.no_ship && (p.country.length < 3 || (p.rcv_city && p.rcv_city.length < 3))) { alertBox('اكتب اسم الدولة والمدينة كامل'); return; }
    if (!bankOnly && !data.no_ship && (!p.rcv_name || !p.rcv_phone || !p.rcv_city || !p.address)) { alertBox('عبّ الاسم والجوال والمدينة والعنوان'); return; }
    let cipher = null;
    if (withBank) {
      const c = check($('iban').value), b = { holder: $('holder').value.trim(), bank: $('bank').value.trim(), iban: c.iban };
      if (!b.holder) { alertBox('اكتب اسم صاحب الحساب'); return; }
      if (!c.ok) { alertBox(c.msg); return; }
      if (!b.bank) { alertBox('اكتب اسم البنك'); return; }
      const hn = $('hnote').value.trim(); if (!matches(b.holder) && hn.length < 3) { alertBox('الحساب مو باسمك — اكتب صاحب الحساب وعلاقتك فيه'); return; }
      p.bank_name = b.bank; p.last4 = c.last4; p.holder_note = matches(b.holder) ? '' : hn;
      const pub = await crypto.subtle.importKey('jwk', data.bank_pub, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
      const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(b)));
      const raw = await crypto.subtle.exportKey('raw', k);
      const ek = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, raw);
      cipher = { ek: b64(ek), iv: b64(iv), ct: b64(ct) };
      /* قرار 104: نفس المفتاح يتغلّف لكل صاحب مفتاح بنك معتمد في الفريق */
      for (const r of (data.bank_rcpts || [])) { try { const rp = await crypto.subtle.importKey('jwk', r.pub, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']); (cipher.eks = cipher.eks || {})[r.fp] = b64(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, rp, raw)); } catch (_) { } }
    }
    $('send').disabled = true;
    const r = await sb.rpc('intake_submit', { p_token: token, p, p_cipher: cipher });
    $('send').disabled = false;
    if (slow(r.error)) return alertBox('محاولات كثيرة ورا بعض. انتظر 5 دقايق واضغط إرسال مرة ثانية. بياناتك باقية في الصفحة.');
    if (r.error || !r.data) return alertBox('ما قدرنا نحفظ. جرّب مرة ثانية.');
    $('form').hidden = true; say('وصلتنا بياناتك، شكراً لك. بنبلغك أول ما ينشحن المنتج.');
  };
  function alertBox(t){ const e = $('toast'); e.textContent = t; e.className = 'toast bad'; e.hidden = false; setTimeout(() => e.hidden = true, 3500); }
})();
