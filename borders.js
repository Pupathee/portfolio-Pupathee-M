(function (global) {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const getPerimeterPoint = (progress, x0, y0, w, h, radius) => {
    const r = clamp(radius, 0, Math.min(w, h) * 0.5);
    const straightX = Math.max(0, w - 2 * r);
    const straightY = Math.max(0, h - 2 * r);
    const arc = (Math.PI * 0.5) * r;
    const total = 2 * (straightX + straightY) + 4 * arc;
    if (total <= 0) return { x: x0, y: y0, nx: 0, ny: -1 };

    let d = (((progress % 1) + 1) % 1) * total;

    if (d <= straightX) {
      return { x: x0 + r + d, y: y0, nx: 0, ny: -1 };
    }
    d -= straightX;

    if (d <= arc && r > 0) {
      const a = -Math.PI * 0.5 + d / r;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      return { x: x0 + w - r + ca * r, y: y0 + r + sa * r, nx: ca, ny: sa };
    }
    d -= arc;

    if (d <= straightY) {
      return { x: x0 + w, y: y0 + r + d, nx: 1, ny: 0 };
    }
    d -= straightY;

    if (d <= arc && r > 0) {
      const a = d / r;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      return { x: x0 + w - r + ca * r, y: y0 + h - r + sa * r, nx: ca, ny: sa };
    }
    d -= arc;

    if (d <= straightX) {
      return { x: x0 + w - r - d, y: y0 + h, nx: 0, ny: 1 };
    }
    d -= straightX;

    if (d <= arc && r > 0) {
      const a = Math.PI * 0.5 + d / r;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      return { x: x0 + r + ca * r, y: y0 + h - r + sa * r, nx: ca, ny: sa };
    }
    d -= arc;

    if (d <= straightY) {
      return { x: x0, y: y0 + h - r - d, nx: -1, ny: 0 };
    }
    d -= straightY;

    if (r > 0) {
      const a = Math.PI + d / r;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      return { x: x0 + r + ca * r, y: y0 + r + sa * r, nx: ca, ny: sa };
    }

    return { x: x0, y: y0, nx: 0, ny: -1 };
  };

  const getElementRadius = el => {
    const computed = getComputedStyle(el);
    const parsed = parseFloat(computed.borderTopLeftRadius);
    return Number.isFinite(parsed) ? parsed : 16;
  };

  const hash1D = n => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  const noise1D = x => {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return (hash1D(i) * (1 - u) + hash1D(i + 1) * u) * 2 - 1;
  };

  const fbm = (x, seed) =>
    noise1D(x + seed) * 0.55 +
    noise1D(x * 2.13 + seed * 1.7) * 0.3 +
    noise1D(x * 4.47 + seed * 2.9) * 0.15;

  const activeInstances = new Set();
  const elementToInstance = new WeakMap();
  let rafId = 0;
  let lastFrameTime = 0;
  let pageVisible = document.visibilityState !== 'hidden';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const intersectionObserver = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        const instance = elementToInstance.get(entry.target);
        if (!instance) return;
        instance.visible = entry.isIntersecting;
        if (instance.visible) scheduleLoop();
      });
    },
    { rootMargin: '80px' }
  );

  const resizeObserver = new ResizeObserver(entries => {
    entries.forEach(entry => {
      const instance = elementToInstance.get(entry.target);
      if (instance) instance.resize();
    });
  });

  const tick = now => {
    rafId = 0;
    if (!pageVisible) return;

    const dt = clamp((now - lastFrameTime) / 1000 || 0.016, 0, 0.05);
    lastFrameTime = now;
    let anyVisible = false;

    activeInstances.forEach(instance => {
      if (!instance.el.isConnected) {
        instance.destroy();
        return;
      }
      if (!instance.visible) return;
      anyVisible = true;
      instance.draw(dt, now * 0.001, reducedMotion.matches);
    });

    if (anyVisible && !reducedMotion.matches) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const scheduleLoop = () => {
    if (rafId || !pageVisible) return;
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  document.addEventListener('visibilitychange', () => {
    pageVisible = document.visibilityState !== 'hidden';
    if (pageVisible) scheduleLoop();
    else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  });

  function createElectricBorder(el, options = {}) {
    if (!el) return null;

    const config = {
      colors: ['#06b6d4', '#8b5cf6', '#c4b5fd'],
      speed: 1.15,
      strands: 3,
      chaos: 0.9,
      glow: 14,
      padding: 28,
      borderRadius: null,
      interactive: true,
      ...options
    };

    el.classList.add('electric-border');
    let canvas = el.querySelector(':scope > .electric-border__canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'electric-border__canvas';
      canvas.setAttribute('aria-hidden', 'true');
      el.appendChild(canvas);
    }

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let radius = 36;
    let phase = 0;
    let jolt = 0;
    const pointer = { inside: false, x: 0, y: 0 };

    const resize = () => {
      const rect = el.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const totalW = width + config.padding * 2;
      const totalH = height + config.padding * 2;
      canvas.width = Math.round(totalW * dpr);
      canvas.height = Math.round(totalH * dpr);
      canvas.style.inset = `${-config.padding}px`;
      canvas.style.width = `${totalW}px`;
      canvas.style.height = `${totalH}px`;
      const innerCard = el.querySelector('.hero-avatar-card');
      radius = config.borderRadius ?? getElementRadius(innerCard || el);
    };

    const onPointerMove = event => {
      if (!config.interactive) return;
      const rect = el.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.inside =
        pointer.x >= -24 &&
        pointer.x <= rect.width + 24 &&
        pointer.y >= -24 &&
        pointer.y <= rect.height + 24;
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    const onPointerDown = () => {
      if (!config.interactive) return;
      jolt = 1;
    };

    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerleave', onPointerLeave, { passive: true });
    el.addEventListener('pointerdown', onPointerDown, { passive: true });

    const instance = {
      el,
      visible: true,
      resize,
      draw(dt, _time, reduced) {
        if (!ctx || width <= 1 || height <= 1) return;
        const speedMul = reduced ? 0.15 : config.speed;
        phase += dt * speedMul;
        jolt = Math.max(0, jolt - dt * 2.4);

        const pad = config.padding;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width + pad * 2, height + pad * 2);

        const steps = 160;
        const baseAmp = (reduced ? 1.5 : 4.2) * config.chaos + jolt * 6.5;

        for (let strand = 0; strand < config.strands; strand++) {
          const color = config.colors[strand % config.colors.length];
          const strandOffset = strand * 19.37;
          const strandSpeed = phase * (1.7 + strand * 0.45) * (strand % 2 === 0 ? 1 : -1);

          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const pt = getPerimeterPoint(t, pad, pad, width, height, radius);
            const theta = t * TAU;
            const n1 = fbm(Math.sin(theta) * 5.2 + strandSpeed, strandOffset + Math.cos(theta) * 3.1);
            const n2 = fbm(Math.cos(theta) * 9.6 - strandSpeed * 1.4, strandOffset * 1.7);

            let cursorBoost = 0;
            if (pointer.inside) {
              const dx = pt.x - pad - pointer.x;
              const dy = pt.y - pad - pointer.y;
              const dist = Math.hypot(dx, dy);
              cursorBoost = Math.exp(-(dist * dist) / (75 * 75)) * 5.5;
            }

            const disp = (n1 * 0.65 + n2 * 0.35) * (baseAmp + cursorBoost);
            const px = pt.x + pt.nx * disp;
            const py = pt.y + pt.ny * disp;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();

          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = strand === 0 ? 2.1 : 1.35;
          ctx.globalAlpha = strand === 0 ? 0.92 : 0.62;
          ctx.shadowColor = color;
          ctx.shadowBlur = config.glow + jolt * 10;
          ctx.stroke();
          ctx.restore();
        }

        // Crisp inner core filament
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const pt = getPerimeterPoint(t, pad, pad, width, height, radius);
          const theta = t * TAU;
          const n = fbm(Math.sin(theta) * 6 + phase * 2.4, 7.1 + Math.cos(theta) * 4);
          const disp = n * (baseAmp * 0.45);
          const px = pt.x + pt.nx * disp;
          const py = pt.y + pt.ny * disp;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.85;
        ctx.globalAlpha = 0.55 + jolt * 0.35;
        ctx.stroke();
        ctx.restore();
      },
      destroy() {
        activeInstances.delete(instance);
        intersectionObserver.unobserve(el);
        resizeObserver.unobserve(el);
        el.removeEventListener('pointermove', onPointerMove);
        el.removeEventListener('pointerleave', onPointerLeave);
        el.removeEventListener('pointerdown', onPointerDown);
        canvas.remove();
      }
    };

    resize();
    elementToInstance.set(el, instance);
    activeInstances.add(instance);
    intersectionObserver.observe(el);
    resizeObserver.observe(el);
    scheduleLoop();
    return instance;
  }

  function createStarBorder(el, options = {}) {
    if (!el || el.dataset.starBorderInit) return null;
    el.dataset.starBorderInit = '1';

    const config = {
      color: '#06b6d4',
      secondaryColor: '#8b5cf6',
      stars: 2,
      speed: 0.14,
      trailLength: 0.16,
      direction: 'clockwise',
      hover: 'brighten',
      clickPulse: true,
      thickness: 1.8,
      ...options
    };

    el.classList.add('star-border');
    const canvas = document.createElement('canvas');
    canvas.className = 'star-border__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    el.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let radius = 16;
    let progress = Math.random();
    let hovered = false;
    let hoverMix = 0;
    let pulse = 0;
    let pulseOrigin = 0;

    const resize = () => {
      const rect = el.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      radius = getElementRadius(el);
    };

    const onEnter = () => {
      hovered = true;
    };
    const onLeave = () => {
      hovered = false;
    };
    const onDown = event => {
      if (!config.clickPulse) return;
      const rect = el.getBoundingClientRect();
      const angle = Math.atan2(
        event.clientY - (rect.top + rect.height * 0.5),
        event.clientX - (rect.left + rect.width * 0.5)
      );
      pulseOrigin = ((angle + Math.PI * 0.5) / TAU + 1) % 1;
      pulse = 1;
    };

    el.addEventListener('pointerenter', onEnter, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    el.addEventListener('pointerdown', onDown, { passive: true });

    const dir = config.direction === 'counterclockwise' ? -1 : 1;

    const instance = {
      el,
      visible: true,
      resize,
      draw(dt, _time, reduced) {
        if (!ctx || width <= 2 || height <= 2) return;
        hoverMix += ((hovered ? 1 : 0) - hoverMix) * Math.min(1, dt * 8);
        pulse = Math.max(0, pulse - dt * 1.8);

        const speedBoost = config.hover === 'lap' ? 1 + hoverMix * 1.4 : 1 + hoverMix * 0.35;
        if (!reduced) {
          progress = (progress + dir * config.speed * speedBoost * dt + 1) % 1;
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        const inset = 1.25;
        const innerW = Math.max(2, width - inset * 2);
        const innerH = Math.max(2, height - inset * 2);
        const innerR = Math.max(0, radius - inset);
        const trailSteps = 22;
        const baseAlpha = (0.55 + hoverMix * 0.45) * (reduced ? 0.65 : 1);

        for (let s = 0; s < config.stars; s++) {
          const headT = (progress + s / config.stars) % 1;
          const starColor = s % 2 === 0 ? config.color : config.secondaryColor;

          // Draw trailing gradient segments
          for (let i = 0; i < trailSteps; i++) {
            const f0 = i / trailSteps;
            const f1 = (i + 1) / trailSteps;
            const t0 = headT - dir * config.trailLength * f0;
            const t1 = headT - dir * config.trailLength * f1;
            const p0 = getPerimeterPoint(t0, inset, inset, innerW, innerH, innerR);
            const p1 = getPerimeterPoint(t1, inset, inset, innerW, innerH, innerR);

            const fade = Math.pow(1 - f0, 1.8);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = starColor;
            ctx.lineWidth = config.thickness * (0.4 + 0.85 * (1 - f0));
            ctx.lineCap = 'round';
            ctx.globalAlpha = fade * baseAlpha * 0.85;
            ctx.stroke();
          }

          // Bright star head
          const head = getPerimeterPoint(headT, inset, inset, innerW, innerH, innerR);
          ctx.save();
          ctx.globalAlpha = baseAlpha;
          ctx.shadowColor = starColor;
          ctx.shadowBlur = 10 + hoverMix * 6;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(head.x, head.y, config.thickness * 0.95, 0, TAU);
          ctx.fill();

          // Subtle 4-point sparkle cross on lead star
          if (s === 0) {
            const arm = 4.2 + hoverMix * 2;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(head.x - arm, head.y);
            ctx.lineTo(head.x + arm, head.y);
            ctx.moveTo(head.x, head.y - arm);
            ctx.lineTo(head.x, head.y + arm);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Click pulse flare traveling outward in both directions
        if (pulse > 0.01) {
          const spread = (1 - pulse) * 0.25;
          [-1, 1].forEach(sign => {
            const p = getPerimeterPoint(pulseOrigin + sign * spread, inset, inset, innerW, innerH, innerR);
            ctx.save();
            ctx.globalAlpha = pulse * 0.9;
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 14;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2.4 * pulse + 0.8, 0, TAU);
            ctx.fill();
            ctx.restore();
          });
        }
      },
      destroy() {
        activeInstances.delete(instance);
        intersectionObserver.unobserve(el);
        resizeObserver.unobserve(el);
        el.removeEventListener('pointerenter', onEnter);
        el.removeEventListener('pointerleave', onLeave);
        el.removeEventListener('pointerdown', onDown);
        canvas.remove();
        delete el.dataset.starBorderInit;
      }
    };

    resize();
    elementToInstance.set(el, instance);
    activeInstances.add(instance);
    intersectionObserver.observe(el);
    resizeObserver.observe(el);
    scheduleLoop();
    return instance;
  }

  global.createElectricBorder = createElectricBorder;
  global.createStarBorder = createStarBorder;
})(window);
