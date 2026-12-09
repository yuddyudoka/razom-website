const callbackDialog = document.createElement("dialog");
callbackDialog.className = "callback-dialog";
callbackDialog.setAttribute("aria-labelledby", "callback-title");
callbackDialog.innerHTML = `
  <div class="callback-heading">
    <h2 id="callback-title">Request a Callback</h2>
    <button type="button" class="callback-close" aria-label="Close callback form">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
    </button>
  </div>
  <form class="callback-form">
    <p>Enter the phone number where we can reach you.</p>
    <label for="callback-phone">Phone number</label>
    <input id="callback-phone" type="tel" name="phone" autocomplete="tel" placeholder="+1 (770) 555-0123" maxlength="30" required autofocus>
    <p class="callback-hint">This opens an email draft. Send it to request your callback.</p>
    <button class="button" type="submit">Open Email Draft</button>
    <p class="callback-status" role="status" hidden></p>
  </form>`;
document.body.append(callbackDialog);
const callbackForm = callbackDialog.querySelector("form");
const callbackPhone = callbackForm.elements.phone;
const callbackStatus = callbackDialog.querySelector(".callback-status");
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
callbackPhone.addEventListener("input", () => callbackPhone.setCustomValidity(""));
callbackForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const raw = callbackPhone.value.trim();
  const digits = raw.replace(/\D/g, "");
  if (!/^\+?[\d().\s-]+$/.test(raw) || !(raw.startsWith("+") ? digits.length >= 8 && digits.length <= 15 : /^(?:1)?\d{10}$/.test(digits))) {
    callbackPhone.setCustomValidity("Enter a phone number with an area code, or include the country code.");
    callbackPhone.reportValidity();
    return;
  }
  const number = raw.startsWith("+") ? "+" + digits : (digits.length === 10 ? "+1" : "+") + digits;
  const subject = encodeURIComponent("Callback request");
  const message = encodeURIComponent("Please call me back at " + number + ".");
  callbackStatus.textContent = "Send the draft from your email app to complete the request.";
  callbackStatus.hidden = false;
  window.location.href = "mailto:info@razomhealthcare.com?subject=" + subject + "&body=" + message;
});

const backgroundMotion = matchMedia("(prefers-reduced-motion: reduce)");
const mobileVideo = matchMedia("(max-width: 767px)");
const backgroundPlayers = new Map();

for (const video of document.querySelectorAll("[data-background-video]")) {
  const section = video.closest(".hero, .about-feature, .final-care-cta");
  if (!section) continue;
  const playButton = section.matches(".hero") ? null : attachBackgroundPlayButton(section);
  const player = { video, playButton, visible: false };
  backgroundPlayers.set(section, player);
  if (!playButton) continue;

  playButton.addEventListener("click", () => {
    if (video.error) video.load();
    playBackground(player);
  });
  video.addEventListener("playing", () => { playButton.hidden = true; });
  video.addEventListener("error", () => {
    playButton.hidden = !canPlayBackground(player);
  });
}

function attachBackgroundPlayButton(section) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "background-video-play";
  button.textContent = "Play video";
  button.setAttribute("aria-label", "Play background video");
  button.hidden = true;
  section.append(button);
  return button;
}

function canPlayBackground(player) {
  return player.visible && !document.hidden && !backgroundMotion.matches;
}

function playBackground(player) {
  if (!canPlayBackground(player)) return;

  const { video, playButton } = player;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.autoplay = true;
  const src = (mobileVideo.matches && video.dataset.mobileVideo) || video.dataset.backgroundVideo;
  if (video.getAttribute("src") !== src) video.src = src;
  video.play().catch((error) => {
    if (playButton && error.name !== "AbortError" && canPlayBackground(player)) playButton.hidden = false;
  });
}

function syncBackgroundPlayer(player) {
  if (canPlayBackground(player)) {
    playBackground(player);
  } else {
    player.video.autoplay = false;
    player.video.pause();
    if (player.playButton) player.playButton.hidden = true;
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
