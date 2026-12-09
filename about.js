const gallery = document.querySelector(".about-gallery");
const track = gallery.querySelector(".about-gallery-track");

for (const photo of Array.from(track.children)) {
  const copy = photo.cloneNode(true);
  copy.dataset.galleryCopy = "";
  copy.setAttribute("aria-hidden", "true");
  copy.querySelector("img").alt = "";
  track.append(copy);
}

gallery.classList.add("is-looping");
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    gallery.classList.toggle("is-visible", entry.isIntersecting);
  }, { rootMargin: "120px 0px" }).observe(gallery);
} else {
  gallery.classList.add("is-visible");
}
