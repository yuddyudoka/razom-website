// Keep saved CMS paths compatible while serving smaller public images.
const optimizedImageSources = new Map([
  ["assets/blog-independence.jpg", "assets/web/blog-independence.jpg.webp"],
  ["assets/blog-provider.jpg", "assets/web/blog-provider.jpg.webp"],
  ["assets/blog-recovery.jpg", "assets/web/blog-recovery.jpg.webp"],
  ["assets/appointments-escort-detail.jpg", "assets/web/appointments-escort-detail.jpg.webp"],
  ["assets/appointments-escort.png", "assets/web/appointments-escort.png.webp"],
  ["assets/care-benefits.png", "assets/web/care-benefits.png.webp"],
  ["assets/care-support.png", "assets/web/care-support.png.webp"],
  ["assets/careers-banner.png", "assets/web/careers-banner.png.webp"],
  ["assets/companion-care.png", "assets/web/companion-care.png.webp"],
  ["assets/dotted-service-map.png", "assets/web/dotted-service-map.png.webp"],
  ["assets/final-care.png", "assets/web/final-care.png.webp"],
  ["assets/home-care.png", "assets/web/home-care.png.webp"],
  ["assets/light-housekeeping.png", "assets/web/light-housekeeping.png.webp"],
  ["assets/live-in-home-care.png", "assets/web/live-in-home-care.png.webp"],
  ["assets/medication-management-detail.jpg", "assets/web/medication-management-detail.jpg.webp"],
  ["assets/medication-management.png", "assets/web/medication-management.png.webp"],
  ["assets/process-care.png", "assets/web/process-care.png.webp"],
  ["assets/revised-service-map.png", "assets/web/revised-service-map.png.webp"],
  ["assets/senior-care-detail.jpg", "assets/web/senior-care-detail.jpg.webp"],
  ["assets/senior-care.png", "assets/web/senior-care.png.webp"],
  ["assets/service-area-card.png", "assets/web/service-area-card.png.webp"],
  ["assets/service-map-light.png", "assets/web/service-map-light.png.webp"],
  ["assets/services-banner.png", "assets/web/services-banner.png.webp"],
]);
const siteImage = (source) => optimizedImageSources.get(source) || source;

function restoreOriginalImage(image) {
  const original = image.dataset.originalSrc;
  if (!original) return;
  delete image.dataset.originalSrc;
  image.removeAttribute("srcset");
  image.removeAttribute("sizes");
  image.src = original;
}

function setSiteImage(image, original) {
  const source = siteImage(original);
  if (image.getAttribute("src") === original || image.getAttribute("src") === source) return;
  if (source !== original) image.dataset.originalSrc = original;
  else delete image.dataset.originalSrc;
  image.src = source;
}

document.addEventListener("error", ({ target }) => {
  if (target instanceof HTMLImageElement) restoreOriginalImage(target);
}, true);

for (const image of document.querySelectorAll("img[data-original-src]")) {
  if (image.complete && !image.naturalWidth) restoreOriginalImage(image);
}
const mobileServiceImages = new Map([
  ["assets/companion-care.png", "assets/web/companion-care.png.mobile.webp"],
  ["assets/live-in-home-care.png", "assets/web/live-in-home-care.png.mobile.webp"],
  ["assets/light-housekeeping.png", "assets/web/light-housekeeping.png.mobile.webp"],
  ["assets/medication-management-detail.jpg", "assets/web/medication-management-detail.jpg.mobile.webp"],
  ["assets/senior-care-detail.jpg", "assets/web/senior-care-detail.jpg.mobile.webp"],
  ["assets/appointments-escort-detail.jpg", "assets/web/appointments-escort-detail.jpg.mobile.webp"],
]);

