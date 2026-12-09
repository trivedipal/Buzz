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

  // ---- login ----
  phoneInput.addEventListener('input', () => {
    phoneInput.value = phoneInput.value.replace(/[^0-9 ]/g, '');
    state.phone = phoneInput.value.replace(/\D/g, '');
    loginContinue.disabled = state.phone.length !== 10;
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
    verifyBtn.disabled = state.otp.length !== 6;
  }
  function resetOtp() {
    state.otp = '';
    otpInput.value = '';
    otp.classList.remove('has-error');
    invalidText.hidden = true;
    renderOtp();
  }
  otpInput.addEventListener('input', () => {
    state.otp = otpInput.value.replace(/\D/g, '').slice(0, 6);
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
    nameContinue.disabled = nameInput.value.trim().length < 2;
  });
  emailInput.addEventListener('input', () => {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim());
    emailContinue.disabled = !ok;
  });

  // ---- select cards ----
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.card').forEach((c) => c.classList.remove('is-selected'));
      card.classList.add('is-selected');
      state.role = card.dataset.card;
    });
  });

  // ---- bottom sheets ----
  const sheetLayer = $('#sheetLayer');
  const SHEET_IDS = ['sheet-options', 'sheet-language', 'sheet-confirm'];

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
  }

  renderOtp();
})();
