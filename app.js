/* =========================================================
   SMNVWV × УМНИЦА® — CHAT WRAPPED 25↗26
   8-Slide Stories Engine, Mystery Reveal, Counters, Audio & FX
   ========================================================= */

(() => {
  const stage = document.getElementById('storyStage');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const tracks = Array.from(document.querySelectorAll('.progress-track'));
  const fills = tracks.map(t => t.querySelector('.progress-fill'));

  const btnPrev = document.getElementById('btnPrev');
  const btnNext = document.getElementById('btnNext');
  const btnPause = document.getElementById('btnPause');
  const btnSound = document.getElementById('btnSound');
  const btnMusic = document.getElementById('btnMusic');
  const btnUploadMusic = document.getElementById('btnUploadMusic');
  const musicTrackLabel = document.getElementById('musicTrackLabel');
  const musicStatus = document.getElementById('musicStatus');
  const bgMusic = document.getElementById('bgMusic');
  const kylieMusic = document.getElementById('kylieMusic');
  const musicFileInput = document.getElementById('musicFileInput');

  const btnStart = document.getElementById('btnStart');
  const btnPocket = document.getElementById('btnPocket');
  const btnVault = document.getElementById('btnVault');
  const btnReplay = document.getElementById('btnReplay');
  const btnNextYear = document.getElementById('btnNextYear');
  const vinylPlayer = document.getElementById('vinylPlayer');
  const vinylStateLabel = document.getElementById('vinylStateLabel');
  const mysteryCard = document.getElementById('mysteryCard');
  const archetypeModal = document.getElementById('archetypeModal');
  const btnCloseDossier = document.getElementById('btnCloseDossier');
  const btnListenVoice = document.getElementById('btnListenVoice');
  const btnSendMeme = document.getElementById('btnSendMeme');
  const dossierPanels = Array.from(document.querySelectorAll('.dossier-panel'));
  const dossierTabs = Array.from(document.querySelectorAll('[data-switch-dossier]'));
  const tapLayer = document.getElementById('tapLayer');
  const fxCanvas = document.getElementById('fxCanvas');
  const orb1 = document.querySelector('.ambient-orb-1');
  const orb2 = document.querySelector('.ambient-orb-2');

  const TOTAL = slides.length;
  let currentIndex = 0;
  let isPaused = false;
  let isHolding = false;
  let isDossierOpen = false;
  let elapsed = 0;
  let lastFrameTime = performance.now();
  let transitionLock = false;
  let activeCounterHandles = [];
  let receiptTickTimers = [];

  // Per-slide desktop ambient glow mood (9 slides)
  const SLIDE_MOODS = [
    ['radial-gradient(circle, #7B1BFF 0%, transparent 70%)', 'radial-gradient(circle, #E2FF00 0%, transparent 70%)'],
    ['radial-gradient(circle, #E2FF00 0%, transparent 70%)', 'radial-gradient(circle, #3B3B48 0%, transparent 70%)'],
    ['radial-gradient(circle, #A8B5C8 0%, transparent 70%)', 'radial-gradient(circle, #E2FF00 0%, transparent 70%)'],
    ['radial-gradient(circle, #E2FF00 0%, transparent 70%)', 'radial-gradient(circle, #2EF5D4 0%, transparent 70%)'],
    ['radial-gradient(circle, #4A4A54 0%, transparent 70%)', 'radial-gradient(circle, #E2FF00 0%, transparent 70%)'],
    ['radial-gradient(circle, #E2FF00 0%, transparent 70%)', 'radial-gradient(circle, #FF9E6D 0%, transparent 70%)'],
    ['radial-gradient(circle, #8B2CFF 0%, transparent 70%)', 'radial-gradient(circle, #2EF5D4 0%, transparent 70%)'],
    ['radial-gradient(circle, #0099FF 0%, transparent 70%)', 'radial-gradient(circle, #FF4D1A 0%, transparent 70%)'],
    ['radial-gradient(circle, #8E2BFF 0%, transparent 70%)', 'radial-gradient(circle, #E2FF00 0%, transparent 70%)'],
  ];

  /* =======================================================
     DUAL-TRACK MUSIC ENGINE
     Slides 1–8: sombr — 12 to 12
     Slide 9 (Vinyl): Kylie Minogue — In My Arms
     ======================================================= */
  class TrackChannel {
    constructor(audioEl, config, onStateChange) {
      this.audio = audioEl;
      this.config = config;
      this.onStateChange = onStateChange;
      this.audio.volume = 0;
      this.targetVol = config.targetVol || 0.72;
      this.isPlaying = false;
      this.sourceReady = false;
      this.loading = false;
      this.customLoaded = false;
      this.fadeRaf = null;

      this.audio.addEventListener('play', () => {
        this.isPlaying = true;
        this.onStateChange();
      });
      this.audio.addEventListener('pause', () => {
        this.isPlaying = false;
        this.onStateChange();
      });

      this.resolveTrack();
    }

    fadeTo(vol, duration = 650, onDone) {
      cancelAnimationFrame(this.fadeRaf);
      const startVol = this.audio.volume;
      const startTime = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - startTime) / duration);
        this.audio.volume = Math.max(0, Math.min(1, startVol + (vol - startVol) * t));
        if (t < 1) this.fadeRaf = requestAnimationFrame(step);
        else if (onDone) onDone();
      };
      this.fadeRaf = requestAnimationFrame(step);
    }

    tryLocalSrc(url) {
      return new Promise((resolve) => {
        const probe = new Audio();
        probe.preload = 'metadata';
        let settled = false;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          probe.src = '';
          resolve(ok);
        };
        probe.addEventListener('loadedmetadata', () => finish(true), { once: true });
        probe.addEventListener('error', () => finish(false), { once: true });
        setTimeout(() => finish(false), 1200);
        probe.src = url;
      });
    }

    fetchItunesPreview() {
      return new Promise((resolve) => {
        const cbName = `__itunesCb_${this.config.key}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        const script = document.createElement('script');
        let done = false;

        const cleanup = () => {
          if (script.parentNode) script.parentNode.removeChild(script);
          try { delete window[cbName]; } catch (_) {}
        };

        window[cbName] = (data) => {
          if (done) return;
          done = true;
          cleanup();
          const results = (data && data.results) || [];
          const { artistRx, trackRx } = this.config;
          const match =
            results.find(r => r.previewUrl && artistRx.test(r.artistName || '') && trackRx.test(r.trackName || '')) ||
            results.find(r => r.previewUrl && trackRx.test(r.trackName || '')) ||
            results.find(r => r.previewUrl);
          resolve(match ? match.previewUrl : null);
        };

        script.onerror = () => { if (!done) { done = true; cleanup(); resolve(null); } };
        setTimeout(() => { if (!done) { done = true; cleanup(); resolve(null); } }, 5000);

        script.src = `https://itunes.apple.com/search?term=${encodeURIComponent(this.config.itunesQuery)}&entity=song&limit=10&callback=${cbName}`;
        document.head.appendChild(script);
      });
    }

    async resolveTrack() {
      if (this.customLoaded || this.sourceReady) return true;
      this.loading = true;
      this.onStateChange();

      for (const path of this.config.localPaths) {
        if (await this.tryLocalSrc(path)) {
          this.audio.src = path;
          this.sourceReady = true;
          this.loading = false;
          this.onStateChange();
          return true;
        }
      }

      const previewUrl = await this.fetchItunesPreview();
      this.loading = false;
      if (previewUrl) {
        this.audio.src = previewUrl;
        this.sourceReady = true;
        this.onStateChange();
        return true;
      }

      this.onStateChange();
      return false;
    }

    loadLocalFile(file) {
      if (!file) return;
      this.customLoaded = true;
      this.sourceReady = true;
      this.audio.src = URL.createObjectURL(file);
      return this.play();
    }

    async play() {
      if (!this.sourceReady) {
        const ok = await this.resolveTrack();
        if (!ok) {
          musicFileInput?.click();
          return false;
        }
      }
      try {
        this.audio.volume = Math.max(0.02, this.audio.volume);
        await this.audio.play();
        this.fadeTo(this.targetVol, 850);
        return true;
      } catch (_) {
        this.isPlaying = false;
        this.onStateChange();
        return false;
      }
    }

    pause(fadeMs = 450) {
      if (!this.isPlaying && this.audio.paused) return;
      this.fadeTo(0.001, fadeMs, () => {
        this.audio.pause();
      });
    }
  }

  class MusicCoordinator {
    constructor() {
      this.activeKey = 'sombr';
      this.userWantsMusic = false;
      this.channels = {
        sombr: new TrackChannel(bgMusic, {
          key: 'sombr',
          labelHtml: '<b>sombr</b> — 12 to 12',
          localPaths: ['assets/sombr-12-to-12.mp3', 'assets/sombr-12-to-12.m4a', 'assets/sombr-12-to-12.wav'],
          itunesQuery: 'sombr 12 to 12',
          artistRx: /sombr/i,
          trackRx: /12\s*to\s*12/i,
          targetVol: 0.72,
        }, () => this.syncUI()),
        kylie: new TrackChannel(kylieMusic, {
          key: 'kylie',
          labelHtml: '<b>Kylie Minogue</b> — In My Arms',
          localPaths: ['assets/kylie-in-my-arms.mp3', 'assets/kylie-in-my-arms.m4a', 'assets/kylie-in-my-arms.wav'],
          itunesQuery: 'Kylie Minogue In My Arms',
          artistRx: /kylie/i,
          trackRx: /in\s*my\s*arms/i,
          targetVol: 0.78,
        }, () => this.syncUI()),
      };
    }

    get current() {
      return this.channels[this.activeKey];
    }

    get isPlaying() {
      return this.current.isPlaying;
    }

    syncUI() {
      const ch = this.current;
      stage.classList.toggle('music-playing', ch.isPlaying);
      if (musicTrackLabel) musicTrackLabel.innerHTML = ch.config.labelHtml;
      if (musicStatus) {
        if (ch.loading) musicStatus.textContent = '...';
        else musicStatus.textContent = ch.isPlaying ? 'ON' : 'PLAY';
      }

      // Sync Slide 9 vinyl turntable animation & label with Kylie Minogue playback
      const vinylSpinning = this.channels.kylie.isPlaying && currentIndex === 8;
      if (vinylPlayer) vinylPlayer.classList.toggle('is-spinning', vinylSpinning);
      const slide9 = slides[8];
      if (slide9) slide9.classList.toggle('is-vinyl-playing', vinylSpinning);
      if (vinylStateLabel) {
        vinylStateLabel.textContent = vinylSpinning ? '● ИГРАЕТ • 128 BPM' : '▶ НАЖМИ НА ПЛАСТИНКУ';
      }
    }

    switchForSlide(slideIdx) {
      const nextKey = slideIdx === 8 ? 'kylie' : 'sombr';
      if (nextKey === this.activeKey) {
        // Still attempt auto-play Kylie if landing on Slide 9 while user already enabled music
        if (nextKey === 'kylie' && this.userWantsMusic && !this.channels.kylie.isPlaying) {
          this.channels.kylie.play();
        }
        this.syncUI();
        return;
      }

      const prevCh = this.current;
      const wasPlaying = prevCh.isPlaying || this.userWantsMusic;
      prevCh.pause(550);

      this.activeKey = nextKey;
      this.syncUI();

      // Auto-crossfade into the slide's track if audio was already enabled OR when entering vinyl Slide 9!
      if (wasPlaying || nextKey === 'kylie') {
        this.current.play().then(ok => {
          if (ok) this.userWantsMusic = true;
          this.syncUI();
        });
      }
    }

    play() {
      this.userWantsMusic = true;
      const otherKey = this.activeKey === 'kylie' ? 'sombr' : 'kylie';
      this.channels[otherKey].pause(300);
      return this.current.play();
    }

    pause() {
      this.userWantsMusic = false;
      this.current.pause(350);
    }

    toggle() {
      if (this.current.isPlaying) this.pause();
      else this.play();
    }

    duck(ducked) {
      if (!this.current.isPlaying) return;
      this.current.fadeTo(ducked ? 0.22 : this.current.targetVol, 350);
    }

    loadLocalFile(file) {
      this.userWantsMusic = true;
      const otherKey = this.activeKey === 'kylie' ? 'sombr' : 'kylie';
      this.channels[otherKey].pause(200);
      return this.current.loadLocalFile(file);
    }
  }

  const music = new MusicCoordinator();

  /* =======================================================
     WEB AUDIO MICRO-SOUNDSCAPE
     ======================================================= */
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.enabled = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setEnabled(val) {
      this.enabled = val;
      if (val) this.init();
      stage.classList.toggle('sound-on', this.enabled);
    }

    toggle() {
      const nextState = !(this.enabled || music.isPlaying);
      this.setEnabled(nextState);
      if (nextState) {
        this.playClick(1.15);
        music.play();
      } else {
        music.pause();
      }
    }

    playClick(pitch = 1) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(500 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(135 * pitch, now + 0.06);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    playTick(step = 0) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(820 + step * 26, now);
      osc.frequency.exponentialRampToValueAtTime(400, now + 0.028);
      gain.gain.setValueAtTime(0.026, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.036);
    }

    playWarmChord() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = [349.23, 440.0, 523.25, 659.25, 783.99];
      freqs.forEach((f, idx) => {
        const t = now + idx * 0.075;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.038, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 1.55);
      });
    }

    playRevealImpact() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      // Deep dramatic bass thump + crystalline shimmer
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(160, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + 0.42);
      subGain.gain.setValueAtTime(0.18, now);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      sub.connect(subGain);
      subGain.connect(this.ctx.destination);
      sub.start(now);
      sub.stop(now + 0.5);

      [523.25, 659.25, 987.77].forEach((f, idx) => {
        const t = now + 0.04 + idx * 0.045;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.035, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.95);
      });
    }
  }

  const sfx = new SoundFX();

  /* =======================================================
     LIVE NUMBER COUNTERS (UNHURRIED CINEMATIC PACE)
     ======================================================= */
  function formatNumber(n, format) {
    const rounded = Math.round(n);
    if (format === 'space') {
      return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    }
    return String(rounded);
  }

  function clearCounters() {
    activeCounterHandles.forEach(id => cancelAnimationFrame(id));
    activeCounterHandles = [];
    receiptTickTimers.forEach(t => clearTimeout(t));
    receiptTickTimers = [];
  }

  function runSlideCounters(slideEl, slideIdx) {
    clearCounters();
    const counters = Array.from(slideEl.querySelectorAll('.counter'));

    counters.forEach((el, i) => {
      const target = Number(el.dataset.target || 0);
      const fmt = el.dataset.format || '';
      el.textContent = '0';

      let startDelay = 680 + i * 260;
      let duration = 1850;

      if (slideIdx === 3) {
        startDelay = 920 + i * 260;
        duration = 1750;
      } else if (slideIdx === 4) {
        // Synced with slower receipt print (0.5s + r * 0.165s)
        startDelay = 520 + i * 165;
        duration = 1050;
      }

      const timer = setTimeout(() => {
        const start = performance.now();
        if (slideIdx === 4) sfx.playTick(i);

        function step(now) {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 4);
          el.textContent = formatNumber(target * eased, fmt);
          if (t < 1) {
            const raf = requestAnimationFrame(step);
            activeCounterHandles.push(raf);
          } else {
            el.textContent = formatNumber(target, fmt);
          }
        }

        const raf = requestAnimationFrame(step);
        activeCounterHandles.push(raf);
      }, startDelay);

      receiptTickTimers.push(timer);
    });

    if (slideIdx === 4) {
      [7, 8, 9, 10].forEach(rowIdx => {
        const timer = setTimeout(() => sfx.playTick(rowIdx), 520 + rowIdx * 165);
        receiptTickTimers.push(timer);
      });
    }

    if (slideIdx === 5) {
      const timer = setTimeout(() => sfx.playWarmChord(), 620);
      receiptTickTimers.push(timer);
    }
  }

  /* =======================================================
     SLIDE NAVIGATION & PROGRESS ENGINE
     ======================================================= */
  function updateProgressVisuals() {
    const duration = Number(slides[currentIndex].dataset.duration || 14000);
    tracks.forEach((track, i) => {
      track.classList.toggle('is-done', i < currentIndex);
      if (i < currentIndex) {
        fills[i].style.width = '100%';
      } else if (i > currentIndex) {
        fills[i].style.width = '0%';
      } else {
        const pct = Math.min(100, (elapsed / duration) * 100);
        fills[i].style.width = `${pct}%`;
      }
    });
  }

  function updateNavButtons() {
    if (btnPrev) btnPrev.disabled = currentIndex === 0;
    if (btnNext) btnNext.disabled = currentIndex === TOTAL - 1;
  }

  function updateMood(idx) {
    const mood = SLIDE_MOODS[idx] || SLIDE_MOODS[0];
    if (orb1) orb1.style.background = mood[0];
    if (orb2) orb2.style.background = mood[1];
  }

  function openDossier(key) {
    if (!archetypeModal) return;
    isDossierOpen = true;
    archetypeModal.classList.add('is-open');
    archetypeModal.setAttribute('aria-hidden', 'false');
    activateDossierPanel(key);
    sfx.playClick(1.18);
  }

  function activateDossierPanel(key) {
    dossierPanels.forEach(panel => {
      const match = panel.dataset.dossier === key;
      panel.classList.remove('is-active');
      if (match) {
        void panel.offsetWidth; // restart panel animations cleanly
        panel.classList.add('is-active');
      }
    });
    dossierTabs.forEach(tab => {
      tab.classList.toggle('is-active', tab.dataset.switchDossier === key);
    });
  }

  function closeDossier() {
    if (!isDossierOpen || !archetypeModal) return;
    isDossierOpen = false;
    archetypeModal.classList.remove('is-open');
    archetypeModal.setAttribute('aria-hidden', 'true');
    dossierPanels.forEach(p => p.classList.remove('is-active'));
    lastFrameTime = performance.now();
    sfx.playClick(0.88);
  }

  function goToSlide(nextIdx, direction = 'auto', forceReplay = false) {
    if (isDossierOpen) closeDossier();
    if (nextIdx < 0 || nextIdx >= TOTAL) return;
    if (nextIdx === currentIndex && !forceReplay) return;
    if (transitionLock && !forceReplay) return;

    const dir = direction === 'auto'
      ? (nextIdx > currentIndex ? 'next' : 'prev')
      : direction;

    const prevSlide = slides[currentIndex];
    const nextSlide = slides[nextIdx];

    transitionLock = true;
    setTimeout(() => { transitionLock = false; }, 450);

    slides.forEach(s => {
      s.classList.remove('is-exiting-next', 'is-exiting-prev', 'is-entering-next', 'is-entering-prev');
    });

    if (prevSlide !== nextSlide) {
      prevSlide.classList.remove('is-active');
      prevSlide.classList.add(dir === 'next' ? 'is-exiting-next' : 'is-exiting-prev');
    } else {
      nextSlide.classList.remove('is-active');
      void nextSlide.offsetWidth;
    }

    // Reset mystery cover to locked whenever entering Slide 8 fresh (or replaying)
    if (nextIdx === 7 && mysteryCard) {
      mysteryCard.classList.remove('is-revealed');
      mysteryCard.setAttribute('aria-expanded', 'false');
    }

    nextSlide.classList.add(dir === 'next' ? 'is-entering-next' : 'is-entering-prev');
    void nextSlide.offsetWidth;
    nextSlide.classList.remove('is-entering-next', 'is-entering-prev');
    nextSlide.classList.add('is-active');

    currentIndex = nextIdx;
    elapsed = 0;
    lastFrameTime = performance.now();

    updateNavButtons();
    updateProgressVisuals();
    updateMood(currentIndex);
    runSlideCounters(nextSlide, currentIndex);
    music.switchForSlide(currentIndex);

    sfx.playClick(dir === 'next' ? 1.06 : 0.86);
  }

  function nextSlide() {
    if (currentIndex < TOTAL - 1) goToSlide(currentIndex + 1, 'next');
  }

  function prevSlide() {
    if (currentIndex > 0) goToSlide(currentIndex - 1, 'prev');
    else goToSlide(0, 'prev', true);
  }

  function setPaused(val) {
    isPaused = val;
    const effective = isPaused || isHolding;
    stage.classList.toggle('is-paused', effective);
    music.duck(effective);
  }

  function tick(now) {
    const dt = Math.min(100, now - lastFrameTime);
    lastFrameTime = now;

    if (!isPaused && !isHolding && !isDossierOpen) {
      const duration = Number(slides[currentIndex].dataset.duration || 14000);
      // On Slide 8 (Mystery game), pause progress softly at 35% until user taps to reveal!
      const waitingMystery = currentIndex === 7 && mysteryCard && !mysteryCard.classList.contains('is-revealed');
      if (waitingMystery && elapsed >= duration * 0.35) {
        elapsed = duration * 0.35;
      } else {
        elapsed += dt;
      }

      if (elapsed >= duration) {
        if (currentIndex < TOTAL - 1) {
          goToSlide(currentIndex + 1, 'next');
        } else {
          elapsed = duration;
        }
      }
      updateProgressVisuals();
    }

    requestAnimationFrame(tick);
  }

  /* =======================================================
     TOUCH / POINTER GESTURES (Tap, Hold-to-Pause, Swipe)
     ======================================================= */
  let pointerStartX = 0;
  let pointerStartY = 0;
  let pointerDownTime = 0;
  let holdTimer = null;
  let pointerActive = false;

  function onPointerDown(e) {
    if (isDossierOpen) return;
    if (e.target.closest('button, .progress-track, .mystery-card, .game-sleeve, .s7-item, .arch-card, .dossier-modal, .vinyl-player, .s9-bonus-cell, .s9-banner-btn')) return;
    pointerActive = true;
    pointerStartX = e.clientX;
    pointerStartY = e.clientY;
    pointerDownTime = performance.now();

    holdTimer = setTimeout(() => {
      if (pointerActive) {
        isHolding = true;
        stage.classList.add('is-paused');
        music.duck(true);
      }
    }, 200);
  }

  function onPointerUp(e) {
    if (!pointerActive) return;
    pointerActive = false;
    clearTimeout(holdTimer);

    const dx = e.clientX - pointerStartX;
    const dy = e.clientY - pointerStartY;
    const dt = performance.now() - pointerDownTime;

    if (isHolding) {
      isHolding = false;
      stage.classList.toggle('is-paused', isPaused);
      music.duck(isPaused);
      return;
    }

    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) nextSlide();
      else prevSlide();
      return;
    }

    if (dt < 280 && Math.hypot(dx, dy) < 14) {
      const rect = stage.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      if (relX < 0.29) prevSlide();
      else nextSlide();
    }
  }

  function onPointerCancel() {
    pointerActive = false;
    clearTimeout(holdTimer);
    if (isHolding) {
      isHolding = false;
      stage.classList.toggle('is-paused', isPaused);
      music.duck(isPaused);
    }
  }

  stage.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);

  tracks.forEach((track, idx) => {
    track.addEventListener('click', (e) => {
      e.stopPropagation();
      goToSlide(idx, idx >= currentIndex ? 'next' : 'prev', idx === currentIndex);
    });
  });

  btnPrev?.addEventListener('click', prevSlide);
  btnNext?.addEventListener('click', nextSlide);

  btnPause?.addEventListener('click', (e) => {
    e.stopPropagation();
    setPaused(!isPaused);
  });

  btnSound?.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.toggle();
  });

  btnMusic?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!sfx.enabled) sfx.setEnabled(true);
    music.toggle();
  });

  btnUploadMusic?.addEventListener('click', (e) => {
    e.stopPropagation();
    musicFileInput?.click();
  });

  musicFileInput?.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      sfx.setEnabled(true);
      music.loadLocalFile(file);
    }
  });

  // Slide 1 CTA starts both the story AND sombr — 12 to 12!
  btnStart?.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.setEnabled(true);
    music.play();
    goToSlide(1, 'next');
  });

  btnReplay?.addEventListener('click', (e) => {
    e.stopPropagation();
    goToSlide(0, 'prev', true);
  });

  // Interactive Game Sleeves <-> Memory List sync on Slide 7
  const sleeves = Array.from(document.querySelectorAll('.game-sleeve'));
  const gameItems = Array.from(document.querySelectorAll('.s7-item'));

  function highlightGame(gameId) {
    sleeves.forEach(s => s.classList.toggle('is-highlighted', s.dataset.game === gameId));
    gameItems.forEach(it => it.classList.toggle('is-highlighted', it.dataset.game === gameId));
  }

  [...sleeves, ...gameItems].forEach(el => {
    el.addEventListener('pointerenter', () => highlightGame(el.dataset.game));
    el.addEventListener('pointerleave', () => highlightGame(null));
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = el.dataset.game;
      const already = el.classList.contains('is-highlighted');
      highlightGame(already ? null : id);
      sfx.playClick(1.18);
    });
  });

  document.querySelectorAll('.tech-card').forEach(card => {
    card.addEventListener('click', () => sfx.playClick(1.2));
  });

  // Slide 4: Two dedicated buttons + clicking either card opens its Archetype Dossier
  document.querySelectorAll('[data-open-dossier]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openDossier(btn.dataset.openDossier);
    });
  });

  document.querySelector('.arch-lime')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openDossier('smnvwv');
  });

  document.querySelector('.arch-dark')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openDossier('umnitsa');
  });

  btnCloseDossier?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeDossier();
  });

  dossierTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      e.stopPropagation();
      activateDossierPanel(tab.dataset.switchDossier);
      sfx.playClick(1.12);
    });
  });

  // Dossier interactive CTAs
  let voiceResetTimer = null;
  btnListenVoice?.addEventListener('click', (e) => {
    e.stopPropagation();
    const sRect = stage.getBoundingClientRect();
    const bRect = btnListenVoice.getBoundingClientRect();
    if (!sfx.enabled) sfx.setEnabled(true);
    sfx.playWarmChord();
    spawnBurst(bRect.left - sRect.left + bRect.width * 0.5, bRect.top - sRect.top + bRect.height * 0.4, {
      colors: ['#E2FF00', '#0A0A0A', '#7B1BFF', '#FFFFFF'],
      shape: 'rect',
      count: 34,
    });
    const label = btnListenVoice.querySelector('.cta-label');
    if (label) {
      label.textContent = '🎙️ 11Ч 01М В ЭФИРЕ!';
      clearTimeout(voiceResetTimer);
      voiceResetTimer = setTimeout(() => { label.textContent = 'ПОСЛУШАТЬ ВОЙС'; }, 2800);
    }
  });

  let memeResetTimer = null;
  btnSendMeme?.addEventListener('click', (e) => {
    e.stopPropagation();
    const sRect = stage.getBoundingClientRect();
    const bRect = btnSendMeme.getBoundingClientRect();
    if (!sfx.enabled) sfx.setEnabled(true);
    sfx.playWarmChord();
    spawnBurst(bRect.left - sRect.left + bRect.width * 0.5, bRect.top - sRect.top + bRect.height * 0.4, {
      colors: ['#E2FF00', '#2EF5D4', '#0A0A0A', '#FFFFFF'],
      shape: 'mixed',
      count: 38,
    });
    const label = btnSendMeme.querySelector('.cta-label');
    if (label) {
      label.textContent = '😂 ДОСТАВЛЕНО ЗА 55 СЕК!';
      clearTimeout(memeResetTimer);
      memeResetTimer = setTimeout(() => { label.textContent = 'ОТПРАВИТЬ МЕМ'; }, 2800);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isDossierOpen) {
      e.preventDefault();
      closeDossier();
      return;
    }
    if (isDossierOpen) return;
    if (e.key === 'ArrowRight' || e.key === 'Enter') {
      e.preventDefault();
      nextSlide();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevSlide();
    } else if (e.key === ' ') {
      e.preventDefault();
      setPaused(!isPaused);
    } else if (e.key.toLowerCase() === 'm') {
      sfx.toggle();
    } else if (e.key.toLowerCase() === 'r') {
      goToSlide(0, 'prev', true);
    }
  });

  /* =======================================================
     SUBTLE 3D POINTER PARALLAX
     ======================================================= */
  let tiltTargetX = 0, tiltTargetY = 0, tiltCurX = 0, tiltCurY = 0;
  const tiltLayers = Array.from(document.querySelectorAll('.tilt-layer'));

  stage.addEventListener('pointermove', (e) => {
    const rect = stage.getBoundingClientRect();
    tiltTargetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    tiltTargetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  });

  stage.addEventListener('pointerleave', () => {
    tiltTargetX = 0;
    tiltTargetY = 0;
  });

  function animateTilt() {
    tiltCurX += (tiltTargetX - tiltCurX) * 0.065;
    tiltCurY += (tiltTargetY - tiltCurY) * 0.065;

    tiltLayers.forEach(layer => {
      if (!layer.closest('.slide.is-active')) return;
      const depth = Number(layer.dataset.depth || 10);
      layer.style.translate = `${(-tiltCurX * depth).toFixed(2)}px ${(-tiltCurY * depth * 0.7).toFixed(2)}px`;
    });

    requestAnimationFrame(animateTilt);
  }
  requestAnimationFrame(animateTilt);

  /* =======================================================
     PARTICLE FX CANVAS (HEARTS ON SLIDE 6, FIRE/ICE ON SLIDE 8)
     ======================================================= */
  const ctx = fxCanvas.getContext('2d');
  let particles = [];
  let fxRunning = false;

  function resizeFxCanvas() {
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
    fxCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resizeFxCanvas);
  resizeFxCanvas();

  function drawHeart(c, size) {
    c.beginPath();
    c.moveTo(0, size * 0.35);
    c.bezierCurveTo(-size * 0.75, -size * 0.35, -size * 0.45, -size * 0.95, 0, -size * 0.4);
    c.bezierCurveTo(size * 0.45, -size * 0.95, size * 0.75, -size * 0.35, 0, size * 0.35);
    c.closePath();
    c.fill();
  }

  function spawnBurst(originX, originY, { colors, shape = 'mixed', count = 44, radial = false }) {
    resizeFxCanvas();
    for (let i = 0; i < count; i++) {
      const angle = radial
        ? (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25
        : -Math.PI * 0.12 - Math.random() * Math.PI * 0.76;
      const speed = radial
        ? 2.8 + Math.random() * 6.5
        : 3.0 + Math.random() * 6.2;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 1.8,
        vy: Math.sin(angle) * speed - (radial ? 0.5 : 1.5),
        size: 5.5 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.2,
        color: colors[i % colors.length],
        shape: shape === 'mixed' ? (i % 2 === 0 ? 'heart' : 'rect') : shape,
        life: 1,
        decay: 0.0095 + Math.random() * 0.009,
      });
    }
    if (!fxRunning) {
      fxRunning = true;
      requestAnimationFrame(renderFx);
    }
  }

  function renderFx() {
    const rect = stage.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    particles = particles.filter(p => p.life > 0.01);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.vx *= 0.985;
      p.rot += p.vrot;
      p.life -= p.decay;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'heart') {
        drawHeart(ctx, p.size);
      } else {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      requestAnimationFrame(renderFx);
    } else {
      fxRunning = false;
      ctx.clearRect(0, 0, rect.width, rect.height);
    }
  }

  // Slide 6 button: Hearts burst
  let pocketResetTimer = null;
  btnPocket?.addEventListener('click', (e) => {
    e.stopPropagation();
    const sRect = stage.getBoundingClientRect();
    const bRect = btnPocket.getBoundingClientRect();
    if (!sfx.enabled) sfx.setEnabled(true);
    sfx.playWarmChord();
    spawnBurst(bRect.left - sRect.left + bRect.width * 0.5, bRect.top - sRect.top + bRect.height * 0.4, {
      colors: ['#E2FF00', '#0A0A0A', '#2EF5D4', '#FFFFFF', '#7B1BFF'],
      shape: 'mixed',
      count: 42,
    });

    const label = btnPocket.querySelector('.cta-label');
    if (label) {
      label.textContent = 'В КАРМАНЕ НАВСЕГДА 💛';
      clearTimeout(pocketResetTimer);
      pocketResetTimer = setTimeout(() => { label.textContent = 'ВСЕГДА В КАРМАНЕ'; }, 3000);
    }
  });

  // Slide 8 MYSTERY TAP-TO-REVEAL (Mortal Kombat 1!)
  mysteryCard?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (mysteryCard.classList.contains('is-revealed')) return;

    mysteryCard.classList.add('is-revealed');
    mysteryCard.setAttribute('aria-expanded', 'true');

    if (!sfx.enabled) sfx.setEnabled(true);
    sfx.playRevealImpact();

    const sRect = stage.getBoundingClientRect();
    const cRect = mysteryCard.getBoundingClientRect();
    spawnBurst(
      cRect.left - sRect.left + cRect.width * 0.5,
      cRect.top - sRect.top + cRect.height * 0.5,
      {
        colors: ['#FF4D1A', '#FF9900', '#00B8FF', '#E2FF00', '#FFFFFF'],
        shape: 'rect',
        count: 58,
        radial: true,
      }
    );
  });

  // Slide 8 button: "В ДОЛГИЙ ЯЩИК ↗"
  let vaultResetTimer = null;
  btnVault?.addEventListener('click', (e) => {
    e.stopPropagation();
    const sRect = stage.getBoundingClientRect();
    const bRect = btnVault.getBoundingClientRect();
    if (!sfx.enabled) sfx.setEnabled(true);
    sfx.playClick(0.75);
    spawnBurst(bRect.left - sRect.left + bRect.width * 0.5, bRect.top - sRect.top + bRect.height * 0.4, {
      colors: ['#E2FF00', '#0A0A0A', '#FF4D1A', '#00B8FF'],
      shape: 'rect',
      count: 36,
    });

    const label = btnVault.querySelector('.cta-label');
    if (label) {
      label.textContent = 'УБРАНО В ЯЩИК 🔒';
      clearTimeout(vaultResetTimer);
      vaultResetTimer = setTimeout(() => { label.textContent = 'В ДОЛГИЙ ЯЩИК'; }, 3000);
    }
  });

  // Slide 9: Interactive Spinning Vinyl Turntable (Kylie Minogue — In My Arms)
  vinylPlayer?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!sfx.enabled) sfx.setEnabled(true);
    music.toggle();
    sfx.playClick(music.isPlaying ? 1.15 : 0.82);
  });

  document.querySelectorAll('.s9-bonus-cell').forEach(cell => {
    cell.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!sfx.enabled) sfx.setEnabled(true);
      sfx.playClick(1.24);
    });
  });

  // Slide 9: Grand Finale "ДВИГАЕМСЯ ДАЛЬШЕ В 2027 ↗" celebration burst
  btnNextYear?.addEventListener('click', (e) => {
    e.stopPropagation();
    const sRect = stage.getBoundingClientRect();
    const bRect = btnNextYear.getBoundingClientRect();
    if (!sfx.enabled) sfx.setEnabled(true);
    sfx.playWarmChord();
    spawnBurst(bRect.left - sRect.left + bRect.width * 0.5, bRect.top - sRect.top + bRect.height * 0.2, {
      colors: ['#E2FF00', '#7B1BFF', '#2EF5D4', '#0A0A0A', '#FFFFFF'],
      shape: 'mixed',
      count: 62,
    });
  });

  /* =======================================================
     INITIALIZE
     ======================================================= */
  updateNavButtons();
  updateProgressVisuals();
  updateMood(0);
  runSlideCounters(slides[0], 0);
  requestAnimationFrame(tick);
})();
