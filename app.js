// Buzz prototype — plain vanilla JS. No framework.
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const screens = Array.from(document.querySelectorAll('.screen'));

  // ---- shared state ----
  const state = {
    phone: '',
    otp: '',
    name: '',
    role: 'sell',
    tradeRole: 'sell',
    provider: 'BESCOM',
    panelKw: null,
    panelEst: null,
    language: { code: 'en', native: 'English', en: 'English' },
  };

  // ---- elements ----
  const phoneInput = $('#phoneInput');
  const loginContinue = $('#loginContinue');
  const verifyPhone = $('#verifyPhone');
  const otp = $('#otp');
  const otpCells = $('#otpCells');
  const otpInput = $('#otpInput');
  const verifyBtn = $('#verifyBtn');
  const resendText = $('#resendText');
  const invalidText = $('#invalidText');
  const nameInput = $('#nameInput');
  const nameContinue = $('#nameContinue');
  const emailInput = $('#emailInput');
  const emailContinue = $('#emailContinue');
  const emailGreeting = $('#emailGreeting');
  let loadingTimer = null;

  // ---- navigation ----
  const onEnter = {
    verify() {
      verifyPhone.textContent = state.phone || '9876543210';
      resetOtp();
      startTimer();
      setTimeout(() => otpInput.focus(), 50);
    },
    name() {
      setTimeout(() => nameInput.focus(), 50);
    },
    email() {
      const first = nameInput.value.trim().split(/\s+/)[0] || 'there';
      emailGreeting.textContent = 'Nice to meet you, ' + first;
      setTimeout(() => emailInput.focus(), 50);
    },
    loading() {
      // hold the loading screen for 3s, then reveal home
      clearTimeout(loadingTimer);
      loadingTimer = setTimeout(() => navigate('home'), 3000);
    },
    splash() {
      clearTimeout(loadingTimer);
      resetAll();
    },
    'su-intro'() {
      applyTradeRole();
      resetScroll('su-intro');
    },
    'su-details'() {
      applyTradeRole();
      resetScroll('su-details');
    },
    'su-docs'() {
      applyTradeRole();
      resetScroll('su-docs');
    },
    'su-review'() {
      applyTradeRole();
      resetScroll('su-review');
    },
    'su-done'() {
      applyTradeRole();
      resetScroll('su-done');
    },
    'su-solar'() {
      resetScroll('su-solar');
    },
    home() {
      applySky();
    },
  };

  function navigate(name) {
    screens.forEach((s) => s.classList.toggle('is-active', s.dataset.screen === name));
    if (onEnter[name]) onEnter[name]();
  }

  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      if (el.disabled) return;
      if (el.id === 'verifyBtn') return; // handled below
      navigate(el.dataset.nav);
    });
  });

  // ---- home: set location → show solar estimate + weather ----
  const useLocation = $('#useLocation');
  const homeScreen = document.querySelector('.screen--home');
  function resetLocationBtn() {
    if (!useLocation) return;
    useLocation.classList.remove('is-loading');
    useLocation.removeAttribute('aria-busy');
    useLocation.textContent = 'Use my location';
  }
  if (useLocation) {
    useLocation.addEventListener('click', () => {
      if (useLocation.classList.contains('is-loading')) return;
      // show a brief loading spinner in the CTA, then flip the home state
      useLocation.classList.add('is-loading');
      useLocation.setAttribute('aria-busy', 'true');
      useLocation.innerHTML =
        '<span class="btn-spinner" aria-hidden="true"></span>Finding you…';
      setTimeout(() => {
        homeScreen.classList.add('is-located');
        resetLocationBtn();
      }, 1300);
    });
  }

  // ---- home: role-aware copy (prosumer vs consumer) ----
  const HOME_COPY = {
    sell: {
      lpTitle: "See today's solar forecast",
      lpSub: "We use your area's weather to estimate what your panels can generate today.",
      setupTitle: 'Start selling your surplus',
      role: 'Prosumer',
    },
    buy: {
      lpTitle: 'Find energy near you',
      lpSub: 'Your area sets your grid price and which solar homes you can buy from.',
      setupTitle: 'Set up account to start saving',
      role: 'Consumer',
    },
  };
  function applyHomeCopy() {
    const c = HOME_COPY[state.role] || HOME_COPY.sell;
    setText('lpTitle', c.lpTitle);
    setText('lpSub', c.lpSub);
    setText('setupTitle', c.setupTitle);
    setText('setupRole', c.role);
  }

  // ---- home: time-of-day sky + prosumer dashboard after trading setup ----
  // Real time-of-day → sky. Three skies: day (light blue), evening, night.
  function timeOfDay(h) {
    if (h >= 5 && h < 17) return 'day'; // light blue, sun on the arc
    if (h >= 17 && h < 20) return 'evening'; // sunset lavender/rose
    return 'night'; // dark, starfield
  }
  function applySky() {
    if (!homeScreen) return;
    // buyer (consumer) home swaps in the two-home energy-flow illustration + copy
    homeScreen.classList.toggle('is-buyer', state.role === 'buy');
    applyHomeCopy();
    const h = new Date().getHours();
    const tod = timeOfDay(h);
    homeScreen.classList.remove('sky-day', 'sky-evening', 'sky-night');
    homeScreen.classList.add('sky-' + tod);
    const weatherLabels = {
      day: 'Sunny',
      evening: 'Partially Cloudy',
      night: 'Clear',
    };
    const wl = homeScreen.querySelector('.home-weather span:last-child');
    if (wl) wl.textContent = weatherLabels[tod];
    const marketOpen = h >= 6 && h < 18;
    homeScreen.querySelectorAll('.se__market').forEach((m) => {
      m.innerHTML = marketOpen
        ? '<i class="dot dot--green"></i>Market open till 6 PM'
        : '<i class="dot dot--red"></i>Market closed · opens 6 AM';
    });
  }
  function activateHome() {
    if (!homeScreen) return;
    homeScreen.classList.add('is-located', 'is-panelset', 'is-activated');
    const num = homeScreen.querySelector('.se__num');
    if (num) num.textContent = '≈8.4';
    applySky();
  }
  const suGoHome = $('#suGoHome');
  if (suGoHome) suGoHome.addEventListener('click', activateHome);
  applySky();

  // ---- set up trading account flow ----
  const TRADE = {
    sell: {
      handy1t: 'Your latest solar generation bill',
      handy1s: 'Has your prosumer number',
      discomHint: "It's printed at the top of your electricity bill",
      docsSub: 'We use these to verify your solar connection with BESCOM.',
      doc2: 'Generation Receipt',
      doc2File: 'solar_generation_report.pdf',
      consent:
        'I agree to the BUZZ trading terms and allow BESCOM to share my solar generation and meter data for settlement.',
      doneSub:
        'Your trading account is active. You can now sell your extra solar energy to homes near you.',
      next1t: 'List tomorrow’s surplus',
      next1d: 'Market is open till 6 PM',
      next2t: 'Watch your earnings grow',
      next2d: 'Get paid for every unit you sell',
    },
    buy: {
      handy1t: 'Your latest electricity bill',
      handy1s: 'Has your consumer number',
      discomHint: "It's printed at the top of your electricity bill",
      docsSub: 'We use these to verify your connection with BESCOM.',
      doc2: 'Consumption Bill',
      doc2File: 'electricity_bill.pdf',
      consent:
        'I agree to the BUZZ trading terms and allow BESCOM to share my consumption and meter data for settlement.',
      doneSub:
        'Your trading account is active. You can now buy cheaper green energy from homes near you.',
      next1t: 'Request tomorrow’s energy',
      next1d: 'Market is open till 6 PM',
      next2t: 'Watch your savings grow',
      next2d: 'Pay less for every unit you buy',
    },
  };

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }
  function applyTradeRole() {
    const t = TRADE[state.tradeRole] || TRADE.sell;
    setText('suHandy1t', t.handy1t);
    setText('suHandy1s', t.handy1s);
    setText('suDiscomHint', t.discomHint);
    setText('suDocsSub', t.docsSub);
    setText('suDoc2Name', t.doc2);
    setText('suRevDoc2', t.doc2);
    setText('suDoc2File', t.doc2File);
    setText('suConsentText', t.consent);
    setText('suDoneSub', t.doneSub);
    setText('suNext1t', t.next1t);
    setText('suNext1d', t.next1d);
    setText('suNext2t', t.next2t);
    setText('suNext2d', t.next2d);
  }
  function resetScroll(name) {
    const sc = document.querySelector('[data-screen="' + name + '"] .su-scroll');
    if (sc) sc.scrollTop = 0;
  }
  function resetSetup() {
    state.tradeRole = 'sell';
    state.provider = 'BESCOM';
    document
      .querySelectorAll('.su-opt')
      .forEach((o) => o.classList.toggle('is-selected', o.dataset.trade === 'sell'));
    const pv = $('#suProviderVal');
    if (pv) {
      pv.textContent = 'Select your provider';
      pv.classList.add('su-inp__ph');
    }
    const ci = $('#suConsumerInp');
    if (ci) ci.innerHTML = '<span class="su-inp__ph">0123456789</span>';
    const dc = $('#suDetailsContinue');
    if (dc) dc.disabled = true;
    document
      .querySelectorAll('#suProvList .su-prov')
      .forEach((p) => p.classList.toggle('is-selected', p.dataset.prov === 'BESCOM'));
    pendingProvider = 'BESCOM';
    document
      .querySelectorAll('.screen--su-docs .su-doc[data-doc]')
      .forEach((c) => c.classList.remove('is-uploaded'));
    pendingUploadCard = null;
    const doc = $('#suDocsContinue');
    if (doc) doc.disabled = true;
    const howto = $('#suHowto');
    if (howto) howto.classList.add('is-open');
    const consent = $('#suConsent');
    if (consent) consent.setAttribute('aria-checked', 'true');
    const act = $('#suActivate');
    if (act) act.disabled = false;
    applyTradeRole();
  }

  // intro: Buy / Sell toggle
  document.querySelectorAll('.su-opt').forEach((opt) => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.su-opt').forEach((o) => o.classList.remove('is-selected'));
      opt.classList.add('is-selected');
      state.tradeRole = opt.dataset.trade;
      applyTradeRole();
    });
  });

  // fresh start when opening from home
  const setupStart = $('#setupStart');
  if (setupStart) setupStart.addEventListener('click', resetSetup);

  // details: provider picker sheet
  let pendingProvider = 'BESCOM';
  const providerField = $('#suProviderField');
  if (providerField) providerField.addEventListener('click', () => openSheet('sheet-provider'));
  document.querySelectorAll('#suProvList .su-prov').forEach((p) => {
    p.addEventListener('click', () => {
      document
        .querySelectorAll('#suProvList .su-prov')
        .forEach((x) => x.classList.remove('is-selected'));
      p.classList.add('is-selected');
      pendingProvider = p.dataset.prov;
    });
  });
  const providerConfirm = $('#suProviderConfirm');
  if (providerConfirm)
    providerConfirm.addEventListener('click', () => {
      state.provider = pendingProvider;
      const pv = $('#suProviderVal');
      pv.textContent = pendingProvider;
      pv.classList.remove('su-inp__ph');
      const ci = $('#suConsumerInp');
      if (ci)
        ci.innerHTML =
          '7834 2190 56<img class="su-inp__trail su-inp__trail--check" src="assets/images/su-check.svg" alt="" />';
      $('#suDetailsContinue').disabled = false;
      setText('suRevDiscom', pendingProvider);
      closeSheet();
    });

  // documents: upload picker sheet + uploaded state
  let pendingUploadCard = null;
  function refreshDocsContinue() {
    const cards = Array.from(document.querySelectorAll('.screen--su-docs .su-doc[data-doc]'));
    const done = cards.length > 0 && cards.every((c) => c.classList.contains('is-uploaded'));
    const cont = $('#suDocsContinue');
    if (cont) cont.disabled = false;
    // once both docs are in, tuck away the "how to" steps (matches 399-34695)
    const howto = $('#suHowto');
    if (howto) howto.classList.toggle('is-open', !done);
  }
  document.querySelectorAll('.screen--su-docs .su-doc[data-doc] [data-upload]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pendingUploadCard = btn.closest('.su-doc');
      setText('suUploadTitle', 'Add your ' + (pendingUploadCard.dataset.doctitle || 'document'));
      openSheet('sheet-upload');
    });
  });
  document.querySelectorAll('#sheet-upload [data-upload-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (pendingUploadCard) pendingUploadCard.classList.add('is-uploaded');
      pendingUploadCard = null;
      refreshDocsContinue();
      closeSheet();
    });
  });
  document.querySelectorAll('.screen--su-docs .su-doc[data-doc] [data-trash]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.su-doc');
      if (card) card.classList.remove('is-uploaded');
      refreshDocsContinue();
    });
  });
  const howtoHead = $('#suHowtoHead');
  if (howtoHead)
    howtoHead.addEventListener('click', () => $('#suHowto').classList.toggle('is-open'));

  // review: consent checkbox
  const consentBtn = $('#suConsent');
  if (consentBtn)
    consentBtn.addEventListener('click', () => {
      const on = consentBtn.getAttribute('aria-checked') === 'true';
      consentBtn.setAttribute('aria-checked', String(!on));
      $('#suActivate').disabled = on;
    });

  // ---- add solar setup (panel size) ----
  const UNITS_PER_KW = 4.4;
  const ssChips = $('#ssChips');
  const ssGen = $('#ssGen');
  const ssLive = $('#ssLive');
  const ssLiveNum = $('#ssLiveNum');
  const ssLiveSub = $('#ssLiveSub');
  const ssSave = $('#ssSave');
  const addPanel = $('#addPanel');
  const seNum = document.querySelector('.solar-estimate .se__num');

  function genValue() {
    const n = parseFloat(((ssGen && ssGen.value) || '').replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  }
  function estimateFor(chip) {
    const raw = chip.dataset.kw;
    if (raw) {
      return { num: Math.round(parseFloat(raw) * UNITS_PER_KW), sub: 'units · ' + raw + ' kW rooftop' };
    }
    const gen = genValue();
    return { num: gen > 0 ? Math.round(gen) : 18, sub: 'units · your rooftop' };
  }
  function selectedChip() {
    return ssChips ? ssChips.querySelector('.ss-chip.is-selected') : null;
  }
  function refreshLive() {
    const chip = selectedChip();
    if (!chip) return;
    const e = estimateFor(chip);
    ssLiveNum.textContent = '≈' + e.num;
    ssLiveSub.textContent = e.sub;
    state.panelEst = e.num;
  }
  function resetSolar() {
    state.panelKw = null;
    state.panelEst = null;
    if (ssChips) ssChips.querySelectorAll('.ss-chip').forEach((c) => c.classList.remove('is-selected'));
    if (ssGen) ssGen.value = '';
    if (ssLive) ssLive.hidden = true;
    if (ssSave) {
      ssSave.disabled = true;
      ssSave.textContent = 'Continue';
    }
    resetScroll('su-solar');
  }

  if (ssChips) {
    ssChips.querySelectorAll('.ss-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        ssChips.querySelectorAll('.ss-chip').forEach((c) => c.classList.remove('is-selected'));
        chip.classList.add('is-selected');
        state.panelKw = chip.dataset.kw;
        refreshLive();
        ssLive.hidden = false;
        ssSave.disabled = false;
        ssSave.textContent = 'Save solar setup';
      });
    });
  }
  if (ssGen)
    ssGen.addEventListener('input', () => {
      refreshLive();
      if (ssSave) ssSave.disabled = ssGen.value.trim().length === 0 && !selectedChip();
    });
  if (addPanel) addPanel.addEventListener('click', resetSolar);
  if (ssSave)
    ssSave.addEventListener('click', () => {
      if (ssSave.disabled) return;
      if (seNum) seNum.textContent = '≈' + (state.panelEst != null ? state.panelEst : 13);
      homeScreen.classList.add('is-located', 'is-panelset');
      navigate('home');
    });

  // ---- login ----
  phoneInput.addEventListener('input', () => {
    state.phone = phoneInput.value.trim();
    loginContinue.disabled = phoneInput.value.trim().length === 0;
  });

  // ---- OTP ----
  function renderOtp() {
    const cells = otpCells.children;
    for (let i = 0; i < 6; i++) {
      const ch = state.otp[i] || '';
      cells[i].textContent = ch;
      cells[i].classList.toggle('is-filled', !!ch);
      cells[i].classList.toggle('is-active', i === state.otp.length);
    }
    verifyBtn.disabled = state.otp.length === 0;
  }
  function resetOtp() {
    state.otp = '';
    otpInput.value = '';
    otp.classList.remove('has-error');
    invalidText.hidden = true;
    renderOtp();
  }
  otpInput.addEventListener('input', () => {
    state.otp = otpInput.value.slice(0, 6);
    otpInput.value = state.otp;
    otp.classList.remove('has-error');
    invalidText.hidden = true;
    renderOtp();
  });
  verifyBtn.addEventListener('click', () => {
    if (verifyBtn.disabled) return;
    // Mock: "000000" shows the invalid state, anything else passes.
    if (state.otp === '000000') {
      otp.classList.add('has-error');
      invalidText.hidden = false;
      return;
    }
    navigate('name');
  });

  // resend countdown
  let seconds = 30;
  let timerId = null;
  function updateResend() {
    if (seconds > 0) {
      resendText.textContent = 'Resend code in 00:' + String(seconds).padStart(2, '0');
      resendText.style.cursor = 'default';
      resendText.onclick = null;
    } else {
      resendText.textContent = 'Resend code';
      resendText.style.cursor = 'pointer';
      resendText.onclick = startTimer;
    }
  }
  function startTimer() {
    seconds = 30;
    updateResend();
    clearInterval(timerId);
    timerId = setInterval(() => {
      seconds -= 1;
      if (seconds <= 0) clearInterval(timerId);
      updateResend();
    }, 1000);
  }

  // ---- sign up: name, then email ----
  nameInput.addEventListener('input', () => {
    state.name = nameInput.value;
    nameContinue.disabled = nameInput.value.trim().length === 0;
  });
  emailInput.addEventListener('input', () => {
    emailContinue.disabled = emailInput.value.trim().length === 0;
  });

  // ---- select cards ----
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.card').forEach((c) => c.classList.remove('is-selected'));
      card.classList.add('is-selected');
      state.role = card.dataset.card;
    });
  });

  // ---- market: buy/sell segmented toggle ----
  document.querySelectorAll('.mk-toggle__opt').forEach((opt) => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.mk-toggle__opt').forEach((o) => o.classList.remove('is-selected'));
      opt.classList.add('is-selected');
    });
  });

  // ---- bottom sheets ----
  const sheetLayer = $('#sheetLayer');
  const SHEET_IDS = ['sheet-options', 'sheet-language', 'sheet-confirm', 'sheet-provider', 'sheet-upload'];

  function openSheet(id) {
    sheetLayer.hidden = false;
    SHEET_IDS.forEach((sid) => {
      const el = document.getElementById(sid);
      el.classList.remove('is-open');
      el.hidden = sid !== id;
    });
    requestAnimationFrame(() => {
      sheetLayer.classList.add('is-open');
      document.getElementById(id).classList.add('is-open');
    });
  }
  function closeSheet() {
    sheetLayer.classList.remove('is-open');
    document.querySelectorAll('.sheet').forEach((s) => s.classList.remove('is-open'));
    setTimeout(() => {
      sheetLayer.hidden = true;
    }, 280);
  }
  document.querySelectorAll('[data-close-sheet]').forEach((el) =>
    el.addEventListener('click', closeSheet)
  );
  $('#openOptions').addEventListener('click', () => openSheet('sheet-options'));
  $('#toLanguage').addEventListener('click', () => openSheet('sheet-language'));

  // language selection
  let pendingLang = { ...state.language };
  document.querySelectorAll('.lang').forEach((l) => {
    l.addEventListener('click', () => {
      document.querySelectorAll('.lang').forEach((x) => x.classList.remove('is-selected'));
      l.classList.add('is-selected');
      pendingLang = { code: l.dataset.lang, native: l.dataset.native, en: l.dataset.en };
    });
  });
  $('#languageDone').addEventListener('click', () => {
    state.language = pendingLang;
    if (state.language.code === 'en') {
      closeSheet();
    } else {
      $('#confirmText').textContent =
        'Your language is set to ' +
        state.language.en +
        ' (' +
        state.language.native +
        '). You can change it anytime from your profile.';
      $('#confirmKeep').textContent = 'Keep ' + state.language.en + ' (' + state.language.native + ')';
      openSheet('sheet-confirm');
    }
  });
  $('#confirmKeep').addEventListener('click', closeSheet);
  $('#confirmChange').addEventListener('click', () => openSheet('sheet-language'));

  // ---- reset (restart demo) ----
  function resetAll() {
    state.phone = '';
    state.otp = '';
    state.role = 'sell';
    phoneInput.value = '';
    loginContinue.disabled = true;
    state.name = '';
    nameInput.value = '';
    emailInput.value = '';
    nameContinue.disabled = true;
    emailContinue.disabled = true;
    resetOtp();
    document.querySelectorAll('.card').forEach((c, i) => c.classList.toggle('is-selected', i === 0));
    document
      .querySelector('.screen--home')
      .classList.remove('is-located', 'is-panelset', 'is-activated');
    resetLocationBtn();
    if (seNum) seNum.textContent = '≈13';
    resetSolar();
    resetSetup();
  }

  // ---- stories (Instagram-style) ----
  (function initStories() {
    const stories = $('#stories');
    const media = $('#storiesMedia');
    const progress = $('#storiesProgress');
    if (!stories || !media || !progress) return;
    const imgs = Array.from(media.querySelectorAll('.stories__img'));
    const count = imgs.length;
    let cur = 0;
    let holdTimer = null;
    let holding = false;
    let suppressClick = false;

    // build one progress segment per story
    for (let i = 0; i < count; i++) {
      const seg = document.createElement('div');
      seg.className = 'stories__seg';
      seg.innerHTML = '<i></i>';
      progress.appendChild(seg);
    }
    const segs = Array.from(progress.children);

    function render() {
      imgs.forEach((im, i) => im.classList.toggle('is-active', i === cur));
      segs.forEach((seg, i) => {
        const fill = seg.querySelector('i');
        seg.classList.remove('is-active', 'is-done');
        fill.style.animation = 'none';
        void fill.offsetWidth; // reflow so the fill animation restarts cleanly
        if (i < cur) {
          seg.classList.add('is-done');
        } else if (i === cur) {
          fill.style.animation = '';
          seg.classList.add('is-active');
        }
      });
    }
    function go(i) {
      if (i >= count) {
        close();
        return;
      }
      cur = Math.max(0, i);
      render();
    }
    function open() {
      cur = 0;
      stories.hidden = false;
      stories.classList.remove('is-paused');
      render();
      document.addEventListener('keydown', onKey);
    }
    function close() {
      stories.hidden = true;
      stories.classList.remove('is-paused');
      segs.forEach((seg) => {
        seg.classList.remove('is-active', 'is-done');
        seg.querySelector('i').style.animation = 'none';
      });
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) {
      if (e.key === 'ArrowRight') go(cur + 1);
      else if (e.key === 'ArrowLeft') go(cur - 1);
      else if (e.key === 'Escape') close();
    }

    // auto-advance when the active bar fills
    progress.addEventListener('animationend', (e) => {
      if (e.animationName === 'storyFill') go(cur + 1);
    });

    // open from the home logo
    const logo = $('#homeLogo');
    if (logo) {
      logo.addEventListener('click', open);
      logo.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    }
    $('#storiesClose').addEventListener('click', close);

    // tap zones: left = previous, right = next
    $('#storyNext').addEventListener('click', () => {
      if (suppressClick) return;
      go(cur + 1);
    });
    $('#storyPrev').addEventListener('click', () => {
      if (suppressClick) return;
      go(cur - 1);
    });

    // press-and-hold anywhere to pause
    stories.addEventListener('pointerdown', () => {
      holding = false;
      holdTimer = setTimeout(() => {
        holding = true;
        stories.classList.add('is-paused');
      }, 200);
    });
    function endHold() {
      clearTimeout(holdTimer);
      if (holding) {
        stories.classList.remove('is-paused');
        suppressClick = true;
        setTimeout(() => {
          suppressClick = false;
        }, 60);
        holding = false;
      }
    }
    window.addEventListener('pointerup', endHold);
    window.addEventListener('pointercancel', endHold);
  })();

  renderOtp();
})();
