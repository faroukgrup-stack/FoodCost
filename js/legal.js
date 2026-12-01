/* Mataami Pro v5.4.6 — شريط الكوكيز + روابط التذييل القانونية + موافقات النماذج */
(function () {
  var L = window.FC_LEGAL || { version: '1', email: '', site: '' };
  var KEY = 'fcConsent', MAXAGE = 365 * 864e5;
  function lang() {
    try { var q = new URLSearchParams(location.search).get('lang'); if (/^(ar|en|tr)$/.test(q)) return q; } catch (e) {}
    var l = ''; try { l = localStorage.getItem('fcLang') || ''; } catch (e) {}
    if (/^(ar|en|tr)$/.test(l)) return l;
    var d = (document.documentElement.lang || '').slice(0, 2);
    return /^(ar|en|tr)$/.test(d) ? d : 'ar';
  }
  var T = {
    ar: { t: 'خصوصيتك', p: 'نستخدم تخزيناً ضرورياً لتشغيل المنصة وحفظ تفضيلاتك. لن نفعّل التحليلات أو التسويق إلا بموافقتك، ويمكنك تغيير اختيارك في أي وقت.', more: 'سياسة الكوكيز', acc: 'قبول الكل', rej: 'رفض غير الضرورية', cus: 'تخصيص', save: 'حفظ اختياري', back: 'رجوع',
      n: 'ضرورية وتفضيلات', nd: 'تسجيل الدخول والأمان واللغة والمظهر. مفعّلة دائماً.', a: 'التحليلات', ad: 'قياس الاستخدام لتحسين الموقع. غير مستخدمة حالياً.', m: 'التسويق', md: 'الإعلانات وإعادة الاستهداف. غير مستخدمة حالياً.',
      links: ['شروط الاستخدام', 'سياسة الخصوصية', 'سياسة الكوكيز', 'بيانات النشاط', 'إعدادات الكوكيز'], cl: 'الشركة المالكة', dlg: 'إعدادات الكوكيز' },
    en: { t: 'Your privacy', p: 'We use necessary storage to run the platform and remember your preferences. Analytics and marketing stay off unless you agree, and you can change your choice at any time.', more: 'Cookie Policy', acc: 'Accept all', rej: 'Reject non-essential', cus: 'Customize', save: 'Save my choice', back: 'Back',
      n: 'Necessary and preferences', nd: 'Sign-in, security, language and theme. Always on.', a: 'Analytics', ad: 'Measure usage to improve the site. Not currently used.', m: 'Marketing', md: 'Advertising and retargeting. Not currently used.',
      links: ['Terms of Service', 'Privacy Policy', 'Cookie Policy', 'Business Details', 'Cookie settings'], cl: 'Company', dlg: 'Cookie settings' },
    tr: { t: 'Gizliliğiniz', p: 'Platformu çalıştırmak ve tercihlerinizi hatırlamak için zorunlu depolama kullanırız. Analiz ve pazarlama, siz onaylamadıkça kapalı kalır; tercihinizi istediğiniz zaman değiştirebilirsiniz.', more: 'Çerez Politikası', acc: 'Tümünü kabul et', rej: 'Zorunlu olmayanları reddet', cus: 'Özelleştir', save: 'Tercihimi kaydet', back: 'Geri',
      n: 'Zorunlu ve tercihler', nd: 'Oturum, güvenlik, dil ve tema. Her zaman açık.', a: 'Analiz', ad: 'Siteyi geliştirmek için kullanımı ölçer. Şu an kullanılmıyor.', m: 'Pazarlama', md: 'Reklam ve yeniden hedefleme. Şu an kullanılmıyor.',
      links: ['Kullanım Şartları', 'Gizlilik Politikası', 'Çerez Politikası', 'İşletme Bilgileri', 'Çerez ayarları'], cl: 'Şirket', dlg: 'Çerez ayarları' }
  };
  function read() {
    try { var c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (c && c.v === L.version && Date.now() - c.ts < MAXAGE) return c; } catch (e) {}
    return null;
  }
  function write(a, m) {
    var c = { v: L.version, ts: Date.now(), analytics: !!a, marketing: !!m };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('fcconsent', { detail: c })); } catch (e) {}
    return c;
  }
  window.fcConsent = {
    has: function () { return !!read(); },
    on: function (cat) { var c = read(); return !!(c && c[cat]); },
    open: function () { show(true); }
  };
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  var prevFocus = null;
  function close() { var b = document.getElementById('fcCk'); if (b) b.remove(); if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) {} }
  function show(force) {
    if (document.getElementById('fcCk')) return;
    if (!force && read()) return;
    var t = T[lang()], cur = read() || {}, rtl = lang() === 'ar';
    prevFocus = document.activeElement;
    var box = el('div', { id: 'fcCk', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'fcCkT', 'aria-describedby': 'fcCkP', 'data-theme-skip': '', dir: rtl ? 'rtl' : 'ltr', lang: lang() });
    function main() {
      box.innerHTML = '<h2 id="fcCkT">' + t.t + '</h2><p id="fcCkP">' + t.p + ' <a href="cookies.html?lang=' + lang() + '">' + t.more + '</a></p>' +
        '<div class="ck-row"><button type="button" class="ck-btn" data-a="acc">' + t.acc + '</button><button type="button" class="ck-btn" data-a="rej">' + t.rej + '</button><button type="button" class="ck-btn alt" data-a="cus">' + t.cus + '</button></div>';
      box.querySelector('[data-a=acc]').focus();
    }
    function custom() {
      function row(id, n, d, on, lock) { return '<div class="ck-opt"><div><b id="' + id + 'L">' + n + '</b><small id="' + id + 'D">' + d + '</small></div><label class="ck-sw"><input type="checkbox" id="' + id + '" aria-labelledby="' + id + 'L" aria-describedby="' + id + 'D"' + (on ? ' checked' : '') + (lock ? ' disabled' : '') + '><span></span></label></div>'; }
      box.innerHTML = '<h2 id="fcCkT">' + t.dlg + '</h2>' + row('ckN', t.n, t.nd, true, true) + row('ckA', t.a, t.ad, cur.analytics) + row('ckM', t.m, t.md, cur.marketing) +
        '<div class="ck-row" style="margin-top:12px"><button type="button" class="ck-btn" data-a="save">' + t.save + '</button><button type="button" class="ck-btn" data-a="rej">' + t.rej + '</button><button type="button" class="ck-btn alt" data-a="back">' + t.back + '</button></div>';
      box.querySelector('#ckA').focus();
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return; var a = b.getAttribute('data-a');
      if (a === 'acc') { write(true, true); close(); }
      else if (a === 'rej') { write(false, false); close(); }
      else if (a === 'cus') custom();
      else if (a === 'back') main();
      else if (a === 'save') { write(box.querySelector('#ckA').checked, box.querySelector('#ckM').checked); close(); }
    });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && read()) { close(); return; }
      if (e.key !== 'Tab') return;
      var f = box.querySelectorAll('button,a[href],input:not([disabled])'); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    force ? custom() : main();
    document.body.appendChild(box);
    (force ? box.querySelector('#ckA') : box.querySelector('[data-a=acc]')).focus();
  }
  /* روابط التذييل */
  function links() {
    var t = T[lang()], q = '?lang=' + lang();
    var html = '<a href="terms.html' + q + '">' + t.links[0] + '</a><a href="privacy.html' + q + '">' + t.links[1] + '</a><a href="cookies.html' + q + '">' + t.links[2] + '</a><a href="contact.html' + q + '">' + t.links[3] + '</a><button type="button" data-cookie-settings>' + t.links[4] + '</button>';
    document.querySelectorAll('[data-legal-links]').forEach(function (n) {
      n.classList.add('fc-legal-links'); n.setAttribute('aria-label', t.cl); n.innerHTML = html;
    });
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-cookie-settings]')) { e.preventDefault(); close(); show(true); }
  });
  function ready() {
    if (!document.querySelector('link[href*="legal.css"]')) {
      var l = el('link', { rel: 'stylesheet', href: 'css/legal.css', 'data-theme-skip': '' }); document.head.appendChild(l);
    }
    links(); show(false);
  }
  window.fcLegalLinks = links;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
