const phoneFormatMessage = "Enter a valid US phone number with an area code.";

function detailMetadata(title, summary, route, schema) {
  if (!document.querySelector('meta[property="og:image"]')) return;
  const socialImage = document.querySelector('meta[property="og:image"]').content;
  const url = new URL(route, socialImage).href;
  document.title = title + " | Razom Healthcare";
  document.querySelector('meta[name="description"]').content = summary;
  document.querySelector('meta[property="og:title"]').content = document.title;
  document.querySelector('meta[property="og:description"]').content = summary;
  const canonical = document.querySelector('link[rel="canonical"]') || document.createElement("link");
  canonical.rel = "canonical";
  canonical.href = url;
  if (!canonical.isConnected) document.head.append(canonical);
  const socialUrl = document.querySelector('meta[property="og:url"]') || document.createElement("meta");
  socialUrl.setAttribute("property", "og:url");
  socialUrl.content = url;
  if (!socialUrl.isConnected) document.head.append(socialUrl);
  if (schema) {
    const markup = document.querySelector("#detail-schema") || document.createElement("script");
    markup.id = "detail-schema";
    markup.type = "application/ld+json";
    markup.textContent = JSON.stringify({ "@context": "https://schema.org", url, ...schema });
    if (!markup.isConnected) document.head.append(markup);
  }
}

function noindexUnavailableDetail() {
  const robots = document.createElement("meta");
  robots.name = "robots";
  robots.content = "noindex";
  document.head.append(robots);
}

function normalizeRazomPhone(value) {
  const raw = value.trim();
  const digits = raw.replace(/\D/g, "");
  if (!/^\+?[\d().\s-]+$/.test(raw)) return "";
  if (raw.startsWith("+") && !/^1[2-9]\d{2}[2-9]\d{6}$/.test(digits)) return "";
  if (!/^(?:1)?[2-9]\d{2}[2-9]\d{6}$/.test(digits)) return "";
  return "+1" + digits.slice(-10);
}

function showFormErrors(form, messages = {}) {
  const controls = new Map();
  let firstInvalid;
  for (const field of form.elements) {
    if (!field.willValidate || !field.name || field.type === "submit") continue;
    const wrapper = field.closest(".career-application-field");
    const control = wrapper?.querySelector("[role=combobox]") || field;
    const label = field.closest("label");
    const error = document.createElement("span");
    error.id = `${form.classList[0]}-${field.name}-error`;
    error.className = "field-error";
    error.setAttribute("aria-live", "polite");
    error.hidden = true;
    if (label) {
      const name = Array.from(label.childNodes).filter(node => node.nodeType === Node.TEXT_NODE)
        .map(node => node.textContent.trim()).filter(Boolean).join(" ") || label.querySelector("span")?.textContent;
      if (name && !control.hasAttribute("aria-label")) control.setAttribute("aria-label", name);
      label.append(error);
    } else if (wrapper) wrapper.append(error);
    else field.insertAdjacentElement("afterend", error);
    const description = control.getAttribute("aria-describedby");
    const clear = () => {
      error.hidden = true;
      error.textContent = "";
      control.removeAttribute("aria-invalid");
      if (description) control.setAttribute("aria-describedby", description);
      else control.removeAttribute("aria-describedby");
    };
    const update = (force = false) => {
      if (field.type === "tel") {
        field.setCustomValidity(field.value.trim() && !normalizeRazomPhone(field.value) ? phoneFormatMessage : "");
      } else if (field.type === "file") {
        const invalidFile = Array.from(field.files).some(file => !/\.(?:pdf|docx?)$/i.test(file.name) || file.size > 5 * 1024 ** 2);
        field.setCustomValidity(invalidFile ? "Choose a PDF or Word document up to 5 MB." : "");
      }
      const { validity } = field;
      if (!force && error.hidden) return;
      const message = validity.valueMissing ? (messages[field.name] || field.validationMessage)
        : validity.typeMismatch ? "Enter a valid email address." : validity.patternMismatch && field.name === "zip"
          ? "Enter a five-digit ZIP code or a ZIP+4 code." : field.validationMessage;
      if (validity.valid) {
        clear();
      } else {
        error.hidden = false;
        error.textContent = message;
        control.setAttribute("aria-invalid", "true");
        control.setAttribute("aria-describedby", [description, error.id].filter(Boolean).join(" "));
      }
    };
    // Validate once the visitor leaves a field they have interacted with.
    let touched = false;
    const onInput = () => { touched = true; update(field.type === "file"); };
    field.addEventListener("input", onInput);
    field.addEventListener("change", onInput);
    control.addEventListener("blur", () => { if (touched || field.value) update(true); });
    controls.set(field, { control, update, reset: () => { touched = false; clear(); } });
  }
  form.addEventListener("invalid", (event) => {
    const item = controls.get(event.target);
    if (!item) return;
    event.preventDefault();
    item.update(true);
    if (firstInvalid) return;
    firstInvalid = item.control;
    setTimeout(() => { firstInvalid.focus(); firstInvalid = undefined; }, 0);
  }, true);
  form.addEventListener("reset", () => queueMicrotask(() => {
    controls.forEach(({ reset }) => reset());
  }));
}

