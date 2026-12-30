/* ==========================================================================
   Aura 3XO — interactive head-unit concept
   Everything is local to this device. No telemetry, photo or audio is sent.
   ========================================================================== */

(() => {
  'use strict';

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const STORE = 'aura3xo.settings.v1';
  const BEST  = 'aura3xo.bestTimes.v1';

  const PAINTS = [
    { id: 'revx',    name: 'Everest White / Black Roof', color: 'linear-gradient(135deg,#f2f4f7 0 50%,#14161a 50% 100%)', filter: 'none', dual: true },
    { id: 'graphite', name: 'Graphite Grey', color: '#5b5f63', filter: 'none' },
    { id: 'silver',   name: 'Dazzling Silver', color: '#b9c0c8', filter: 'brightness(1.2) saturate(.4) contrast(1.04)' },
    { id: 'white',    name: 'Everest White', color: '#eef1f4', filter: 'brightness(1.48) saturate(.14) contrast(.92)' },
    { id: 'black',    name: 'Napoli Black', color: '#1d2024', filter: 'brightness(.58) contrast(1.22) saturate(.45)' },
    { id: 'red',      name: 'Red Rage', color: '#c33c3c', filter: 'sepia(.85) saturate(3.4) hue-rotate(-38deg) brightness(.86) contrast(1.1)' },
    { id: 'orange',   name: 'Candy Orange', color: '#e37b35', filter: 'sepia(.8) saturate(3.5) hue-rotate(-22deg) brightness(.98) contrast(1.06)' },
    { id: 'green',    name: 'Deep Forest', color: '#3c6a52', filter: 'sepia(.55) saturate(2.1) hue-rotate(105deg) brightness(.75) contrast(1.06)' },
  ];

  const THEMES = [
    { id: 'classic', name: 'Classic', color: '#e6ecf5' },
    { id: 'ice',     name: 'Ice blue', color: '#79c2ff' },
    { id: 'red',     name: 'Racing red', color: '#ff5f5f' },
    { id: 'amber',   name: 'Amber', color: '#ffb347' },
    { id: 'violet',  name: 'Violet', color: '#a98bff' },
    { id: 'emerald', name: 'Emerald', color: '#4bd8a4' },
    { id: 'copper',  name: 'Copper', color: '#e38d5b' },
  ];

  const STATES = ['MH', 'DL', 'KA', 'GJ', 'RJ', 'UP', 'TN', 'TS', 'WB', 'HR', 'PB', 'MP', 'KL'];

  const WIDGETS = {
    rpm:     { label: 'RPM',       icon: 'M12 20a8 8 0 1 0-8-8m8 8 4-8',              get: t => t.rpm,            unit: '' },
    coolant: { label: 'COOLANT',   icon: 'M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0Z', get: t => t.coolant,        unit: '°C' },
    battery: { label: 'BATTERY',   icon: 'M13 2 4 14h7l-1 8 9-12h-7l1-8Z',           get: t => t.battery,        unit: 'V' },
    fuel:    { label: 'FUEL',      icon: 'M4 20V6a2 2 0 0 1 2-2h8l4 4v12M4 12h14',  get: t => t.fuel,           unit: '%' },
    speed:   { label: 'GPS SPEED', icon: 'M5 17a8 8 0 1 1 14 0M12 13l4-4',          get: t => t.speed,          unit: 'km/h' },
    outside: { label: 'OUTSIDE',   icon: 'M12 3v2m0 14v2M5.6 5.6l1.4 1.4m10 10 1.4 1.4M3 12h2m14 0h2M5.6 18.4 7 17m10-10 1.4-1.4', get: t => t.outside, unit: '°C' },
    drive:   { label: 'DRIVE TIME',icon: 'M12 7v5l3 2',                              get: t => t.driveMin,       unit: 'min' },
    load:    { label: 'LOAD',      icon: 'M3 12h3l2-5 4 10 2-5h7',                  get: t => t.load,           unit: '%' },
    date:    { label: 'TODAY',     icon: 'M4 7h16v13H4Zm4-4v5m8-5v5',               get: () => shortDate(),     unit: '', raw: true },
    weather: { label: 'WEATHER',   icon: 'M6 16h11a3 3 0 0 0 0-6 4 4 0 0 0-7.8-1A3.5 3.5 0 0 0 6 16Z', get: () => 'Clear', unit: '', raw: true },
  };

  const TRACKS = [
    { title: 'Midnight Drive',  artist: 'Aura Sessions', chords: [[220, 261.6, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [164.8, 207.7, 246.9]], bpm: 82 },
    { title: 'Western Ghats',   artist: 'Aura Sessions', chords: [[196, 246.9, 293.7], [164.8, 207.7, 246.9], [146.8, 185, 220], [174.6, 220, 261.6]], bpm: 74 },
    { title: 'Coastal Highway', artist: 'Aura Sessions', chords: [[246.9, 293.7, 369.9], [220, 261.6, 329.6], [196, 246.9, 293.7], [220, 277.2, 329.6]], bpm: 90 },
    { title: 'After Rain',      artist: 'Aura Sessions', chords: [[174.6, 220, 261.6], [146.8, 185, 220], [196, 246.9, 293.7], [164.8, 207.7, 246.9]], bpm: 68 },
  ];

  const NATIVE = !!(window.AuraBridge && window.AuraBridge.getPlatform() === 'android');
  if (NATIVE) document.body.classList.add('in-apk');

  const defaults = {
    name: 'Noamaan Shaikh',
    variant: 'REVX EDGE (O) · Dual-Tone',
    title: 'XUV 3XO',
    plateState: 'MH',
    plateNum: '•• •• ••••',
    paint: 'revx',
    theme: 'ice',
    widgets: ['rpm', 'coolant', 'battery', 'outside'],
    sound: 'chime',
    customAudioName: '',
    customAudioData: '',
    customCarData: '',
    showPlate: true,
    goodbye: true,
    demo: true,
    layout: 'wide',
    brightness: 100,
  };

  let state = { ...defaults };
  try { state = { ...defaults, ...JSON.parse(localStorage.getItem(STORE) || '{}') }; } catch {}
  let bestTimes = {};
  try { bestTimes = JSON.parse(localStorage.getItem(BEST) || '{}'); } catch {}

  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} };

  const huBezel = $('#huBezel');
  const huScreen = $('#huScreen');
  const carImg = $('#carImg');
  const waveCanvas = $('#waveCanvas');

  /* ---------- Utilities ---------- */
  const shortDate = () => new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase();
  const clockStr = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Dark map SVG ---------- */
  function mapSVG(uid) {
    return `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <style>
        .route-${uid} { stroke: rgba(var(--accent-rgb), .92); }
        .pin-${uid} { fill: var(--accent); }
      </style>
      <defs>
        <filter id="glow-${uid}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="600" height="400" fill="#101318"/>
      <path d="M-20 250 Q90 220 170 260 T360 290 T640 240 L640 420 L-20 420Z" fill="#0d1a24"/>
      <path d="M360 -20 L470 -20 L520 90 L440 130 L350 70Z" fill="#13211b"/>
      <path d="M40 30 L150 20 L165 105 L55 115Z" fill="#171b22"/>
      <path d="M190 20 L310 32 L300 120 L185 110Z" fill="#151920"/>
      <path d="M60 140 L170 145 L160 225 L50 215Z" fill="#161a21"/>
      <path d="M200 140 L330 150 L320 235 L190 225Z" fill="#141820"/>
      <path d="M355 150 L455 160 L445 245 L345 235Z" fill="#171b22"/>
      <path d="M480 150 L590 145 L600 230 L490 235Z" fill="#141820"/>
      <path d="M40 290 L140 285 L150 355 L45 360Z" fill="#151920"/>
      <path d="M180 280 L310 275 L325 360 L185 365Z" fill="#161b22"/>
      <path d="M350 275 L470 270 L480 355 L355 360Z" fill="#141820"/>
      <g stroke="#242a34" stroke-width="2" fill="none">
        <path d="M0 125 H600 M0 255 H600 M175 0 V400 M335 0 V400 M470 0 V400"/>
      </g>
      <g stroke="#2e3642" stroke-width="7" fill="none" stroke-linecap="round">
        <path d="M-20 130 Q180 118 340 135 T620 128"/>
        <path d="M178 -20 Q188 180 170 420"/>
        <path d="M335 -20 Q345 190 320 420"/>
        <path d="M40 415 Q210 280 340 140 T570 -20"/>
      </g>
      <g stroke="#394453" stroke-width="11" fill="none" stroke-linecap="round">
        <path d="M-20 265 Q170 250 330 265 T620 250"/>
      </g>
      <path d="M232 312 C240 250 265 215 288 178 C305 150 330 128 372 112" class="route-${uid}" stroke-width="4" fill="none" stroke-linecap="round" filter="url(#glow-${uid})"/>
      <circle cx="232" cy="312" r="10" fill="rgba(var(--accent-rgb),.22)"/>
      <circle cx="232" cy="312" r="5" class="pin-${uid}" stroke="#07080b" stroke-width="2"/>
      <circle cx="372" cy="112" r="5" fill="#ff6b5f" stroke="#07080b" stroke-width="2"/>
      <g fill="#5b6472" font-family="sans-serif" font-size="9" letter-spacing="1.4">
        <text x="196" y="98">BANDRA WEST</text>
        <text x="380" y="290">WORLI SEA LINK</text>
        <text x="22" y="248" transform="rotate(-3 22 248)">WESTERN EXPRESS HWY</text>
        <text x="350" y="66">LINKING ROAD</text>
      </g>
    </svg>`;
  }
  $('#homeMap').innerHTML = mapSVG('home');
  $('#fullMap').innerHTML = mapSVG('full');

  let obdConnected = false;
  let obdStatusState = '';
  let obdDetail = '';
  let nativeDrive = null;
  let nativeGpsSpeed = null;

  function effectiveLayout() {
    if (!NATIVE) return state.layout;
    const w = window.innerWidth, h = window.innerHeight;
    if (h > w) return 'portrait';
    const ratio = w / h;
    if (ratio >= 2.15) return 'wide';
    if (ratio >= 1.65) return 'standard';
    return 'compact';
  }

  /* ---------- Apply state to DOM ---------- */
  function applyState() {
    document.body.dataset.theme = state.theme;
    huBezel.dataset.layout = effectiveLayout();
    const paint = PAINTS.find(p => p.id === state.paint);
    const isDual = !!(paint && paint.dual);
    const studioSrc = isDual ? 'assets/xuv3xo-revx-studio.png' : 'assets/xuv3xo-studio.png';
    const nightSrc = isDual ? 'assets/xuv3xo-revx-night.png' : 'assets/xuv3xo-night.png';
    const paintFilter = state.customCarData || isDual ? 'none' : (paint?.filter || 'none');
    carImg.style.setProperty('--paint-filter', paintFilter);
    document.documentElement.style.setProperty('--paint-filter', paintFilter);

    $('#carImg').src = state.customCarData || studioSrc;
    $('#carImg').classList.toggle('is-custom', !!state.customCarData);
    $('#previewCar').src = state.customCarData || studioSrc;
    $('#previewCar').classList.toggle('is-custom', !!state.customCarData);
    $('#heroCarImg').src = studioSrc;
    $('#goodbyeSectionImg').src = nightSrc;
    const nightImg = $('#goodbyeCarImg');
    nightImg.src = state.customCarData || nightSrc;
    nightImg.style.mixBlendMode = state.customCarData ? 'normal' : 'lighten';

    $('#carVariant').textContent = state.variant;
    $('#previewVariant').textContent = state.variant;
    $('#carTitle').textContent = state.title;
    $('#welcomeName').textContent = state.name;
    $('#goodbyeName').textContent = `Goodbye, ${state.name}`;
    $('#plateState').textContent = state.plateState;
    $('#plateNum').textContent = state.plateNum;
    $('#previewPlateState').textContent = state.plateState;
    $('#previewPlateNum').textContent = state.plateNum;
    $('#previewThemeName').textContent = THEMES.find(t => t.id === state.theme)?.name || 'Ice blue';
    $('#numberPlate').hidden = !state.showPlate;
    $('#previewPlate').hidden = !state.showPlate;
    $('#demoChip').textContent = obdConnected ? 'LIVE OBD · ELM327'
      : NATIVE ? 'DEMO · CONNECT OBD'
      : state.demo ? 'DEMO TELEMETRY' : 'NO OBD ADAPTER';
    $('#obdDrawerBlock').hidden = !NATIVE;
    $('#apkExtras').hidden = !NATIVE;
    $('#engineConnect').textContent = obdConnected ? 'OBD connected' : 'Connect OBD';
    const st = $('#obdStatus');
    st.className = 'obd-status ' + (obdConnected ? 'connected' : obdStatusState || '');
    $('#obdStatusText').textContent = obdConnected ? (`Connected · ${obdDetail}`) : (obdDetail || 'No OBD adapter connected · demo gauges');

    $('#inputName').value = state.name;
    $('#drawerName').value = state.name;
    $('#drawerVariant').value = state.variant;
    $('#drawerTitle').value = state.title;
    $('#inputPlateState').value = state.plateState;
    $('#inputPlateNum').value = state.plateNum;
    $('#togglePlate').checked = state.showPlate;
    $('#toggleGoodbye').checked = state.goodbye;
    $('#toggleDemo').checked = state.demo;
    document.querySelectorAll('input[name="sound"]').forEach(r => { r.checked = r.value === state.sound; });
    $('#customAudioName').textContent = state.customAudioName ? `(${state.customAudioName})` : '';
    $('#removeCarBtn').hidden = !state.customCarData;

    huScreen.style.filter = state.brightness < 100 ? `brightness(${state.brightness}%)` : '';

    $$('.seg[data-layout]').forEach(b => b.classList.toggle('is-active', b.dataset.layout === state.layout));
    renderSwatches();
    renderWidgetChips();
    renderWidgets();
    save();
  }

  function renderSwatches() {
    const paintRow = $('#paintSwatches');
    paintRow.innerHTML = PAINTS.map(p => `<button type="button" class="swatch ${p.id === state.paint ? 'is-active' : ''}" style="background:${p.color}" data-paint="${p.id}" title="${p.name}" aria-label="${p.name}"></button>`).join('');
    const themeRow = $('#themeSwatches');
    themeRow.innerHTML = THEMES.map(t => `<button type="button" class="swatch ${t.id === state.theme ? 'is-active' : ''}" style="background:${t.color}" data-theme="${t.id}" title="${t.name}" aria-label="${t.name}"></button>`).join('');
  }

  function renderWidgetChips() {
    $('#widgetChips').innerHTML = Object.keys(WIDGETS).map(k =>
      `<button type="button" class="chip ${state.widgets.includes(k) ? 'is-active' : ''}" data-widget="${k}">${WIDGETS[k].label}</button>`
    ).join('');
  }

  /* ---------- Simulated telemetry (clearly labelled DEMO) + real OBD ---------- */
  const telemetry = { rpm: 1900, coolant: 84, battery: 12.6, fuel: 62, speed: 44, outside: 27, driveMin: 24, driveKm: 18.4, load: 31 };
  let liveObd = {};
  let tick = 0;
  const reading = (k) => obdConnected ? (liveObd[k] ?? '—') : (state.demo ? telemetry[k] : '—');

  function updateTelemetry() {
    tick++;
    telemetry.speed = Math.round(44 + 11 * Math.sin(tick / 6));
    telemetry.rpm = Math.round(1900 + 340 * Math.sin(tick / 4.5));
    telemetry.coolant = Math.round(84 + Math.sin(tick / 12));
    telemetry.battery = +(12.6 + .1 * Math.sin(tick / 8)).toFixed(1);
    telemetry.load = Math.round(31 + 7 * Math.sin(tick / 5));
    telemetry.driveMin = nativeDrive ? nativeDrive.driveMin : 24 + Math.floor(tick / 60);
    telemetry.driveKm = nativeDrive ? nativeDrive.driveKm : +(18.4 + tick / 240).toFixed(1);
    if (nativeGpsSpeed != null) telemetry.speed = nativeGpsSpeed;
    $('#goodbyeDrive').textContent = `TODAY'S DRIVE · ${telemetry.driveMin} MIN · ${Number(telemetry.driveKm).toFixed(1)} KM`;
    renderWidgets();
  }

  function renderWidgets() {
    const row = $('#widgetRow');
    row.innerHTML = state.widgets.map(k => {
      const w = WIDGETS[k];
      if (!w) return '';
      const raw = state.demo || w.raw || obdConnected;
      const val = raw ? (k === 'speed' && obdConnected && liveObd.speed == null && nativeGpsSpeed != null ? nativeGpsSpeed : w.get(telemetry)) : '—';
      return `<div class="widget" title="${w.label}">
        <svg class="w-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${w.icon}"/></svg>
        <span class="w-val">${val}${val !== '—' && w.unit ? `<span class="w-unit">${w.unit}</span>` : ''}</span>
        <span class="w-label">${w.label}</span>
      </div>`;
    }).join('');

    $('#engineGrid').innerHTML = [
      ['RPM', reading('rpm'), ''],
      ['COOLANT', reading('coolant'), '°C'],
      ['BATTERY', reading('battery'), 'V'],
      ['FUEL LEVEL', reading('fuel'), '%'],
      ['SPEED', obdConnected ? liveObd.speed : (nativeGpsSpeed != null ? nativeGpsSpeed : reading('speed')), 'km/h'],
      ['ENGINE LOAD', reading('load'), '%'],
      ['INTAKE TEMP', obdConnected ? (liveObd.intake ?? '—') : (state.demo ? 32 : '—'), '°C'],
      ['FUEL TRIM', obdConnected ? (liveObd.trim ?? '—') : (state.demo ? '+1.2' : '—'), '%'],
    ].map(([l, v, u]) => `<div class="eng-tile"><strong>${v}${v !== '—' && v != null && u ? ` <small style="font-size:.5em;color:var(--muted)">${u}</small>` : ''}</strong><span>${l}</span></div>`).join('');

    $('#dockClock').textContent = clockStr();
    $('#dockDate').textContent = shortDate();
  }

  /* ---------- Audio engine: built-in ambient synth, custom file, welcome chime ---------- */
  let audioCtx = null, masterGain = null, analyser = null, synthTimer = null;
  let isPlaying = false, trackIndex = 0, beatStep = 0, elapsed = 0, customAudioEl = null;
  let micStream = null, micSource = null, analyserData = null;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserData = new Uint8Array(analyser.frequencyBinCount);
      masterGain.gain.value = ($('#homeVolume').value / 100) * .6;
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, start, dur, gain = .12, type = 'sine') {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + .04);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(masterGain);
    o.start(start); o.stop(start + dur + .05);
  }

  function scheduleBeat() {
    if (!isPlaying || !audioCtx || customAudioEl) return;
    const tr = TRACKS[trackIndex];
    const stepMs = (60 / tr.bpm) * 1000 / 2;
    const now = audioCtx.currentTime;
    if (beatStep % 8 === 0) {
      const chord = tr.chords[(beatStep / 8) % tr.chords.length];
      chord.forEach((f, i) => tone(f, now + i * .03, stepMs * 7 / 1000, .075, 'triangle'));
      tone(chord[0] / 2, now, stepMs * 6 / 1000, .08, 'sine');
    }
    if (beatStep % 4 === 2) tone(880, now, .04, .018, 'sine');
    beatStep++;
    clearTimeout(synthTimer);
    synthTimer = setTimeout(scheduleBeat, stepMs);
  }

  function playCustom() {
    if (!customAudioEl) {
      customAudioEl = new Audio();
      customAudioEl.loop = true;
    }
    if (state.customAudioData && customAudioEl.src !== state.customAudioData) customAudioEl.src = state.customAudioData;
    customAudioEl.volume = $('#homeVolume').value / 100;
    return customAudioEl.play().catch(() => {});
  }

  function startMusic() {
    isPlaying = true;
    updatePlayIcons();
    if (state.customAudioData) {
      playCustom();
    } else {
      ensureAudio();
      scheduleBeat();
    }
  }
  function stopMusic() {
    isPlaying = false;
    updatePlayIcons();
    clearTimeout(synthTimer);
    if (customAudioEl) customAudioEl.pause();
  }
  function toggleMusic() { isPlaying ? stopMusic() : startMusic(); }

  function updatePlayIcons() {
    const d = isPlaying ? 'M7 5h3v14H7Zm7 0h3v14h-3Z' : 'm8 5 11 7-11 7Z';
    $('#homePlayIcon path').setAttribute('d', d);
    $('#musicPlayIcon path').setAttribute('d', d);
  }

  function setTrack(i) {
    trackIndex = (i + TRACKS.length) % TRACKS.length;
    beatStep = 0; elapsed = 0;
    const tr = TRACKS[trackIndex];
    $('#homeTrack').textContent = tr.title;
    $('#homeArtist').textContent = tr.artist;
    $('#musicTitle').textContent = tr.title;
    $('#musicSubtitle').textContent = `${tr.artist} · Ambient Drive`;
    $('#timeTotal').textContent = '3:24';
    updateProgress();
  }

  function updateProgress() {
    let pct = 0, cur = elapsed, total = 204;
    if (customAudioEl && state.customAudioData) {
      cur = customAudioEl.currentTime || 0;
      total = customAudioEl.duration && isFinite(customAudioEl.duration) ? customAudioEl.duration : 204;
    } else if (isPlaying) elapsed = (elapsed + 1) % 204;
    pct = Math.min(100, (cur / total) * 100);
    $('#homeProgress').style.width = `${pct}%`;
    $('#musicProgress').style.width = `${pct}%`;
    $('#timeElapsed').textContent = `${Math.floor(cur / 60)}:${String(Math.floor(cur % 60)).padStart(2, '0')}`;
    $('#timeTotal').textContent = `${Math.floor(total / 60)}:${String(Math.floor(total % 60)).padStart(2, '0')}`;
  }

  function welcomeSound() {
    if (state.sound === 'off') return;
    if (state.sound === 'voice' && NATIVE) {
      window.AuraBridge.speakWelcome(state.name);
      return;
    }
    if (state.sound === 'voice' && 'speechSynthesis' in window) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(`Welcome back, ${state.name}`);
      u.rate = .95; u.pitch = 1; u.volume = $('#homeVolume').value / 100;
      speechSynthesis.speak(u);
      return;
    }
    if (state.sound === 'custom' && state.customAudioData) {
      const a = new Audio(state.customAudioData);
      a.volume = $('#homeVolume').value / 100;
      a.play().catch(() => {});
      return;
    }
    if (!ensureAudio()) return;
    const t = audioCtx.currentTime + .15;
    tone(523.25, t, .7, .13, 'sine');
    tone(659.25, t + .16, .7, .11, 'sine');
    tone(783.99, t + .34, 1.1, .1, 'sine');
  }

  /* ---------- Wave visualiser ---------- */
  let wavePhase = 0;
  function drawWaves() {
    requestAnimationFrame(drawWaves);
    if (!$('.view-music').classList.contains('is-active')) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = waveCanvas.clientWidth, h = waveCanvas.clientHeight;
    if (!w || !h) return;
    if (waveCanvas.width !== Math.round(w * dpr) || waveCanvas.height !== Math.round(h * dpr)) {
      waveCanvas.width = Math.round(w * dpr);
      waveCanvas.height = Math.round(h * dpr);
    }
    const ctx = waveCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    let energy = .3;
    if (analyser && (isPlaying || micStream)) {
      analyser.getByteFrequencyData(analyserData);
      energy = Math.max(.18, analyserData.slice(1, 30).reduce((a, b) => a + b, 0) / (29 * 255) * 2.2);
    } else if (isPlaying) energy = .55;
    wavePhase += .018 + energy * .02;

    const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#79c2ff';
    for (let layer = 0; layer < 6; layer++) {
      ctx.beginPath();
      const base = h * (.62 + layer * .035);
      const amp = h * (.05 + layer * .018) * (.45 + energy);
      for (let x = 0; x <= w; x += 6) {
        const p = x / w;
        const env = Math.sin(p * Math.PI);
        const y = base
          + Math.sin(p * (7 + layer * 1.6) + wavePhase * (1 + layer * .12)) * amp * env
          + Math.cos(p * (13 - layer) - wavePhase * .7) * amp * .35 * env;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
      const grad = ctx.createLinearGradient(0, base - amp, 0, h);
      grad.addColorStop(0, accent + (layer < 2 ? 'aa' : '44'));
      grad.addColorStop(1, accent + '00');
      ctx.fillStyle = grad;
      ctx.globalCompositeOperation = 'screen';
      ctx.fill();
      ctx.strokeStyle = accent + (layer < 2 ? 'cc' : '33');
      ctx.lineWidth = layer === 0 ? 2 : 1;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  requestAnimationFrame(drawWaves);

  /* ---------- Screen switching ---------- */
  let currentScreen = 'home';
  function go(screen, scroll = false) {
    if (screen === 'settings') { openDrawer(); return; }
    currentScreen = screen;
    $$('.hu-view').forEach(v => v.classList.toggle('is-active', v.dataset.view === screen));
    $$('.dock-btn').forEach(b => b.classList.toggle('is-active', b.dataset.go === screen));
    if (screen !== 'music') stopMic();
    if (scroll) $('#live').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Welcome / goodbye sequences ---------- */
  let animationBusy = false;
  function playWelcome(withSound = true) {
    if (animationBusy) return;
    animationBusy = true;
    go('home');
    huScreen.classList.remove('welcoming', 'goodbying');
    $('#blackOverlay').classList.remove('is-on');
    void huScreen.offsetWidth;
    huScreen.classList.add('welcoming');
    if (withSound) welcomeSound();
    setTimeout(() => { huScreen.classList.remove('welcoming'); animationBusy = false; }, 3850);
  }

  function playGoodbye() {
    if (animationBusy) return;
    animationBusy = true;
    go('home');
    huScreen.classList.remove('welcoming', 'goodbying');
    void huScreen.offsetWidth;
    huScreen.classList.add('goodbying');
    setTimeout(() => {
      $('#blackOverlay').classList.add('is-on');
      setTimeout(() => {
        $('#blackOverlay').classList.remove('is-on');
        huScreen.classList.remove('goodbying');
        animationBusy = false;
      }, 900);
    }, 4100);
  }

  /* ---------- Sport timed run (simulated) ---------- */
  let runTimer = null, targetSpeed = 60;
  function arc(el, fraction) {
    const len = Math.max(0, Math.min(1, fraction)) * 462;
    el.style.strokeDasharray = `${len} 616`;
  }
  function startRun() {
    clearInterval(runTimer);
    let t = 0, v = 0;
    const btn = $('#startRun');
    btn.disabled = true; btn.textContent = 'Run in progress…';
    $('#timerDisplay').innerHTML = '0.00<span>s</span>';
    runTimer = setInterval(() => {
      t += .05;
      const a = 6.6 * (1 - Math.pow(v / 185, 1.35));
      v += a * .05;
      const kmh = v * 3.6;
      const gear = kmh < 28 ? 1 : kmh < 55 ? 2 : kmh < 90 ? 3 : kmh < 130 ? 4 : 5;
      const rpm = Math.min(5.8, .9 + (kmh / (28 * gear)) * 2.4);
      $('#sportSpeed').textContent = Math.round(kmh);
      $('#sportRpm').textContent = rpm.toFixed(1);
      arc($('#speedArc'), kmh / 180);
      arc($('#rpmArc'), rpm / 6);
      $('#timerDisplay').innerHTML = `${t.toFixed(2)}<span>s</span>`;
      if (kmh >= targetSpeed) {
        clearInterval(runTimer);
        btn.disabled = false; btn.textContent = 'Start timed run';
        const prev = bestTimes[targetSpeed];
        const isBest = prev == null || t < prev;
        if (isBest) { bestTimes[targetSpeed] = +t.toFixed(2); localStorage.setItem(BEST, JSON.stringify(bestTimes)); }
        $('#sportNote').textContent = `0–${targetSpeed} km/h complete${isBest ? ' · new personal best!' : ''}`;
        renderBest();
      }
    }, 50);
  }
  function renderBest() {
    $('#sportBest').textContent = bestTimes[targetSpeed] ? `BEST 0–${targetSpeed}: ${bestTimes[targetSpeed].toFixed(2)} s · SIMULATED` : '';
  }

  /* ---------- Mic (opt-in, visualiser only) ---------- */
  async function toggleMic() {
    if (micStream) { stopMic(); return; }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micSource = audioCtx ? audioCtx.createMediaStreamSource(micStream) : null;
      if (micSource && analyser) micSource.connect(analyser);
      $('#micToggle').classList.add('is-on');
      $('#micLabel').textContent = 'Mic on';
    } catch {
      $('#micLabel').textContent = 'Mic blocked';
      setTimeout(() => { $('#micLabel').textContent = 'Mic off'; }, 2000);
    }
  }
  function stopMic() {
    if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
    if (micSource) { try { micSource.disconnect(); } catch {} micSource = null; }
    $('#micToggle').classList.remove('is-on');
    $('#micLabel').textContent = 'Mic off';
  }

  /* ---------- Fullscreen ---------- */
  let exitFsBtn = null;
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); return; }
      if (huBezel.requestFullscreen) { await huBezel.requestFullscreen(); return; }
    } catch {}
    const on = huBezel.classList.toggle('is-fullscreen');
    document.body.style.overflow = on ? 'hidden' : '';
    if (on) {
      exitFsBtn = document.createElement('button');
      exitFsBtn.type = 'button';
      exitFsBtn.textContent = 'Exit fullscreen';
      exitFsBtn.style.cssText = 'position:fixed;top:10px;right:10px;z-index:300;background:rgba(0,0,0,.65);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:99px;padding:8px 14px;font-size:12px';
      exitFsBtn.onclick = toggleFullscreen;
      document.body.appendChild(exitFsBtn);
    } else if (exitFsBtn) { exitFsBtn.remove(); exitFsBtn = null; }
  }
  document.addEventListener('fullscreenchange', () => {
    if (exitFsBtn) { exitFsBtn.remove(); exitFsBtn = null; }
    document.body.style.overflow = document.fullscreenElement ? 'hidden' : '';
  });

  /* ---------- Drawer ---------- */
  function openDrawer() { $('#drawer').classList.add('is-open'); $('#drawer').setAttribute('aria-hidden', 'false'); $('#drawerScrim').hidden = false; }
  function closeDrawer() { $('#drawer').classList.remove('is-open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#drawerScrim').hidden = true; }

  /* ---------- Image compression for local custom car photo ---------- */
  function readImage(file, cb) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1400, scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', .86));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ---------- Wire events ---------- */
  $('#inputPlateState').innerHTML = STATES.map(s => `<option value="${s}">${s}</option>`).join('');

  $$('[data-go]').forEach(btn => btn.addEventListener('click', () => {
    go(btn.dataset.go, btn.classList.contains('screen-card'));
  }));
  $$('.seg[data-layout]').forEach(btn => btn.addEventListener('click', () => {
    state.layout = btn.dataset.layout; applyState();
  }));
  $('#paintSwatches').addEventListener('click', e => {
    const b = e.target.closest('[data-paint]'); if (!b) return;
    state.paint = b.dataset.paint; applyState();
  });
  $('#themeSwatches').addEventListener('click', e => {
    const b = e.target.closest('[data-theme]'); if (!b) return;
    state.theme = b.dataset.theme; applyState();
  });
  $('#widgetChips').addEventListener('click', e => {
    const b = e.target.closest('[data-widget]'); if (!b) return;
    const k = b.dataset.widget;
    state.widgets = state.widgets.includes(k) ? state.widgets.filter(x => x !== k) : [...state.widgets, k];
    applyState();
  });

  const bindText = (sel, key) => $(sel).addEventListener('input', e => { state[key] = e.target.value; applyState(); });
  ['#inputName', '#drawerName'].forEach(s => bindText(s, 'name'));
  bindText('#inputPlateNum', 'plateNum');
  bindText('#drawerVariant', 'variant');
  bindText('#drawerTitle', 'title');
  $('#inputPlateState').addEventListener('change', e => { state.plateState = e.target.value; applyState(); });
  $('#togglePlate').addEventListener('change', e => { state.showPlate = e.target.checked; applyState(); });
  $('#toggleGoodbye').addEventListener('change', e => { state.goodbye = e.target.checked; applyState(); });
  $('#toggleDemo').addEventListener('change', e => { state.demo = e.target.checked; applyState(); });
  $$('input[name="sound"]').forEach(r => r.addEventListener('change', e => {
    if (!state.customAudioData && e.target.value === 'custom') { $('#soundInput').click(); return; }
    state.sound = e.target.value; applyState();
  }));

  $('#btnWelcome').addEventListener('click', () => playWelcome(true));
  $('#btnGoodbye').addEventListener('click', playGoodbye);
  $('#btnGoodbyeLower').addEventListener('click', () => { playGoodbye(); $('#live').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('#btnFullscreen').addEventListener('click', toggleFullscreen);
  $('#navFullscreen').addEventListener('click', () => { $('#live').scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(toggleFullscreen, 450); });
  ['#navPersonalise', '#heroPersonalise', '#btnCustomise'].forEach(s => $(s).addEventListener('click', openDrawer));
  $('#closeDrawer').addEventListener('click', closeDrawer);
  $('#drawerScrim').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

  $('#homePlay').addEventListener('click', toggleMusic);
  $('#musicPlay').addEventListener('click', toggleMusic);
  $('#homePrev').addEventListener('click', () => setTrack(trackIndex - 1));
  $('#homeNext').addEventListener('click', () => setTrack(trackIndex + 1));
  $('#musicPrev').addEventListener('click', () => setTrack(trackIndex - 1));
  $('#musicNext').addEventListener('click', () => setTrack(trackIndex + 1));
  $('#homeVolume').addEventListener('input', e => {
    if (masterGain) masterGain.gain.value = (e.target.value / 100) * .6;
    if (customAudioEl) customAudioEl.volume = e.target.value / 100;
    if (NATIVE) window.AuraBridge.setVolume(+e.target.value);
  });
  $('#btnBrightness').addEventListener('click', () => {
    state.brightness = state.brightness === 100 ? 80 : state.brightness === 80 ? 60 : 100;
    applyState();
    if (NATIVE) window.AuraBridge.setBrightness(state.brightness);
  });
  $('#btnVoice').addEventListener('click', () => { ensureAudio(); welcomeSound(); });
  $('#micToggle').addEventListener('click', toggleMic);
  $('#uploadAudioBtn').addEventListener('click', () => NATIVE ? window.AuraBridge.pickFile('audio') : $('#audioInput').click());
  $('#audioInput').addEventListener('change', e => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      stopMusic();
      state.customAudioData = reader.result;
      state.customAudioName = f.name.slice(0, 30);
      applyState();
      startMusic();
    };
    reader.readAsDataURL(f);
  });
  $('#uploadSoundBtn').addEventListener('click', () => NATIVE ? window.AuraBridge.pickFile('audio') : $('#soundInput').click());
  $('#soundInput').addEventListener('change', e => {
    const f = e.target.files?.[0]; if (!f) return;
    if (f.size > 2.5 * 1024 * 1024) { alert('Please choose an audio file under 2.5 MB for local storage.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      state.customAudioData = reader.result;
      state.customAudioName = f.name.slice(0, 30);
      state.sound = 'custom';
      applyState();
    };
    reader.readAsDataURL(f);
  });
  const handleCarUpload = e => {
    const f = e.target.files?.[0]; if (!f) return;
    readImage(f, data => { state.customCarData = data; applyState(); });
  };
  $('#carInput').addEventListener('change', handleCarUpload);
  $('#drawerUploadCar').addEventListener('click', () => NATIVE ? window.AuraBridge.pickFile('image') : $('#carInput').click());
  $('#uploadCarBtn').addEventListener('click', () => NATIVE ? window.AuraBridge.pickFile('image') : $('#carInput').click());
  $('#removeCarBtn').addEventListener('click', () => { state.customCarData = ''; applyState(); });
  $('#resetBtn').addEventListener('click', () => { state = { ...defaults }; applyState(); });

  $$('.timer-picker .seg').forEach(b => b.addEventListener('click', () => {
    targetSpeed = +b.dataset.target;
    $$('.timer-picker .seg').forEach(x => x.classList.toggle('is-active', x === b));
    $('#sportNote').textContent = 'Closed road or track only. Let a passenger watch the screen.';
    renderBest();
  }));
  $('#startRun').addEventListener('click', startRun);

  /* ---------- Native Android integration ---------- */
  let bootWelcomed = false;
  function toast(msg) {
    let el = $('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('is-on'), 2600);
  }

  function applyPickedFile(kind, dataUrl, name) {
    if (!dataUrl) return;
    if (kind === 'image') {
      const img = new Image();
      img.onload = () => {
        const max = 1200, scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        state.customCarData = c.toDataURL('image/jpeg', .85);
        applyState();
        toast('Your car photo is on the screen');
      };
      img.onerror = () => toast('Could not read that photo');
      img.src = dataUrl;
    } else {
      if (dataUrl.length > 2200000) { toast('Audio too large — please choose a file under ~1.5 MB'); return; }
      state.customAudioData = dataUrl;
      state.customAudioName = (name || 'Your audio').slice(0, 30);
      applyState();
      toast('Custom welcome audio saved');
    }
  }

  function refreshObdStatus(status, detail) {
    obdStatusState = status;
    obdDetail = detail || '';
    obdConnected = status === 'connected';
    if (!obdConnected && status !== 'connecting') liveObd = {};
    applyState();
  }

  if (NATIVE) {
    $('#obdScanBt').addEventListener('click', () => {
      if (!window.AuraBridge.isBluetoothOn()) { window.AuraBridge.enableBluetooth(); toast('Turning Bluetooth on…'); return; }
      $('#obdDevices').hidden = false;
      $('#obdDevices').innerHTML = '<p class="obd-hint">Scanning paired devices…</p>';
      window.AuraBridge.getBluetoothDevices();
    });
    $('#obdDisconnect').addEventListener('click', () => {
      window.AuraBridge.disconnectObd();
      refreshObdStatus('disconnected', 'Disconnected · demo gauges');
    });
    $('#obdReadCodes').addEventListener('click', () => {
      if (!obdConnected) { toast('Connect an ELM327 adapter first'); return; }
      window.AuraBridge.readFaultCodes();
      toast('Reading fault codes…');
    });
    $('#obdWifiConnect').addEventListener('click', () => {
      const v = $('#obdWifiHost').value.trim();
      const parts = v.split(':');
      if (parts.length !== 2 || !parts[1]) { toast('Enter IP and port, e.g. 192.168.0.10:35000'); return; }
      window.AuraBridge.connectWifiObd(parts[0], parseInt(parts[1], 10));
      saveObdPref('wifi', v, 'ELM327 Wi-Fi');
    });
    $('#engineConnect').addEventListener('click', () => {
      openDrawer();
      $('#obdScanBt').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    $('#openNavApp').addEventListener('click', () => window.AuraBridge.launchNavigation());
    $('#openCarPlay').addEventListener('click', () => window.AuraBridge.launchCarPlay());
    $('#btnStockLauncher').addEventListener('click', () => window.AuraBridge.showStockLauncher());
    $('#btnImportDownloads').addEventListener('click', () => window.AuraBridge.importSharedFiles());
    $('#btnPlayWelcomeNative').addEventListener('click', () => { closeDrawer(); playWelcome(true); });
    $('#btnPlayGoodbyeNative').addEventListener('click', () => { closeDrawer(); playGoodbye(); });
    $('#homeVolume').value = 70;
    $('#homeVolume').dispatchEvent(new Event('input'));
  }

  function saveObdPref(type, address, name) {
    try {
      window.AuraBridge.saveSetting('obd_type', type);
      window.AuraBridge.saveSetting('obd_address', address);
      window.AuraBridge.saveSetting('obd_name', name || '');
    } catch {}
  }

  window.AuraNative = {
    onPageLoaded() {
      if (NATIVE && !bootWelcomed) { bootWelcomed = true; setTimeout(() => playWelcome(true), 350); }
    },
    onReady() {
      if (NATIVE && !bootWelcomed) { bootWelcomed = true; setTimeout(() => playWelcome(true), 350); }
    },
    onResume() { updateTelemetry(); },
    onGps(stats) {
      try {
        const s = JSON.parse(stats);
        nativeDrive = s;
        if (!obdConnected && s.speed != null) nativeGpsSpeed = s.speed;
        updateTelemetry();
      } catch {}
    },
    onIgnitionOn() { playWelcome(true); },
    onIgnitionOff() { if (state.goodbye) playGoodbye(); },
    onObd(data) {
      liveObd = data;
      nativeGpsSpeed = data.speed != null ? data.speed : nativeGpsSpeed;
      renderWidgets();
    },
    onObdStatus(o) { refreshObdStatus(o.status, o.detail); },
    onFaultCodes(codes) {
      const panel = $('.dtc-panel');
      const head = $('.dtc-head span');
      if (head) head.textContent = `${codes.length} code${codes.length === 1 ? '' : 's'} · LIVE OBD`;
      const descriptions = {
        'P0420': 'Catalyst efficiency below threshold — often a worn catalytic converter or exhaust leak. Usually safe to drive, get it checked soon.',
        'P0171': 'System too lean (bank 1) — possible vacuum leak or dirty MAF sensor.',
        'P0300': 'Random/multiple cylinder misfire — worth checking plugs and coils.',
      };
      let html = '';
      if (!codes.length) {
        html = '<div class="dtc-row clean"><span class="dtc-code">OK</span><div><strong>No stored fault codes</strong><p>ELM327 reports no diagnostic trouble codes. Always trust your dashboard warning lights first.</p></div></div>';
      } else {
        for (const c of codes) {
          html += `<div class="dtc-row"><span class="dtc-code">${esc(c)}</span><div><strong>Diagnostic trouble code</strong><p>${descriptions[c] || "Read from your XUV 3XO's ECU. Look up the exact code for your variant, or ask a service centre. Aura reads codes, it does not tune the car."}</p></div></div>`;
        }
      }
      panel.innerHTML = '<div class="dtc-head"><strong>Diagnostic codes</strong><span>LIVE OBD · ELM327</span></div>' + html;
      toast(codes.length ? `${codes.length} fault code(s) found` : 'No fault codes found');
    },
    onBluetoothDevices(list) {
      const box = $('#obdDevices');
      box.hidden = false;
      if (!list.length) {
        box.innerHTML = '<p class="obd-hint">No paired ELM327 found. Pair your Bluetooth OBD adapter in Android Settings → Bluetooth first, then tap again.</p>';
        return;
      }
      box.innerHTML = list.map(d => `<div class="obd-dev"><span>${esc(d.name)}</span><button type="button" data-mac="${esc(d.address)}" data-name="${esc(d.name)}">Connect</button></div>`).join('');
      box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        window.AuraBridge.connectBluetoothObd(b.dataset.mac, b.dataset.name);
        saveObdPref('bluetooth', b.dataset.mac, b.dataset.name);
        box.hidden = true;
      }));
    },
    onFilePicked(payload) {
      const p = JSON.parse(payload);
      const [b64, name] = (p.data || '').split('|');
      const dataUrl = 'data:' + (p.mime || (p.kind === 'image' ? 'image/jpeg' : 'audio/mpeg')) + ';base64,' + b64;
      applyPickedFile(p.kind, dataUrl, name);
    },
    onImportedFiles(list) {
      const files = JSON.parse(list);
      if (!files.length) { toast('No car photo or audio found in Downloads'); return; }
      const car = files.find(f => f.kind === 'image' && !state.customCarData);
      const audio = files.find(f => f.kind === 'audio' && !state.customAudioData);
      if (car) applyPickedFile('image', car.data, car.name);
      if (audio) applyPickedFile('audio', audio.data, audio.name);
      if (!car && !audio) toast('You already have a car photo and welcome audio');
    },
    onCarPlayMissing() { toast('DiPlay / CarPlay not installed on this unit'); },
    onBackHint() { toast('Tap back again to open the head unit home screen'); },
    onBack() {
      if ($('#drawer').classList.contains('is-open')) { closeDrawer(); return true; }
      if (currentScreen !== 'home') { go('home'); return true; }
      return false;
    }
  };

  /* ---------- Boot ---------- */
  applyState();
  setTrack(0);
  renderBest();
  updateTelemetry();
  setInterval(updateTelemetry, 1000);
  setInterval(updateProgress, 1000);
  window.addEventListener('orientationchange', () => setTimeout(applyState, 250));
  if (NATIVE) {
    window.AuraBridge.onReady();
  } else {
    setTimeout(() => playWelcome(false), 700); // silent autoplay-safe web preview
  }
})();
