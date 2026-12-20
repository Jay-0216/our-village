// 우리의 마을 소개 페이지: 스크롤 연출(GSAP), 사진 크게 보기, 예고편(소리 꺼진 채 시작), 내려받기 링크.
(() => {
  'use strict';

  // ── 내려받기 링크: 올릴 곳이 정해지면 여기만 채운다(빈 값이면 「준비 중」)
  const DOWNLOADS = {
    setup: 'https://github.com/Jay-0216/our-village/releases/latest/download/OurVillage-Setup-1.0.0.exe',
    portable: 'https://github.com/Jay-0216/our-village/releases/latest/download/OurVillage-Portable-1.0.0.exe',
  };

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ── 스크롤 연출(GSAP + ScrollTrigger, site/vendor). 움직임 줄이기거나 GSAP이 없으면 정지판 그대로
  const root = document.documentElement;
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) root.classList.remove('motion');
  else {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      root.classList.add('motion');
      const off = new AbortController();
      const undo = setupMotion(off.signal);
      ScrollTrigger.refresh();
      return () => { off.abort(); undo(); root.classList.remove('motion', 'ready'); };
    });
    // 움직임 줄이기를 켜면 matchMedia가 모든 움직임을 되돌린다(위 정리 함수)
  }

  function setupMotion(signal) {
    // 1) 첫 화면: 간판이 살짝 내려앉고, 한 줄 소개가 두 마디로 천천히, 단추가 뒤따라
    const hero = document.getElementById('hero');
    const pitch = hero.querySelector('.pitch');
    root.classList.add('ready'); // CSS가 잠깐 가려 둔 첫 글자들을 이제 GSAP이 맡는다(같은 틀 안이라 깜빡임 없음)
    gsap.timeline({ defaults: { ease: 'power2.out' } })
      .from('#sign', { y: -26, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.6)' })
      .from(pitch, { y: 12, autoAlpha: 0, duration: 0.6 }, '-=0.35')
      .from(pitch.children, { y: 8, autoAlpha: 0, duration: 0.7, stagger: 0.45 }, '-=0.3')
      .from('.hero-actions', { y: 10, autoAlpha: 0, duration: 0.6 }, '-=0.25');

    // 2) 내려가면 먼바다(뒤)에서 섬 바닷가(앞)가 다가온다. 층마다 빠르기가 달라 깊이가 생긴다
    const label = document.getElementById('scene-label');
    const labelText = label.textContent;
    label.textContent = '먼바다 · 바람 타기';
    gsap.set('.shore', { autoAlpha: 0, scale: 0.9 });
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, start: 'top top', end: 'bottom bottom', scrub: 0.6,
        onUpdate: (st) => { const t = st.progress > 0.42 ? labelText : '먼바다 · 바람 타기'; if (label.textContent !== t) label.textContent = t; },
      },
    })
      .to('.sea', { scale: 1.3, yPercent: -4, duration: 1 }, 0)
      .to('.swell', { yPercent: 60, autoAlpha: 0, duration: 0.7 }, 0)
      .to('.scroll-hint', { autoAlpha: 0, duration: 0.12 }, 0)
      .to('.shore', { autoAlpha: 1, duration: 0.45 }, 0.15)
      .to('.shore', { scale: 1.12, duration: 0.85 }, 0.15)
      .to('.hero-copy', { yPercent: -14, autoAlpha: 0, duration: 0.3 }, 0.7);

    // 3) 사계절: 화면을 붙여 두고 열두 장을 봄→겨울 순으로 겹쳐 바꾼다. 장마다 아주 천천히 다가온다
    const track = document.querySelector('.season-track');
    const shots = gsap.utils.toArray('.season-shot');
    const sign = document.querySelector('.season-sign');
    const dots = gsap.utils.toArray('.season-dots li');
    const STEP = 1.6, FADE = 0.8;
    let season = '';
    const setSeason = (i) => {
      const s = shots[Math.max(0, Math.min(shots.length - 1, i))].dataset.season;
      if (s === season) return;
      const first = !season;
      season = s;
      sign.src = `media/img/sign_${s}.png`;
      dots.forEach((d) => d.classList.toggle('on', d.dataset.season === s));
      if (!first) gsap.fromTo(sign, { scale: 0.9, y: -4 }, { scale: 1, y: 0, duration: 0.5, ease: 'back.out(3)', overwrite: true });
    };
    setSeason(0);
    gsap.set(shots.slice(1), { autoAlpha: 0 });
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: track, start: 'top top', end: 'bottom bottom', scrub: 0.5,
        onUpdate: () => setSeason(Math.floor((tl.time() + FADE / 2) / STEP)),
      },
    });
    shots.forEach((fig, i) => {
      const at = i * STEP - FADE; // 이 장이 나타나기 시작하는 때
      if (i > 0) {
        tl.to(fig, { autoAlpha: 1, duration: FADE }, at);
        tl.to(shots[i - 1].querySelector('figcaption'), { autoAlpha: 0, duration: FADE / 2 }, at);
        tl.set(shots[i - 1], { autoAlpha: 0 }, at + FADE); // 다 덮이면 아래 장은 그리지 않게
      }
      tl.fromTo(fig.querySelector('img'), { scale: 1.06 }, { scale: 1, duration: STEP + FADE }, Math.max(0, at));
    });
    tl.to({}, { duration: 0.6 }); // 마지막 장은 조금 머문다
    // 계절 간판은 사계절 칸 가까이 오면 미리 받아 둔다
    ScrollTrigger.create({ trigger: track, start: 'top 200%', once: true, onEnter: () => ['spring', 'summer', 'autumn', 'winter'].forEach((s) => { new Image().src = `media/img/sign_${s}.png`; }) });

    // 4) 아래 칸들은 화면에 들어올 때 살며시 떠오른다(한 번만)
    const rise = (targets, vars = {}) => {
      const els = gsap.utils.toArray(targets);
      if (!els.length) return;
      gsap.set(els, { autoAlpha: 0, y: 36 });
      ScrollTrigger.batch(els, { start: 'top 90%', once: true, onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power2.out', stagger: 0.12, overwrite: true, ...vars }) });
    };
    rise('#features .feature, #features .companions');
    rise('#gallery .gallery li', { duration: 0.7, stagger: 0.06 });
    rise('#trailer .trailer', { duration: 1.1 }); // 예고편 칸이 빠진 판이면 건너뛴다
    rise('#download .download, #download .smartscreen');

    // 5) 내려받기 단추: 누르면 꾹 눌렸다가 말랑하게 튀어 오른다(쫀득)
    const press = (el) => {
      gsap.set(el, { transformOrigin: '50% 100%' });
      const to = (v) => gsap.to(el, { overwrite: 'auto', ...v });
      el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && to({ y: -2, duration: 0.2, ease: 'power2.out' }), { signal });
      el.addEventListener('pointerleave', () => to({ y: 0, scaleX: 1, scaleY: 1, duration: 0.35, ease: 'power2.out' }), { signal });
      el.addEventListener('pointerdown', () => to({ y: 2, scaleX: 1.05, scaleY: 0.9, duration: 0.09, ease: 'power2.out' }), { signal });
      const up = (e) => to({ y: e.pointerType === 'mouse' ? -2 : 0, scaleX: 1, scaleY: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.32)' });
      el.addEventListener('pointerup', up, { signal });
      el.addEventListener('pointercancel', up, { signal });
    };
    document.querySelectorAll('.hero-actions .btn, .dl').forEach(press);

    return () => { label.textContent = labelText; };
  }

  // ── 사진 크게 보기
  const box = document.getElementById('lightbox');
  const boxImg = document.getElementById('lightbox-img');
  const boxCap = document.getElementById('lightbox-cap');
  const shots = [...document.querySelectorAll('#gallery-list button')];
  let at = 0;
  const open = (i) => {
    at = (i + shots.length) % shots.length;
    const img = shots[at].querySelector('img');
    boxImg.src = shots[at].dataset.full;
    boxImg.alt = img.alt;
    boxCap.textContent = img.alt;
  };
  shots.forEach((b, i) => b.addEventListener('click', () => {
    open(i);
    box.showModal();
  }));
  box.addEventListener('click', (e) => {
    const v = e.target.closest('[data-lb]')?.dataset.lb;
    if (v === 'close' || e.target === box) box.close();
    else if (v) open(at + Number(v));
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') open(at - 1);
    if (e.key === 'ArrowRight') open(at + 1);
  });
  box.addEventListener('close', () => shots[at]?.focus());

  // 예고편 칸이 없으면(다시 찍는 동안 빼 둔 판) 건너뛴다
  if (document.getElementById('video')) {
    // ── 예고편: 소리 꺼진 채 시작, 단추로 소리 켜기
    const video = document.getElementById('video');
    const playBtn = document.getElementById('play');
    const muteBtn = document.getElementById('unmute');
    const tabs = [...document.querySelectorAll('.trailer-tabs [role=tab]')];
    const setPlayUi = () => {
      const on = !video.paused;
      playBtn.textContent = on ? '❚❚ 멈춤' : '▶ 재생';
      playBtn.setAttribute('aria-pressed', String(on));
    };
    const setMuteUi = () => {
      muteBtn.textContent = video.muted ? '🔇 소리 켜기' : '🔊 소리 끄기';
      muteBtn.setAttribute('aria-pressed', String(!video.muted));
    };
    const play = () => video.play().catch(() => {});
    playBtn.addEventListener('click', () => (video.paused ? play() : video.pause()));
    muteBtn.addEventListener('click', () => {
      video.muted = !video.muted;
      if (!video.muted && video.paused) play();
    });
    video.addEventListener('play', setPlayUi);
    video.addEventListener('pause', setPlayUi);
    video.addEventListener('volumechange', setMuteUi);
    video.addEventListener('click', () => (video.paused ? play() : video.pause()));

    function pick(tab) {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      document.getElementById('video-box').setAttribute('aria-labelledby', tab.id);
      const wasPlaying = !video.paused;
      video.poster = tab.dataset.poster;
      video.innerHTML = `<source src="${tab.dataset.src}" type="video/webm" /><source src="${tab.dataset.mp4}" type="video/mp4" />`;
      video.load();
      if (wasPlaying || !reduce.matches) play();
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        n.focus();
        pick(n);
      });
    });

    // 화면에 보이면 (소리 없이) 재생, 벗어나면 멈춤. 움직임 줄이기면 저절로 틀지 않는다
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => {
        for (const e of es) {
          if (e.isIntersecting && !reduce.matches && video.muted) {
            video.preload = 'auto';
            play();
          } else if (!e.isIntersecting && !video.paused) video.pause();
        }
      }, { threshold: 0.5 }).observe(video);
    }
    // 「예고편 보기」: 내려가서 틀어 준다
    document.querySelectorAll('[data-play-trailer]').forEach((a) => a.addEventListener('click', () => {
      video.preload = 'auto';
      play();
    }));
  }

  // ── 내려받기
  const dl = { setup: document.getElementById('dl-setup'), portable: document.getElementById('dl-portable') };
  let ready = 0;
  for (const [k, a] of Object.entries(dl)) {
    if (DOWNLOADS[k]) {
      a.href = DOWNLOADS[k];
      a.removeAttribute('data-pending');
      ready++;
    } else {
      a.setAttribute('aria-disabled', 'true');
      a.addEventListener('click', (e) => e.preventDefault());
    }
  }
  // 링크가 열리면 「곧 열려」만 빼고 제보 안내(html의 링크)는 그대로 둔다
  if (ready) {
    const note = document.getElementById('dl-note');
    note.firstChild.textContent = note.firstChild.textContent.replace(/^링크는 곧 열려\.\s*/, '');
  }
})();