let turnstileScript;
function loadFormVerification() {
  turnstileScript ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  }).catch(error => { turnstileScript = undefined; throw error; });
  return turnstileScript;
}

function attachRazomSubmission(form, kind, status) {
  const button = form.querySelector('[type="submit"]');
  const challenge = document.createElement("div");
  challenge.className = "form-challenge";
  status.before(challenge);
  let pending = false;
  let requestId;
  form.addEventListener("input", () => { if (!pending) requestId = undefined; });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (pending) return;
    pending = true;
    button.disabled = true;
    status.hidden = false;
    status.textContent = "Sending…";
    let widget;
    let timeout;
    try {
      const { endpoint, turnstileSiteKey } = await import("/razom-form-settings.js");
      if (!endpoint || !turnstileSiteKey) throw new Error("Form delivery is not configured");
      const data = new FormData(form);
      const source = new URLSearchParams(location.search).get("utm_source") || "";
      data.set("source", /^[a-z0-9_-]{1,40}$/i.test(source) ? source : "website");
      data.set("page", location.pathname);
      data.set("type", kind);
      data.set("requestId", requestId ||= crypto.randomUUID());
      await loadFormVerification();
      data.set("turnstile", await new Promise((resolve, reject) => {
        const fail = () => reject(new Error("Verification failed"));
        timeout = setTimeout(fail, 90000);
        widget = window.turnstile.render(challenge, {
          sitekey: turnstileSiteKey, action: kind, execution: "execute", appearance: "interaction-only",
          callback: resolve, "error-callback": fail, "expired-callback": fail, "timeout-callback": fail
        });
        window.turnstile.execute(widget);
      }));
      const response = await fetch(endpoint, { method: "POST", body: data, signal: AbortSignal.timeout(25000) });
      if (!response.ok || !(await response.json()).accepted) throw new Error("Delivery failed");
      status.textContent = kind === "career" ? "Your application was sent. Thank you for applying." :
        kind === "referral" ? "Your referral was sent. Thank you." : "Your request was received. Razom Healthcare will follow up.";
      form.reset();
      requestId = undefined;
    } catch {
      const phone = document.createElement("a");
      phone.href = "tel:+17703294102";
      phone.textContent = "+1 (770) 329-4102";
      status.replaceChildren("We couldn’t submit this online. Try again or call Razom Healthcare at ", phone, ".");
    } finally {
      clearTimeout(timeout);
      if (widget !== undefined) window.turnstile.remove(widget);
      button.disabled = false;
      pending = false;
    }
  });
}

const callbackDialog = document.createElement("dialog");
callbackDialog.className = "callback-dialog";
callbackDialog.setAttribute("aria-labelledby", "callback-title");
callbackDialog.setAttribute("aria-describedby", "callback-emergency");
callbackDialog.innerHTML = `
  <div class="callback-heading">
    <h2 id="callback-title">Request a Callback</h2>
    <button type="button" class="callback-close" aria-label="Close callback form">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
    </button>
  </div>
  <form class="callback-form" method="post">
    <p>Tell us how to reach you. Please leave out any medical information.</p>
    <p class="emergency-notice" id="callback-emergency">This website is not monitored for emergencies. For a medical emergency, <a href="tel:911">call 911</a>.</p>
    <label for="callback-name">Full name</label>
    <input id="callback-name" name="fullName" autocomplete="name" maxlength="120" required autofocus>
    <label for="callback-phone">Phone number</label>
    <input id="callback-phone" type="tel" name="phone" autocomplete="tel" placeholder="+1 (770) 555-0123" maxlength="30" required>
    <label>Email (optional) <input name="email" type="email" autocomplete="email" maxlength="160"></label>
    <label>Service interest <select name="service" required>
              <option value="" disabled selected>Select a service</option>
              <option>Companion Care</option>
              <option>Live-In Home Care</option>
              <option>Light Housekeeping</option>
              <option>Medication Management</option>
              <option>Senior Care</option>
              <option>Appointments Escort</option>
              <option>I’m not sure yet</option>
            </select></label>
    <label>ZIP code <input name="zip" autocomplete="postal-code" inputmode="numeric" pattern="[0-9]{5}(-[0-9]{4})?" maxlength="10" required></label>
    <label>County <select name="county" required>
              <option value="" disabled selected>Select your county</option>
              <option>Bartow County</option>
              <option>Chattahoochee County</option>
              <option>Cherokee County</option>
              <option>Clayton County</option>
              <option>Cobb County</option>
              <option>Coweta County</option>
              <option>DeKalb County</option>
              <option>Douglas County</option>
              <option>Fayette County</option>
              <option>Forsyth County</option>
              <option>Fulton County</option>
              <option>Gwinnett County</option>
              <option>Hall County</option>
              <option>Harris County</option>
              <option>Henry County</option>
              <option>Marion County</option>
              <option>Muscogee County</option>
              <option>Newton County</option>
              <option>Paulding County</option>
              <option>Pike County</option>
              <option>Rockdale County</option>
              <option>Spalding County</option>
              <option>Troup County</option>
              <option>Walton County</option>
              <option>White County</option>
            </select></label>
    <label class="form-consent"><input type="checkbox" name="consent" required> <span>I agree that Razom Healthcare may contact me about my request.</span></label>
    <button class="button" type="submit">Request Callback</button>
    <p class="callback-status" role="status" hidden></p>
  </form>`;