const sharedMarkup = {
  careProcess: "<section class=\"care-process\" id=\"care-process\" aria-labelledby=\"care-process-title\">\n      <div class=\"care-process-layout page-width\">\n        <div class=\"care-process-heading\">\n          <p class=\"care-process-label\">~Our Process</p>\n          <h2 id=\"care-process-title\">Simple Steps Toward Better Care</h2>\n        </div>\n        <figure class=\"care-process-media\">\n          <img src=\"assets/web/process-care.png.webp\" data-original-src=\"assets/process-care.png\" width=\"1216\" height=\"1200\" alt=\"A woman standing at an open doorway overlooking a garden\" loading=\"lazy\">\n        </figure>\n        <ol class=\"care-process-steps\" role=\"list\">\n          <li>\n            <h3>Call or Request a Callback</h3>\n            <p>Call <a href=\"tel:+17703294102\">+1 (770) 329-4102</a> or <button class=\"inline-callback\" type=\"button\" data-callback>request a callback</button> to talk with our care team.</p>\n          </li>\n          <li>\n            <h3>Free Consultation</h3>\n            <p>Tell us about your loved one’s needs, daily routine, and the kind of help you’re looking for. We’ll answer your questions and talk through your options.</p>\n          </li>\n          <li>\n            <h3>In-Home Assessment</h3>\n            <p>If an assessment is needed, we’ll explain what to expect and help arrange it. For private-pay clients, a nurse assessment may carry a separate fee.</p>\n          </li>\n          <li>\n            <h3>Personalized Care Plan</h3>\n            <p>We’ll review any existing care plan and work with you to confirm what support is needed and when it fits into your loved one’s routine.</p>\n          </li>\n          <li>\n            <h3>Care Begins</h3>\n            <p>Once intake is complete and care arrangements are confirmed, your caregiver can begin providing support at home.</p>\n          </li>\n        </ol>\n      </div>\n    </section>",
  metrics: "<section class=\"metrics\" aria-label=\"Razom Healthcare in numbers\">\n      <dl class=\"metrics-list page-width\">\n        <div class=\"metric\">\n          <dt>Established in Georgia</dt>\n          <dd><span class=\"metric-value\" aria-hidden=\"true\">2016</span><span class=\"visually-hidden\">2016</span></dd>\n        </div>\n        <div class=\"metric\">\n          <dt>Years Of Home Care</dt>\n          <dd><span class=\"metric-value\" aria-hidden=\"true\">10+</span><span class=\"visually-hidden\">10+</span></dd>\n        </div>\n        <div class=\"metric\">\n          <dt>Home Services</dt>\n          <dd><span class=\"metric-value\" aria-hidden=\"true\">6+</span><span class=\"visually-hidden\">6+</span></dd>\n        </div>\n        <div class=\"metric\">\n          <dt>Georgia Counties Served</dt>\n          <dd><span class=\"metric-value\" aria-hidden=\"true\">25</span><span class=\"visually-hidden\">25</span></dd>\n        </div>\n      </dl>\n    </section>",
  testimonials: "<section class=\"home-testimonials page-width\" aria-labelledby=\"testimonials-title\">\n      <p class=\"home-section-label\">~Testimonials</p>\n      <div class=\"testimonial-heading\">\n        <h2 id=\"testimonials-title\">Real Stories, Genuine Care, Lasting Trust</h2>\n      </div>\n      <ul class=\"testimonial-track\" id=\"testimonial-track\"></ul>\n      <div class=\"testimonial-controls\" hidden>\n        <button type=\"button\" data-review-direction=\"-1\" aria-controls=\"testimonial-track\" aria-label=\"Previous reviews\">←</button>\n        <button type=\"button\" data-review-direction=\"1\" aria-controls=\"testimonial-track\" aria-label=\"Next reviews\">→</button>\n      </div>\n    </section>",
  header: "<svg width=\"0\" height=\"0\" aria-hidden=\"true\" class=\"brand-filter\">\n  <defs>\n    <filter id=\"razom-remove-black\" color-interpolation-filters=\"sRGB\">\n      <feColorMatrix type=\"matrix\" values=\"1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 6 0 -.12\"/>\n    </filter>\n  </defs>\n</svg>\n  <header class=\"site-header\">\n    <div class=\"page-width header-inner\">\n      <a href=\"./\" class=\"brand\">\n        <svg class=\"brand-logo\" viewBox=\"45 84 1690 714\" role=\"img\" aria-label=\"Razom Healthcare LLC\"><image href=\"assets/razom-brand.jpeg\" width=\"1774\" height=\"887\" filter=\"url(#razom-remove-black)\"/></svg>\n      </a>\n      <button class=\"menu-button\" type=\"button\" aria-controls=\"site-nav\" aria-expanded=\"false\" aria-label=\"Open navigation\" hidden>\n        <svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\">\n          <path class=\"menu-icon\" d=\"M3 6h18M3 12h18M3 18h18\" />\n          <path class=\"close-icon\" d=\"m5 5 14 14M19 5 5 19\" />\n        </svg>\n      </button>\n      <nav class=\"site-nav\" id=\"site-nav\" aria-label=\"Main navigation\">\n        <div class=\"nav-links\">\n          <a href=\"./\" data-page=\"home\">Home</a>\n          <a href=\"about.html\" data-page=\"about\">About Us</a>\n          <a href=\"services.html\" data-page=\"services\">Services</a>\n          <a href=\"service-areas.html\" data-page=\"service-areas-page\">Service Areas</a>\n          <a href=\"careers.html\" data-page=\"careers\">Careers</a>\n          <a href=\"blog.html\" data-page=\"blog\">Blogs</a>\n          <a href=\"contact.html\" data-page=\"contact\">Contact Us</a>\n        </div>\n        <a class=\"button nav-consultation\" href=\"tel:+17703294102\">Call us – +1 (770) 329-4102</a>\n      </nav>\n    </div>\n  </header>",
  footer: "  <footer class=\"site-footer page-width\">\n    <div class=\"footer-brand\">\n      <a href=\"./\" class=\"brand\"><svg class=\"brand-logo\" viewBox=\"45 84 1690 714\" role=\"img\" aria-label=\"Razom Healthcare LLC\"><image href=\"assets/razom-brand.jpeg\" width=\"1774\" height=\"887\" filter=\"url(#razom-remove-black)\"/></svg></a>\n      <p>Compassionate home care across Georgia, supporting independence, dignity, comfort, and well-being.</p>\n    </div>\n    <div class=\"footer-columns\">\n      <nav aria-label=\"Footer menu\">\n        <h2>Menu</h2>\n        <ul>\n          <li><a href=\"./\">Home</a></li>\n          <li><a href=\"about.html\">About Us</a></li>\n          <li><a href=\"services.html\">Services</a></li>\n          <li><a href=\"service-areas.html\">Service Areas</a></li>\n          <li><a href=\"careers.html\">Careers</a></li>\n          <li><a href=\"contact.html\">Contact Us</a></li>\n        </ul>\n      </nav>\n      <nav aria-labelledby=\"footer-resources-heading\">\n        <h2 id=\"footer-resources-heading\">Resources</h2>\n        <ul>\n          <li><a href=\"faq.html\">FAQs</a></li>\n            <li><a href=\"/referrals.html\">Referrals</a></li>\n          <li><a href=\"blog.html\">Blogs</a></li>\n          <li><a href=\"privacy-policy.html\">Privacy Policy</a></li>\n        </ul>\n      </nav>\n      <nav aria-label=\"Our Services\">\n        <h2>Our Services</h2>\n        <ul>\n          <li><a href=\"/services/companion-care/\">Companion Care</a></li>\n          <li><a href=\"/services/live-in-home-care/\">Live In Home Care</a></li>\n          <li><a href=\"/services/light-housekeeping/\">Light Housekeeping</a></li>\n          <li><a href=\"/services/medication-management/\">Medication Management</a></li>\n          <li><a href=\"/services/senior-care/\">Senior Care</a></li>\n          <li><a href=\"/services/appointments-escort/\">Appointments Escort</a></li>\n          <li><a href=\"services.html\">View All Services <span aria-hidden=\"true\">→</span></a></li>\n        </ul>\n      </nav>\n      <div id=\"contact\">\n        <h2>Contact</h2>\n        <address class=\"footer-contact-links\">\n          <a href=\"mailto:info@razomhealthcare.com\"><svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"3\"/><path d=\"m4 7 8 6 8-6\"/></svg><span>info@razomhealthcare.com</span></a>\n          <a href=\"tel:+17703294102\"><svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-3l-5-2-2 2a12 12 0 0 1-6-6l2-2-2-5Z\"/></svg><span>+1 (770) 329-4102</span></a>\n          <a href=\"https://www.google.com/maps/search/?api=1&amp;query=7803+Bar+Harbor+Drive%2C+Riverdale%2C+GA+30296\"><svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z\"/><circle cx=\"12\" cy=\"10\" r=\"2.5\"/></svg><span>7803 Bar Harbor Drive, Riverdale, GA 30296</span></a>\n        </address>\n      </div>\n    </div>\n    <div class=\"footer-bottom\">\n      <p>© Razom Healthcare LLC. All rights reserved.</p>\n    </div>\n  </footer>",
  finalCare: "    <section class=\"final-care-cta\" aria-labelledby=\"final-care-title\">\n      <video class=\"final-care-media\" data-background-video=\"assets/final-care-motion.mp4\" poster=\"assets/web/final-care.png.webp\" muted loop playsinline preload=\"none\" disablepictureinpicture disableremoteplayback aria-hidden=\"true\"></video>\n      <div class=\"final-care-inner page-width\">\n        <h2 id=\"final-care-title\">Your Loved Ones Deserve Care That Feels Like Family</h2>\n        <p>Take the first step toward personalized care, comfort, and peace of mind.</p>\n        <div class=\"final-care-actions\">\n          <a class=\"button final-care-primary\" href=\"tel:+17703294102\">Call Us Now – +1 (770) 329-4102</a>\n          <button class=\"button button-outline\" type=\"button\" data-callback>Request a Callback</button>\n        </div>\n      </div>\n    </section>",
  serviceCards: "    <template id=\"service-card-template\">\n      <a class=\"service-card\">\n        <span class=\"service-media\"><img class=\"service-photo\" alt=\"\" loading=\"lazy\"></span>\n        <span class=\"service-title\"></span>\n        <span class=\"service-summary\"></span>\n        <span class=\"service-details\">View Details <img src=\"assets/service-arrow.svg\" alt=\"\"></span>\n      </a>\n    </template>",
};

