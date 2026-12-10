(() => {
  const video = document.querySelector(".hero-photo");
  const intro = document.querySelector(".hero-intro");
  const root = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const showIntro = root.classList.contains("has-hero-intro");
  const counter = intro.querySelector(".hero-intro-percent");
  let animation, timeout, cleanup;
  let startedAt, finishAt;
  let progress = 0;
  let finishFrom = 0;

  function dismiss() {
    clearTimeout(timeout);
    clearTimeout(cleanup);
    cancelAnimationFrame(animation);
    root.classList.remove("has-hero-intro");
    intro.remove();
  }

  function ready() {
    if (!showIntro || finishAt !== undefined || !intro.isConnected) return;
    clearTimeout(timeout);
    finishAt = performance.now();
    finishFrom = progress;
  }

  function count(now) {
    if (!root.classList.contains("has-hero-intro")) return;
    startedAt ??= now;
    const finishing = finishAt !== undefined;
    const elapsed = finishing ? (now - finishAt) / 360 : (now - startedAt) / 1300;
    const fraction = Math.max(0, Math.min(elapsed, 1));
    const eased = 1 - (1 - fraction) ** 3;
    const from = finishing ? finishFrom : 0;
    progress = Math.floor(from + ((finishing ? 100 : 88) - from) * eased);
    counter.textContent = progress + "%";

    if (finishing && fraction === 1) {
      intro.addEventListener("animationend", dismiss, { once: true });
      cleanup = setTimeout(dismiss, 850);
      setTimeout(() => intro.classList.add("is-leaving"), 110);
      return;
    }
    animation = requestAnimationFrame(count);
  }

  if (showIntro) {
    animation = requestAnimationFrame(count);
    timeout = setTimeout(ready, 2000);
    reducedMotion.addEventListener("change", dismiss, { once: true });
    window.addEventListener("keydown", (event) => {
      if (root.classList.contains("has-hero-intro") && (event.key === "Tab" || event.key === "Escape")) dismiss();
    });
  }

  video.addEventListener("playing", () => {
    video.classList.add("has-frame");
    if (!showIntro) return;
    if ("requestVideoFrameCallback" in video) video.requestVideoFrameCallback(ready);
    else ready();
  }, { once: true });
  video.addEventListener("error", () => { video.classList.remove("has-frame"); ready(); });
  if (reducedMotion.matches || document.hidden) return;

  video.muted = true;
  video.src = matchMedia("(max-width: 767px)").matches ? video.dataset.mobileVideo : video.dataset.backgroundVideo;
  video.play().catch(ready);
})();
