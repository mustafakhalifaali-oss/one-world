document.addEventListener("DOMContentLoaded", () => {
  const services = window.ONE_WORLD_SERVICES || [];

  const serviceGrid = document.querySelector("#serviceGrid");
  const searchInput = document.querySelector("#globalSearch");
  const searchResults = document.querySelector("#searchResults");

  function createServiceCard(service) {
    const card = document.createElement("article");
    card.className = "service-card";
    card.dataset.service = service.id;

    card.innerHTML = `
      <div class="service-image">
        <img
          src="images/services/${service.id}.jpg"
          alt="${service.name}"
          loading="lazy"
          onerror="this.parentElement.classList.add('image-placeholder')"
        >
        <span class="service-icon">${service.icon}</span>
      </div>

      <div class="service-content">
        <h3>${service.name}</h3>
        <p>${service.description}</p>

        <button
          class="service-action"
          type="button"
          data-service="${service.id}"
        >
          Explore →
        </button>
      </div>
    `;

    return card;
  }

  function renderServices(list = services) {
    if (!serviceGrid) return;

    serviceGrid.innerHTML = "";

    list.forEach(service => {
      serviceGrid.appendChild(createServiceCard(service));
    });
  }

  function searchServices(query) {
    const text = query.trim().toLowerCase();

    if (!text) {
      if (searchResults) {
        searchResults.innerHTML = "";
        searchResults.hidden = true;
      }

      renderServices();
      return;
    }

    const results = services.filter(service =>
      service.name.toLowerCase().includes(text) ||
      service.description.toLowerCase().includes(text) ||
      service.category.toLowerCase().includes(text)
    );

    renderServices(results);

    if (searchResults) {
      searchResults.hidden = false;

      searchResults.innerHTML = `
        <div class="search-summary">
          ${results.length} service${results.length === 1 ? "" : "s"} found
        </div>
      `;
    }
  }

  if (searchInput) {
    searchInput.addEventListener("input", event => {
      searchServices(event.target.value);
    });
  }

  document.addEventListener("click", event => {
    const button = event.target.closest(".service-action");

    if (!button) return;

    const serviceId = button.dataset.service;
    const service = services.find(item => item.id === serviceId);

    if (!service) return;

    console.log("Selected service:", service);

    window.dispatchEvent(
      new CustomEvent("oneworld:service-selected", {
        detail: service
      })
    );
  });

  renderServices();

  console.log(
    `One World: ${services.length} services loaded`
  );
});
