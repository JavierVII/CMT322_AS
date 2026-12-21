const words = {
  en: { discover: 'Discover more', slideshow: 'Community photos and announcements', controls: 'Slideshow controls', photo: n => `Show slide ${n}`, communityPhoto: n => `Community photo ${n}`, pause: 'Pause slideshow', play: 'Play slideshow', next: 'Show next slide', status: (n, total) => `Slide ${n} of ${total}` },
  ms: { discover: 'Terokai lebih lanjut', slideshow: 'Foto komuniti dan pengumuman', controls: 'Kawalan tayangan slaid', photo: n => `Tunjukkan slaid ${n}`, communityPhoto: n => `Foto komuniti ${n}`, pause: 'Jeda tayangan', play: 'Mainkan tayangan', next: 'Tunjukkan slaid seterusnya', status: (n, total) => `Slaid ${n} daripada ${total}` },
  'zh-Hans': { discover: '探索更多', slideshow: '社区图片与公告', controls: '图片轮播控制', photo: n => `显示第${n}张`, communityPhoto: n => `社区图片${n}`, pause: '暂停轮播', play: '播放轮播', next: '显示下一张', status: (n, total) => `第${n}张，共${total}张` },
  'zh-Hant': { discover: '探索更多', slideshow: '社區圖片與公告', controls: '圖片輪播控制', photo: n => `顯示第${n}張`, communityPhoto: n => `社區圖片${n}`, pause: '暫停輪播', play: '播放輪播', next: '顯示下一張', status: (n, total) => `第${n}張，共${total}張` }
};
export const homeMotionText = language => words[language] || words.en;

Object.assign(words.en, { headline: ['Construction updates', 'for your community'], mapPreview: 'Explore five sample work areas, their access routes and nearby businesses.' });
Object.assign(words.ms, { headline: ['Maklumat pembinaan', 'untuk komuniti anda'], mapPreview: 'Terokai lima kawasan kerja contoh, laluan akses dan perniagaan berdekatan.' });
Object.assign(words['zh-Hans'], { headline: ['了解身边的', '施工变化'], mapPreview: '浏览五个示例区域，查看通行路线和附近商家。' });
Object.assign(words['zh-Hant'], { headline: ['了解身邊的', '施工變化'], mapPreview: '瀏覽五個示例區域，查看通行路線和附近商家。' });

