(function () {
  const STORAGE_KEY = 'owm_full_profile_v1';
  const DEFAULT_STATE = {
    user: {
      name: '',
      email: '',
      role: 'عضو / مستكشف عالمي',
      bio: '',
      avatar: '/assets/images/dom-tech.jpg'
    },
    business: {
      companyName: '',
      sector: '',
      location: '',
      summary: '',
      coverImage: '/assets/images/dom-business.jpg'
    },
    offers: []
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        user: { ...DEFAULT_STATE.user, ...(parsed.user || {}) },
        business: { ...DEFAULT_STATE.business, ...(parsed.business || {}) },
        offers: Array.isArray(parsed.offers) ? parsed.offers : []
      };
    } catch (_) {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (_) {
      return false;
    }
  }

  function fileToDataUrl(file, cb) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  
  async function syncProfileBackend(state, method = "PUT") {
    const token = localStorage.getItem("one_world_token") || "";
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {})
    };
    try {
      if (method === "GET") {
        const res = await fetch("/api/v2/profile", { headers });
        if (res.ok) {
          const data = await res.json();
          if (data && data.profile) {
            return {
              user: { ...state.user, ...(data.profile.user || {}) },
              business: { ...state.business, ...(data.profile.business || {}) },
              offers: Array.isArray(data.profile.offers) ? data.profile.offers : state.offers
            };
          }
        }
      } else {
        await fetch("/api/v2/profile", {
          method: "PUT",
          headers,
          body: JSON.stringify({ profile: state })
        });
      }
    } catch (_) {}
    return state;
  }

  async function hydrateFromBackend(state) {
    state = await syncProfileBackend(state, "GET");
    const token = localStorage.getItem('one_world_token') || '';
    if (!token) return state;
    try {
      const res = await fetch('/api/v2/me', {
        headers: { Authorization: 'Bearer ' + token }
      });
      if (!res.ok) return state;
      const data = await res.json();
      const u = data.user || data;
      if (u && (u.email || u.name)) {
        if (!state.user.email && u.email) state.user.email = u.email;
        if (!state.user.name && (u.name || u.fullName)) state.user.name = u.name || u.fullName;
        saveState(state);
      }
    } catch (_) {}
    return state;
  }

  function renderPanel(container, state) {
    const offersHtml = state.offers.length
      ? state.offers.map((o, idx) => `
          <div style="border:1px solid rgba(148,163,184,.25);border-radius:12px;padding:10px;display:flex;gap:10px;align-items:center;background:rgba(15,23,42,.55)">
            <img src="${o.image || '/assets/images/dom-business.jpg'}" alt="${o.title}" style="width:68px;height:52px;object-fit:cover;border-radius:8px;flex:0 0 68px">
            <div style="flex:1;min-width:0">
              <strong style="display:block;font-size:13px">${o.title}</strong>
              <span style="font-size:11px;opacity:.85">${o.price || ''} ${o.status ? '• ' + o.status : ''}</span>
            </div>
            <button type="button" data-del-offer="${idx}" style="padding:6px 10px;border-radius:8px;border:1px solid rgba(248,113,113,.4);background:transparent;color:#fca5a5;cursor:pointer">حذف</button>
          </div>
        `).join('')
      : `<div style="font-size:12px;opacity:.75">لا توجد عروض مضافة بعد. أضف عرضاً بصورة ليظهر ضمن ملفك التجاري.</div>`;

    container.innerHTML = `
      <section id="owmCompleteProfileStudio" style="margin-top:20px;border:1px solid rgba(22,215,194,.28);border-radius:16px;padding:16px;background:rgba(12,34,50,.72);display:grid;gap:16px">
        <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between">
          <div style="display:flex;gap:12px;align-items:center">
            <img id="owmUserAvatarPreview" src="${state.user.avatar}" alt="صورة الحساب" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid #16d7c2">
            <div>
              <strong style="display:block;font-size:15px">${state.user.name || 'حساب مستخدم One World Matrix'}</strong>
              <span style="font-size:12px;opacity:.8">${state.user.role || ''} ${state.user.email ? '• ' + state.user.email : ''}</span>
            </div>
          </div>
          <span id="owmProfileSaveStatus" style="font-size:12px;color:#16d7c2">محفوظ محلياً</span>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px">
          <div style="border:1px solid rgba(148,163,184,.2);border-radius:12px;padding:12px;display:grid;gap:8px">
            <strong style="font-size:13px">ملف المستخدم والصورة الشخصية</strong>
            <input id="owmUserNameInput" type="text" placeholder="الاسم الكامل" value="${state.user.name}" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.3);background:rgba(7,21,34,.7);color:inherit">
            <input id="owmUserEmailInput" type="email" placeholder="البريد الإلكتروني" value="${state.user.email}" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.3);background:rgba(7,21,34,.7);color:inherit">
            <input id="owmUserRoleInput" type="text" placeholder="الصفة أو التخصص" value="${state.user.role}" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.3);background:rgba(7,21,34,.7);color:inherit">
            <textarea id="owmUserBioInput" rows="2" placeholder="نبذة تعريفية" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.3);background:rgba(7,21,34,.7);color:inherit">${state.user.bio}</textarea>
            <label style="font-size:12px">اختيار صورة شخصية:
              <input id="owmUserAvatarFile" type="file" accept="image/*" style="display:block;margin-top:4px;font-size:11px">
            </label>
          </div>

          <div style="border:1px solid rgba(148,163,184,.2);border-radius:12px;padding:12px;display:grid;gap:8px">
            <strong style="font-size:13px">النشاط التجاري أو الشركة</strong>
            <img id="owmBizCoverPreview" src="${state.business.coverImage}" alt="صورة النشاط التجاري" style="width:100%;height:96px;object-fit:cover;border-radius:8px">
            <input id="owmBizNameInput" type="text" placeholder="اسم الشركة أو النشاط التجاري" value="${state.business.companyName}" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.3);background:rgba(7,21,34,.7);color:inherit">
            <input id="owmBizSectorInput" type="text" placeholder="القطاع أو المجال" value="${state.business.sector}" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.3);background:rgba(7,21,34,.7);color:inherit">
            <input id="owmBizLocInput" type="text" placeholder="الدولة / المدينة" value="${state.business.location}" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.3);background:rgba(7,21,34,.7);color:inherit">
            <textarea id="owmBizSummaryInput" rows="2" placeholder="وصف النشاط التجاري والخدمات" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.3);background:rgba(7,21,34,.7);color:inherit">${state.business.summary}</textarea>
            <label style="font-size:12px">صورة النشاط أو الشعار:
              <input id="owmBizCoverFile" type="file" accept="image/*" style="display:block;margin-top:4px;font-size:11px">
            </label>
          </div>
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button id="owmSaveProfileBtn" type="button" style="padding:9px 16px;border-radius:10px;border:0;background:#16d7c2;color:#05202b;font-weight:700;cursor:pointer">حفظ البروفايل الكامل</button>
        </div>

        <div style="border-top:1px solid rgba(148,163,184,.2);padding-top:12px;display:grid;gap:10px">
          <strong style="font-size:13px">العروض والخدمات المرتبطة بالنشاط</strong>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px">
            <input id="owmOfferTitleInput" type="text" placeholder="عنوان العرض أو الخدمة" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.3);background:rgba(7,21,34,.7);color:inherit">
            <input id="owmOfferPriceInput" type="text" placeholder="السعر / الباقة" style="padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,.3);background:rgba(7,21,34,.7);color:inherit">
            <input id="owmOfferImgFile" type="file" accept="image/*" style="font-size:11px;align-self:center">
            <button id="owmAddOfferBtn" type="button" style="padding:8px 12px;border-radius:8px;border:1px solid #16d7c2;background:transparent;color:#16d7c2;font-weight:700;cursor:pointer">إضافة عرض</button>
          </div>
          <div id="owmOffersList" style="display:grid;gap:8px">${offersHtml}</div>
        </div>
      </section>
    `;

    const statusEl = container.querySelector('#owmProfileSaveStatus');
    const avatarFile = container.querySelector('#owmUserAvatarFile');
    const bizFile = container.querySelector('#owmBizCoverFile');
    const offerFile = container.querySelector('#owmOfferImgFile');
    let pendingOfferImg = '/assets/images/dom-business.jpg';

    avatarFile.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      fileToDataUrl(f, (url) => {
        if (!url) return;
        state.user.avatar = url;
        container.querySelector('#owmUserAvatarPreview').src = url;
        saveState(state);
        if (statusEl) statusEl.textContent = 'تم تحديث الصورة الشخصية وحفظها';
      });
    });

    bizFile.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      fileToDataUrl(f, (url) => {
        if (!url) return;
        state.business.coverImage = url;
        container.querySelector('#owmBizCoverPreview').src = url;
        saveState(state);
        if (statusEl) statusEl.textContent = 'تم تحديث صورة النشاط وحفظها';
      });
    });

    offerFile.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      fileToDataUrl(f, (url) => {
        if (url) pendingOfferImg = url;
      });
    });

    container.querySelector('#owmSaveProfileBtn').addEventListener('click', () => {
      state.user.name = container.querySelector('#owmUserNameInput').value.trim();
      state.user.email = container.querySelector('#owmUserEmailInput').value.trim();
      state.user.role = container.querySelector('#owmUserRoleInput').value.trim();
      state.user.bio = container.querySelector('#owmUserBioInput').value.trim();
      state.business.companyName = container.querySelector('#owmBizNameInput').value.trim();
      state.business.sector = container.querySelector('#owmBizSectorInput').value.trim();
      state.business.location = container.querySelector('#owmBizLocInput').value.trim();
      state.business.summary = container.querySelector('#owmBizSummaryInput').value.trim();
      const ok = saveState(state);
      syncProfileBackend(state, "PUT");
      renderPanel(container, state);
      const updatedStatus = container.querySelector('#owmProfileSaveStatus');
      if (updatedStatus) {
        updatedStatus.textContent = ok ? 'تم حفظ البروفايل الكامل بنجاح' : 'تعذر الحفظ (تحقق من مساحة المتصفح)';
      }
    });

    container.querySelector('#owmAddOfferBtn').addEventListener('click', () => {
      const title = container.querySelector('#owmOfferTitleInput').value.trim();
      const price = container.querySelector('#owmOfferPriceInput').value.trim();
      if (!title) return;
      state.offers.push({ title, price, image: pendingOfferImg, status: 'متاح' });
      pendingOfferImg = '/assets/images/dom-business.jpg';
      saveState(state);
      renderPanel(container, state);
    });

    container.querySelectorAll('[data-del-offer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-del-offer'));
        state.offers.splice(idx, 1);
        saveState(state);
        renderPanel(container, state);
      });
    });
  }

  async function init() {
    if (document.getElementById('owmCompleteProfileStudio')) return;
    const host = document.querySelector('main') || document.body;
    const mount = document.createElement('div');
    host.appendChild(mount);
    let state = loadState();
    state = await hydrateFromBackend(state);
    renderPanel(mount, state);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
