const album = document.querySelector("[data-home-album]");
const track = album.querySelector(".home-album-track");
const controls = album.querySelector(".home-album-controls");
const expand = controls.querySelector("[data-album-expand]");
const scrollButtons = [...controls.querySelectorAll("[data-album-step]")];
const photos = [...track.querySelectorAll("[data-album-photo]")];
const dialog = album.querySelector("dialog");
const image = dialog.querySelector("img");
const caption = dialog.querySelector("[aria-live]");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let current = 0;

function updateControls() {
  const expanded = expand.getAttribute("aria-expanded") === "true";
  const remaining = track.scrollWidth - track.clientWidth;
  scrollButtons[0].disabled = expanded || track.scrollLeft < 2;
  scrollButtons[1].disabled = expanded || remaining - track.scrollLeft < 2;
  controls.hidden = !expanded && remaining < 2;
}

controls.addEventListener("click", event => {
  const step = event.target.dataset.albumStep;
  if (step) {
    track.scrollBy({
      left: Number(step) * track.clientWidth,
      behavior: reducedMotion.matches ? "instant" : "smooth",
    });
  }
  if (event.target === expand) {
    const expanded = track.classList.toggle("is-expanded");
    expand.setAttribute("aria-expanded", String(expanded));
    expand.textContent = expanded ? "Show fewer photos" : "View all photos";
    if (expanded) track.scrollLeft = 0;
    updateControls();
  }
});

function showPhoto(index) {
  current = (index + photos.length) % photos.length;
  const photo = photos[current];
  image.src = photo.href;
  image.alt = photo.querySelector("img").alt;
  caption.textContent = photo.querySelector("span").textContent;
}

photos.forEach((photo, index) => photo.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  showPhoto(index);
  dialog.showModal();
}));

dialog.addEventListener("click", event => {
  const step = event.target.dataset.photoStep;
  if (step) showPhoto(current + Number(step));
});
dialog.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    showPhoto(current + (event.key === "ArrowLeft" ? -1 : 1));
  }
});
dialog.querySelectorAll("[data-photo-step]").forEach(button => {
  button.hidden = photos.length < 2;
});
track.addEventListener("scroll", updateControls, { passive: true });
new ResizeObserver(updateControls).observe(track);
updateControls();
