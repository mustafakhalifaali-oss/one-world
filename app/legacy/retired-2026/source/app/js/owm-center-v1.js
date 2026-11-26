(function(){'use strict';
  async function j(url){try{const r=await fetch(url,{headers:{Accept:'application/json'}});return {ok:r.ok,data:await r.json().catch(()=>null),status:r.status}}catch(e){return {ok:false,data:null,status:0}}}
  function set(id,text,kind){const e=document.getElementById(id);if(!e)return;e.textContent=text;e.className='owm-badge '+(kind||'muted')}
  async function boot(){
    const me=await j('/api/me');
    set('accountState',me.ok?'الحساب متصل':'يتطلب تسجيل الدخول',me.ok?'good':'warn');
    const pay=await j('/api/payments/status');
    if(pay.data){set('paymentState',pay.data.configured?'مزود الدفع متصل':'غير متصل',pay.data.configured?'good':'warn');}
    const live=await j('/api/platform-live');
    if(live.data){const x=live.data;const e=document.getElementById('platformState');if(e)e.textContent=(x.status||'unknown')+' · '+(x.services||0)+' خدمة · '+(x.liveCapabilities||0)+' قدرات Live';}
  }
  window.OneWorldCenter={boot,j,set};boot();
})();
