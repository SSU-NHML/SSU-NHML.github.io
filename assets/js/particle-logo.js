(() => {
  "use strict";

  const artwork = document.querySelector("[data-particle-logo]");
  if (!artwork || !window.IntersectionObserver || !window.ResizeObserver) return;

  const image = artwork.querySelector("img");
  const canvas = artwork.querySelector("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const settings = {
    desktopCount: 7600,
    compactCount: 4400,
    lowPowerCount: 3600,
    minimumDensity: 0.55,
    phase: { gather: 5000, hold: 1500, disperse: 5000, drift: 1500 },
    attraction: 46,
    driftAttraction: 4.2,
    damping: 12,
    driftDamping: 3.1,
    noiseStrength: 0.26,
  };
  const { phase } = settings;
  const releaseStart = phase.gather + phase.hold;
  const scatterStart = releaseStart + phase.disperse;
  const cycle = scatterStart + phase.drift;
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

  function makeClusters() {
    return Array.from({ length: 9 }, () => ({
      x: 0.14 + Math.random() * 0.72,
      y: 0.18 + Math.random() * 0.64,
      spread: 0.045 + Math.random() * 0.095,
    }));
  }

  function sampleLogo() {
    const bitmap = document.createElement("canvas");
    bitmap.width = image.naturalWidth;
    bitmap.height = image.naturalHeight;
    const sampler = bitmap.getContext("2d");
    sampler.drawImage(image, 0, 0);
    const pixels = sampler.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const samples = [];
    const clusters = makeClusters();
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 100) continue;
      const pixel = i / 4;
      samples.push({
        x: ((pixel % bitmap.width) + 0.5) / bitmap.width - 0.5,
        y: (Math.floor(pixel / bitmap.width) + 0.5) / bitmap.height - 0.5,
        color: `rgb(${pixels[i]},${pixels[i + 1]},${pixels[i + 2]})`,
        lightColor: `rgb(${[pixels[i], pixels[i + 1], pixels[i + 2]]
          .map(channel => Math.round(channel * 0.83)).join(",")})`,
        alpha: pixels[i + 3] / 255,
      });
    }
    // Shuffle once so each density uses the whole logo, including its thin bonds.
    for (let i = samples.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [samples[i], samples[j]] = [samples[j], samples[i]];
    }
    return samples.slice(0, settings.desktopCount).map((sample, i) => {
      const cluster = clusters[i % clusters.length];
      const radius = Math.sqrt(-2 * Math.log(Math.max(0.001, Math.random()))) * cluster.spread;
      const angle = Math.random() * twoPi;
      const freeX = Math.max(0.06, Math.min(0.94, cluster.x + radius * Math.cos(angle)));
      const freeY = Math.max(0.08, Math.min(0.92, cluster.y + radius * Math.sin(angle)));
      return {
        ...sample,
        freeX,
        freeY,
        positionX: freeX,
        positionY: freeY,
        velocityX: 0,
        velocityY: 0,
        offset: Math.random() * twoPi,
        speed: 0.28 + Math.random() * 0.63,
        response: 0.74 + Math.random() * 0.52,
        delay: Math.random(),
        size: 0.64 + Math.random() * 0.59,
        wanderer: i % 29 === 0,
        drifter: i % 61 === 0,
      };
    });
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
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  function cohesion(position, particle) {
    if (position < phase.gather) {
      const onset = particle.delay * phase.gather * 0.58;
      return ease((position - onset) / (phase.gather * 0.36));
    }
    if (position < releaseStart) return 1;
    if (position < scatterStart) {
      const onset = particle.delay * phase.disperse * 0.34;
      return 1 - ease((position - releaseStart - onset) / (phase.disperse * 0.65));
    }
    return 0;
  }

  function draw(timestamp) {
    let dt = 1 / 60;
    if (previous !== null) {
      const delta = timestamp - previous;
      elapsed += Math.min(delta, 100);
      dt = Math.min(delta / 1000, 1 / 30);
      if (delta > 24) density = Math.max(settings.minimumDensity, density - 0.003);
    }
    previous = timestamp;

    const position = elapsed % cycle;
    const seconds = elapsed / 1000;
    const logoWidth = Math.min(width * 0.72, 345);
    const logoHeight = logoWidth * image.naturalHeight / image.naturalWidth;
    const logoScaleX = logoWidth / width;
    const logoScaleY = logoHeight / height;
    const pointScale = Math.min(1.12, logoWidth / 280);
    const budget = lowPower ? settings.lowPowerCount :
      width < 405 ? settings.compactCount : settings.desktopCount;
    const count = Math.min(particles.length, Math.floor(budget * density));
    const isDark = document.documentElement.getAttribute("data-dark") === "true";
    const driftTime = seconds * 0.54;

    context.clearRect(0, 0, width, height);
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const angle = seconds * p.speed + p.offset;
      const waveX = Math.sin(angle);
      const waveY = Math.cos(angle * 1.19 + p.offset);
      let pull = cohesion(position, p);
      if (p.wanderer) pull *= 0.22 + 0.78 * ease((waveX + 0.22) * 1.5);
      if (p.drifter) pull *= 0.20;

      const targetX = 0.5 + p.x * logoScaleX + waveX * 0.004;
      const targetY = 0.5 + p.y * logoScaleY + waveY * 0.005;
      const driftX = p.freeX + waveY * 0.14;
      const driftY = p.freeY + waveX * 0.16;
      const curlX = Math.sin(p.positionY * 12 + p.positionX * 4 + driftTime);
      const curlY = Math.cos(p.positionX * 10 - p.positionY * 4 - driftTime * 0.84);
      const turbulence = settings.noiseStrength * (1 - pull * 0.96);
      const logoForce = settings.attraction * pull * p.response;
      const driftForce = settings.driftAttraction * (1 - pull);
      const damping = settings.driftDamping + (settings.damping - settings.driftDamping) * pull;

      // Steer with forces while carrying velocity across every phase boundary.
      p.velocityX += ((targetX - p.positionX) * logoForce +
        (driftX - p.positionX) * driftForce + curlX * turbulence - p.velocityX * damping) * dt;
      p.velocityY += ((targetY - p.positionY) * logoForce +
        (driftY - p.positionY) * driftForce + curlY * turbulence - p.velocityY * damping) * dt;
      p.positionX += p.velocityX * dt;
      p.positionY += p.velocityY * dt;

      const x = p.positionX * width;
      const y = p.positionY * height;
      const size = p.size * pointScale;
      const edge = Math.min(p.positionX, 1 - p.positionX, p.positionY, 1 - p.positionY);
      const boundaryFade = Math.min(1, Math.max(0, edge * 24));
      const densityFade = Math.min(1, (count - i) / 180);
      context.fillStyle = isDark ? p.color : p.lightColor;
      context.globalAlpha = p.alpha * boundaryFade * densityFade * (0.52 + pull * 0.43);
      context.fillRect(x - size / 2, y - size / 2, size, size);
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
