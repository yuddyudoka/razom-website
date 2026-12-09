function renderServices(content) {
  const section = document.querySelector("#services");
  const grid = section.querySelector(".services-grid");
  const template = document.querySelector("#service-card-template");
  const explore = section.querySelector(".services-cta");
  section.querySelector(".services-label").textContent = content.label;
  section.querySelector("h1, h2").textContent = content.heading;
  if (explore && content.explore) {
    explore.textContent = content.explore.label;
    explore.href = content.explore.href;
  }

  const cards = content.services.map((service) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.href = "service-detail.html?service=" + encodeURIComponent(service.id);
    const image = card.querySelector(".service-photo");
    const title = card.querySelector(".service-title");
    title.id = "service-" + service.id;
    title.textContent = service.title;
    card.setAttribute("aria-labelledby", title.id);
    image.addEventListener("error", () => { image.hidden = true; });
    const arrow = card.querySelector(".service-details img");
    arrow.addEventListener("error", () => { arrow.hidden = true; });
    image.src = service.image.src;
    image.alt = service.image.alt;
    card.querySelector(".service-summary").textContent = service.summary;

    return card;
  });

  grid.replaceChildren(...cards);
  section.hidden = false;
}

const serviceView = document.querySelector("[data-service-view]").dataset.serviceView;
renderServices(serviceView === "directory" ? servicesPageContent : homeServicesContent);
