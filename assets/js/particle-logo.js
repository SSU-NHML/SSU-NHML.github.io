(() => {
  "use strict";

  const artwork = document.querySelector("[data-particle-logo]");
  if (!artwork || !window.IntersectionObserver || !window.ResizeObserver) return;

  const image = artwork.querySelector("img");
  const canvas = artwork.querySelector("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const phase = { gather: 3000, hold: 3000, disperse: 3000, drift: 2000 };
  const cycle = phase.gather + phase.hold + phase.disperse + phase.drift;
  const scatterStart = cycle - phase.drift;
  const twoPi = Math.PI * 2;
  const lowPower = (navigator.hardwareConcurrency || 4) <= 4 ||
    (navigator.deviceMemory || 4) <= 2;

  let particles = [];
  let preparation;
  let visible = false;
  let frame = null;
  let previous = null;
  let elapsed = scatterStart;
  let width = 0;
  let height = 0;
  let density = 1;

  function sampleLogo() {
    const bitmap = document.createElement("canvas");
    bitmap.width = image.naturalWidth;
    bitmap.height = image.naturalHeight;
    const sampler = bitmap.getContext("2d");
    sampler.drawImage(image, 0, 0);
    const pixels = sampler.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const samples = [];
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 100) continue;
      const pixel = i / 4;
      samples.push({
        x: ((pixel % bitmap.width) + 0.5) / bitmap.width - 0.5,
        y: (Math.floor(pixel / bitmap.width) + 0.5) / bitmap.height - 0.5,
        color: `rgb(${pixels[i]},${pixels[i + 1]},${pixels[i + 2]})`,
        alpha: pixels[i + 3] / 255,
      });
    }
    // Shuffle once so each density uses the whole logo, including its thin bonds.
    for (let i = samples.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [samples[i], samples[j]] = [samples[j], samples[i]];
    }
    return samples.slice(0, 3800).map((sample, i) => ({
      ...sample,
      freeX: 0.055 + Math.random() * 0.89,
      freeY: 0.08 + Math.random() * 0.84,
      offset: Math.random() * twoPi,
      speed: 0.32 + Math.random() * 0.48,
      bend: (Math.random() - 0.5) * 0.35,
      size: 0.65 + Math.random() * 0.55,
      floater: i % 13 === 0,
    }));
  }

  function resize() {
    const bounds = artwork.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const ratio = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2.5);
    const bufferWidth = Math.max(1, Math.round(width * ratio));
    const bufferHeight = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      canvas.width = bufferWidth;
      canvas.height = bufferHeight;
    }
    if (width && height) {
      context.setTransform(bufferWidth / width, 0, 0, bufferHeight / height, 0, 0);
    }
  }

  function ease(value) {
    return value * value * value * (value * (value * 6 - 15) + 10);
  }

  function cohesion(time) {
    const position = time % cycle;
    if (position < phase.gather) return ease(position / phase.gather);
    if (position < phase.gather + phase.hold) return 1;
    if (position < scatterStart) return ease((scatterStart - position) / phase.disperse);
    return 0;
  }

  function draw(timestamp) {
    if (previous !== null) {
      const delta = timestamp - previous;
      elapsed += Math.min(delta, 80);
      density += ((delta > 25 ? 0.60 : 1) - density) * 0.004;
    }
    previous = timestamp;
    const amount = cohesion(elapsed);
    const arc = Math.sin(amount * Math.PI);
    const seconds = elapsed / 1000;
    const logoWidth = Math.min(width * 0.64, 310);
    const logoHeight = logoWidth * image.naturalHeight / image.naturalWidth;
    const budget = width < 390 || lowPower ? 2400 : 3800;
    const count = Math.min(particles.length, Math.max(2000, Math.round(budget * density)));
    const pointScale = Math.min(0.92, logoWidth / 318);

    context.clearRect(0, 0, width, height);
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const angle = seconds * p.speed + p.offset;
      const freeX = (p.freeX + Math.sin(angle) * 0.042) * width;
      const freeY = (p.freeY + Math.cos(angle * 0.83) * 0.063) * height;
      const targetX = width / 2 + p.x * logoWidth + Math.sin(angle) * 0.28;
      const targetY = height / 2 + p.y * logoHeight + Math.cos(angle) * 0.28;
      const pull = p.floater ? amount * 0.19 : amount;
      const curve = p.floater ? 0 : arc * p.bend;
      const x = freeX + (targetX - freeX) * pull + (targetY - freeY) * curve;
      const y = freeY + (targetY - freeY) * pull - (targetX - freeX) * curve;
      const radius = p.size * pointScale;
      const opacity = p.alpha * (0.38 + pull * 0.61 + Math.sin(angle) * 0.035);

      context.fillStyle = p.color;
      if (i % 17 === 0) {
        context.globalAlpha = opacity * 0.12;
        context.beginPath();
        context.arc(x, y, radius * 2.8, 0, twoPi);
        context.fill();
      }
      context.globalAlpha = opacity;
      context.beginPath();
      context.arc(x, y, radius, 0, twoPi);
      context.fill();
    }
    frame = requestAnimationFrame(draw);
  }

  function update() {
    const canPlay = visible && !document.hidden && !reducedMotion.matches && width && height;
    if (!canPlay) {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = previous = null;
      if (reducedMotion.matches) artwork.classList.remove("is-animated");
      return;
    }

    preparation ??= image.decode().then(sampleLogo).then(samples => {
      particles = samples;
      update();
    }).catch(() => {
      // The same image remains visible if Canvas sampling is unavailable.
    });
    if (!particles.length || frame !== null) return;
    artwork.classList.add("is-animated");
    frame = requestAnimationFrame(draw);
  }

  new ResizeObserver(() => {
    resize();
    update();
  }).observe(artwork);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(artwork);
  document.addEventListener("visibilitychange", update);
  reducedMotion.addEventListener("change", update);
})();
