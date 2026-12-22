'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
function seedStars() {
  const field = $("#stars");
  const starCount = matchMedia('(max-width: 620px)').matches ? 48 : matchMedia('(max-width: 1024px)').matches ? 76 : 108;
  for (let i = 0; i < starCount; i += 1) {
    const star = document.createElement("i"); star.className = "star";
    star.style.left = Math.random() * 100 + "%"; star.style.top = Math.random() * 100 + "%";
    star.style.opacity = String(.13 + Math.random() * .42); star.style.animationDelay = Math.random() * 4 + "s";
    star.style.setProperty("--drift-x", (Math.random() * 20 - 10).toFixed(1) + "px"); star.style.setProperty("--drift-y", (Math.random() * 22 - 11).toFixed(1) + "px"); star.style.animationDuration = 14 + Math.random() * 22 + "s"; field.append(star);
  }
}
seedStars();
function deferOffscreenImages() {
  const images = [...document.querySelectorAll('img[data-src]')];
  const loadImage = image => {
    image.src = image.dataset.src;
    image.removeAttribute('data-src');
  };
  if (!('IntersectionObserver' in window)) { images.forEach(loadImage); return; }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      loadImage(entry.target); observer.unobserve(entry.target);
    });
  }, { rootMargin: '450px 0px' });
  images.forEach(image => observer.observe(image));
}
deferOffscreenImages();
// Tubes Cursor background by Kevin Levron; visual adaptation for this personal, non-commercial page.
let tubeBackgroundDisabled = false;
function stopTubesBackground() {
  tubeBackgroundDisabled = true;
  if (window.stopBirthdayTubes) { window.stopBirthdayTubes(); return; }
  const canvas = $('#tubeBackground');
  if (!canvas) return;
  canvas.hidden = true;
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
}
async function initTubesBackground() {
  const canvas = $("#tubeBackground");
  if (!canvas || tubeBackgroundDisabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const module = await import('https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js');
    if (tubeBackgroundDisabled) return;
    const TubesCursor = module.default;
    window.birthdayTubeBackground = TubesCursor(canvas, {
      tubes: {
        colors: ["#ef78ad", "#b84e88", "#a36dcb"],
        lights: { intensity: 200, colors: ["#ffd397", "#ff76b9", "#a98be8", "#f5d8e5"] }
      }
    });
    let lastUserMove = performance.now(), cursor = { x: window.innerWidth / 2, y: window.innerHeight / 2 }, cursorPointerType = "mouse", lastTouchAt = -Infinity, touchStart = null, touchDragged = false, touchCanRandomize = false;
    let idleTarget = null, idleFrom = null, idleStarted = 0, idleDuration = 0, idleFrameTimer = 0, idleStartTimer = 0;
    const dispatchCursor = (x, y) => {
      canvas.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y, pointerId: 1, pointerType: cursorPointerType, bubbles: false }));
      canvas.dispatchEvent(new MouseEvent("mousemove", { clientX: x, clientY: y, bubbles: false }));
    };
    const isControl = (target) => target instanceof Element && !!target.closest("button,a,input,textarea,select,[role='button'],[role='switch']");
    const randomizeTubes = () => {
      const tubes = window.birthdayTubeBackground?.tubes;
      if (!tubes?.setColors || !tubes?.setLightsColors) return;
      tubes.setColors(randomColors(3)); tubes.setLightsColors(randomColors(4));
    };
    const stopIdleMotion = () => {
      clearTimeout(idleFrameTimer); clearTimeout(idleStartTimer);
      idleFrameTimer = idleStartTimer = 0; idleTarget = null;
    };
    window.stopBirthdayTubes = () => {
      tubeBackgroundDisabled = true;
      stopIdleMotion();
      canvas.hidden = true;
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    };
    const moveIdleTubes = () => {
      if (document.hidden || !idleTarget) { idleFrameTimer = 0; return; }
      const time = performance.now(), t = Math.min(1, (time - idleStarted) / idleDuration), eased = t * t * (3 - 2 * t);
      cursor = { x: idleFrom.x + (idleTarget.x - idleFrom.x) * eased, y: idleFrom.y + (idleTarget.y - idleFrom.y) * eased };
      dispatchCursor(cursor.x, cursor.y);
      if (t >= 1) {
        idleFrameTimer = 0; idleTarget = null;
        scheduleIdleMotion(900 + Math.random() * 1400);
        return;
      }
      idleFrameTimer = setTimeout(moveIdleTubes, 34);
    };
    const scheduleIdleMotion = (delay = 2400) => {
      clearTimeout(idleStartTimer); idleStartTimer = 0;
      if (document.hidden) return;
      idleStartTimer = setTimeout(() => {
        idleStartTimer = 0; idleFrom = cursor;
        idleTarget = { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
        idleStarted = performance.now(); idleDuration = 2600 + Math.random() * 1800;
        moveIdleTubes();
      }, delay);
    };
    window.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "touch") return;
      stopIdleMotion();
      touchStart = { x: event.clientX, y: event.clientY };
      touchDragged = false;
      touchCanRandomize = !isControl(event.target);
      lastTouchAt = performance.now();
      cursorPointerType = "touch";
      cursor = { x: event.clientX, y: event.clientY };
      idleTarget = null;
      dispatchCursor(cursor.x, cursor.y);
    }, { passive: true });
    window.addEventListener("pointerup", (event) => {
      if (event.pointerType !== "touch") return;
      const moved = touchStart ? Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) : Infinity;
      lastTouchAt = performance.now();
      if (touchCanRandomize && !touchDragged && moved <= 8 && !isControl(event.target)) randomizeTubes();
      touchStart = null; touchDragged = false; touchCanRandomize = false;
      scheduleIdleMotion();
    }, { passive: true });
    window.addEventListener("pointercancel", (event) => {
      if (event.pointerType !== "touch") return;
      touchStart = null; touchDragged = false; touchCanRandomize = false;
      scheduleIdleMotion();
    }, { passive: true });
    window.addEventListener("pointermove", (event) => {
      lastUserMove = performance.now(); cursorPointerType = event.pointerType || "mouse"; if (cursorPointerType === "touch") { lastTouchAt = lastUserMove; if (touchStart && Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) > 8) touchDragged = true; } cursor = { x: event.clientX, y: event.clientY };
      stopIdleMotion(); scheduleIdleMotion(); dispatchCursor(cursor.x, cursor.y);
    }, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopIdleMotion(); else scheduleIdleMotion(900);
    });
    scheduleIdleMotion();
    const randomColors = (count) => Array.from({ length: count }, () => "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0"));
    window.addEventListener("click", (event) => {
      if (event.pointerType === "touch" || performance.now() - lastTouchAt < 700 || isControl(event.target)) return;
      randomizeTubes();
    });
  } catch (error) {
    canvas.hidden = true;
    console.warn('Interactive background could not be loaded.', error);
  }
}
function scheduleTubesBackground() {
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIOS) {
    initTubesBackground();
    return;
  }

  // Let Safari paint the page first; starting WebGL competes with first render on iOS.
  const startWhenVisible = () => {
    if (document.hidden) {
      document.addEventListener('visibilitychange', startWhenVisible, { once: true });
      return;
    }
    window.setTimeout(initTubesBackground, 500);
  };
  requestAnimationFrame(() => requestAnimationFrame(startWhenVisible));
}
scheduleTubesBackground();
const birthdayAt = new Date('2027-01-01T00:00:00+02:00');
const hourglassStartsAt = new Date('2026-12-01T00:00:00+02:00');
function setCountdownDigits(element, value) {
  const digits = [...value].map(Number);
  const strips = [...element.querySelectorAll('.count-roll-strip')];
  if (!element.dataset.rollReady) {
    element.replaceChildren();
    digits.forEach(digit => {
      const window = document.createElement('span'); window.className = 'count-digit-window';
      const strip = document.createElement('span'); strip.className = 'count-roll-strip';
      for (let i = 0; i < 21; i += 1) { const item = document.createElement('i'); item.textContent = String(i % 10); strip.append(item); }
      strip.style.setProperty('--digit-index', String(10 + digit)); window.append(strip); element.append(window);
    });
    element.dataset.previousValue = value; element.dataset.rollReady = 'true'; element.setAttribute('aria-label', value); return;
  }
  const previous = [...element.dataset.previousValue].map(Number);
  strips.forEach((strip, index) => {
    let step = digits[index] - previous[index];
    if (step > 5) step -= 10;
    if (step < -5) step += 10;
    if (!step) return;
    let current = Number(strip.style.getPropertyValue('--digit-index'));
    if (current + step < 2 || current + step > 18) {
      strip.style.transition = 'none'; current = 10 + previous[index];
      strip.style.setProperty('--digit-index', String(current)); void strip.offsetHeight; strip.style.removeProperty('transition');
    }
    strip.style.setProperty('--digit-index', String(current + step));
  });
  element.dataset.previousValue = value; element.setAttribute('aria-label', value);
}
function depthForAreaFraction(amount, height, wideWidth, narrowWidth) {
  if (amount <= 0) return 0;
  if (amount >= 1) return height;
  const taper = (wideWidth - narrowWidth) / height;
  const fullArea = ((wideWidth + narrowWidth) * height) / 2;
  const discriminant = Math.max(0, wideWidth ** 2 - 2 * taper * fullArea * amount);
  return (wideWidth - Math.sqrt(discriminant)) / taper;
}
function updateHourglass(remaining) {
  const total = birthdayAt.getTime() - hourglassStartsAt.getTime();
  const fraction = Math.max(0, Math.min(1, remaining / total));
  const topDepth = depthForAreaFraction(fraction, 41, 44, 4);
  const topY = 16 + topDepth, inset = topDepth * (20 / 41);
  const leftX = 28 + inset, rightX = 72 - inset;
  const bottomDepth = depthForAreaFraction(1 - fraction, 39, 44, 6);
  const bottomY = 104 - bottomDepth, bottomInset = bottomDepth * (19 / 39);
  $('#hourglassTopSand').setAttribute('d', `M28 16H72L${rightX.toFixed(2)} ${topY.toFixed(2)}L${leftX.toFixed(2)} ${topY.toFixed(2)}Z`);
  $('#hourglassBottomSand').setAttribute('d', `M28 104H72L${(50 + bottomInset).toFixed(2)} ${bottomY.toFixed(2)}L${(50 - bottomInset).toFixed(2)} ${bottomY.toFixed(2)}Z`);
  const running = Date.now() >= hourglassStartsAt.getTime() && remaining > 0;
  $('#hourglass').classList.toggle('is-running', running);
  $('#hourglass').setAttribute('aria-label', fraction <= 0 ? 'الساعة الرملية فرغت، وصل يوم الميلاد' : 'الرمل المتبقي حتى عيد الميلاد');
}
function tickOpening() {
  const remaining = Math.max(0, birthdayAt.getTime() - Date.now());
  updateHourglass(remaining);
  const seconds = Math.ceil(remaining / 1000);
  const days = Math.floor(seconds / 86400);
  const afterDays = seconds - days * 86400;
  const hours = Math.floor(afterDays / 3600);
  const afterHours = afterDays - hours * 3600;
  const minutes = Math.floor(afterHours / 60);
  const currentSeconds = afterHours - minutes * 60;
  const values = [days, hours, minutes, currentSeconds];
  const ids = ['dd', 'hh', 'mm', 'ss'];
  const colors = ['#fff0e8', '#efc27f', '#fff0e8', '#efc27f'];
  ids.forEach((id, index) => {
    const node = $('#' + id);
    node.closest('.count-cell').style.setProperty('--count-color', colors[index]);
    setCountdownDigits(node, String(values[index]).padStart(2, '0'));
  });
}
tickOpening();
setInterval(tickOpening, 1000);
$('#startBtn')?.addEventListener('click', (event) => {
  window.dispatchEvent(new CustomEvent('neda:show-birthday', { detail: { x: event.clientX, y: event.clientY } }));
  const prank = $('#goPrank');
  if (!prank) return;
  prank.hidden = false;
  prank.classList.add('is-visible');
  clearTimeout(window.nedaPrankTimeout);
  window.nedaPrankTimeout = setTimeout(() => { prank.classList.remove('is-visible'); prank.hidden = true; }, 3500);
});




