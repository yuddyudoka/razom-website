const header = document.querySelector(".site-header");
const menu = document.querySelector(".menu-button");
const navigation = document.querySelector("#site-nav");
const headerPhoto = document.querySelector("main > :is(.hero, .page-banner):first-child");
document.body.classList.toggle("has-header-photo", Boolean(headerPhoto));
const mobileLayout = window.matchMedia("(max-width: 1100px)");

function setMenuOpen(open) {
  navigation.hidden = mobileLayout.matches && !open;
  header.classList.toggle("is-menu-open", mobileLayout.matches && open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
}

function syncLayout() {
  menu.hidden = !mobileLayout.matches;
  setMenuOpen(false);
}

menu.addEventListener("click", () => setMenuOpen(navigation.hidden));
navigation.addEventListener("click", (event) => {
  if (mobileLayout.matches && event.target.closest("a")) {
    menu.focus();
    setMenuOpen(false);
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menu.focus();
  }
});
mobileLayout.addEventListener("change", syncLayout);
syncLayout();

function syncHeaderFill() {
  header.classList.toggle("is-scrolled", window.scrollY > 0);
}

window.addEventListener("scroll", syncHeaderFill, { passive: true });
window.addEventListener("pageshow", syncHeaderFill);
syncHeaderFill();

new ResizeObserver(([entry]) => {
  document.documentElement.style.setProperty("--header-height", entry.borderBoxSize[0].blockSize + "px");
}).observe(header);
