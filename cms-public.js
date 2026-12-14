(() => {
  const content = razomContent;
  const create = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  function copy(selector, value, breakClass) {
    const target = document.querySelector(selector);
    if (!target) return;
    const [first, ...rest] = value.split("\n");
    target.textContent = first;
    for (const line of rest) {
      target.append(breakClass ? create("br", undefined, breakClass) : create("br"), " " + line.trim());
    }
  }
  function linkText(text) {
    const fragment = document.createDocumentFragment();
    let start = 0;
    for (const match of text.matchAll(/\[([^\]\n]+)\]\(((?:https:\/\/|tel:|mailto:)[^\s)]+)\)/g)) {
      const link = create("a", match[1]);
      link.href = match[2];
      fragment.append(text.slice(start, match.index), link);
      start = match.index + match[0].length;
    }
    fragment.append(text.slice(start));
    return fragment;
  }

  const hero = document.querySelector("#hero-title");
  if (hero && hero.textContent !== content.site.heroTitle) copy("#hero-title", content.site.heroTitle);
  copy(".hero-content > p:first-of-type", content.site.heroCopy);
  copy(".final-care-inner h2", content.site.finalTitle);
  copy(".final-care-inner p", content.site.finalCopy);
  copy(".footer-brand p", content.site.footerTagline);

  const publicServices = content.services.items.filter(item => item.listed);
  const footer = document.querySelector('.site-footer nav[aria-label="Our Services"] ul');
  if (footer) {
    const allServices = footer.lastElementChild;
    footer.replaceChildren(...publicServices.map(service => {
      const item = create("li");
      const link = create("a", service.title);
      link.href = servicePageUrl(service.id);
      item.append(link);
      return item;
    }), allServices);
  }

  const areaList = document.querySelector("#county-directory");
  if (areaList) {
    copy(".information-heading .home-section-label", content.areas.label);
    copy(".information-heading h1", content.areas.heading);
    const template = document.querySelector("#county-card-template");
    const builtLinks = [...areaList.querySelectorAll("a")].map(link => link.getAttribute("href"));
    areaList.replaceChildren(...content.areas.items.filter(area => area.inDirectory && area.id !== "riverdale").map(area => {
      const card = template.content.firstElementChild.cloneNode(true);
      const link = card.querySelector("h2 a");
      link.textContent = area.cardTitle || area.name;
      const url = "/service-areas/" + encodeURIComponent(area.id) + "/";
      if (builtLinks.includes(url)) link.href = url;
      else link.replaceWith(document.createTextNode(link.textContent));
      card.querySelector("p").textContent = area.summary;
      card.querySelector("p").hidden = !area.summary;
      return card;
    }));
  }
  const areaPins = document.querySelector(".coverage-counties");
  if (areaPins) {
    copy(".service-areas .home-section-label", content.areas.homeLabel);
    copy("#service-areas-title", content.areas.homeHeading);
    copy(".service-areas .button", content.areas.buttonLabel);
    setSiteImage(document.querySelector(".coverage-map img"), content.areas.mapImage);
    areaPins.replaceChildren(...content.areas.items.filter(area => area.showPin).map(area => {
      const pin = create("li");
      pin.id = "county-" + area.id;
      pin.style.setProperty("--x", area.x + "%");
      pin.style.setProperty("--y", area.y + "%");
      pin.append(create("span", area.name));
      return pin;
    }));
  }
  const servicePicker = document.querySelector('.contact-form select[name="service"]');
  if (servicePicker) {
    const lastChoice = servicePicker.lastElementChild;
    servicePicker.replaceChildren(servicePicker.firstElementChild, ...publicServices.map(item => new Option(item.title)), lastChoice);
  }
  const countyPicker = document.querySelector('.contact-form select[name="county"]');
  if (countyPicker) {
    const counties = content.areas.items.filter(area => area.inContact).map(area => area.name);
    counties.sort((a, b) => a.localeCompare(b, "en"));
    countyPicker.replaceChildren(countyPicker.firstElementChild, ...counties.map(name => new Option(name)));
  }

  const faq = document.querySelector(".faq-directory");
  if (faq) {
    copy(".information-heading p", content.faq.label);
    copy(".information-heading h1", content.faq.heading, "faq-heading-break");
    faq.replaceChildren(...content.faq.categories.map(category => {
      const section = create("section", undefined, "faq-topic");
      const heading = create("h2", category.title);
      heading.id = category.id;
      section.setAttribute("aria-labelledby", heading.id);
      const items = create("div", undefined, "faq-items");
      for (const item of category.items) {
        const details = create("details");
        details.name = "faq-" + category.id;
        const answer = create("p");
        answer.append(linkText(item.answer));
        details.append(create("summary", item.question), answer);
        items.append(details);
      }
      section.append(heading, items);
      return section;
    }));
  }

  const reviews = document.querySelector(".testimonial-track");
  if (reviews) {
    copy(".home-testimonials .home-section-label", content.testimonials.label);
    copy("#testimonials-title", content.testimonials.heading);
    reviews.closest("section").hidden = !content.testimonials.items.length;
    reviews.replaceChildren(...content.testimonials.items.map(review => {
      const item = create("li");
      const card = create(review.url ? "a" : "article", undefined, "testimonial-card");
      if (review.url) {
        card.href = review.url;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.setAttribute("aria-label", "Read the review from " + review.name);
      }
      const quote = create("p");
      quote.append(create("q", review.quote));
      const author = create("div", undefined, "testimonial-author");
      const initials = create("span", review.initials, "testimonial-initials");
      initials.setAttribute("aria-hidden", "true");
      const byline = create("div");
      byline.append(create("strong", review.name), create("span", review.attribution));
      author.append(initials, byline);
      card.append(quote, author);
      item.append(card);
      return item;
    }));
  }

  copy(".blog-index-heading > p", content.blog.label);
  copy(".blog-index-heading h1", content.blog.heading, "blog-heading-break");
  copy(".blog-empty h2", content.blog.emptyHeading);
  copy(".blog-empty p", content.blog.emptyCopy);
  copy(".careers-intro .home-section-label", content.careers.label);
  copy(".careers-intro h1", content.careers.heading);
  copy(".careers-intro p:last-child", content.careers.intro);
  copy(".careers-empty h2", content.careers.emptyHeading);
  copy(".careers-empty p", content.careers.emptyCopy);
  const benefits = document.querySelector(".careers-benefits-grid");
  if (benefits) {
    const templates = [...benefits.children];
    benefits.replaceChildren(...content.careers.benefits.map((benefit,index) => {
      const card = templates[index % templates.length].cloneNode(true);
      card.querySelector("h2").textContent = benefit.title;
      card.querySelector("p").textContent = benefit.copy;
      return card;
    }));
  }
})();
