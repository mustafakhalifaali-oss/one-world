(function () {
  'use strict';

  const LANGUAGES = [
    { code: 'ar', name: 'العربية', native: 'العربية', dir: 'rtl' },
    { code: 'en', name: 'English', native: 'English', dir: 'ltr' },
    { code: 'es', name: 'Español', native: 'Español', dir: 'ltr' },
    { code: 'fr', name: 'Français', native: 'Français', dir: 'ltr' },
    { code: 'pt', name: 'Português', native: 'Português', dir: 'ltr' },
    { code: 'de', name: 'Deutsch', native: 'Deutsch', dir: 'ltr' },
    { code: 'it', name: 'Italiano', native: 'Italiano', dir: 'ltr' },
    { code: 'tr', name: 'Türkçe', native: 'Türkçe', dir: 'ltr' },
    { code: 'zh', name: '中文', native: '中文', dir: 'ltr' },
    { code: 'ja', name: '日本語', native: '日本語', dir: 'ltr' },
    { code: 'ko', name: '한국어', native: '한국어', dir: 'ltr' },
    { code: 'hi', name: 'हिन्दी', native: 'हिन्दी', dir: 'ltr' },
    { code: 'ru', name: 'Русский', native: 'Русский', dir: 'ltr' }
  ];

  const T = {
    en: {
      home: 'Home', explore: 'Explore', categories: 'Categories', about: 'About',
      language: 'Language', account: 'Account', menu: 'Menu',
      eyebrowGlobal: 'GLOBAL DIGITAL PLATFORM', heroTitle1: 'One Platform.', heroTitle2: 'One World.',
      heroSubtitle: 'Travel, work, education, finance, health, shopping, technology and everyday services — organized in one intelligent digital home.',
      secure: 'Secure', connected: 'Connected', global: 'Global', aiPowered: 'AI-powered',
      exploreOneWorld: 'Explore One World →', askAI: '🤖 Ask One World AI',
      liveTravel: 'LIVE TRAVEL', searchLiveFlights: 'Search live flights',
      flightDescription: 'Search real flight offers through One World partners.',
      origin: 'Origin airport code', destination: 'Destination airport code', passengers: 'Passengers',
      searchFlights: 'Search live flights', economy: 'Economy', premiumEconomy: 'Premium Economy', business: 'Business', first: 'First',
      universalSearch: 'UNIVERSAL SEARCH', searchPlaceholder: 'Search flights, hotels, jobs, doctors, education...', search: 'Search',
      oneWorldAI: 'ONE WORLD AI', aiStarting: 'Your intelligent starting point.',
      aiDescription: 'Describe what you need. One World will help you discover the right service, compare options and plan your next step.',
      openAI: 'Open AI →', popular: 'POPULAR', startMatters: 'Start with what matters.',
      previous: 'Previous', next: 'Next', exploreSection: 'EXPLORE', everythingOrganized: 'Everything, organized.',
      discover: 'DISCOVER', moreFrom: 'More from One World.', serviceDirectory: 'SERVICE DIRECTORY',
      exploreAll: 'Explore all One World services.', browseCatalog: 'Browse the complete service catalog by category.', showAll: 'Show all',
      trustSecurity: '🔒 Security-first design', trustGlobal: '🌍 Global-ready architecture', trustAI: '🤖 AI-assisted experiences', trustAPI: '🔌 API-ready platform',
      platform: 'Platform', trust: 'Trust', support: 'Support', services: 'Services',
      security: 'Security', privacy: 'Privacy', accessibility: 'Accessibility', terms: 'Terms',
      helpCenter: 'Help Center', contact: 'Contact', complaints: 'Complaints & Feedback',
      onePlatformAccount: 'One Platform. One Account. One World.',
      chooseLanguage: 'Choose your language', languageDescription: 'Select the language for the One World interface.',
      close: 'Close', continue: 'Continue', loading: 'Loading...', service: 'Service', servicesFound: 'services found', serviceFound: 'service found',
      liveSearch: 'Live Flight Search', openSearch: 'Open search', startNow: 'Start now', start: 'Start now', comingSoon: 'Coming Soon', back: 'Back', oneWorldService: 'One World Service',
      noFlightOffers: 'No live flight offers found.',
      serviceDescription: 'This service is part of the One World ecosystem. Provider integrations and live transactions will be connected as the platform evolves.',
      liveResults: 'live results', source: 'Source', cheapest: 'Cheapest', fastest: 'Fastest', viewBooking: 'View booking', stopsNotSpecified: 'Stops not specified', minutes: 'min', economyShort: 'Economy',
      businessWorkspace: 'Business Workspace', businessUnavailable: 'Business Console unavailable', loadingBusiness: 'Loading business workspace...', liveDiscovery: 'Live Discovery', discoveryDescription: 'Search real places worldwide using your chosen location.', location: 'Location', locationPlaceholder: 'City, country or place', useMyLocation: 'Use my location', noDiscoveryResults: 'No results found for this location.', unnamedPlace: 'Unnamed place', loadMore: 'Load more', locationRequired: 'Enter a city or use your location.', locationUnavailable: 'Location is not available on this device.', locationError: 'Location error', error: 'Error', overview: 'Overview', profile: 'Profile', billing: 'Billing', revenue: 'Revenue', listings: 'Listings', leads: 'Leads', revenueRecords: 'Revenue records', subscription: 'Subscription', active: 'Active', none: 'None', activeBusiness: 'ACTIVE BUSINESS', publishService: 'Publish a Service', createBusinessProfile: 'Create Business Profile', businessName: 'Business name', legalName: 'Legal name', businessCategory: 'Business category', country: 'Country', city: 'City', website: 'Website', businessDescription: 'Business description', createProfile: 'Create Business Profile', platformRevenue: 'Platform revenue', providerAmount: 'Provider amount'
    },
    ar: {
      home: 'الرئيسية', explore: 'استكشف', categories: 'الفئات', about: 'عن المنصة',
      language: 'اللغة', account: 'الحساب', menu: 'القائمة',
      eyebrowGlobal: 'منصة رقمية عالمية', heroTitle1: 'منصة واحدة.', heroTitle2: 'عالم واحد.',
      heroSubtitle: 'السفر والعمل والتعليم والتمويل والصحة والتسوق والتقنية والخدمات اليومية — منظمة في مساحة رقمية ذكية واحدة.',
      secure: 'آمن', connected: 'متصل', global: 'عالمي', aiPowered: 'مدعوم بالذكاء الاصطناعي',
      exploreOneWorld: 'استكشف One World ←', askAI: '🤖 اسأل One World AI',
      liveTravel: 'السفر المباشر', searchLiveFlights: 'ابحث عن رحلات مباشرة',
      flightDescription: 'ابحث عن عروض رحلات حقيقية عبر شركاء One World.',
      origin: 'رمز مطار المغادرة', destination: 'رمز مطار الوصول', passengers: 'المسافرون',
      searchFlights: 'البحث عن الرحلات', economy: 'اقتصادية', premiumEconomy: 'اقتصادية ممتازة', business: 'رجال الأعمال', first: 'الأولى',
      universalSearch: 'البحث الشامل', searchPlaceholder: 'ابحث عن رحلات وفنادق ووظائف وأطباء وتعليم...', search: 'بحث',
      oneWorldAI: 'ONE WORLD AI', aiStarting: 'نقطة انطلاقك الذكية.',
      aiDescription: 'صف ما تحتاج إليه. سيساعدك One World في اكتشاف الخدمة المناسبة ومقارنة الخيارات وتحديد خطوتك التالية.',
      openAI: 'فتح الذكاء الاصطناعي ←', popular: 'الأكثر استخدامًا', startMatters: 'ابدأ بما يهمك.',
      previous: 'السابق', next: 'التالي', exploreSection: 'استكشف', everythingOrganized: 'كل شيء، منظم.',
      discover: 'اكتشف', moreFrom: 'المزيد من One World.', serviceDirectory: 'دليل الخدمات',
      exploreAll: 'استكشف جميع خدمات One World.', browseCatalog: 'تصفح كتالوج الخدمات الكامل حسب الفئة.', showAll: 'عرض الكل',
      trustSecurity: '🔒 تصميم يضع الأمان أولًا', trustGlobal: '🌍 بنية جاهزة للعالم', trustAI: '🤖 تجارب مدعومة بالذكاء الاصطناعي', trustAPI: '🔌 منصة جاهزة لواجهات API',
      platform: 'المنصة', trust: 'الثقة', support: 'الدعم', services: 'الخدمات',
      security: 'الأمان', privacy: 'الخصوصية', accessibility: 'إمكانية الوصول', terms: 'الشروط',
      helpCenter: 'مركز المساعدة', contact: 'اتصل بنا', complaints: 'الشكاوى والملاحظات',
      onePlatformAccount: 'منصة واحدة. حساب واحد. عالم واحد.',
      chooseLanguage: 'اختر لغتك', languageDescription: 'اختر لغة واجهة One World.',
      close: 'إغلاق', continue: 'متابعة', loading: 'جارٍ التحميل...', service: 'خدمة', servicesFound: 'خدمات موجودة', serviceFound: 'خدمة موجودة',
      liveSearch: 'البحث المباشر عن الرحلات', openSearch: 'فتح البحث', startNow: 'ابدأ الآن', start: 'ابدأ الآن', comingSoon: 'قريبًا', back: 'العودة', oneWorldService: 'خدمة One World',
      noFlightOffers: 'لم يتم العثور على عروض رحلات مباشرة.',
      serviceDescription: 'هذه الخدمة جزء من منظومة One World. سيتم ربط مزودي الخدمة والمعاملات المباشرة مع تطور المنصة.',
      liveResults: 'نتائج مباشرة', source: 'المصدر', cheapest: 'الأرخص', fastest: 'الأسرع', viewBooking: 'عرض الحجز', stopsNotSpecified: 'التوقفات غير محددة', minutes: 'دقيقة', economyShort: 'اقتصادية',
      businessWorkspace: 'مساحة الأعمال', businessUnavailable: 'مساحة الأعمال غير متاحة', loadingBusiness: 'جارٍ تحميل مساحة الأعمال...', liveDiscovery: 'اكتشاف مباشر', discoveryDescription: 'ابحث عن الأماكن الحقيقية حول العالم باستخدام موقعك المختار.', location: 'الموقع', locationPlaceholder: 'المدينة أو الدولة أو المكان', useMyLocation: 'استخدم موقعي', noDiscoveryResults: 'لم يتم العثور على نتائج لهذا الموقع.', unnamedPlace: 'مكان بدون اسم', loadMore: 'عرض المزيد', locationRequired: 'أدخل مدينة أو استخدم موقعك.', locationUnavailable: 'الموقع غير متاح على هذا الجهاز.', locationError: 'خطأ في تحديد الموقع', error: 'خطأ', overview: 'نظرة عامة', profile: 'الملف الشخصي', billing: 'الفوترة', revenue: 'الإيرادات', listings: 'القوائم', leads: 'العملاء المحتملون', revenueRecords: 'سجلات الإيرادات', subscription: 'الاشتراك', active: 'نشط', none: 'لا يوجد', activeBusiness: 'نشاط تجاري نشط', publishService: 'نشر خدمة', createBusinessProfile: 'إنشاء ملف أعمال', businessName: 'اسم النشاط التجاري', legalName: 'الاسم القانوني', businessCategory: 'تصنيف النشاط التجاري', country: 'الدولة', city: 'المدينة', website: 'الموقع الإلكتروني', businessDescription: 'وصف النشاط التجاري', createProfile: 'إنشاء ملف أعمال', platformRevenue: 'إيرادات المنصة', providerAmount: 'مبلغ المزود'
    }
  };

  const LOCALE_CATALOGS = window.OneWorldLocaleCatalogs || {};
  for (const item of LANGUAGES) {
    const catalog = LOCALE_CATALOGS[item.code];
    if (catalog) {
      T[item.code] = { ...(T[item.code] || T.en), ...catalog };
    }
  }

  const SERVICE_AR = {"Travel": "السفر", "Flights": "الرحلات الجوية", "Hotels": "الفنادق", "Hospitality": "الضيافة", "Transport & Trips": "النقل والرحلات", "Transportation": "المواصلات", "Relocation": "الانتقال والاستقرار", "Destinations & Places": "الوجهات والأماكن", "Visas & Immigration": "التأشيرات والهجرة", "Parking": "مواقف السيارات", "Local Transport": "النقل المحلي", "Real Estate": "العقارات", "Rent & Buy": "الإيجار والشراء", "Home Services": "خدمات المنزل", "Local Professionals": "المختصون المحليون", "Utilities": "المرافق", "Moving & Relocation": "النقل والانتقال", "Cleaning": "التنظيف", "Repairs & Maintenance": "الإصلاح والصيانة", "Jobs": "الوظائف", "Business": "الأعمال", "Professional Services": "الخدمات المهنية", "Global Opportunities": "الفرص العالمية", "Startups & Entrepreneurship": "الشركات الناشئة وريادة الأعمال", "Finance": "التمويل", "Payments": "المدفوعات", "Banking & Financial Services": "الخدمات المصرفية والمالية", "Budget & Personal Finance": "الميزانية والتمويل الشخصي", "Gold & Metals": "الذهب والمعادن", "Marketplace": "السوق الإلكتروني", "Education & Scholarships": "التعليم والمنح الدراسية", "Knowledge & Learning": "المعرفة والتعلم", "Courses & Skills": "الدورات والمهارات", "Research": "البحث", "Technology": "التقنية", "Books & Resources": "الكتب والموارد", "Languages & Translation": "اللغات والترجمة", "Health": "الصحة", "Doctors": "الأطباء", "Nurses & Home Care": "التمريض والرعاية المنزلية", "Medicines & Pharmacies": "الأدوية والصيدليات", "Mental Wellbeing": "الصحة النفسية والرفاهية", "Dental": "طب الأسنان", "Vision": "البصر", "Medical Services": "الخدمات الطبية", "Safety & Emergency": "السلامة والطوارئ", "Emergency Assistance": "المساعدة في حالات الطوارئ", "Legal Services": "الخدمات القانونية", "Government": "الحكومة", "Visas & Documents": "التأشيرات والوثائق", "Security & Privacy": "الأمان والخصوصية", "Crisis & Disaster Assistance": "المساعدة في الأزمات والكوارث", "Food & Restaurants": "الطعام والمطاعم", "Shopping": "التسوق", "Groceries": "البقالة", "Food Delivery": "توصيل الطعام", "Fashion": "الأزياء", "Electronics": "الإلكترونيات", "Home & Household": "المنزل والأدوات المنزلية", "Baby & Children": "الأطفال والرضع", "Beauty & Personal Care": "الجمال والعناية الشخصية", "Delivery": "التوصيل", "Creative Services": "الخدمات الإبداعية", "Repairs": "الإصلاحات", "Moving": "النقل", "Photography": "التصوير", "Printing & Documents": "الطباعة والوثائق", "Telecommunications": "الاتصالات", "Internet": "الإنترنت", "Cloud & Digital Services": "الخدمات السحابية والرقمية", "Software & Tools": "البرمجيات والأدوات", "One World AI": "مساعد One World AI", "Cybersecurity": "الأمن السيبراني", "Connectivity": "الاتصال", "Community": "المجتمع", "Family": "الأسرة", "Children": "الأطفال", "Elderly Care": "رعاية كبار السن", "Relationships & Social Life": "العلاقات والحياة الاجتماعية", "Pets": "الحيوانات الأليفة", "Sports & Fitness": "الرياضة واللياقة", "Sports": "الرياضة", "Entertainment": "الترفيه", "Movies & Media": "الأفلام والإعلام", "Music": "الموسيقى", "Arts & Culture": "الفنون والثقافة", "Gaming": "الألعاب", "Events": "الفعاليات", "Leisure & Activities": "الترفيه والأنشطة", "Environment": "البيئة", "Recycling": "إعادة التدوير", "Sustainability": "الاستدامة", "Nature": "الطبيعة", "Clean Energy": "الطاقة النظيفة", "Agriculture & Food Systems": "الزراعة والنظم الغذائية", "Animals & Wildlife": "الحيوانات والحياة البرية", "Countries & Languages": "الدول واللغات", "Nearby": "بالقرب منك", "Translation": "الترجمة", "Currency & Exchange": "العملات والصرف", "Time Zones": "المناطق الزمنية", "Weather": "الطقس", "Maps & Locations": "الخرائط والمواقع", "Information": "المعلومات", "News": "الأخبار"};

  const CATEGORY_AR = {
    'Travel & Mobility': 'السفر والتنقل',
    'Living & Housing': 'المنزل والسكن',
    'Work & Economy': 'العمل والاقتصاد',
    'Education & Knowledge': 'التعليم والمعرفة',
    'Health & Care': 'الصحة والرعاية',
    'Safety & Assistance': 'السلامة والمساعدة',
    'Food & Shopping': 'الطعام والتسوق',
    'Everyday Services': 'الخدمات اليومية',
    'Technology & Communications': 'التقنية والاتصالات',
    'Community & Family': 'المجتمع والأسرة',
    'Entertainment & Culture': 'الترفيه والثقافة',
    'Environment & World': 'البيئة والعالم',
    'Global Services': 'الخدمات العالمية'
  };


  // All 13 locale catalogs contain the complete base UI surface. Keep the set data-driven
  // so adding a locale requires completing its catalog rather than editing runtime logic.
  const CATALOG_BASE_KEYS = new Set(Object.keys(LOCALE_CATALOGS.en || {}));
  const SUPPORTED_FULL_UI = new Set(
    Object.entries(LOCALE_CATALOGS)
      .filter(([, catalog]) => CATALOG_BASE_KEYS.size > 0 && CATALOG_BASE_KEYS.size === Object.keys(catalog || {}).length && [...CATALOG_BASE_KEYS].every(key => Object.prototype.hasOwnProperty.call(catalog, key)))
      .map(([code]) => code)
  );
  const SERVICE_TRANSLATIONS = window.OneWorldServiceTranslations || {};
  const STORAGE_KEY = 'one_world_language';

  function getMeta(code) {
    return LANGUAGES.find(item => item.code === code) || LANGUAGES[1];
  }

  function getLanguage() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.some(item => item.code === stored)) return stored;
    return 'en';
  }

  function t(key, lang = getLanguage()) {
    const requestedCatalog = LOCALE_CATALOGS[lang]?.[key];
    if (requestedCatalog != null) return requestedCatalog;
    const requested = T[lang]?.[key];
    if (requested != null) return requested;
    const catalogFallback = LOCALE_CATALOGS.en?.[key];
    if (catalogFallback != null) return catalogFallback;
    return T.en[key] ?? key;
  }

  const DOMAIN_T = {
    travel: { en: 'Travel & Mobility', ar: 'السفر والتنقل' },
    home: { en: 'Home & Housing', ar: 'المنزل والسكن' },
    work: { en: 'Work & Economy', ar: 'العمل والاقتصاد' },
    education: { en: 'Education & Knowledge', ar: 'التعليم والمعرفة' },
    health: { en: 'Health & Care', ar: 'الصحة والرعاية' },
    safety: { en: 'Safety & Emergency', ar: 'السلامة والطوارئ' },
    food: { en: 'Food & Shopping', ar: 'الطعام والتسوق' },
    daily: { en: 'Daily Services', ar: 'الخدمات اليومية' },
    technology: { en: 'Telecom & Tech', ar: 'الاتصالات والتقنية' },
    community: { en: 'Community & Family', ar: 'المجتمع والأسرة' },
    entertainment: { en: 'Entertainment & Culture', ar: 'الترفيه والثقافة' },
    environment: { en: 'Environment & Sustainability', ar: 'البيئة والاستدامة' },
    global: { en: 'Global Services', ar: 'الخدمات العالمية' }
  };

  function translateDomain(domain, lang = getLanguage()) {
    const entry = DOMAIN_T[domain];
    return entry?.[lang] || entry?.en || domain;
  }

  function serviceText(service, field) {
    if (!service) return '';
    const lang = getLanguage();
    const translations =
      SERVICE_TRANSLATIONS[service.id]?.[lang]
      || service.i18n?.[lang];

    if (translations?.[field]) return translations[field];
    if (lang === 'ar' && field === 'name') {
      return SERVICE_AR[service.name] || service.name || '';
    }
    if (lang === 'ar' && field === 'description') {
      const name = SERVICE_AR[service.name] || service.name || t('service');
      return `${name} عبر One World.`;
    }
    if (lang === 'ar' && field === 'category') {
      return CATEGORY_AR[service.category] || service.category || '';
    }
    return service[field] || '';
  }

  function setNode(node, value) {
    if (!node) return;
    node.textContent = value;
  }

  function apply() {
    const lang = getLanguage();
    const meta = getMeta(lang);
    const effective = SUPPORTED_FULL_UI.has(lang) ? lang : 'en';

    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
    document.body.dataset.language = lang;
    document.body.dataset.effectiveLanguage = effective;

    document.querySelectorAll('[data-i18n]').forEach(node => {
      const key = node.dataset.i18n;
      setNode(node, t(key, effective));
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(node => {
      node.setAttribute('placeholder', t(node.dataset.i18nPlaceholder, effective));
    });

    document.querySelectorAll('[data-i18n-aria-label]').forEach(node => {
      node.setAttribute('aria-label', t(node.dataset.i18nAriaLabel, effective));
    });

    document.title = 'One World Matrix';
  }

  function setLanguage(code) {
    if (!LANGUAGES.some(item => item.code === code)) return;
    localStorage.setItem(STORAGE_KEY, code);
    apply();
    window.dispatchEvent(new CustomEvent('oneworld:language-changed', { detail: { language: code } }));
    window.dispatchEvent(new CustomEvent('ow:languagechange', { detail: { language: code } }));
    closeLanguageModal();
  }

  function closeLanguageModal() {
    document.querySelector('#owLanguageModal')?.remove();
  }

  function openLanguageModal() {
    closeLanguageModal();
    const current = getLanguage();
    const modal = document.createElement('div');
    modal.id = 'owLanguageModal';
    modal.className = 'modal active';
    modal.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="owLanguageTitle">
        <button class="modal-close" type="button" data-close aria-label="${t('close')}">×</button>
        <div id="modalIcon" class="modal-icon">🌐</div>
        <div class="eyebrow">ONE WORLD</div>
        <h2 id="owLanguageTitle">${t('chooseLanguage')}</h2>
        <p>${t('languageDescription')}</p>
        <div class="ow-language-grid">
          ${LANGUAGES.map(item => `
            <button type="button" class="ow-language-option ${item.code === current ? 'active' : ''}" data-language="${item.code}">
              ${item.native}
            </button>
          `).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('[data-close]')?.addEventListener('click', closeLanguageModal);
    modal.querySelector('.modal-backdrop')?.addEventListener('click', closeLanguageModal);
    modal.querySelectorAll('[data-language]').forEach(button => {
      button.addEventListener('click', () => setLanguage(button.dataset.language));
    });
  }

  window.OneWorldLanguage = { LANGUAGES, getLanguage, setLanguage, openLanguageModal, closeLanguageModal };
  window.OneWorldI18n = { t, serviceText, translateDomain, apply, getLanguage };

  document.addEventListener('DOMContentLoaded', apply);
})();
