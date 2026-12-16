(() => {
  const video = document.querySelector(".hero-photo");
  const poster = document.querySelector(".hero-still");
  const root = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 767px)");
  const introDuration = 1500;
  const revealDuration = 380;

  if (root.classList.contains("has-hero-intro")) {
    const template = document.querySelector("#hero-intro-template");
    const intro = template.content.firstElementChild.cloneNode(true);
    template.replaceWith(intro);
    const counter = intro.querySelector(".hero-intro-percent");
    const start = performance.now();
    let frame;
    const dismiss = () => {
      clearTimeout(deadline);
      cancelAnimationFrame(frame);
      root.classList.remove("has-hero-intro");
      intro.remove();
    };
    const deadline = setTimeout(dismiss, introDuration);
    const count = (now) => {
      if (!intro.isConnected) return;
      const fraction = Math.min((now - start) / (introDuration - revealDuration), 1);
      counter.textContent = Math.floor(fraction * 100) + "%";
      if (fraction < 1) {
        frame = requestAnimationFrame(count);
      } else {
        intro.addEventListener("animationend", dismiss, { once: true });
        intro.classList.add("is-leaving");
      }
    };
    frame = requestAnimationFrame(count);
    reducedMotion.addEventListener("change", dismiss, { once: true });
    document.addEventListener("visibilitychange", () => { if (document.hidden) dismiss(); });
    window.addEventListener("keydown", ({ key }) => {
      if (key === "Tab" || key === "Escape") dismiss();
    });
  }

  let posterSettled = poster.complete;

  function syncVideo() {
    if (!posterSettled) return;
    if (reducedMotion.matches || document.hidden) {
      video.pause();
      return;
    }
    video.muted = true;
    const source = mobile.matches ? video.dataset.mobileVideo : video.dataset.backgroundVideo;
    if (video.getAttribute("src") !== source) {
      video.classList.remove("has-frame");
      video.src = source;
    }
    if (video.paused) video.play().catch(() => {});
  }

  video.addEventListener("playing", () => video.classList.add("has-frame"));
  video.addEventListener("error", () => video.classList.remove("has-frame"));
  document.addEventListener("visibilitychange", syncVideo);
  window.addEventListener("pageshow", syncVideo);
  window.addEventListener("focus", syncVideo);
  reducedMotion.addEventListener("change", syncVideo);
  mobile.addEventListener("change", syncVideo);
  if (posterSettled) {
    syncVideo();
  } else {
    // Give the first visible hero image priority over the larger video.
    poster.decode().catch(() => {}).finally(() => {
      posterSettled = true;
      syncVideo();
    });
  }
})();
