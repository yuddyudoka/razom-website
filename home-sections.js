function animateMetrics(section) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!("IntersectionObserver" in window) || motion.matches) return;

  const values = [...section.querySelectorAll(".metric-value")].map((element) => {
    const final = element.textContent;
    return { element, final, target: parseInt(final, 10), suffix: final.endsWith("+") ? "+" : "" };
  });

  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < 0.25) return;
    observer.disconnect();
    if (motion.matches) return;

    let start;
    function tick(now) {
      start ??= now;
      const progress = motion.matches ? 1 : Math.min((now - start) / 1300, 1);
      const eased = 1 - (1 - progress) ** 3;
      for (const { element, final, target, suffix } of values) {
        element.textContent = progress === 1 ? final : Math.floor(target * eased) + suffix;
      }
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, { threshold: 0.25 });

  observer.observe(section);
}



animateMetrics(document.querySelector(".metrics"));


const careBanner = document.querySelector(".care-approach");
if (careBanner) {
  const careStage = careBanner.querySelector(".care-approach-stage");
  careBanner.addEventListener("focusin", (event) => {
    if (getComputedStyle(careStage).position !== "fixed") return;

    const banner = careBanner.getBoundingClientRect();
    const target = event.target.getBoundingClientRect();
    if (target.top < banner.top || target.bottom > banner.bottom) {
      careBanner.scrollIntoView({ block: "start" });
    }
  });
}

const reviewTrack = document.querySelector(".testimonial-track");
const reviewControls = document.querySelector(".testimonial-controls");
const reviewButtons = [...reviewControls.querySelectorAll("button")];

function updateReviewControls() {
  const maxScroll = reviewTrack.scrollWidth - reviewTrack.clientWidth;
  reviewControls.hidden = maxScroll < 2;
  reviewButtons[0].disabled = reviewTrack.scrollLeft < 2;
  reviewButtons[1].disabled = reviewTrack.scrollLeft >= maxScroll - 2;
}

reviewControls.addEventListener("click", (event) => {
  const button = event.target.closest("[data-review-direction]");
  if (!button) return;
  const [first, second] = reviewTrack.children;
  reviewTrack.scrollBy({
    left: (second.offsetLeft - first.offsetLeft) * Number(button.dataset.reviewDirection),
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
});
reviewTrack.addEventListener("scroll", updateReviewControls, { passive: true });
new ResizeObserver(updateReviewControls).observe(reviewTrack);

