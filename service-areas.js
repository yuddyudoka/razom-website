const serviceAreaCards = [...document.querySelectorAll(".county-card")];
const showMoreAreas = document.querySelector("[data-show-more-areas]");
const mobileServiceAreas = matchMedia("(max-width: 767px)");
let step = 0;

function visibleAreaCount() {
  return (mobileServiceAreas.matches ? [3, 14] : [12])[step] ?? serviceAreaCards.length;
}

function renderServiceAreas() {
  const visible = visibleAreaCount();
  serviceAreaCards.forEach((card, index) => { card.hidden = index >= visible; });
  showMoreAreas.parentElement.hidden = visible >= serviceAreaCards.length;
}

showMoreAreas.addEventListener("click", () => {
  const firstNewCard = serviceAreaCards[visibleAreaCount()];
  step++;
  renderServiceAreas();
  firstNewCard?.querySelector("h2 a").focus();
});

mobileServiceAreas.addEventListener("change", renderServiceAreas);
renderServiceAreas();
