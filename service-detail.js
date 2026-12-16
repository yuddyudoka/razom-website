function renderDetailFacts(selector, facts) {
  const rows = facts.map(([label, value]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.append(value);
    row.append(term, description);
    return row;
  });
  document.querySelector(selector).replaceChildren(...rows);
}

function renderServiceDetail(service, detail) {
  const image = document.querySelector(".service-detail-photo");
  const route = servicePageUrl(requestedService);
  detailMetadata(service.title + " in Georgia", service.summary, route, {
    "@type": "Service",
    name: service.title,
    description: service.summary,
    provider: { "@type": "Organization", name: "Razom Healthcare" },
    areaServed: { "@type": "AdministrativeArea", name: "Georgia" },
  });
  document.querySelector(".service-detail-intro h1").textContent = service.title;
  document.querySelector(".service-detail-intro p").textContent = service.summary;
  const photo = detail.image?.src ? detail.image : service.image;
  const mobileSource = image.previousElementSibling;
  const mobileImage = mobileServiceImages.get(photo.src);
  if (mobileSource?.tagName === "SOURCE") {
    if (mobileImage) {
      if (mobileSource.getAttribute("srcset") !== mobileImage) mobileSource.srcset = mobileImage;
    } else mobileSource.removeAttribute("srcset");
  }
  const photoSrc = siteImage(photo.src);
  if (image.getAttribute("src") !== photoSrc) image.src = photoSrc;
  image.alt = detail.imageAlt || photo.alt || service.image.alt;
  document.querySelector("#detail-definition").textContent = detail.definitionHeading || "What is " + service.title + " from Razom Healthcare?";
  document.querySelector("[data-definition]").textContent = detail.definition;
  document.querySelector("[data-overview]").replaceChildren(...detail.overview.map((copy) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = copy;
    return paragraph;
  }));
  const pdfFacts = new Map(detail.facts);
  const waivers = "CCSP, SOURCE, ICWP, NOW, COMP, and GAPP";
  const phone = document.createElement("a");
  phone.href = "tel:+17703294102";
  phone.textContent = "+1 (770) 329-4102";
  renderDetailFacts("[data-definition-facts]", [
    ["Provider", "Razom Healthcare, LLC (Georgia-licensed)"],
    ["Service type", detail.serviceType || pdfFacts.get("Service approach")],
    ["Caregivers", pdfFacts.get("Caregiver standards") || "Trained, background-checked caregivers"],
    ["Scheduling", pdfFacts.get("Scheduling") || detail.schedule],
    ["Payment", pdfFacts.get("Funding") || "Private pay and Medicaid waivers (" + waivers + ")"],
    ["Phone", phone],
  ]);
  renderDetailFacts("[data-glance]", detail.facts || [
    ["What it covers", detail.covers],
    ["Who it helps", detail.audience],
    ["Scheduling", "From two hours a day to 24-hour live-in care"],
    ["Caregiver match", "Based on preferences and care needs"],
    ["Coverage", "25 Georgia counties"],
    ["Medicaid accepted", waivers],
  ]);
  document.querySelector("[data-includes]").replaceChildren(...detail.includes.map((item) => {
    const entry = document.createElement("li");
    entry.textContent = item;
    return entry;
  }));
  const boundaries = document.querySelector("[data-boundaries]");
  if (detail.boundaries) {
    boundaries.append(document.createTextNode(detail.boundaries));
    boundaries.hidden = false;
  }
  document.querySelector(".service-detail-body").hidden = false;
  document.querySelector("[data-service-detail]").hidden = false;
}

const requestedService = new URLSearchParams(location.search).get("service") || document.body.dataset.defaultService || location.pathname.match(/^\/services\/([a-z0-9-]+)\/?$/)?.[1];
const serviceDetail = Object.hasOwn(serviceDetailContent, requestedService) ? serviceDetailContent[requestedService] : null;
const catalogService = razomContent.services.items.find((service) => service.id === requestedService && (service.listed || service.id === "personal-care"));
const selectedService = catalogService || (serviceDetail?.image ? serviceDetail : null);

if (selectedService && serviceDetail) {
  renderServiceDetail(selectedService, serviceDetail);
} else {
  noindexUnavailableDetail();
  document.querySelector("[data-service-detail]").hidden = true;
  document.querySelector("[data-service-unavailable]").hidden = false;
}
