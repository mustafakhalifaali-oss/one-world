export const locales = ["EN", "ES", "FR", "DE", "JA", "ZH", "KO", "PT"];

export const currencies = {
  EN: "USD",
  ES: "EUR",
  FR: "EUR",
  DE: "EUR",
  JA: "JPY",
  ZH: "SGD",
  KO: "KRW",
  PT: "BRL"
};

export const messages = {
  EN: {
    tagline: "One World. Every Service. Instant Execution.",
    search: "Search 31,500+ services and opportunities",
    explore: "Explore the world",
    sectors: "Global sectors",
    services: "Indexed services",
    domains: "Specialized domains",
    action: "Explore services",
    all: "All services",
    results: "Search results",
    provider: "Become a provider",
    account: "Your account",
    global: "Global marketplace"
  },
  ES: {
    tagline: "Un mundo. Todos los servicios. Ejecución inmediata.",
    search: "Buscar más de 31.500 servicios y oportunidades",
    explore: "Explorar el mundo",
    sectors: "Sectores globales",
    services: "Servicios indexados",
    domains: "Áreas especializadas",
    action: "Explorar servicios",
    all: "Todos los servicios",
    results: "Resultados",
    provider: "Conviértete en proveedor",
    account: "Tu cuenta",
    global: "Mercado global"
  },
  FR: {
    tagline: "Un monde. Tous les services. Exécution immédiate.",
    search: "Rechercher parmi 31 500+ services et opportunités",
    explore: "Explorer le monde",
    sectors: "Secteurs mondiaux",
    services: "Services indexés",
    domains: "Domaines spécialisés",
    action: "Explorer les services",
    all: "Tous les services",
    results: "Résultats",
    provider: "Devenir prestataire",
    account: "Votre compte",
    global: "Marché mondial"
  },
  DE: {
    tagline: "Eine Welt. Jeder Service. Sofortige Umsetzung.",
    search: "Über 31.500 Services und Chancen durchsuchen",
    explore: "Die Welt entdecken",
    sectors: "Globale Branchen",
    services: "Indexierte Services",
    domains: "Spezialisierte Bereiche",
    action: "Services entdecken",
    all: "Alle Services",
    results: "Suchergebnisse",
    provider: "Anbieter werden",
    account: "Ihr Konto",
    global: "Globaler Marktplatz"
  },
  JA: {
    tagline: "ひとつの世界。すべてのサービス。即時実行。",
    search: "31,500以上のサービスと機会を検索",
    explore: "世界を探索",
    sectors: "グローバル産業",
    services: "登録サービス",
    domains: "専門分野",
    action: "サービスを見る",
    all: "すべてのサービス",
    results: "検索結果",
    provider: "プロバイダーになる",
    account: "アカウント",
    global: "グローバル市場"
  },
  ZH: {
    tagline: "一个世界。所有服务。即时执行。",
    search: "搜索超过 31,500 项服务与机会",
    explore: "探索世界",
    sectors: "全球行业",
    services: "已索引服务",
    domains: "专业领域",
    action: "探索服务",
    all: "所有服务",
    results: "搜索结果",
    provider: "成为服务提供商",
    account: "账户",
    global: "全球市场"
  },
  KO: {
    tagline: "하나의 세계. 모든 서비스. 즉시 실행.",
    search: "31,500개 이상의 서비스와 기회 검색",
    explore: "세계 탐색",
    sectors: "글로벌 산업",
    services: "색인 서비스",
    domains: "전문 분야",
    action: "서비스 탐색",
    all: "모든 서비스",
    results: "검색 결과",
    provider: "서비스 제공자 등록",
    account: "내 계정",
    global: "글로벌 마켓플레이스"
  },
  PT: {
    tagline: "Um mundo. Todos os serviços. Execução imediata.",
    search: "Pesquise mais de 31.500 serviços e oportunidades",
    explore: "Explore o mundo",
    sectors: "Setores globais",
    services: "Serviços indexados",
    domains: "Áreas especializadas",
    action: "Explorar serviços",
    all: "Todos os serviços",
    results: "Resultados",
    provider: "Torne-se um fornecedor",
    account: "Sua conta",
    global: "Mercado global"
  }
};

export function getLocaleData(locale = "EN") {
  const key = locales.includes(locale) ? locale : "EN";
  return {
    locale: key,
    currency: currencies[key],
    messages: messages[key]
  };
}

export function formatMoney(amount, locale = "EN") {
  const currency = currencies[locale] || "USD";
  const language = {
    EN: "en-US",
    ES: "es-ES",
    FR: "fr-FR",
    DE: "de-DE",
    JA: "ja-JP",
    ZH: "zh-SG",
    KO: "ko-KR",
    PT: "pt-BR"
  }[locale] || "en-US";

  return new Intl.NumberFormat(language, {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(amount);
}
