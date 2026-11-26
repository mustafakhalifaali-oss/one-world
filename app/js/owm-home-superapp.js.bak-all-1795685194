(function(){


  function upgradeQuickDomainCards(){
    const photoMap = [
      { keys: ['طيران', 'flights'], src: 'img/services/flight-airport-modern.jpg?v=20261126.3' },
      { keys: ['فنادق', 'hotels'], src: 'img/services/hotel-resort-global.jpg?v=20261126.3' },
      { keys: ['أطباء', 'صيدليات', 'doctors'], src: 'img/services/doctor-patient-consult.jpg?v=20261126.3' },
      { keys: ['عقارات', 'real estate'], src: 'img/services/card-home-realty.jpg?v=20261126.2' },
      { keys: ['وظائف', 'jobs'], src: 'img/services/sector-work.jpg?v=20261126.1' },
      { keys: ['مهنية', 'professional'], src: 'img/services/card-pro-work.jpg?v=20261126.2' },
      { keys: ['تعليم', 'منح', 'education'], src: 'img/services/card-edu-campus.jpg?v=20261126.2' },
      { keys: ['طعام', 'توصيل', 'food'], src: 'img/services/card-delivery-food.jpg?v=20261126.2' }
    ];

    // 1. استبدال أيقونات بطاقات "ابدأ من المجال الذي تحتاجه" بصور حقيقية
    document.querySelectorAll('a, button').forEach(card => {
      if(card.dataset.owmQuickImgDone) return;
      const txt = (card.textContent || '').trim().toLowerCase();
      if(!txt || txt.length > 40) return;
      const match = photoMap.find(m => m.keys.some(k => txt.includes(k)));
      if(!match) return;

      const iconTarget = card.querySelector('svg, .icon, .ico, [class*="icon"], [class*="ico"], span:first-child, div:first-child');
      if(iconTarget && iconTarget !== card){
        const img = document.createElement('img');
        img.src = match.src;
        img.alt = txt;
        img.loading = 'lazy';
        img.style.cssText = 'width:46px;height:46px;border-radius:12px;object-fit:cover;flex-shrink:0;border:1px solid rgba(255,255,255,0.2);';
        img.onerror = function(){ this.onerror=null; this.src='img/services/default.jpg'; };
        iconTarget.replaceWith(img);
        card.dataset.owmQuickImgDone = '1';
      }
    });

    // 2. تصحيح صور بطاقات "مسارات شائعة لاكتشاف المنصة" إذا ظهرت بصور غير مطابقة
    document.querySelectorAll('article, .card, a, div').forEach(box => {
      const img = box.querySelector('img');
      if(!img) return;
      const t = (box.textContent || '').toLowerCase();
      if(t.includes('الرحلات الجوية') || t.includes('flights')){
        img.src = 'img/services/flight-airport-modern.jpg?v=20261126.3';
      } else if(t.includes('الفنادق') || t.includes('hotels')){
        img.src = 'img/services/hotel-resort-global.jpg?v=20261126.3';
      } else if(t.includes('الأطباء') || t.includes('doctors')){
        img.src = 'img/services/doctor-patient-consult.jpg?v=20261126.3';
      }
    });
  }

  if(page !== 'home') return;

  const CURRENCY_RATES = {
    USD: { rate: 1, sym: '$' },
    EGP: { rate: 49.5, sym: 'EGP ' },
    GBP: { rate: 0.79, sym: '£' },
    EUR: { rate: 0.92, sym: '€' },
    SAR: { rate: 3.75, sym: 'SAR ' },
    AED: { rate: 3.67, sym: 'AED ' }
  };

  function getActiveLocale(){
    const lang = document.getElementById('languageSelect')?.value || localStorage.getItem('owm_lang') || 'ar';
    const curSel = document.querySelector('#owmCurrencySelect, [data-currency-select], select[id*="urrency"]');
    const ctrySel = document.querySelector('#owmCountrySelect, [data-country-select], select[id*="ountry"]');
    const currency = (curSel?.value || localStorage.getItem('owm_currency') || 'USD').toUpperCase();
    const countryText = ctrySel?.selectedOptions?.[0]?.textContent?.trim() || localStorage.getItem('owm_country_name') || (lang === 'ar' ? 'العالم' : 'Global');
    const countryCode = (ctrySel?.value || localStorage.getItem('owm_country') || 'GLOBAL').toUpperCase();
    return { lang, currency, countryText, countryCode };
  }

  function formatMoney(usdAmount, currency){
    const info = CURRENCY_RATES[currency] || { rate: 1, sym: currency + ' ' };
    const val = Math.round(usdAmount * info.rate);
    return info.sym + val.toLocaleString('en-US');
  }

  const QUICK_CHIPS = [
    { icon: '✈️', ar: 'طيران لدبي', en: 'Flights to Dubai', href: 'services.html?domain=travel&q=Flights' },
    { icon: '🏥', ar: 'أطباء وصيدليات', en: 'Doctors & Pharmacy', href: 'services.html?domain=health&q=Pharmacy' },
    { icon: '🎓', ar: 'منح 2027', en: 'Scholarships 2027', href: 'services.html?domain=education&q=Scholarships' },
    { icon: '⚽', ar: 'كأس العالم 2030', en: 'World Cup 2030', href: '#owmGlobalEventsHub' },
    { icon: '📶', ar: 'باقات eSIM دولية', en: 'Global eSIM', href: 'services.html?domain=technology&q=Connectivity' }
  ];

  const SUPER_ITEMS = [
    { img: 'img/services/sector-air.jpg?v=20261126.1', ar: 'السفر والطيران', en: 'Travel & Flights', href: 'services.html?domain=travel', tint: 'rgba(2, 132, 199, 0.24)', glow: 'rgba(56,189,248,0.45)' },
    { img: 'img/services/sector-health.jpg?v=20261126.1', ar: 'الصحة والرعاية', en: 'Health & Care', href: 'services.html?domain=health', tint: 'rgba(225, 29, 72, 0.24)', glow: 'rgba(251,113,133,0.45)' },
    { img: 'img/services/sector-education.jpg?v=20261126.1', ar: 'التعليم والمنح', en: 'Education & Grants', href: 'services.html?domain=education', tint: 'rgba(124, 58, 237, 0.24)', glow: 'rgba(167,139,250,0.45)' },
    { img: 'img/services/sector-work.jpg?v=20261126.1', ar: 'العمل والأعمال', en: 'Work & Business', href: 'services.html?domain=work', tint: 'rgba(13, 148, 136, 0.24)', glow: 'rgba(45,212,191,0.45)' },
    { img: 'img/services/sector-living.jpg?v=20261126.1', ar: 'السكن والعقارات', en: 'Living & Homes', href: 'services.html?domain=living', tint: 'rgba(217, 119, 6, 0.24)', glow: 'rgba(251,191,36,0.42)' },
    { img: 'img/services/sector-food.jpg?v=20261126.1', ar: 'الغذاء والتسوق', en: 'Food & Shopping', href: 'services.html?domain=food', tint: 'rgba(234, 88, 12, 0.24)', glow: 'rgba(251,146,60,0.42)' },
    { img: 'img/services/sector-wallet.jpg?v=20261126.1', ar: 'المحفظة والعملات', en: 'Wallet & FX', href: 'services.html?domain=global', tint: 'rgba(37, 99, 235, 0.24)', glow: 'rgba(96,165,250,0.45)' },
    { img: 'img/services/sector-ai.jpg?v=20261126.1', ar: 'التقنية و AI', en: 'Tech & AI', href: 'services.html?domain=technology', tint: 'rgba(147, 51, 234, 0.24)', glow: 'rgba(236,72,153,0.45)' }
  ];

  // صور منتقاة ومضمونة لكل بطاقة عرض
  const TRENDING_DEALS = [
    {
      img: 'img/services/hotel-resort-global.jpg?v=20261126.3',
      badgeAr: 'وجهة رائجة', badgeEn: 'Trending',
      rating: '4.9 ★',
      titleAr: 'رحلات الطيران والفنادق • دبي وأوروبا',
      titleEn: 'Flights & Hotels • Dubai & Europe',
      subAr: 'حجز فوري ومقارنة عبر 196 دولة',
      subEn: 'Instant booking across 196 countries',
      usd: 189,
      href: 'service.html?id=travel-flights'
    },
    {
      img: 'img/services/doctor-patient-consult.jpg?v=20261126.3',
      badgeAr: 'رعاية فورية 24/7', badgeEn: 'Instant Care',
      rating: '4.9 ★',
      titleAr: 'استشارة طبية وصيدلية توصيل سريع',
      titleEn: 'Doctor Consult & 24/7 Pharmacy',
      subAr: 'أطباء معتمدون وتوصيل منزلي مباشر',
      subEn: 'Verified doctors & doorstep delivery',
      usd: 25,
      href: 'service.html?id=health-medicines-pharmacies'
    },
    {
      img: 'img/services/home-worldcup.jpg?v=20261125.2',
      badgeAr: 'فعاليات 2027–2030', badgeEn: 'Events 2027–2030',
      rating: '5.0 ★',
      titleAr: 'باقات كأس العالم 2030 والفعاليات الكبرى',
      titleEn: 'World Cup 2030 & Global Event Passes',
      subAr: 'تذاكر + إقامة + تنقلات في مسار واحد',
      subEn: 'Tickets + stay + transit in one flow',
      usd: 490,
      href: '#owmGlobalEventsHub'
    },
    {
      img: 'img/services/home-esim.jpg?v=20261125.2',
      badgeAr: 'إنترنت عالمي', badgeEn: 'Global eSIM',
      rating: '4.8 ★',
      titleAr: 'شريحة eSIM دولية فورية للمسافرين',
      titleEn: 'Instant International eSIM Data Pack',
      subAr: 'تفعيل رقمي فوري في أكثر من 190 دولة',
      subEn: 'Instant digital activation in 190+ countries',
      usd: 14,
      href: 'service.html?id=technology-connectivity'
    }
  ];

  const LOCAL_FEEDS = {
    EG: [
      { img: 'img/services/food.jpg', ar: 'توصيل المطاعم والمقاضي في مصر', en: 'Food & Grocery Delivery in Egypt', usd: 8, href: 'service.html?id=food-food-delivery' },
      { img: 'img/services/doctor-patient-consult.jpg?v=20261126.3', ar: 'حجز الأطباء والتحاليل المنزلية', en: 'Doctors & Home Lab Tests', usd: 15, href: 'service.html?id=health-doctors' },
      { img: 'img/services/finance.jpg', ar: 'أسعار الصرف والتحويلات الفورية', en: 'Live FX & Instant Transfers', usd: 10, href: 'service.html?id=exp-live-exchange' },
      { img: 'img/services/hotel-resort-global.jpg?v=20261126.3', ar: 'التنقل الذكي وحجز القطارات', en: 'Smart Mobility & Rail Booking', usd: 6, href: 'service.html?id=travel-local-transport' }
    ],
    DEFAULT: [
      { img: 'img/services/home-wallet.jpg?v=20261125.2', ar: 'المحفظة العالمية متعددة العملات', en: 'Multi-Currency One World Wallet', usd: 12, href: 'service.html?id=exp-one-world-wallet' },
      { img: 'img/services/home-visa.jpg?v=20261125.2', ar: 'دليل التأشيرات والهجرة الذكي', en: 'Smart Visas & Immigration Guide', usd: 35, href: 'service.html?id=travel-visas-immigration' },
      { img: 'img/services/education.jpg', ar: 'المنح الدراسية والقبول الجامعي', en: 'Global Scholarships & Admissions', usd: 20, href: 'service.html?id=education-education-scholarships' },
      { img: 'img/services/jobs.jpg', ar: 'الوظائف العالمية والعمل عن بُعد', en: 'Global Jobs & Remote Work', usd: 18, href: 'service.html?id=work-global-opportunities' }
    ]
  };

  function injectSuperAppSections(){
    const hero = document.querySelector('.v8-home .v8-hero');
    if(!hero) return;

    hero.querySelectorAll('*').forEach(el => {
      el.childNodes.forEach(n => {
        if(n.nodeType === 3 && n.nodeValue && n.nodeValue.trim() === '>'){
          n.nodeValue = '';
        }
      });
    });

    if(!document.getElementById('owmQuickChips')){
      const chipsWrap = document.createElement('div');
      chipsWrap.id = 'owmQuickChips';
      chipsWrap.className = 'owm-quick-chips';
      hero.appendChild(chipsWrap);
    }

    let hub = document.getElementById('owmSuperAppHub');
    if(!hub){
      hub = document.createElement('div');
      hub.id = 'owmSuperAppHub';
      hero.insertAdjacentElement('afterend', hub);
    }



    document.getElementById('owmFloatingAiOrb')?.remove();
    renderSuperAppHub();
    upgradeQuickDomainCards();
  }

  function renderSuperAppHub(){
    const { lang, currency, countryText, countryCode } = getActiveLocale();
    const isAr = lang === 'ar';

    const chipsWrap = document.getElementById('owmQuickChips');
    if(chipsWrap){
      chipsWrap.innerHTML = QUICK_CHIPS.map(c =>
        `<a class="owm-chip-btn" href="${c.href}"><span>${c.icon}</span><span>${isAr ? c.ar : c.en}</span></a>`
      ).join('');
    }

    const hub = document.getElementById('owmSuperAppHub');
    if(!hub) return;

    const feedKey = (countryCode.includes('EG') || countryText.includes('مصر') || countryText.toLowerCase().includes('egypt')) ? 'EG' : 'DEFAULT';
    const localItems = LOCAL_FEEDS[feedKey];

    hub.innerHTML = `
      <section class="owm-super-grid-wrap" aria-label="Quick Services">
        <div class="owm-sec-head">
          <h2>${isAr ? 'وصول فوري للقطاعات' : 'Instant Sector Access'}</h2>
          <span class="owm-sec-pill">${isAr ? '620 خدمة • 13 مجالاً' : '620 Services • 13 Domains'}</span>
        </div>
        <div class="owm-super-grid">
          ${SUPER_ITEMS.map(item => `
            <a class="owm-super-item" href="${item.href}">
              <div class="owm-sector-thumb" style="--orb-tint:${item.tint};--orb-glow:${item.glow}">
                <img src="${item.img}" alt="${isAr ? item.ar : item.en}" loading="lazy" onerror="this.onerror=null;this.src='img/services/default.jpg'">
              </div>
              <span>${isAr ? item.ar : item.en}</span>
            </a>
          `).join('')}
        </div>
      </section>

      <section class="owm-carousel-section" aria-label="Trending Deals">
        <div class="owm-sec-head">
          <h2>${isAr ? 'وجهات وعروض رائجة الآن' : 'Trending Destinations & Deals'}</h2>
          <span class="owm-sec-pill">${currency}</span>
        </div>
        <div class="owm-h-carousel">
          ${TRENDING_DEALS.map(d => `
            <a class="owm-deal-card" href="${d.href}">
              <div class="owm-deal-media">
                <img src="${d.img}" alt="${isAr ? d.titleAr : d.titleEn}" loading="lazy" onerror="this.onerror=null;this.src='img/services/default.jpg'">
                <span class="owm-deal-badge">${isAr ? d.badgeAr : d.badgeEn}</span>
                <span class="owm-deal-rating">${d.rating}</span>
              </div>
              <div class="owm-deal-body">
                <h3 class="owm-deal-title">${isAr ? d.titleAr : d.titleEn}</h3>
                <p class="owm-deal-sub">${isAr ? d.subAr : d.subEn}</p>
                <div class="owm-deal-foot">
                  <span class="owm-deal-price">${isAr ? 'تبدأ من ' : 'From '}${formatMoney(d.usd, currency)}</span>
                  <span class="owm-deal-cta">${isAr ? 'استكشف ←' : 'Explore →'}</span>
                </div>
              </div>
            </a>
          `).join('')}
        </div>
      </section>

      <section class="owm-local-feed" aria-label="Localized Recommendations">
        <div class="owm-sec-head">
          <h2>${isAr ? 'مقترح لك حسب موقعك' : 'Recommended for Your Location'}</h2>
          <span class="owm-sec-pill">${countryText}</span>
        </div>
        <div class="owm-local-grid">
          ${localItems.map(it => `
            <a class="owm-local-card" href="${it.href}">
              <img src="${it.img}" alt="${isAr ? it.ar : it.en}" loading="lazy" onerror="this.onerror=null;this.src='img/services/default.jpg'">
              <div class="owm-local-meta">
                <b>${isAr ? it.ar : it.en}</b>
                <small>${isAr ? 'يبدأ من ' : 'From '}${formatMoney(it.usd, currency)}</small>
              </div>
            </a>
          `).join('')}
        </div>
      </section>

      <section class="owm-trust-strip" aria-label="Global Trust">
        <div class="owm-trust-item"><span>🔒</span><strong>256-bit SSL</strong><span>${isAr ? 'حماية الدفع' : 'Secure Pay'}</span></div>
        <div class="owm-trust-item"><span>🌍</span><strong>${isAr ? '196 دولة' : '196 Countries'}</strong><span>${isAr ? 'تغطية عالمية' : 'Global Reach'}</span></div>
        <div class="owm-trust-item"><span>⚡</span><strong>24/7 AI</strong><span>${isAr ? 'دعم ذكي فوري' : 'Instant Support'}</span></div>
      </section>
    `;
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectSuperAppSections();
    document.addEventListener('change', (e) => {
      if(e.target && e.target.tagName === 'SELECT') renderSuperAppHub();
    });
    setTimeout(() => { renderSuperAppHub(); upgradeQuickDomainCards(); }, 600);
    setTimeout(upgradeQuickDomainCards, 1500);
  });
})();
