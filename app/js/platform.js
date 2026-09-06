document.addEventListener("DOMContentLoaded", async () => {
  let services = [];

  try {
    const apiResponse = await fetch('/api/services', {
      headers: { 'Accept': 'application/json' },
      cache: 'no-store'
    });

    if (!apiResponse.ok) {
      throw new Error('API returned HTTP ' + apiResponse.status);
    }

    const payload = await apiResponse.json();
    services = Array.isArray(payload.services) ? payload.services : [];

    if (!services.length) {
      throw new Error('API returned an empty service catalog');
    }

    window.ONE_WORLD_SERVICES = services;
    window.ONE_WORLD_CATALOG = services;
  } catch (error) {
    console.warn('One World API unavailable; using local catalog fallback.', error);
    services = window.ONE_WORLD_CATALOG || window.ONE_WORLD_SERVICES || [];
  }

  const serviceGrid = document.getElementById("serviceGrid");
  const popularRail = document.getElementById("popularRail");
  const categoryRail = document.getElementById("categoryRail");
  const discoverRail = document.getElementById("discoverRail");

  const searchInput = document.getElementById("globalSearch");
  const searchBtn = document.getElementById("searchBtn");
  const searchResults = document.getElementById("searchResults");

  const modal = document.getElementById("modal");
  const modalTitle = document.getElementById("modalTitle");
  const modalText = document.getElementById("modalText");
  const modalIcon = document.getElementById("modalIcon");

  if (!services.length) {
    console.warn("One World: no services loaded.");
  }

  const categoryMeta = {
    travel: ["✈️", "Travel & Mobility"],
    finance: ["💰", "Finance & Economy"],
    business: ["💼", "Work & Business"],
    education: ["🎓", "Education & Knowledge"],
    health: ["🏥", "Health & Care"],
    shopping: ["🛒", "Shopping & Marketplace"],
    services: ["🛠️", "Everyday Services"],
    safety: ["🛡️", "Safety & Assistance"],
    technology: ["💻", "Technology & Communications"],
    community: ["👥", "Community & Family"],
    entertainment: ["🎭", "Entertainment & Culture"],
    information: ["📰", "Information & Media"],
    professional: ["🤝", "Professional Services"],
    documents: ["📄", "Documents & Government"],
    food: ["🍔", "Food & Restaurants"],
    logistics: ["📦", "Delivery & Logistics"],
    transport: ["🚗", "Transportation"],
    opportunities: ["🌍", "Global Opportunities"],
    lifestyle: ["🏃", "Lifestyle & Wellness"],
    government: ["🏛️", "Government"],
    family: ["👨‍👩‍👧", "Family"],
    other: ["◈", "More Services"]
  };

  const featuredIds = [
    "flights",
    "hotels",
    "jobs",
    "education",
    "health",
    "finance",
    "shopping",
    "ai"
  ];

  function esc(value = "") {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function getCategoryMeta(category) {
    return categoryMeta[category] || categoryMeta.other;
  }

  function createServiceCard(service, compact = false) {
    const icon = service.icon || "◈";
    const title = esc(service.name || "Service");
    const description = esc(
      service.description || "Discover this One World service."
    );

    const imagePath = `images/services/${service.id}.jpg`;

    return `
      <article class="service-card ${compact ? "compact" : ""}">
        <div class="service-visual">
          <div class="service-placeholder">${esc(icon)}</div>
          <img
            class="service-image"
            src="${imagePath}"
            alt=""
            loading="lazy"
            onerror="this.style.display='none'"
          >
        </div>

        <div class="service-content">
          <h3>${title}</h3>
          <p>${description}</p>
          <button
            class="service-action"
            data-service="${esc(service.id)}"
          >
            Explore →
          </button>
        </div>
      </article>
    `;
  }

  function renderPopular() {
    const featured = featuredIds
      .map(id => services.find(service => service.id === id))
      .filter(Boolean);

    const remaining = services.filter(service => !featured.includes(service));

    const data = [...featured, ...remaining].slice(0, 12);

    if (popularRail) {
      popularRail.innerHTML = data
        .map(service => createServiceCard(service, true))
        .join("");
    }
  }

  function renderCategories() {
    if (!categoryRail) return;

    const groups = [...new Set(services.map(service => service.category))]
      .filter(Boolean);

    categoryRail.innerHTML = groups.map(category => {
      const [icon, name] = getCategoryMeta(category);
      const count = services.filter(
        service => service.category === category
      ).length;

      return `
        <button
          class="category-card"
          data-category="${esc(category)}"
        >
          <div class="category-icon">${icon}</div>
          <strong>${esc(name)}</strong>
          <span>${count} services</span>
        </button>
      `;
    }).join("");
  }

  function renderDiscover() {
    if (!discoverRail) return;

    const discover = [...services]
      .sort(() => Math.random() - 0.5)
      .slice(0, 12);

    discoverRail.innerHTML = discover
      .map(service => createServiceCard(service, true))
      .join("");
  }

  function renderDirectory(list = services) {
    if (!serviceGrid) return;

    serviceGrid.innerHTML = list
      .map(service => createServiceCard(service))
      .join("");
  }

  function openService(service) {
    if (!modal) return;

    if (modalTitle) {
      modalTitle.textContent = service.name || "One World Service";
    }

    if (modalIcon) {
      modalIcon.textContent = service.icon || "◈";
    }

    if (modalText) {
      modalText.textContent =
        service.description ||
        "This service is part of the One World ecosystem. Provider integrations, live data and transactions will be connected as the platform evolves.";
    }

    modal.classList.add("active");

    window.dispatchEvent(
      new CustomEvent("oneworld:service-selected", {
        detail: service
      })
    );
  }

  function closeModal() {
    modal?.classList.remove("active");
  }

  function searchServices(query) {
    const text = query.trim().toLowerCase();

    if (!text) {
      if (searchResults) {
        searchResults.hidden = true;
        searchResults.innerHTML = "";
      }

      renderDirectory();
      return;
    }

    const results = services.filter(service => {
      return (
        service.name?.toLowerCase().includes(text) ||
        service.description?.toLowerCase().includes(text) ||
        service.category?.toLowerCase().includes(text) ||
        service.imageQuery?.toLowerCase().includes(text)
      );
    });

    renderDirectory(results);

    if (searchResults) {
      searchResults.hidden = false;
      searchResults.innerHTML = `
        <strong>${results.length}</strong>
        ${results.length === 1 ? "service" : "services"} found for
        <strong>${esc(query)}</strong>
      `;
    }

    document.getElementById("allServices")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  document.addEventListener("click", event => {
    const serviceButton = event.target.closest(".service-action");

    if (serviceButton) {
      const service = services.find(
        item => item.id === serviceButton.dataset.service
      );

      if (service) {
        openService(service);
      }

      return;
    }

    const categoryButton = event.target.closest(".category-card");

    if (categoryButton) {
      const category = categoryButton.dataset.category;

      const filtered = services.filter(
        service => service.category === category
      );

      renderDirectory(filtered);

      document.getElementById("allServices")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  });

  searchInput?.addEventListener("input", event => {
    searchServices(event.target.value);
  });

  searchBtn?.addEventListener("click", () => {
    searchServices(searchInput?.value || "");
  });

  document.getElementById("exploreBtn")?.addEventListener("click", () => {
    document.getElementById("popular")?.scrollIntoView({
      behavior: "smooth"
    });
  });

  const openAi = () => {
    if (typeof window.openModal === "function") {
      window.openModal("One World AI");
      return;
    }

    openService({
      id: "ai",
      icon: "🤖",
      name: "One World AI",
      description:
        "Your intelligent assistant for discovering and organizing the next step across One World."
    });
  };

  document.getElementById("aiBtn")?.addEventListener("click", openAi);
  document.getElementById("aiPanelBtn")?.addEventListener("click", openAi);

  document.querySelectorAll("[data-scroll]").forEach(button => {
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.scroll);
      if (!target) return;

      const direction = Number(button.dataset.dir || 1);

      target.scrollBy({
        left: direction * target.clientWidth * 0.75,
        behavior: "smooth"
      });
    });
  });

  document.getElementById("menuBtn")?.addEventListener("click", () => {
    if (typeof window.openModal === "function") {
      window.openModal("One World Menu");
      return;
    }

    openService({
      id: "menu",
      icon: "☰",
      name: "One World Menu",
      description:
        "Navigation, countries, languages, account, support and more."
    });
  });

  document.getElementById("languageBtn")?.addEventListener("click", () => {
    if (typeof window.OneWorldLanguage?.openLanguageModal === "function") {
      window.OneWorldLanguage.openLanguageModal();
      return;
    }

    if (typeof window.openModal === "function") {
      window.openModal("Languages & Countries");
      return;
    }

    openService({
      id: "languages",
      icon: "🌐",
      name: "Languages & Countries",
      description:
        "Choose your language, country, region and local preferences."
    });
  });

  document.getElementById("accountBtn")?.addEventListener("click", () => {
    if (typeof window.openModal === "function") {
      window.openModal("Your One World Account");
      return;
    }

    openService({
      id: "account",
      icon: "👤",
      name: "Your One World Account",
      description:
        "Profile, preferences, saved items, history and future bookings."
    });
  });

  document.getElementById("modalClose")?.addEventListener(
    "click",
    closeModal
  );

  document.querySelector(".modal-backdrop")?.addEventListener(
    "click",
    closeModal
  );

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
  });

  function rerenderLegacyUi() {
    renderPopular();
    renderCategories();
    renderDiscover();
    renderDirectory();
  }

  rerenderLegacyUi();

  window.addEventListener('oneworld:language-changed', rerenderLegacyUi);
  window.addEventListener('ow:languagechange', rerenderLegacyUi);

  console.log(
    `One World: ${services.length} services loaded`
  );
});
