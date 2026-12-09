'use strict';
(() => {
  const hero = document.querySelector('#main>section:first-of-type');
  const video = hero?.querySelector('video');
  const interlude = hero?.querySelector('.model-hero-interlude');
  if (!video || !interlude || interlude.dataset.controller === 'ready') return;

  // Timings match the scoped CSS. Native looping remains the no-script fallback.
  const HOLD_MS = 150;
  const ENTER_MS = 850;
  const EXIT_MS = 1250;
  const SCENE_MS = 6600;
  const PLAY_TIMEOUT_MS = 1800;
  const originalLoop = video.loop;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const timers = new Set();
  let generation = 0;
  let cycle = 0;
  let phase = 'video';
  let inViewport = true;
  let pageActive = true;
  let fallback = false;
  let restartOnResume = false;
  let revealing = false;
  let pendingFrame = null;

  function setPhase(value) {
    phase = value;
    interlude.dataset.phase = value;
  }
  function invalidate() {
    generation += 1;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    if (pendingFrame !== null && typeof video.cancelVideoFrameCallback === 'function') {
      video.cancelVideoFrameCallback(pendingFrame);
    }
    pendingFrame = null;
    revealing = false;
  }
  function later(callback, delay, token = generation) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (token === generation) callback(token);
    }, delay);
    timers.add(timer);
  }
  function hideInterlude() {
    hero.classList.remove('is-interlude', 'is-interlude-out');
    interlude.classList.remove('is-running');
  }
  function canRun() {
    return pageActive && !document.hidden && inViewport;
  }
  function seekStart() {
    try { video.currentTime = 0; return true; }
    catch { return false; }
  }
  function playQuietly(onFailure) {
    try {
      const result = video.play();
      if (result && typeof result.catch === 'function') result.catch(onFailure || (() => {}));
    } catch {
      onFailure?.();
    }
  }
  function useVideoFallback() {
    invalidate();
    hideInterlude();
    fallback = true;
    restartOnResume = false;
    video.loop = originalLoop;
    setPhase(canRun() ? 'fallback' : 'suspended');
    if (canRun()) {
      seekStart();
      playQuietly();
    } else video.pause();
  }
  function revealVideo(token) {
    if (token !== generation || phase !== 'returning' || revealing || !canRun()) return;
    revealing = true;
    hero.classList.add('is-interlude-out');
    later(() => {
      hideInterlude();
      revealing = false;
      setPhase('video');
    }, EXIT_MS, token);
  }
  function requestVideoReveal(token) {
    if (token !== generation || phase !== 'returning' || revealing || pendingFrame !== null || !canRun()) return;
    // Prefer an actually presented frame to a decoded-but-not-yet-painted frame.
    // Older browsers retain the existing ready/playing gate. The play watchdog
    // also bounds the wait when a stalled decoder never presents a frame.
    if (typeof video.requestVideoFrameCallback === 'function') {
      try {
        pendingFrame = video.requestVideoFrameCallback(() => {
          if (token !== generation) return;
          pendingFrame = null;
          revealVideo(token);
        });
      } catch { revealVideo(token); }
    } else revealVideo(token);
  }
  function returnToVideo(token) {
    if (!canRun()) { suspend(); return; }
    setPhase('returning');
    playQuietly(() => { if (token === generation) useVideoFallback(); });
    // Playing/ready media requests the frame gate; the scene stays intact until
    // the video is ready, including during the longer return crossfade.
    if (!video.paused && video.readyState >= 3) requestVideoReveal(token);
    later(() => {
      if (phase === 'returning' && !revealing) useVideoFallback();
    }, PLAY_TIMEOUT_MS, token);
  }
  function showRoute(token) {
    if (!canRun()) { suspend(); return; }
    cycle += 1;
    interlude.dataset.cycle = String(cycle);
    setPhase('entering');
    interlude.classList.add('is-running');
    hero.classList.add('is-interlude');
    later(() => {
      // Seek only after the opaque scene covers the held final video frame.
      if (!seekStart()) { useVideoFallback(); return; }
      setPhase('route');
    }, ENTER_MS, token);
    later(returnToVideo, SCENE_MS - EXIT_MS, token);
  }
  function ended() {
    if (phase !== 'video' || !canRun() || fallback || reducedMotion.matches) return;
    if (getComputedStyle(interlude).display === 'none') {
      seekStart();
      playQuietly();
      return;
    }
    invalidate();
    setPhase('hold');
    video.pause();
    later(showRoute, HOLD_MS);
  }
  function suspend() {
    if (phase === 'suspended') return;
    restartOnResume = restartOnResume || !['video', 'reduced-motion', 'fallback'].includes(phase) || video.ended;
    invalidate();
    hideInterlude();
    video.pause();
    setPhase('suspended');
  }
  function resume() {
    if (!canRun()) { suspend(); return; }
    video.loop = reducedMotion.matches || fallback ? originalLoop : false;
    if (restartOnResume || video.ended) seekStart();
    restartOnResume = false;
    setPhase(reducedMotion.matches ? 'reduced-motion' : fallback ? 'fallback' : 'video');
    playQuietly();
  }
  function updateVisibility() {
    // Repeated visible notifications must not reset an active route's phase.
    if (canRun()) {
      if (phase === 'suspended') resume();
    }
    else suspend();
  }
  function updateMotionPreference() {
    restartOnResume = !['video', 'reduced-motion', 'fallback', 'suspended'].includes(phase) || video.ended;
    invalidate();
    hideInterlude();
    if (canRun()) resume();
    else suspend();
  }

  interlude.dataset.controller = 'ready';
  interlude.dataset.cycle = '0';
  video.addEventListener('ended', ended);
  video.addEventListener('playing', () => {
    if (phase === 'returning') requestVideoReveal(generation);
  });
  video.addEventListener('error', useVideoFallback);
  document.addEventListener('visibilitychange', updateVisibility);
  reducedMotion.addEventListener('change', updateMotionPreference);
  addEventListener('pagehide', () => { pageActive = false; suspend(); });
  addEventListener('pageshow', () => { pageActive = true; updateVisibility(); });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const entry = entries.find(item => item.target === hero);
      if (!entry) return;
      const next = entry.isIntersecting;
      if (next !== inViewport) {
        inViewport = next;
        updateVisibility();
      }
    }, { threshold: 0 });
    observer.observe(hero);
  }
  resume();
})();
