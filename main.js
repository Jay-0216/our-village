// 우리의 마을 소개 페이지: 맨 위 장면 넘기기, 사진 크게 보기, 예고편(소리 꺼진 채 시작), 내려받기 링크.
(() => {
  'use strict';

  // ── 내려받기 링크: 올릴 곳이 정해지면 여기만 채운다(빈 값이면 「준비 중」)
  const DOWNLOADS = {
    setup: 'https://github.com/Jay-0216/our-village/releases/latest/download/OurVillage-Setup-1.0.0.exe',
    portable: 'https://github.com/Jay-0216/our-village/releases/latest/download/OurVillage-Portable-1.0.0.exe',
  };

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ── 맨 위: 내려갈수록 장면이 바뀐다(움직임 줄이기면 첫 장면 하나)
  const hero = document.getElementById('hero');
  const scenes = [...document.querySelectorAll('.scene')];
  const sign = document.getElementById('sign');
  const label = document.getElementById('scene-label');
  let current = 0;
  let ticking = false;

  function show(i) {
    if (i === current) return;
    scenes[current].classList.remove('on');
    scenes[i].classList.add('on');
    current = i;
    label.textContent = scenes[i].dataset.label;
    const next = `media/img/sign_${scenes[i].dataset.sign}.png`;
    if (!sign.src.endsWith(next)) sign.src = next;
  }

  function onScroll() {
    ticking = false;
    if (reduce.matches) return;
    const r = hero.getBoundingClientRect();
    const run = Math.max(1, hero.offsetHeight - window.innerHeight);
    const t = Math.min(1, Math.max(0, -r.top / run));
    show(Math.min(scenes.length - 1, Math.floor(t * scenes.length)));
    // 살짝 깊이감: 장면이 천천히 위로 흐르고 조금 다가온다
    const local = t * scenes.length - current;
    const img = scenes[current];
    img.style.setProperty('--shift', `${(-local * 24).toFixed(1)}px`);
    img.style.setProperty('--zoom', (1 + local * 0.03).toFixed(4));
  }
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  reduce.addEventListener?.('change', () => {
    if (reduce.matches) {
      show(0);
      scenes.forEach((s) => s.style.removeProperty('--shift'));
    }
  });
  // 장면 그림은 첫 화면이 뜬 뒤에 미리 받아 둔다
  window.addEventListener('load', () => scenes.forEach((s) => s.loading === 'lazy' && (s.loading = 'eager')));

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
  if (ready) document.getElementById('dl-note').textContent = '아직 만드는 중이라 버그가 보이면 알려 줘!';
})();