document.body.append(callbackDialog);
const callbackForm = callbackDialog.querySelector("form");
const callbackPhone = callbackForm.elements.phone;
const callbackStatus = callbackDialog.querySelector(".callback-status");
showFormErrors(callbackForm, { fullName: "Enter your full name.", phone: "Enter your phone number.", zip: "Enter your ZIP code.", county: "Select your county.", service: "Select a service.", consent: "Confirm that Razom Healthcare may contact you." });
let callbackOpener;

document.addEventListener("click", (event) => {
  const opener = event.target.closest("[data-callback]");
  if (!opener) return;
  event.preventDefault();
  callbackOpener = opener;
  callbackForm.reset();
  callbackPhone.setCustomValidity("");
  callbackStatus.hidden = true;
  callbackDialog.showModal();
});
callbackDialog.querySelector(".callback-close").addEventListener("click", () => callbackDialog.close());
callbackDialog.addEventListener("click", (event) => {
  if (event.target === callbackDialog) callbackDialog.close();
});
callbackDialog.addEventListener("close", () => callbackOpener?.focus());
attachRazomSubmission(callbackForm, "callback", callbackStatus);

const backgroundMotion = matchMedia("(prefers-reduced-motion: reduce)");
const mobileVideo = matchMedia("(max-width: 767px)");
const backgroundPlayers = new Map();

for (const video of document.querySelectorAll("[data-background-video]")) {
  const section = video.closest(".hero, .about-feature, .final-care-cta");
  if (!section) continue;
  video.controls = false;
  backgroundPlayers.set(section, { video, visible: false });
}

function canPlayBackground(player) {
  return player.visible && !document.hidden && !backgroundMotion.matches;
}

function playBackground(player) {
  if (!canPlayBackground(player)) return;

  const { video } = player;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  const src = (mobileVideo.matches && video.dataset.mobileVideo) || video.dataset.backgroundVideo;
  if (video.getAttribute("src") !== src) video.src = src;
  if (video.paused) video.play().catch(() => {});
}

function syncBackgroundPlayer(player) {
  if (canPlayBackground(player)) {
    playBackground(player);
  } else {
    player.video.pause();
  }
}

function syncBackgroundPlayers() {
  backgroundPlayers.forEach(syncBackgroundPlayer);
}

if (backgroundPlayers.size > 0) {
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const player = backgroundPlayers.get(entry.target);
        player.visible = entry.isIntersecting;
        syncBackgroundPlayer(player);
      }
    });
    backgroundPlayers.forEach((player, section) => observer.observe(section));
  } else {
    backgroundPlayers.forEach((player) => { player.visible = true; });
    syncBackgroundPlayers();
  }
  backgroundMotion.addEventListener("change", syncBackgroundPlayers);
  mobileVideo.addEventListener("change", syncBackgroundPlayers);
  document.addEventListener("visibilitychange", syncBackgroundPlayers);
  window.addEventListener("pageshow", syncBackgroundPlayers);
}

const smoothWheelPreference = matchMedia("(any-pointer: fine) and (prefers-reduced-motion: no-preference)");
let smoothWheel;
let scrollModule;

async function syncSmoothWheel() {
  if (!smoothWheelPreference.matches) {
    smoothWheel?.destroy();
    smoothWheel = undefined;
    return;
  }

  try {
    const { default: Lenis } = await (scrollModule ??= import("./assets/vendor/lenis.mjs"));
    if (smoothWheelPreference.matches && !smoothWheel) {
      smoothWheel = new Lenis({
        autoRaf: true,
        lerp: 0.12,
        prevent: (element) => element instanceof HTMLDialogElement,
      });
    }
  } catch {
    // Native scrolling remains available when the optional enhancement cannot load.
  }
}

smoothWheelPreference.addEventListener("change", syncSmoothWheel);
syncSmoothWheel();
