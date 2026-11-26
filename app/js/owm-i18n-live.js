(function () {
  if (window.__OWM_I18N_LIVE_V3__) return;
  window.__OWM_I18N_LIVE_V3__ = true;

  const TRANSLATIONS = {
    en: {
      'بوابة الفعاليات العالمية والمجالات الـ 13 (صور محملة محلياً)': 'Global Events & 13 Domains Hub (Local Photos)',
      'الفعاليات والبطولات العالمية': 'Global Events & Championships',
      'صور المجالات الـ 13': '13 Service Domains Gallery',
      'كأس العالم 2030': 'World Cup 2030',
      'إكسبو الرياض 2030': 'Expo Riyadh 2030',
      'أولمبياد لوس أنجلوس 2028': 'LA Olympics 2028',
      'بطولة أوروبا 2028': 'UEFA Euro 2028',
      'عروض الطيران العالمية': 'Global Flight Offers',
      'الفنادق والإقامة': 'Hotels & Stays',
      'الأماكن السياحية والمعالم': 'Tourist Destinations & Landmarks',
      'الطيران والسفر': 'Travel & Aviation',
      'الفنادق والضيافة': 'Hotels & Hospitality',
      'الأطباء والصحة': 'Doctors & Healthcare',
      'العقارات والإنشاءات': 'Real Estate & Construction',
      'التعليم والمنح': 'Education & Scholarships',
      'الوظائف والأعمال': 'Jobs & Careers',
      'الطعام والتوصيل': 'Food & Delivery',
      'الخدمات المهنية': 'Professional Services',
      'تأسيس الشركات': 'Business Setup',
      'المالية والمدفوعات': 'Finance & Payments',
      'التقنية والبرمجيات': 'Tech & Software',
      'التجارة واللوجستيات': 'Trade & Logistics',
      'الفعاليات والإعلام': 'Events & Media',
      'تصفح جميع العروض': 'Browse All Offers',
      'مصفوفة المقارنة': 'Comparison Matrix',
      'الاشتراكات والباقات': 'Subscriptions & Plans',
      'بوابة المزودين': 'Providers Portal',
      'الإعدادات واللغة': 'Settings & Language',
      'الخصوصية والبيانات': 'Privacy & Data',
      'الرئيسية': 'Home',
      'القطاعات (13)': 'Sectors (13)',
      'الخدمات (620)': 'Services (620)',
      'الخيارات (+33K)': 'Options (+33K)',
      'المقارنة': 'Compare',
      'مساحتي': 'Workspace',
      'المال والباقات': 'Money & Plans',
      'المزودون': 'Providers',
      'الحساب والخصوصية': 'Account & Privacy',
      'معرض الخدمات والوجهات الحديثة (36 صورة وخدمة متنوعة)': 'Modern Services & Destinations Gallery (36 Items)',
      'حساب وجلسة المنصة (API v2 / PostgreSQL)': 'Account & Session (API v2 / PostgreSQL)',
      'تسجيل الدخول': 'Sign In',
      'إنشاء حساب جديد': 'Create Account',
      'خروج': 'Sign Out',
      'الخطط وتجهيز الدفع الآمن (Staging Hold — بدون خصم فعلي)': 'Plans & Safe Payment Prep (Staging Hold — No Charge)',
      'حفظ المسودة على الجهاز': 'Save Draft on Device',
      'تصدير ملف المزود': 'Export Provider File',
      'المصادقة والعمليات': 'Authentication & Actions',
      'ملف مزود الخدمة': 'Service Provider Profile'
    },
    fr: {
      'بوابة الفعاليات العالمية والمجالات الـ 13 (صور محملة محلياً)': 'Événements Mondiaux & 13 Domaines (Photos Locales)',
      'الفعاليات والبطولات العالمية': 'Événements et Championnats Mondiaux',
      'صور المجالات الـ 13': 'Galerie des 13 Domaines de Services',
      'كأس العالم 2030': 'Coupe du Monde 2030',
      'إكسبو الرياض 2030': 'Expo Riyad 2030',
      'أولمبياد لوس أنجلوس 2028': 'JO de Los Angeles 2028',
      'بطولة أوروبا 2028': 'Euro 2028',
      'عروض الطيران العالمية': 'Offres de Vols Mondiales',
      'الفنادق والإقامة': 'Hôtels et Séjours',
      'الأماكن السياحية والمعالم': 'Destinations Touristiques et Sites',
      'الطيران والسفر': 'Voyages et Aviation',
      'الفنادق والضيافة': 'Hôtels et Hospitalité',
      'الأطباء والصحة': 'Médecins et Santé',
      'العقارات والإنشاءات': 'Immobilier et Construction',
      'التعليم والمنح': 'Éducation et Bourses',
      'الوظائف والأعمال': 'Emploi et Carrières',
      'الطعام والتوصيل': 'Restauration et Livraison',
      'الخدمات المهنية': 'Services Professionnels',
      'تأسيس الشركات': 'Création d’Entreprise',
      'المالية والمدفوعات': 'Finance et Paiements',
      'التقنية والبرمجيات': 'Technologie et Logiciels',
      'التجارة واللوجستيات': 'Commerce et Logistique',
      'الفعاليات والإعلام': 'Événements et Médias',
      'تصفح جميع العروض': 'Voir Toutes les Offres',
      'مصفوفة المقارنة': 'Matrice de Comparaison',
      'الاشتراكات والباقات': 'Abonnements et Offres',
      'بوابة المزودين': 'Portail Fournisseurs',
      'الإعدادات واللغة': 'Paramètres et Langue',
      'الخصوصية والبيانات': 'Confidentialité et Données',
      'الرئيسية': 'Accueil',
      'القطاعات (13)': 'Secteurs (13)',
      'الخدمات (620)': 'Services (620)',
      'الخيارات (+33K)': 'Options (+33K)',
      'المقارنة': 'Comparer',
      'مساحتي': 'Mon Espace',
      'المال والباقات': 'Finance et Offres',
      'المزودون': 'Fournisseurs',
      'الحساب والخصوصية': 'Compte et Confidentialité',
      'تسجيل الدخول': 'Connexion',
      'إنشاء حساب جديد': 'Créer un Compte',
      'خروج': 'Déconnexion'
    },
    es: {
      'بوابة الفعاليات العالمية والمجالات الـ 13 (صور محملة محلياً)': 'Eventos Globales y 13 Dominios (Fotos Locales)',
      'الفعاليات والبطولات العالمية': 'Eventos y Campeonatos Globales',
      'صور المجالات الـ 13': 'Galería de 13 Dominios de Servicios',
      'كأس العالم 2030': 'Copa Mundial 2030',
      'إكسبو الرياض 2030': 'Expo Riad 2030',
      'أولمبياد لوس أنجلوس 2028': 'JJ. OO. de Los Ángeles 2028',
      'بطولة أوروبا 2028': 'Eurocopa 2028',
      'عروض الطيران العالمية': 'Ofertas de Vuelos Globales',
      'الفنادق والإقامة': 'Hoteles y Estancias',
      'الأماكن السياحية والمعالم': 'Destinos Turísticos y Monumentos',
      'الطيران والسفر': 'Viajes y Aviación',
      'الفنادق والضيافة': 'Hoteles y Hospitalidad',
      'الأطباء والصحة': 'Médicos y Salud',
      'العقارات والإنشاءات': 'Inmobiliaria y Construcción',
      'التعليم والمنح': 'Educación y Becas',
      'الوظائف والأعمال': 'Empleo y Carreras',
      'الطعام والتوصيل': 'Comida y Entrega',
      'الخدمات المهنية': 'Servicios Profesionales',
      'تأسيس الشركات': 'Creación de Empresas',
      'المالية والمدفوعات': 'Finanzas y Pagos',
      'التقنية والبرمجيات': 'Tecnología y Software',
      'التجارة واللوجستيات': 'Comercio y Logística',
      'الفعاليات والإعلام': 'Eventos y Medios',
      'تصفح جميع العروض': 'Ver Todas las Ofertas',
      'مصفوفة المقارنة': 'Matriz de Comparación',
      'الاشتراكات والباقات': 'Suscripciones y Planes',
      'بوابة المزودين': 'Portal de Proveedores',
      'الإعدادات واللغة': 'Ajustes e Idioma',
      'الخصوصية والبيانات': 'Privacidad y Datos',
      'الرئيسية': 'Inicio',
      'القطاعات (13)': 'Sectores (13)',
      'الخدمات (620)': 'Servicios (620)',
      'الخيارات (+33K)': 'Opciones (+33K)',
      'المقارنة': 'Comparar',
      'مساحتي': 'Mi Espacio',
      'المال والباقات': 'Finanzas y Planes',
      'المزودون': 'Proveedores',
      'الحساب والخصوصية': 'Cuenta y Privacidad',
      'تسجيل الدخول': 'Iniciar Sesión',
      'إنشاء حساب جديد': 'Crear Cuenta',
      'خروج': 'Cerrar Sesión'
    },
    de: {
      'بوابة الفعاليات العالمية والمجالات الـ 13 (صور محملة محلياً)': 'Globale Events & 13 Bereiche (Lokale Fotos)',
      'الفعاليات والبطولات العالمية': 'Globale Events & Meisterschaften',
      'صور المجالات الـ 13': 'Galerie der 13 Servicebereiche',
      'كأس العالم 2030': 'WM 2030',
      'إكسبو الرياض 2030': 'Expo Riad 2030',
      'أولمبياد لوس أنجلوس 2028': 'Olympia Los Angeles 2028',
      'بطولة أوروبا 2028': 'EM 2028',
      'عروض الطيران العالمية': 'Globale Flugangebote',
      'الفنادق والإقامة': 'Hotels & Unterkünfte',
      'الأماكن السياحية والمعالم': 'Reiseziele & Sehenswürdigkeiten',
      'الطيران والسفر': 'Reisen & Luftfahrt',
      'الفنادق والضيافة': 'Hotels & Gastgewerbe',
      'الأطباء والصحة': 'Ärzte & Gesundheit',
      'العقارات والإنشاءات': 'Immobilien & Bau',
      'التعليم والمنح': 'Bildung & Stipendien',
      'الوظائف والأعمال': 'Jobs & Karriere',
      'الطعام والتوصيل': 'Essen & Lieferung',
      'الخدمات المهنية': 'Professionelle Dienste',
      'تأسيس الشركات': 'Unternehmensgründung',
      'المالية والمدفوعات': 'Finanzen & Zahlungen',
      'التقنية والبرمجيات': 'Technik & Software',
      'التجارة واللوجستيات': 'Handel & Logistik',
      'الفعاليات والإعلام': 'Events & Medien',
      'تصفح جميع العروض': 'Alle Angebote ansehen',
      'مصفوفة المقارنة': 'Vergleichsmatrix',
      'الاشتراكات والباقات': 'Abos & Tarife',
      'بوابة المزودين': 'Anbieterportal',
      'الإعدادات واللغة': 'Einstellungen & Sprache',
      'الخصوصية والبيانات': 'Datenschutz & Daten',
      'الرئيسية': 'Startseite',
      'القطاعات (13)': 'Sektoren (13)',
      'الخدمات (620)': 'Dienste (620)',
      'الخيارات (+33K)': 'Optionen (+33K)',
      'المقارنة': 'Vergleichen',
      'مساحتي': 'Arbeitsbereich',
      'المال والباقات': 'Finanzen & Tarife',
      'المزودون': 'Anbieter',
      'الحساب والخصوصية': 'Konto & Datenschutz',
      'تسجيل الدخول': 'Anmelden',
      'إنشاء حساب جديد': 'Konto erstellen',
      'خروج': 'Abmelden'
    }
  };

  function detectLang() {
    const saved = localStorage.getItem('owm_ui_lang');
    const sel = document.querySelector('header select, nav select, select[id*="lang"], select[name*="lang"]');
    if (sel) {
      const raw = ((sel.value || '') + ' ' + (sel.options[sel.selectedIndex]?.textContent || '')).toLowerCase();
      if (raw.includes('en') || raw.includes('english') || raw.includes('إنجليز')) return 'en';
      if (raw.includes('fr') || raw.includes('french') || raw.includes('فرنس')) return 'fr';
      if (raw.includes('es') || raw.includes('spanish') || raw.includes('إسبان')) return 'es';
      if (raw.includes('de') || raw.includes('german') || raw.includes('ألمان')) return 'de';
      if (raw.includes('ar') || raw.includes('arabic') || raw.includes('عرب')) return 'ar';
    }
    if (saved && ['ar', 'en', 'fr', 'es', 'de'].includes(saved)) return saved;
    const hLang = (document.documentElement.lang || 'ar').toLowerCase();
    for (const code of ['en', 'fr', 'es', 'de', 'ar']) {
      if (hLang.startsWith(code)) return code;
    }
    return 'ar';
  }

  function applyTranslations() {
    const lang = detectLang();
    localStorage.setItem('owm_ui_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

    const dict = TRANSLATIONS[lang];
    if (!dict || !document.body) return;

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const raw = node.nodeValue;
      if (!raw) continue;
      const trimmed = raw.trim();
      if (trimmed && dict[trimmed]) {
        node.nodeValue = raw.replace(trimmed, dict[trimmed]);
      }
    }
  }

  document.addEventListener('change', (e) => {
    if (e.target && e.target.tagName === 'SELECT') {
      setTimeout(applyTranslations, 80);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(applyTranslations, 250), { once: true });
  } else {
    setTimeout(applyTranslations, 250);
  }
})();
