(function () {
  async function syncOwmSession() {
    const token = localStorage.getItem('one_world_token') || '';
    const badge = document.getElementById('accountSessionBadge');
    if (!token) {
      if (badge) badge.textContent = 'غير مسجل الدخول';
      return;
    }
    try {
      const res = await fetch('/api/v2/me', {
        headers: { Authorization: 'Bearer ' + token }
      });
      if (res.ok) {
        const data = await res.json();
        const user = data.user || data;
        if (badge) badge.textContent = 'جلسة نشطة: ' + (user.email || user.name || 'مستخدم');
        document.querySelectorAll('[data-owm-user-email]').forEach(el => {
          el.textContent = user.email || '';
        });
        document.querySelectorAll('[data-owm-user-name]').forEach(el => {
          el.textContent = user.name || user.fullName || '';
        });
      } else {
        localStorage.removeItem('one_world_token');
        if (badge) badge.textContent = 'يرجى تسجيل الدخول مجدداً';
      }
    } catch (e) {
      if (badge) badge.textContent = 'تعذر التحقق من الاتصال';
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncOwmSession);
  } else {
    syncOwmSession();
  }
})();
