(() => {
  const escape = value => String(value ?? "").replace(/[&<>"']/g, char =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

  function describeArea(area, fallback) {
    const detail = area.detail || {};
    const place = area.name + ", Georgia";
    const heading = detail.heading || "In-Home Care in " + place;
    const overview = detail.overview?.length ? detail.overview : [fallback];
    const introduction = overview.filter(Boolean);
    const rawDescription = "In-home care in " + place + ". " + (introduction[0] || "");
    const description = detail.metaDescription || (rawDescription.length <= 155 ? rawDescription :
      rawDescription.slice(0, rawDescription.lastIndexOf(" ", 152)).replace(/[.,]$/, "") + "…");
    const paragraphs = values => values.filter(Boolean).map(value => "<p>" + escape(value) + "</p>").join("");
    const services = (detail.services || []).filter(Boolean);
    const reasons = (detail.reasons || []).filter(item => item.title && item.copy);
    const questions = (detail.faq || []).filter(item => item.question && item.answer);
    const steps = (detail.steps || []).filter(Boolean);
    const body = paragraphs([detail.introduction]) + "<h2>" + escape(detail.overviewHeading || "Care services in " + area.name) + "</h2>" +
      paragraphs(introduction) +
      (detail.context ? "<h2>" + escape(detail.contextHeading || "Local home care") + "</h2>" + paragraphs([detail.context]) : "") +
      (services.length ? "<h2>" + escape(detail.servicesHeading || "Home care services") + "</h2>" +
        paragraphs([detail.servicesIntro]) + "<ul>" + services.map(item => "<li>" + escape(item) + "</li>").join("") + "</ul>" : "") +
      (reasons.length ? "<h2>" + escape(detail.reasonsHeading || "Why choose Razom") + "</h2>" +
        paragraphs([detail.reasonsIntro]) + "<dl>" + reasons.map(item =>
          "<div><dt>" + escape(item.title) + "</dt><dd>" + escape(item.copy) + "</dd></div>").join("") + "</dl>" : "") +
      (detail.audience ? "<h2>Who this can help</h2>" + paragraphs([detail.audience]) : "") +
      (steps.length ? "<h2>" + escape(detail.stepsHeading || "Getting started") + "</h2><ol>" + steps.map(step => "<li>" + escape(step) + "</li>").join("") + "</ol>" : "") +
      (questions.length ? '<section class="county-faq" aria-labelledby="county-faq-title"><h2 id="county-faq-title">Frequently asked questions</h2><div class="faq-items">' + questions.map(item => '<details name="county-faq"><summary>' + escape(item.question) + "</summary><p>" + escape(item.answer) + "</p></details>").join("") + "</div></section>" : "") +
      (!steps.length && !services.length && !reasons.length ? "<h2>Discuss care at home</h2><p>During your free consultation, we can confirm availability and discuss the support your household needs.</p>" : "") +
      '<p><a href="/services.html">Explore home care services</a> · <a href="/service-areas.html">View all service areas</a></p>';
    return { heading, body, description, title: detail.metaTitle || "In-Home Care in " + place + " | Razom", place };
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { describeArea };
    return;
  }

  const page = document.querySelector("[data-area-detail]");
  const area = razomContent.areas.items.find(item => item.id === page?.dataset.areaDetail);
  if (!area) return;
  if (area.detail && Object.values(area.detail).some(value => Array.isArray(value) ? value.length : value)) {
    const currentIntro = page.querySelector(".area-detail-article > p")?.textContent;
    const detail = describeArea(area, currentIntro);
    page.querySelector("h1").textContent = detail.heading;
    page.querySelector(".area-detail-article").innerHTML = detail.body;
    document.title = detail.title;
    document.querySelector('meta[name="description"]').content = detail.description;
    document.querySelector('meta[property="og:title"]').content = detail.title;
    document.querySelector('meta[property="og:description"]').content = detail.description;
    const schema = document.querySelector("#area-schema");
    const data = JSON.parse(schema.textContent);
    data.name = "In-home care in " + detail.place;
    data.description = detail.description;
    data.areaServed.name = detail.place;
    schema.textContent = JSON.stringify(data);
  }
  document.querySelector(".final-care-inner h2").textContent = razomContent.site.finalTitle;
  document.querySelector(".final-care-inner p").textContent = razomContent.site.finalCopy;
})();
