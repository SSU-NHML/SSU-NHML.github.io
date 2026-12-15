const album = document.querySelector("[data-home-album]");
const track = album.querySelector(".home-album-track");
const controls = album.querySelector(".home-album-navigation");
const scrollRow = controls.querySelector(".home-album-scroll-row");
const scrollbar = scrollRow.querySelector('[role="scrollbar"]');
const thumb = scrollbar.querySelector(".home-album-scroll-thumb");
const expand = controls.querySelector("[data-album-expand]");
const scrollButtons = [...controls.querySelectorAll("[data-album-step]")];
const getPhotos = () => [...track.querySelectorAll("[data-album-photo]")];
const dialog = album.querySelector("dialog");
const image = dialog.querySelector("img");
const caption = dialog.querySelector("[aria-live]");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let current = 0;
let drag;

const scrollRange = () => track.scrollWidth - track.clientWidth;
const photoStep = () =>
  track.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap);

function updateControls() {
  const expanded = expand.getAttribute("aria-expanded") === "true";
  const range = scrollRange();
  const offset = Math.max(0, Math.min(range, track.scrollLeft));
  const thumbSize = range > 0 ? track.clientWidth / track.scrollWidth : 1;

  scrollRow.hidden = expanded || range < 2;
  controls.hidden = !expanded && range < 2;
  scrollButtons[0].disabled = offset < 2;
  scrollButtons[1].disabled = range - offset < 2;
  scrollbar.style.setProperty("--thumb-size", `${thumbSize * 100}%`);
  scrollbar.style.setProperty("--thumb-start", `${(track.scrollWidth ? offset / track.scrollWidth : 0) * 100}%`);
  scrollbar.setAttribute("aria-valuenow", String(range > 0 ? Math.round(offset / range * 100) : 0));
}

function scrollToPhoto(left) {
  track.scrollTo({ left, behavior: reducedMotion.matches ? "instant" : "smooth" });
}

scrollButtons.forEach(button => {
  button.addEventListener("click", () => {
    scrollToPhoto(track.scrollLeft + Number(button.dataset.albumStep) * photoStep());
  });
});

expand.addEventListener("click", () => {
  const expanded = track.classList.toggle("is-expanded");
  expand.setAttribute("aria-expanded", String(expanded));
  expand.querySelector("span").textContent = expanded ? "Show fewer photos" : "View all photos";
  if (expanded) track.scrollLeft = 0;
  updateControls();
});

scrollbar.addEventListener("keydown", event => {
  const { key } = event;
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
  event.preventDefault();
  if (key === "Home" || key === "End") {
    scrollToPhoto(key === "Home" ? 0 : scrollRange());
  } else {
    scrollToPhoto(track.scrollLeft + (key === "ArrowLeft" ? -1 : 1) * photoStep());
  }
});

function dragTo(clientX) {
  const { left, travel, grab } = drag;
  const range = scrollRange();
  track.scrollLeft = travel > 0 ? (clientX - left - grab) / travel * range : 0;
}

scrollbar.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0 || scrollRange() < 2) return;
  const bar = scrollbar.getBoundingClientRect();
  const handle = thumb.getBoundingClientRect();
  const grab = event.clientX >= handle.left && event.clientX <= handle.right
    ? event.clientX - handle.left : handle.width / 2;
  drag = { id: event.pointerId, left: bar.left, travel: bar.width - handle.width, grab };
  track.classList.add("is-dragging-scrollbar");
  scrollbar.setPointerCapture(event.pointerId);
  dragTo(event.clientX);
});

scrollbar.addEventListener("pointermove", event => {
  if (drag?.id === event.pointerId) dragTo(event.clientX);
});

scrollbar.addEventListener("lostpointercapture", event => {
  if (drag?.id !== event.pointerId) return;
  drag = undefined;
  track.classList.remove("is-dragging-scrollbar");
});

function showPhoto(index) {
  const photos = getPhotos();
  if (photos.length === 0) return;
  current = (index + photos.length) % photos.length;
  const photo = photos[current];
  image.src = photo.href;
  image.alt = photo.querySelector("img").alt;
  caption.textContent = photo.querySelector("span").textContent;
}

track.addEventListener("click", event => {
  const photo = event.target.closest("[data-album-photo]");
  if (!photo || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const photos = getPhotos();
  event.preventDefault();
  dialog.querySelectorAll("[data-photo-step]").forEach(button => {
    button.hidden = photos.length < 2;
  });
  showPhoto(photos.indexOf(photo));
  dialog.showModal();
});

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
album.classList.add("has-album-navigation");
new MutationObserver(updateControls).observe(track, { childList: true });
track.addEventListener("scroll", updateControls, { passive: true });
new ResizeObserver(updateControls).observe(track);
updateControls();
