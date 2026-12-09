const serviceAreaCards = [...document.querySelectorAll(".county-card")];
const showMoreAreas = document.querySelector("[data-show-more-areas]");
const mobileServiceAreas = matchMedia("(max-width: 767px)");
const initialAreaCount = 3;
let showAllAreas = false;

function renderServiceAreas() {
  const collapsed = mobileServiceAreas.matches && !showAllAreas && serviceAreaCards.length > initialAreaCount;
  serviceAreaCards.forEach((card, index) => {
    card.hidden = collapsed && index >= initialAreaCount;
  });
  showMoreAreas.parentElement.hidden = !collapsed;
}

showMoreAreas.addEventListener("click", () => {
  showAllAreas = true;
  renderServiceAreas();
  const firstNewCard = serviceAreaCards[initialAreaCount];
  firstNewCard.tabIndex = -1;
  firstNewCard.focus();
});

mobileServiceAreas.addEventListener("change", renderServiceAreas);
renderServiceAreas();
