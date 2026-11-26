(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const STORAGE='owm_account_center_preview_v1';
  const state={ profile:{}, preferences:{}, consent:{}, currentRole:'consumer' };
  const el={
    badge:$('connectionBadge'), firstName:$('firstName'), lastName:$('lastName'), email:$('email'), phone:$('phone'), dob:$('dob'), avatar:$('avatar'),
    currentCountry:$('currentCountry'), language:$('language'), currency:$('currency'), timeZone:$('timeZone'), theme:$('theme'),
    marketing:$('marketing'), analytics:$('analytics'), personalization:$('personalization'), push:$('push'), emailNotifications:$('emailNotifications'), smsNotifications:$('smsNotifications'), quietStart:$('quietStart'), quietEnd:$('quietEnd')
  };
  const loadPreview=()=>{ try { const p=JSON.parse(localStorage.getItem(STORAGE)||'null'); if(!p)return; Object.assign(state,p); }catch(_){} };
  const savePreview=()=>localStorage.setItem(STORAGE,JSON.stringify(state));
  const bind=()=>{
    el.firstName.value=state.profile.firstName||''; el.lastName.value=state.profile.lastName||''; el.email.value=state.profile.email||''; el.phone.value=state.profile.phone||''; el.dob.value=state.profile.dob||''; el.avatar.value=state.profile.avatar||'';
    el.currentCountry.value=state.preferences.currentCountry||'US'; el.language.value=state.preferences.language||'ar'; el.currency.value=state.preferences.currency||'USD'; el.timeZone.value=state.preferences.timeZone||Intl.DateTimeFormat().resolvedOptions().timeZone||''; el.theme.value=state.preferences.theme||'system';
    el.marketing.checked=!!state.consent.marketing; el.analytics.checked=!!state.consent.analytics; el.personalization.checked=!!state.consent.personalization; el.push.checked=!!state.consent.push; el.emailNotifications.checked=state.consent.emailNotifications!==false; el.smsNotifications.checked=!!state.consent.smsNotifications; el.quietStart.value=state.consent.quietStart||'22:00'; el.quietEnd.value=state.consent.quietEnd||'06:00';
  };
  async function checkMe(){
    try{ const r=await fetch('/api/me',{headers:{Accept:'application/json'}}); if(r.ok){ const d=await r.json(); el.badge.textContent='الحساب متصل'; el.badge.className='status-chip status-ok'; if(d&&d.user){state.profile.email=d.user.email||state.profile.email;} return true; } }
    catch(_){ }
    el.badge.textContent='وضع المعاينة — تسجيل الدخول مطلوب للحفظ على الخادم'; el.badge.className='status-chip status-muted'; return false;
  }
  $('saveProfile').onclick=()=>{state.profile={firstName:el.firstName.value.trim(),lastName:el.lastName.value.trim(),email:el.email.value.trim(),phone:el.phone.value.trim(),dob:el.dob.value,avatar:el.avatar.value.trim()};savePreview();alert('تم حفظ نسخة المعاينة على هذا الجهاز. الحفظ السحابي يتطلب تفعيل /api/account/profile.');};
  $('savePreferences').onclick=()=>{state.preferences={currentCountry:el.currentCountry.value,language:el.language.value,currency:el.currency.value.toUpperCase(),timeZone:el.timeZone.value.trim(),theme:el.theme.value};savePreview();alert('تم حفظ التفضيلات محلياً. المزامنة مع الحساب تتطلب /api/account/preferences.');};
  $('saveConsent').onclick=()=>{state.consent={marketing:el.marketing.checked,analytics:el.analytics.checked,personalization:el.personalization.checked,push:el.push.checked,emailNotifications:el.emailNotifications.checked,smsNotifications:el.smsNotifications.checked,quietStart:el.quietStart.value,quietEnd:el.quietEnd.value};savePreview();alert('تم حفظ تفضيلات الاتصال محلياً. سجل الموافقات القانوني يتطلب /api/account/consents.');};
  $('startKyc').onclick=()=>alert('بنية KYC جاهزة، لكن لا يوجد مزود تحقق متصل حالياً. عند الربط سيتم إنشاء KYC case ولا يتم حفظ وثائق الهوية كرابط عام.');
  document.querySelectorAll('.role').forEach(b=>b.onclick=()=>{document.querySelectorAll('.role').forEach(x=>x.classList.remove('active'));b.classList.add('active');state.currentRole=b.dataset.role;savePreview();});
  document.querySelectorAll('[data-request]').forEach(b=>b.onclick=()=>{const t=b.dataset.request;if(t==='delete'){const ok=confirm('طلب حذف الحساب إجراء دائم. هل تريد تسجيل طلب الحذف؟');if(!ok)return;} $('privacyStatus').textContent='تمت محاكاة طلب: '+t+' — لن يُنفذ فعلياً حتى تفعيل /api/account/privacy/requests.';});
  loadPreview(); bind(); checkMe();
})();