export function mountHomeMotion(root, language, state = {}) {
  const copy = homeMotionText(language);
  const frame = root.querySelector('.home-hero-frame');
  const slides = [...root.querySelectorAll('[data-hero-slide]')];
  const dots = [...root.querySelectorAll('[data-hero-dot]')];
  const pause = root.querySelector('[data-hero-pause]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let active = Math.max(0, Math.min(state.active ?? 0, slides.length - 1));
  // Photos hold for five seconds; posters get more reading time.
  const holds = slides.map(slide => slide.dataset.heroKind === 'announcement' ? 9000 : 5000);
  let remaining = state.remaining ?? holds[active];
  let timer;
  let startedAt;
  let headlineAnimations = [];
  const topicAnimations = [];
  let manuallyPaused = state.paused ?? reducedMotion.matches;
  let visible = true;
  let focused = false;
  let hovered = frame.matches(':hover') && matchMedia('(hover: hover)').matches;
  let disposed = false;

  const canPlay = () => !disposed && !manuallyPaused && !reducedMotion.matches && visible && !focused && !hovered && !document.hidden;
  function stopClock() {
    if (timer !== undefined) remaining = Math.max(0, remaining - (performance.now() - startedAt));
    clearTimeout(timer);
    timer = undefined;
    state.remaining = remaining;
  }
  function revealHeadline(restart = false) {
    headlineAnimations.forEach(animation=>animation.cancel());
    headlineAnimations = [];
    if (restart) state.introTime = 0;
    if (reducedMotion.matches) { state.introTime = 2050; return; }
    if (!restart && state.introTime >= 2050) return;
    root.querySelectorAll('.hero-brand-title,.hero-statement').forEach((node,index)=>{
      if (!node.animate) return;
      const animation = node.animate([{transform:'translateY(100%)',opacity:0},{transform:'translateY(0)',opacity:1}], {duration:2000,delay:index*50,easing:index?'ease':'linear',fill:'both'});
      animation.pause();
      animation.currentTime = state.introTime ?? 0;
      headlineAnimations.push(animation);
    });
  }
  function schedule() {
    stopClock();
    // Pausing or focusing a control must settle readable text, not freeze it
    // halfway behind its reveal mask. Visibility-only pauses may resume in place.
    if (reducedMotion.matches || manuallyPaused || focused || hovered) headlineAnimations.forEach(animation=>animation.finish());
    else headlineAnimations.forEach(animation=>{
      const timing=animation.effect.getTiming();
      if (animation.currentTime >= timing.duration + timing.delay) return;
      if (canPlay()) animation.play(); else animation.pause();
    });
    if (!canPlay()) return;
    startedAt = performance.now();
    timer = setTimeout(() => {
      timer = undefined;
      show((active + 1) % slides.length);
      remaining = holds[active];
      if (active === 0) revealHeadline(true);
      schedule();
    }, remaining);
  }
  function updatePause() {
    const paused = manuallyPaused || reducedMotion.matches;
    pause.setAttribute('aria-label', reducedMotion.matches ? copy.next : paused ? copy.play : copy.pause);
    pause.querySelector('[data-pause-icon]').toggleAttribute('hidden', paused);
    pause.querySelector('[data-play-icon]').toggleAttribute('hidden', !paused);
    if (reducedMotion.matches) pause.removeAttribute('aria-pressed');
    else pause.setAttribute('aria-pressed', String(paused));
  }
  function show(index, announce = false) {
    active = index;
    state.active = index;
    slides.forEach((slide, position) => {
      const current = position === index;
      slide.classList.toggle('is-active', current);
      slide.inert = !current;
      slide.setAttribute('aria-hidden', String(!current));
    });
    dots.forEach((dot, position) => dot.setAttribute('aria-pressed', String(position === index)));
    if (announce) root.querySelector('[data-hero-status]').textContent = copy.status(index + 1, slides.length);
  }
  dots.forEach((dot, index) => dot.addEventListener('click', () => {
    stopClock();
    manuallyPaused = true;
    state.paused = true;
    show(index, true);
    remaining = holds[index];
    headlineAnimations.forEach(animation=>animation.finish());
    updatePause();
    schedule();
  }, options));
  pause.addEventListener('click', () => {
    if (reducedMotion.matches) { show((active + 1) % slides.length, true); remaining = holds[active]; state.remaining = remaining; return; }
    manuallyPaused = !manuallyPaused;
    state.paused = manuallyPaused;
    // Explicit playback takes precedence over the control retaining focus.
    if (!manuallyPaused) { focused = false; hovered = false; }
    updatePause();
    schedule();
  }, options);
  frame.addEventListener('focusin', () => { focused = true; schedule(); }, options);
  frame.addEventListener('focusout', event => { focused = frame.contains(event.relatedTarget); schedule(); }, options);
  frame.addEventListener('pointerenter', event => { if(event.pointerType === 'mouse') { hovered = true; schedule(); } }, options);
  frame.addEventListener('pointerleave', event => { if(event.pointerType === 'mouse') { hovered = false; schedule(); } }, options);
  document.addEventListener('visibilitychange', schedule, options);
  reducedMotion.addEventListener('change', () => { updatePause(); schedule(); }, options);
  const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    schedule();
  }, { threshold: 0.1 });
  observer?.observe(frame);

  const route = root.querySelector('.area-route');
  const routeObserver = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    if (!reducedMotion.matches) route.classList.add('route-arrived');
    routeObserver.disconnect();
  }, { threshold: 0.25 });
  if (route) routeObserver?.observe(route);

  // Related Topics uses the reference's quiet fade, not the shared slide-up.
  const topics = [...root.querySelectorAll('.reference-topic')];
  const topicObserver = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      topicObserver.unobserve(entry.target);
      if (reducedMotion.matches || !entry.target.animate || entry.target.contains(document.activeElement)) continue;
      const index=topics.indexOf(entry.target);
      const animation=entry.target.animate([{opacity:0},{opacity:1}],{duration:1250,delay:innerWidth>1024?500+index*300:index*150,easing:'ease',fill:'both'});
      topicAnimations.push(animation);
      entry.target.addEventListener('focusin',()=>animation.finish(),options);
    }
  },{threshold:.1});
  topics.forEach(topic=>{if(topic.getBoundingClientRect().top>=innerHeight)topicObserver?.observe(topic);});
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)topicAnimations.forEach(animation=>animation.finish());},options);
  show(active);
  revealHeadline();
  updatePause();
  schedule();
  return () => {
    stopClock();
    state.introTime = headlineAnimations.length ? Math.max(...headlineAnimations.map(animation=>animation.currentTime??0)) : state.introTime??2050;
    disposed = true;
    headlineAnimations.forEach(animation=>animation.cancel());
    topicAnimations.forEach(animation=>animation.cancel());
    controller.abort();
    observer?.disconnect();
    routeObserver?.disconnect();
    topicObserver?.disconnect();
  };
}
