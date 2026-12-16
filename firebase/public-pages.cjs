const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const areaCopy = require("../content/area-pages.json");
const { describeArea } = require("../area-page.js");
const origin = "https://razom-healthcare-llc.web.app";
const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const slug = value => /^[a-z0-9-]+$/.test(value);
const areaUrl = id => "/service-areas/" + id + "/";
const serviceUrl = id => "/services/" + id + "/";

function addMetadata(html, title, description, route) {
  const tags = {
    description: description, "og:title": title, "og:description": description, "og:url": origin + route
  };
  html = html.replace(/<title>[\s\S]*?<\/title>/, "<title>" + escape(title) + "</title>");
  html = html.replace(/\s*<link rel="canonical"[^>]*>/g, "");
  for (const [tag, value] of Object.entries(tags)) {
    html = html.replace(new RegExp('\\s*<meta (?:name|property)="' + tag + '"[^>]*>', "g"), "");
    html = html.replace("</head>", '  <meta ' + (tag === "description" ? 'name' : 'property') + '="' + tag + '" content="' + escape(value) + '">\n</head>');
  }
  return html.replace("</head>", '  <link rel="canonical" href="' + origin + route + '">\n</head>');
}

function renderPublicPages(root, output, content) {
  const read = file => fs.readFileSync(path.join(output, file), "utf8");
  const write = (file, html) => {
    const destination = path.join(output, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, html);
  };
  const shell = fs.readFileSync(path.join(root, "site-shell.js"), "utf8");
  const markup = vm.runInNewContext(shell.slice(shell.indexOf("const sharedMarkup"), shell.indexOf("function servicePageUrl")) + "\nsharedMarkup");
  const fillSlots = html => html
    .replace("</head>", '  <script>document.documentElement.classList.add("has-site-scripts");</script>\n</head>')
    .replace(/<div data-site-part="([^"]+)"><\/div>/g, (_, key) =>
    '<div data-site-part="' + key + '" style="display:contents">' + markup[key] + '</div>');
  const listed = content.services.items.filter(item => item.listed && slug(item.id));
  const imageSources = vm.runInNewContext(shell.slice(shell.indexOf("const optimizedImageSources"), shell.indexOf("function restoreOriginalImage")) + "\noptimizedImageSources");
  const serviceCard = service => '<a class="service-card" href="' + serviceUrl(service.id) + '"><span class="service-media"><img class="service-photo" src="' + escape(imageSources.get(service.image.src) || service.image.src) + '" data-original-src="' + escape(service.image.src) + '" alt="' + escape(service.image.alt) + '" loading="lazy"></span><span class="service-title">' + escape(service.title) + '</span><span class="service-summary">' + escape(service.summary) + '</span></a>';

  for (const file of ["index.html", "services.html"]) {
    const home = file === "index.html";
    const services = home ? listed.filter(item => item.featured) : listed;
    let html = fillSlots(read(file))
      .replace(/(data-service-view="[^"]+") hidden/, "$1")
      .replace('<p class="services-label"></p>', '<p class="services-label">' + escape(home ? content.services.homeLabel : content.services.label) + '</p>')
      .replace(/(id="services-title">)(<\/h[12]>)/, (_, start, end) => start + escape(home ? content.services.homeHeading : content.services.heading) + end)
      .replace('id="service-cards"></div>', 'id="service-cards">' + services.map(serviceCard).join("") + '</div>');
    if (home) {
      const pins = content.areas.items.filter(area => area.showPin).map(area =>
        '<li style="--x:' + Number(area.x) + '%;--y:' + Number(area.y) + '%"><span>' + escape(area.name) + '</span></li>');
      html = html.replace('aria-label="Featured Georgia counties"></ul>', 'aria-label="Featured Georgia counties">' + pins.join("") + '</ul>')
        .replace('id="testimonial-track"></ul>', 'id="testimonial-track">' + content.testimonials.items.map(review => '<li><article class="testimonial-card"><p><q>' + escape(review.quote) + '</q></p><p>' + escape(review.name) + '</p></article></li>').join("") + '</ul>')
        .replace('<a class="button services-cta"></a>', '<a class="button services-cta" href="/services.html">' + escape(content.services.buttonLabel) + '</a>');
    }
    write(file, html);
  }
  const areas = content.areas.items.filter(area => area.inDirectory && slug(area.id) && areaCopy[area.id]);
  const directory = read("service-areas.html");
  const countyTemplate = directory.match(/<template id="county-card-template">([\s\S]*?)<\/template>/)[1];
  const countyCards = areas.filter(area => area.id !== "riverdale").map(area => countyTemplate
    .replace(/<h2><a href="[^"]+">[^<]*<\/a><\/h2>/, () => '<h2><a href="' + areaUrl(area.id) + '">' + escape(area.cardTitle || area.name) + '</a></h2>')
    .replace(/<p>[^<]*<\/p>/, () => area.summary ? "<p>" + escape(area.summary) + "</p>" : "<p hidden></p>"));
  write("service-areas.html", fillSlots(directory.replace('role="list"></ul>', 'role="list">' + countyCards.join("") + '</ul>')));
  const serviceTemplate = read("service-detail.html");
  const contactPanel = serviceTemplate.match(/<aside class="service-detail-contact"[\s\S]*?<\/aside>/)[0];
  const areaTemplate = directory
    .replace("<head>", '<head>\n  <base href="/">')
    .replace("</head>", '  <link rel="stylesheet" href="/service-detail.css">\n</head>')
    .replace(/<body data-page="[^"]+">/, '<body data-page="service-areas-page">')
    .replace(/  <script src="(?:cms-public\.js|service-areas\.js)"[^>]*><\/script>\r?\n/g, "")
    .replace(/(data-page-scripts=")[^"]+"/, '$1/area-page.js"');
  const usesCloud = areaTemplate.includes('src="cloud-public.js"');
  for (const area of areas) {
    const { place, heading, title, description, body } = describeArea(area, areaCopy[area.id]);
    const route = areaUrl(area.id);
    let html = areaTemplate.replace(/<main>[\s\S]*?<\/main>/,
      '<main data-area-detail="' + area.id + '"><header class="information-heading area-detail-heading page-width"><p class="home-section-label">~Service Areas</p><h1>' + escape(heading) + '</h1></header>' +
      '<div class="service-detail-body area-detail page-width"><article class="area-detail-article">' + body + '</article>' +
      contactPanel + '</div>' +
      '<div data-site-part="finalCare"></div></main>');
    if (!usesCloud) html = html.replace("</head>", '  <script src="/area-page.js" defer></script>\n</head>');
    html = addMetadata(fillSlots(html), title, description, route);
    const schema = { "@context": "https://schema.org", "@type": "Service", name: "In-home care in " + place,
      url: origin + route, description, provider: { "@id": origin + "/#organization", name: "Razom Healthcare" },
      areaServed: { "@type": area.id === "riverdale" ? "City" : "AdministrativeArea", name: place } };
    html = html.replace("</head>", '<script id="area-schema" type="application/ld+json">' + JSON.stringify(schema).replaceAll("<", "\\u003c") + '</script>\n</head>');
    write(route.slice(1) + "index.html", html);
  }
  // Clean service landing URLs have useful HTML before the CMS script adds detail.
  write("service-detail.html", serviceTemplate.replace("<head>", '<head>\n  <base href="/">'));
  for (const service of content.services.items.filter(item => (item.listed || item.id === "personal-care") && slug(item.id))) {
    const route = serviceUrl(service.id);
    const photo = service.detail?.image?.src ? service.detail.image : service.image;
    const optimizedPhoto = "assets/web/" + path.posix.basename(photo.src) + ".webp";
    const mobilePhoto = optimizedPhoto.replace(/\.webp$/, ".mobile.webp");
    const photoSrc = fs.existsSync(path.join(output, optimizedPhoto)) ? optimizedPhoto : photo.src;
    const imageAlt = service.detail?.imageAlt || photo.alt || service.image.alt;
    const html = addMetadata(serviceTemplate.replace("<head>", '<head>\n  <base href="/">')
      .replace('<body data-page="service-detail">', '<body data-page="service-detail" data-default-service="' + service.id + '">')
      .replace('<div data-service-detail hidden>', '<div data-service-detail>')
      .replace('<div class="service-detail-body page-width">', '<noscript><p class="page-width">' +
        escape(service.detail?.definition || "") + '</p></noscript><div class="service-detail-body page-width" hidden>')
      .replace('<h1></h1>', () => '<h1>' + escape(service.title) + '</h1>')
      .replace('<p></p>', () => '<p>' + escape(service.summary) + '</p>')
      .replace('<img class="service-detail-photo"', () => '<img class="service-detail-photo" src="' + escape(photoSrc) + '"')
      .replace(/(<img class="service-detail-photo"[^>]*\balt=)""/, (_, prefix) => prefix + '"' + escape(imageAlt) + '"')
      .replace('<source media="(max-width: 767px)">', () => fs.existsSync(path.join(output, mobilePhoto)) ?
        '<source media="(max-width: 767px)" srcset="' + escape(mobilePhoto) + '">' : '<source media="(max-width: 767px)">'),
      service.title + " in Georgia | Razom Healthcare", service.summary, route);
    const schema = { "@context": "https://schema.org", "@type": "Service", name: service.title,
      url: origin + route, description: service.summary, provider: { "@id": origin + "/#organization" },
      areaServed: { "@type": "AdministrativeArea", name: "Georgia" } };
    write(route.slice(1) + "index.html", fillSlots(html.replace("</head>", '<script id="detail-schema" type="application/ld+json">' + JSON.stringify(schema).replaceAll("<", "\\u003c") + '</script>\n</head>')));
  }
  return areas.map(area => areaUrl(area.id));
}

module.exports = { renderPublicPages, areaUrl, serviceUrl };