function servicePageUrl(id) { return "/services/" + encodeURIComponent(id) + "/"; }

const mobileLayout = window.matchMedia("(max-width: 1100px)");
document.body.classList.toggle("has-header-photo", Boolean(document.querySelector("main > :is(.hero, .page-banner):first-child")));

for (const slot of document.querySelectorAll("[data-site-part]")) {
  const template = document.createElement("template");
  template.innerHTML = sharedMarkup[slot.dataset.sitePart];
  if (slot.dataset.sitePart === "header" && mobileLayout.matches) {
    template.content.querySelector(".site-nav").hidden = true;
  }
  slot.replaceWith(template.content);
}

const mainContent = document.querySelector("main");
if (mainContent) {
  mainContent.id ||= "main-content";
  mainContent.tabIndex = -1;
  const skipLink = document.createElement("a");
  skipLink.className = "skip-link";
  skipLink.href = "#" + mainContent.id;
  skipLink.textContent = "Skip to main content";
  document.body.prepend(skipLink);
}

const currentPage = document.body.dataset.page;
const parentPages = { "service-detail": "services", "career-detail": "careers", "blog-detail": "blog" };
const navigationPage = parentPages[currentPage] || currentPage;
document.querySelector('.site-header [data-page="' + navigationPage + '"]')
  ?.setAttribute("aria-current", navigationPage === currentPage ? "page" : "location");

const accessibilityWidget = document.createElement("script");
accessibilityWidget.src = "https://cdn.userway.org/widget.js";
accessibilityWidget.dataset.account = "m1Y1yHo0MY";
accessibilityWidget.dataset.mobile = "true";
accessibilityWidget.dataset.position = "5";
accessibilityWidget.async = true;
accessibilityWidget.addEventListener("error", () => {
  const help = document.createElement("a");
  help.className = "accessibility-help";
  help.href = "/accessibility.html";
  help.setAttribute("aria-label", "Accessibility help");
  help.innerHTML = '<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4" r="2" fill="currentColor" stroke="none"/><path d="M4 8l8 2 8-2m-8 2v5m0 0l-4 6m4-6 4 6"/></svg>';
  document.body.append(help);
}, { once: true });
document.head.append(accessibilityWidget);

function loadRazomChat() {
  window.Tawk_API ||= {};
  window.Tawk_LoadStart = new Date();
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://embed.tawk.to/6b1f5c55673c6943eaeba76c/1k9p81c05";
  script.charset = "UTF-8";
  script.crossOrigin = "anonymous";
  document.head.append(script);
}

if (document.readyState === "complete") loadRazomChat();
else window.addEventListener("load", loadRazomChat, { once: true });
