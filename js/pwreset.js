/* Mataami Pro v5.4.6 — استعادة كلمة المرور بالتحقق من البريد الإلكتروني (رمز من 6 أرقام، 15 دقيقة)
   إن لم يكن البريد مضبوطاً على السيرفر يعرض الخيار اليدوي عبر واتساب. */
(function () {
  var WA = 'https://wa.me/905550196682';
  function $(id) { return document.getElementById(id); }
  function call(body) {
    return fetch(COST_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8', 'Accept': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  var email = '', opener = null;
  function build() {
    if ($('fcPw')) return $('fcPw');
    var d = document.createElement('div'); d.id = 'fcPw'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'fcPwT');
    d.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px';
    d.innerHTML = '<div style="background:#151b2b;color:#e8ecf5;border:1px solid #3a4666;border-radius:18px;padding:22px;width:100%;max-width:380px;font-family:inherit;line-height:1.7">' +
      '<h3 id="fcPwT" style="margin:0 0 6px;font-size:1.1rem">استعادة كلمة المرور</h3>' +
      '<p id="fcPwP" style="margin:0 0 12px;font-size:.88rem;color:#c3cde4"></p>' +
      '<div id="fcPwF"></div>' +
      '<div id="fcPwM" role="alert" aria-live="polite" style="min-height:22px;margin-top:8px;font-size:.85rem;color:#fca5a5"></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px"><button type="button" id="fcPwGo" class="login-btn" style="flex:1;margin:0"></button><button type="button" id="fcPwX" class="login-btn" style="flex:1;margin:0;background:transparent;border:2px solid #6b7896;color:#e8ecf5">إغلاق</button></div>' +
      '<p style="margin:12px 0 0;font-size:.78rem;color:#aab7d4"><a href="' + WA + '" target="_blank" rel="noopener" style="color:#e6c39a">تعذر الاستلام؟ تواصل مع الدعم عبر واتساب</a></p></div>';
    document.body.appendChild(d);
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      var f = d.querySelectorAll('button,a[href],input'); if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    $('fcPwX').onclick = close;
    return d;
  }
  function close() { var d = $('fcPw'); if (d) d.remove(); if (opener && opener.focus) opener.focus(); }
  function msg(t, ok) { var m = $('fcPwM'); m.style.color = ok ? '#86efac' : '#fca5a5'; m.textContent = t || ''; }
  var IN = 'class="login-input" style="margin-bottom:10px" ';
  function stepEmail() {
    $('fcPwP').textContent = 'اكتب بريد حسابك وسنرسل إليه رمز تحقق من 6 أرقام صالحاً لمدة 15 دقيقة.';
    $('fcPwF').innerHTML = '<label for="fcPwE" style="display:block;font-size:.85rem;margin-bottom:4px">البريد الإلكتروني</label><input type="email" id="fcPwE" autocomplete="email" ' + IN + '>';
    var go = $('fcPwGo'); go.textContent = 'إرسال الرمز'; go.disabled = false; msg('');
    var inp = $('fcPwE'); inp.value = ($('usernameInput') && $('usernameInput').value.trim()) || ''; inp.focus();
    inp.onkeydown = function (e) { if (e.key === 'Enter') go.click(); };
    go.onclick = function () {
      var v = inp.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { msg('اكتب بريداً إلكترونياً صحيحاً'); inp.focus(); return; }
      go.disabled = true; msg('');
      call({ fn: 'passwordResetRequest', email: v }).then(function (r) {
        go.disabled = false;
        if (!r.success) { msg(r.error || 'تعذر إرسال الرمز'); return; }
        if (r.mode === 'manual') { stepManual(); return; }
        email = v; stepCode();
      }).catch(function () { go.disabled = false; msg('تعذر الاتصال بالخادم، حاول لاحقاً'); });
    };
  }
  function stepManual() {
    $('fcPwP').textContent = 'الاستعادة التلقائية عبر البريد غير مفعلة حالياً. تواصل مع الدعم عبر واتساب من البريد المسجل لحسابك للتحقق من هويتك.';
    $('fcPwF').innerHTML = ''; var go = $('fcPwGo'); go.textContent = 'فتح واتساب'; msg('');
    go.onclick = function () { window.open(WA, '_blank', 'noopener'); }; go.focus();
  }
  function stepCode() {
    $('fcPwP').textContent = 'إن كان البريد مسجلاً لدينا فقد أرسلنا رمز التحقق إليه. اكتب الرمز وكلمة المرور الجديدة.';
    $('fcPwF').innerHTML = '<label for="fcPwC" style="display:block;font-size:.85rem;margin-bottom:4px">رمز التحقق</label><input type="text" id="fcPwC" inputmode="numeric" maxlength="6" autocomplete="one-time-code" ' + IN + '>' +
      '<label for="fcPwN" style="display:block;font-size:.85rem;margin-bottom:4px">كلمة المرور الجديدة</label><input type="password" id="fcPwN" autocomplete="new-password" ' + IN + '>';
    var go = $('fcPwGo'); go.textContent = 'تغيير كلمة المرور'; go.disabled = false; msg(''); $('fcPwC').focus();
    $('fcPwN').onkeydown = function (e) { if (e.key === 'Enter') go.click(); };
    go.onclick = function () {
      var c = $('fcPwC').value.trim(), n = $('fcPwN').value;
      if (!/^\d{6}$/.test(c)) { msg('رمز التحقق من 6 أرقام'); $('fcPwC').focus(); return; }
      if (n.length < 6) { msg('كلمة المرور الجديدة 6 أحرف على الأقل'); $('fcPwN').focus(); return; }
      go.disabled = true; msg('');
      call({ fn: 'passwordResetConfirm', email: email, code: c, newPassword: n }).then(function (r) {
        go.disabled = false;
        if (!r.success) { msg(r.error || 'تعذر تغيير كلمة المرور'); return; }
        var u = $('usernameInput'); if (u) u.value = email; var p = $('passwordInput'); if (p) p.value = '';
        $('fcPwF').innerHTML = ''; $('fcPwP').textContent = 'تم تغيير كلمة المرور. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.';
        msg(''); go.textContent = 'تسجيل الدخول'; go.onclick = function () { close(); if (p) p.focus(); }; go.focus();
      }).catch(function () { go.disabled = false; msg('تعذر الاتصال بالخادم، حاول لاحقاً'); });
    };
  }
  window.fcForgotPassword = function (ev) {
    if (ev) ev.preventDefault();
    opener = document.activeElement; build(); stepEmail();
  };
  document.addEventListener('DOMContentLoaded', function () {
    var a = $('forgotPwLink'); if (a) a.addEventListener('click', window.fcForgotPassword);
  });
})();
