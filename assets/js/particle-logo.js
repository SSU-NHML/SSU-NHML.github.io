(() => {
  "use strict";

  const artwork = document.querySelector("[data-particle-logo]");
  if (!artwork) return;

  const hero = artwork.closest(".hero-grid-with-particles");
  const desktop = matchMedia("(hover: hover) and (pointer: fine)");

  function updateLayout() {
    // Desktop browser chrome stays at its original scale as the CSS viewport zooms.
    const estimatedZoom = window.outerWidth / window.innerWidth;
    hero.style.setProperty("--hero-zoom-shift", `${Math.max(0, estimatedZoom - 1) * 180}px`);
    hero.classList.toggle("is-side-by-side",
      desktop.matches && window.innerWidth >= 640 && estimatedZoom < 1.625);
  }

  updateLayout();
  window.addEventListener("resize", updateLayout);
  desktop.addEventListener("change", updateLayout);

  if (!window.IntersectionObserver || !window.ResizeObserver) return;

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
    simulationSpeed: 0.68,
    settlingFraction: 0.84,
    stallLimit: 18,
    maxSpeed: 0.145,
    maxAcceleration: 0.28,
    attraction: 1.85,
    damping: 3.5,
    flowStrength: 0.027,
    maxCanvasPixels: 1600000,
  };
  const twoPi = Math.PI * 2;
  const lowPower = (navigator.hardwareConcurrency || 4) <= 4 ||
    (navigator.deviceMemory || 4) <= 2;

  let particles = [];
  let preparation;
  let visible = false;
  let frame = null;
  let previous = null;
  let elapsed = 0;
  let phase = "gather";
  let phaseAge = 0;
  let width = 0;
  let height = 0;
  let logoWidth = 0;
  let bleedX = 0;
  let bleedY = 0;
  let density = 1;
  let averageInterval = 16.7;

  function cloudPoint() {
    const angle = Math.random() * twoPi;
    // A tapered radial distribution leaves space around the cloud in every direction.
    const radius = Math.sqrt(1 - Math.cbrt(1 - Math.random()));
    const contour = 0.91 + 0.09 * Math.sin(angle * 3 + 0.8);
    return {
      x: 0.5 + Math.cos(angle) * radius * contour * 0.53,
      y: 0.5 + Math.sin(angle) * radius * contour * 0.50,
    };
  }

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
      const { x: freeX, y: freeY } = cloudPoint();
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
        pull: 0,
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
    const sizeLimit = parseFloat(getComputedStyle(artwork).getPropertyValue("--particle-logo-width"));
    logoWidth = Math.min(width, sizeLimit);
    const surface = canvas.getBoundingClientRect();
    bleedX = (surface.width - width) / 2;
    bleedY = (surface.height - height) / 2;
    const pixelLimit = Math.sqrt(settings.maxCanvasPixels / Math.max(1, surface.width * surface.height));
    const ratio = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2.25, pixelLimit);
    const bufferWidth = Math.max(1, Math.round(surface.width * ratio));
    const bufferHeight = Math.max(1, Math.round(surface.height * ratio));
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      canvas.width = bufferWidth;
      canvas.height = bufferHeight;
    }
    if (width && height) {
      const scaleX = bufferWidth / surface.width;
      const scaleY = bufferHeight / surface.height;
      context.setTransform(scaleX, 0, 0, scaleY, bleedX * scaleX, bleedY * scaleY);
    }
  }

  function ease(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  function advancePhase(dt, settled, regular, spread, cloudSpread) {
    phaseAge += dt;
    // Use a quorum and the cloud's second moment; drifting particles can stay in motion.
    const quorum = regular > 0 && settled / regular >= settings.settlingFraction;
    const stalled = phaseAge >= settings.stallLimit;
    const ready = phase === "gather" ? quorum : quorum && spread >= cloudSpread * 0.72;
    if (ready || stalled) {
      phase = phase === "gather" ? "release" : "gather";
      phaseAge = 0;
    }
  }

  function draw(timestamp) {
    let dt = 1 / 60;
    if (previous !== null) {
      const delta = timestamp - previous;
      dt = Math.min(delta / 1000, 1 / 30);
      averageInterval += (Math.min(delta, 60) - averageInterval) * 0.04;
      if (averageInterval > 24) density = Math.max(settings.minimumDensity, density - dt * 0.12);
    }
    previous = timestamp;
    dt *= settings.simulationSpeed;
    elapsed += dt;

    const gathering = phase === "gather";
    const logoHeight = logoWidth * image.naturalHeight / image.naturalWidth;
    const logoScaleX = logoWidth / width;
    const logoScaleY = logoHeight / height;
    const pointScale = Math.min(1.12, logoWidth / 280);
    const aspect = height / width;
    const aspectSquared = aspect * aspect;
    const budget = lowPower ? settings.lowPowerCount :
      width < 405 ? settings.compactCount : settings.desktopCount;
    const count = Math.min(particles.length, Math.floor(budget * density));
    const isDark = document.documentElement.getAttribute("data-dark") === "true";
    const driftTime = elapsed * 0.43;
    let regular = 0;
    let settled = 0;
    let spread = 0;
    let cloudSpread = 0;

    context.clearRect(-bleedX, -bleedY, width + 2 * bleedX, height + 2 * bleedY);
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const angle = elapsed * p.speed + p.offset;
      const waveX = Math.sin(angle);
      const waveY = Math.cos(angle * 1.19 + p.offset);
      let attraction = gathering ? 1 : 0;
      if (p.wanderer) attraction *= 0.22 + 0.78 * ease((waveX + 0.22) * 1.5);
      if (p.drifter) attraction *= 0.20;
      p.pull += (attraction - p.pull) * dt * (0.85 + p.response);
      const pull = p.pull;

      const logoX = 0.5 + p.x * logoScaleX + waveX * 0.003;
      const logoY = 0.5 + p.y * logoScaleY + waveY * 0.004;
      const cloudX = p.freeX + waveY * 0.065;
      const cloudY = p.freeY + waveX * 0.075;
      const goalX = cloudX + (logoX - cloudX) * pull;
      const goalY = cloudY + (logoY - cloudY) * pull;
      const noise = settings.flowStrength * (1 - pull * 0.97);
      const fieldX = Math.sin(p.positionY * 11 + p.positionX * 3 + driftTime);
      const fieldY = Math.cos(p.positionX * 9 - p.positionY * 5 - driftTime * 0.81);
      const gain = settings.attraction * p.response;
      let desiredX = (goalX - p.positionX) * gain + fieldX * noise;
      let desiredY = (goalY - p.positionY) * gain + fieldY * noise;
      const speedLimit = settings.maxSpeed * p.response;
      const speedSquared = desiredX * desiredX + desiredY * desiredY * aspectSquared;
      if (speedSquared > speedLimit * speedLimit) {
        const factor = speedLimit / Math.sqrt(speedSquared);
        desiredX *= factor;
        desiredY *= factor;
      }

      let accelerationX = (desiredX - p.velocityX) * settings.damping;
      let accelerationY = (desiredY - p.velocityY) * settings.damping;
      const accelerationSquared = accelerationX * accelerationX + accelerationY * accelerationY * aspectSquared;
      if (accelerationSquared > settings.maxAcceleration ** 2) {
        const factor = settings.maxAcceleration / Math.sqrt(accelerationSquared);
        accelerationX *= factor;
        accelerationY *= factor;
      }
      p.velocityX += accelerationX * dt;
      p.velocityY += accelerationY * dt;
      p.positionX += p.velocityX * dt;
      p.positionY += p.velocityY * dt;

      if (!p.wanderer && !p.drifter) {
        regular++;
        if (gathering) {
          const dx = p.positionX - logoX;
          const dy = p.positionY - logoY;
          if (dx * dx + dy * dy * aspectSquared < 0.008 ** 2) settled++;
        } else {
          const dx = p.positionX - cloudX;
          const dy = p.positionY - cloudY;
          if (dx * dx + dy * dy * aspectSquared < 0.058 ** 2) settled++;
          spread += (p.positionX - 0.5) ** 2 + (p.positionY - 0.5) ** 2 * aspectSquared;
          cloudSpread += (cloudX - 0.5) ** 2 + (cloudY - 0.5) ** 2 * aspectSquared;
        }
      }

      const x = p.positionX * width;
      const y = p.positionY * height;
      const size = p.size * pointScale * 2;
      const radial = (p.positionX - 0.5) ** 2 + (p.positionY - 0.5) ** 2;
      const cloudFade = 1 - 0.75 * ease((radial - 0.15) / 0.18) * (1 - pull);
      const densityFade = Math.min(1, (count - i) / 180);
      context.fillStyle = isDark ? p.color : p.lightColor;
      context.globalAlpha = p.alpha * cloudFade * densityFade * (0.52 + pull * 0.43);
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
    advancePhase(dt, settled, regular, spread, cloudSpread);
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
