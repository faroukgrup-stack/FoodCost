/* Mataami Pro v5.4.6 — وضع الشاشات الخدمية (الطلب الذاتي / المطبخ / شاشة العميل)
   القيمة تأتي من إعدادات العميل (إدارة الشاشات › مظهر الشاشات): dark مسائي · light صباحي · auto تلقائي حسب الوقت.
   يعتمد على js/theme.js (مفتاح تخزين منفصل لكل شاشة حتى لا يتعارض مع مظهر لوحة التحكم على نفس الجهاز). */
(function () {
  'use strict';
  var st = document.createElement('style'); st.id = 'fcThemeFine';
  st.textContent = 'html[data-theme="light"]{color-scheme:light;--bg:#ece8e1;--card:#f7f5f0;--line:#dcd5ca;--tx:#1c1917;--mut:#57534e}' +
    'html[data-theme="light"] body{background:#ece8e1;color:#1c1917}';
  (document.head || document.documentElement).appendChild(st);
  var cur = 'dark', timer = 0;
  function pick(mode) { if (mode === 'light') return 'light'; if (mode === 'auto') { var h = new Date().getHours(); return h >= 6 && h < 18 ? 'light' : 'dark'; } return 'dark'; }
  function apply() { var t = pick(cur); if (window.fcTheme && window.fcTheme.get() !== t) window.fcTheme.set(t); }
  window.fcScreenTheme = function (mode) {
    mode = mode === 'light' || mode === 'auto' ? mode : 'dark';
    cur = mode; apply();
    if (timer) { clearInterval(timer); timer = 0; }
    if (mode === 'auto') timer = setInterval(apply, 60000);
  };
})();
