import { locale, setLocale, onLocaleChange, localeSaveFailed, languageNames } from './i18n.js';
import { a } from './account-strings.js';
import { authRequest, authErrorKey, safeReturnTo, isRecoverySession } from './auth-api.js';
const params = new URLSearchParams(location.search);
const source = params.get('source') === 'official' ? 'official' : 'demo';
const desiredReturn = safeReturnTo(
  params.get('returnTo') || params.get('return_to'),
  `/account?source=${source}`,
);
const returnTo = /^\/login(?:\.html)?(?:\?|$)/.test(desiredReturn)
  ? `/account?source=${source}`
  : desiredReturn;
const state = {
  screen: 'login',
  session: null,
  sessionFailed: false,
  busy: false,
  message: '',
  error: false,
  email: '',
  verifyType: 'signup',
  retryAt: 0,
};
const byId = (id) => document.getElementById(id);
let sessionSequence = 0,
  privateRevision = 0;
const context = () => ({ locale: locale(), returnTo, source });
let validationField = null;
// A mobile keyboard can shrink the visible area after the browser has
// already focused a field. Reveal only the part that is actually obscured.
function revealFocusedField() {
  const input = document.activeElement;
  if (!input?.matches('.auth-screen input') || window.innerWidth > 760) return;
  const view = window.visualViewport;
  const top = (view?.offsetTop ?? 0) + 12;
  const bottom = top + (view?.height ?? window.innerHeight) - 24;
  const rect = input.getBoundingClientRect();
  const alert = input === validationField ? byId('auth-status') : null;
  const end = alert?.getBoundingClientRect().bottom ?? rect.bottom;
  const delta = Math.min(rect.top - top, Math.max(0, end - bottom));
  if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' });
}
window.addEventListener('resize', revealFocusedField);
window.visualViewport?.addEventListener('resize', revealFocusedField);

const message = (key, error = false, field = null) => {
  const status = byId('auth-status');
  if (validationField && validationField !== field) {
    validationField.removeAttribute('aria-errormessage');
    validationField.removeAttribute('aria-invalid');
    byId('auth-session-retry').before(status);
  }
  validationField = field;
  if (field) {
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-errormessage', 'auth-status');
    (field.closest('.auth-field, .password-field') || field).after(status);
  }
  state.message = key;
  state.error = error;
  renderMessage();
  if (field) {
    field.focus();
    revealFocusedField();
  }
};
document.addEventListener('input', (event) => {
  if (event.target === validationField) message('');
});
function renderMessage() {
  const el = byId('auth-status');
  el.hidden = !state.message;
  el.textContent = state.message ? a(state.message) : '';
  el.classList.toggle('is-error', state.error);
  el.setAttribute('role', state.error ? 'alert' : 'status');
}
const emailEnabled = () => state.session?.configured === true && state.session?.providers?.email === true;
const screenTitle = {
  login: 'login',
  register: 'register',
  verify: 'verification',
  profile: 'profile',
  forgot: 'forgotTitle',
  reset: 'resetTitle',
};
function updateTitle() {
  document.title = `${a(screenTitle[state.screen] || 'login')} · MutiaLine Hub`;
}
function setBusy(value) {
  state.busy = value;
  document.querySelectorAll('.auth-screen form').forEach((form) => {
    form.setAttribute('aria-busy', String(value));
    const disabled =
      value ||
      (isRecoverySession(state.session)
        ? form.id !== 'reset-form'
        : form.id === 'profile-form'
          ? !state.session?.authenticated || !state.session?.user?.id
          : !emailEnabled());
    for (const input of form.querySelectorAll('input,button')) input.disabled = disabled;
  });
  document.querySelectorAll('.auth-screen [data-go],.auth-screen [data-action]').forEach((el) => {
    el.disabled = value || (isRecoverySession(state.session) && el.dataset.action !== 'cancel-recovery');
  });
  byId('auth-session-retry').disabled = value;
  byId('auth-cancel-recovery').hidden = !isRecoverySession(state.session);
  updateResend();
  updateGoogle();
}
function updateResend() {
  const seconds = Math.max(0, Math.ceil((state.retryAt - Date.now()) / 1000));
  const el = document.querySelector('[data-action="resend"]');
  el.disabled = state.busy || seconds > 0 || !emailEnabled() || isRecoverySession(state.session);
  el.textContent = seconds ? a('retryCountdown', { seconds }) : a('resend');
}
function switchScreen(name, { focus = true, notice = '' } = {}) {
  if (!Object.hasOwn(screenTitle, name)) return;
  state.screen = name;
  document.querySelectorAll('.auth-screen').forEach((el) => {
    const active = el.id === `screen-${name}`;
    el.hidden = !active;
    el.classList.toggle('is-entering', active);
  });
  message(
    notice ||
      (name !== 'profile' && !emailEnabled() && !isRecoverySession(state.session)
        ? state.session
          ? 'emailUnavailable'
          : 'sessionCheckFailed'
        : ''),
  );
  byId('verification-recipient').textContent = state.email;
  updateTitle();
  if (focus) {
    const heading = document.querySelector(`#screen-${name} h1`);
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
}
function renderLanguage() {
  document.documentElement.lang = locale();
  document.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = a(el.dataset.i18n)));
  document
    .querySelectorAll('[data-placeholder]')
    .forEach((el) => (el.placeholder = a(el.dataset.placeholder)));
  document.querySelectorAll('[data-locale]').forEach((el) => {
    el.setAttribute('aria-pressed', String(el.dataset.locale === locale()));
    el.setAttribute('aria-label', languageNames[el.dataset.locale]);
  });
  document
    .querySelectorAll('[data-toggle]')
    .forEach((el) =>
      el.setAttribute(
        'aria-label',
        a(byId(el.dataset.toggle).type === 'password' ? 'showPassword' : 'hidePassword'),
      ),
    );
  const warning = byId('auth-locale-warning');
  warning.hidden = !localeSaveFailed();
  warning.textContent = a('localeWarning');
  updateGoogle();
  updateResend();
  renderMessage();
  updateTitle();
}
function updateGoogle() {
  const query = new URLSearchParams(context());
  const enabled =
    state.session?.configured === true &&
    state.session?.providers?.google === true &&
    !state.busy &&
    !isRecoverySession(state.session);
  for (const link of document.querySelectorAll('[data-google]')) {
    link.href = enabled ? '/api/auth/google?' + query : '#auth-status';
    link.setAttribute('aria-disabled', String(!enabled));
  }
}
function validForm(form) {
  for (const input of form.querySelectorAll('input')) {
    input.removeAttribute('aria-invalid');
    if (!input.checkValidity()) {
      message('errorValidation', true, input);
      return false;
    }
  }
  return true;
}
function resetSecrets() {
  document
    .querySelectorAll('input[name="password"],input[name="confirmPassword"],input[name="code"]')
    .forEach((el) => {
      el.value = '';
    });
}
function clearPrivateDrafts() {
  privateRevision++;
  fillProfile(null);
  resetSecrets();
  state.email = '';
  state.verifyType = 'signup';
  state.retryAt = 0;
  byId('verification-recipient').textContent = '';
  document.querySelectorAll('input[name="email"]').forEach((el) => {
    el.value = '';
  });
}
function leavePrivateSession(notice = 'errorExpired') {
  clearPrivateDrafts();
  state.session = {
    ...state.session,
    authenticated: false,
    authorized: false,
    user: null,
    recoveryRequired: false,
  };
  recoveryStepURL(false);
  switchScreen('login', { focus: false, notice });
}
async function finishAuthentication(result, revision = privateRevision) {
  if (revision !== privateRevision) return;
  if (isRecoverySession(result)) {
    enterRecovery();
    return;
  }
  state.session = { ...state.session, authenticated: true, recoveryRequired: false, user: result.user };
  if (result.user && !result.user.profileComplete) {
    fillProfile(result.user);
    switchScreen('profile');
    return;
  }
  location.assign(safeReturnTo(result.next, returnTo));
}
function recoveryStepURL(active) {
  const url = new URL(location.href);
  url.searchParams.delete('mode');
  if (active) url.searchParams.set('step', 'password');
  else url.searchParams.delete('step');
  url.searchParams.set('source', source);
  history.replaceState(null, '', url);
}
function enterRecovery() {
  fillProfile(null);
  state.session = {
    ...state.session,
    authenticated: false,
    authorized: false,
    user: null,
    recoveryRequired: true,
  };
  state.verifyType = 'recovery';
  recoveryStepURL(true);
  switchScreen('reset');
}
function fillProfile(user) {
  const form = byId('profile-form');
  form.elements.displayName.value = user?.displayName || '';
  form
    .querySelectorAll('[name="stakeholder"]')
    .forEach(
      (el) => (el.checked = Array.isArray(user?.stakeholders) && user.stakeholders.includes(el.value)),
    );
}
async function passwordRequest(form, values, endpoint) {
  state.email = values.email.trim();
  const result = await authRequest(endpoint, { email: state.email, password: values.password, ...context() });
  form.elements.password.value = '';
  return result;
}
async function submit(form) {
  if (state.busy) return;
  if (isRecoverySession(state.session) && form.id !== 'reset-form') {
    switchScreen('reset');
    return;
  }
  if (form.id === 'reset-form' && !isRecoverySession(state.session)) {
    switchScreen('forgot', { notice: 'errorRecovery' });
    return;
  }
  if (form.id === 'profile-form' && (!state.session?.authenticated || !state.session?.user?.id)) {
    leavePrivateSession();
    setBusy(false);
    return;
  }
  if (form.id !== 'profile-form' && form.id !== 'reset-form' && !emailEnabled()) {
    message(state.session ? 'emailUnavailable' : 'sessionCheckFailed', true);
    return;
  }
  if (!validForm(form)) return;
  if (form.id === 'reset-form' && form.elements.password.value !== form.elements.confirmPassword.value) {
    message('errorPasswordMatch', true, form.elements.confirmPassword);
    return;
  }
  const values = Object.fromEntries(new FormData(form));
  const actingUserId = state.session?.user?.id;
  const revision = privateRevision;
  message('');
  setBusy(true);
  try {
    let result;
    if (form.id === 'login-form') {
      result = await passwordRequest(form, values, '/api/auth/login');
      await finishAuthentication(result, revision);
    }
    if (form.id === 'register-form') {
      result = await passwordRequest(form, values, '/api/auth/signup');
      state.email = result.email || state.email;
      state.verifyType = 'signup';
      state.retryAt = Date.now() + (result.retryAfter ?? 60) * 1000;
      switchScreen('verify', { notice: 'codeSent' });
    }
    if (form.id === 'verify-form') {
      if (!state.email) {
        switchScreen(state.verifyType === 'recovery' ? 'forgot' : 'register');
        message('errorValidation', true);
        return;
      }
      result = await authRequest('/api/auth/verify', {
        email: state.email,
        token: values.code.trim(),
        type: state.verifyType,
        ...context(),
      });
      form.elements.code.value = '';
      if (result.step === 'password' || isRecoverySession(result)) {
        enterRecovery();
      } else await finishAuthentication(result, revision);
    }
    if (form.id === 'forgot-form') {
      state.email = values.email.trim();
      result = await authRequest('/api/auth/recovery', { email: state.email, ...context() });
      state.verifyType = 'recovery';
      state.retryAt = Date.now() + (result.retryAfter ?? 60) * 1000;
      switchScreen('verify', { notice: 'recoverySent' });
    }
    if (form.id === 'reset-form') {
      await authRequest('/api/auth/password', { password: values.password });
      resetSecrets();
      state.session = {
        ...state.session,
        authenticated: false,
        authorized: false,
        user: null,
        recoveryRequired: false,
      };
      recoveryStepURL(false);
      switchScreen('login', { notice: 'passwordSaved' });
    }
    if (form.id === 'profile-form') {
      result = await authRequest('/api/account/profile', {
        expectedUserId: actingUserId,
        displayName: values.displayName.trim(),
        locale: locale(),
        stakeholders: [...form.querySelectorAll('[name="stakeholder"]:checked')].map((el) => el.value),
      });
      if (revision !== privateRevision || actingUserId !== state.session?.user?.id) return;
      location.assign(returnTo);
    }
  } catch (error) {
    if (revision !== privateRevision) return;
    if (error.error === 'sessionChanged') {
      leavePrivateSession('errorSessionChanged');
      await checkSession();
      message('errorSessionChanged', true);
      return;
    }
    if (error.status === 401 || error.status === 403) {
      const wasPrivate =
        state.session?.authenticated || state.screen === 'profile' || isRecoverySession(state.session);
      if (wasPrivate) leavePrivateSession();
      else {
        fillProfile(null);
        resetSecrets();
      }
    }
    if (error.error === 'emailNotVerified') {
      state.verifyType = 'signup';
      switchScreen('verify');
    }
    if (error.error === 'recoveryRequired') {
      if (error.status === 401) {
        state.session = {
          ...state.session,
          authenticated: false,
          authorized: false,
          user: null,
          recoveryRequired: false,
        };
        resetSecrets();
        switchScreen('forgot');
      } else enterRecovery();
    }
    message(
      error.error === 'recoveryRequired' && error.status !== 401 ? 'completeRecovery' : authErrorKey(error),
      true,
    );
    if (error.retryAfter) state.retryAt = Date.now() + error.retryAfter * 1000;
  } finally {
    setBusy(false);
    updateGoogle();
  }
}
document.addEventListener('submit', (event) => {
  if (event.target.matches('.auth-screen form')) {
    event.preventDefault();
    submit(event.target);
  }
});
document.addEventListener('click', async (event) => {
  const localeButton = event.target.closest('[data-locale]');
  if (localeButton) {
    setLocale(localeButton.dataset.locale);
    return;
  }
  const target = event.target.closest('button,a');
  if (!target) return;
  if (target.matches('[data-open-privacy]')) {
    event.preventDefault();
    byId('account-privacy').open = true;
    byId('account-privacy').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return;
  }
  if (target.matches('[data-toggle]')) {
    const input = byId(target.dataset.toggle);
    input.type = input.type === 'password' ? 'text' : 'password';
    target.setAttribute('aria-label', a(input.type === 'password' ? 'showPassword' : 'hidePassword'));
    return;
  }
  if (target.matches('[data-google]')) {
    if (state.busy || target.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      message(
        !state.session ? 'sessionCheckFailed' : emailEnabled() ? 'googleUnavailable' : 'errorConfig',
        true,
      );
    }
    return;
  }
  if (state.busy) return;
  if (target.dataset.action === 'cancel-recovery') {
    setBusy(true);
    try {
      await authRequest('/api/auth/logout', {});
      resetSecrets();
      state.session = {
        ...state.session,
        authenticated: false,
        authorized: false,
        user: null,
        recoveryRequired: false,
      };
      recoveryStepURL(false);
      switchScreen('login');
    } catch (error) {
      message(authErrorKey(error), true);
    } finally {
      setBusy(false);
    }
    return;
  }
  if (target.dataset.action === 'retry-session') {
    await checkSession();
    return;
  }
  if (isRecoverySession(state.session)) {
    switchScreen('reset');
    return;
  }
  if (target.matches('[data-go]')) {
    let destination = target.dataset.go;
    if (destination === 'register' && state.screen === 'verify' && state.verifyType === 'recovery')
      destination = 'forgot';
    switchScreen(destination);
    return;
  }
  if (target.dataset.action === 'reset') {
    switchScreen('forgot');
    if (!emailEnabled()) message(state.session ? 'emailUnavailable' : 'sessionCheckFailed', true);
    return;
  }
  if (target.dataset.action === 'resend') {
    if (!emailEnabled()) {
      message(state.session ? 'emailUnavailable' : 'sessionCheckFailed', true);
      return;
    }
    if (Date.now() < state.retryAt) return;
    if (!state.email) {
      switchScreen(state.verifyType === 'recovery' ? 'forgot' : 'register');
      return;
    }
    setBusy(true);
    try {
      const result = await authRequest(
        state.verifyType === 'recovery' ? '/api/auth/recovery' : '/api/auth/resend',
        { email: state.email, type: state.verifyType, ...context() },
      );
      state.retryAt = Date.now() + (result.retryAfter ?? 60) * 1000;
      message(state.verifyType === 'recovery' ? 'recoverySent' : 'codeSent');
    } catch (error) {
      message(authErrorKey(error), true);
      if (error.retryAfter) state.retryAt = Date.now() + error.retryAfter * 1000;
    } finally {
      setBusy(false);
    }
  }
});
for (const link of document.querySelectorAll('.account-brand,.return-site'))
  link.href = 'index.html?source=' + source;
async function checkSession(initial = false) {
  const sequence = ++sessionSequence;
  const previousUserId = state.session?.user?.id;
  const requested = initial ? params.get('mode') || params.get('step') : state.screen;
  setBusy(true);
  try {
    const fresh = await authRequest('/api/auth/session');
    if (sequence !== sessionSequence) return;
    const changed = !!previousUserId && fresh.user?.id !== previousUserId;
    if (changed) clearPrivateDrafts();
    state.session = fresh;
    state.sessionFailed = false;
    byId('auth-session-retry').hidden = true;
    message('');
    if (isRecoverySession(fresh)) {
      enterRecovery();
    } else if (requested === 'reset' || requested === 'password' || fresh.recoveryExpired) {
      resetSecrets();
      switchScreen('forgot', { focus: false, notice: 'errorRecovery' });
    } else if (fresh.authenticated) {
      if (
        requested === 'forgot' ||
        (requested === 'verify' &&
          state.verifyType === 'recovery' &&
          !changed &&
          previousUserId === fresh.user?.id)
      )
        switchScreen(requested, { focus: false });
      else if (
        !fresh.user?.profileComplete ||
        (requested === 'profile' && previousUserId === fresh.user?.id)
      ) {
        if (initial || changed || requested !== 'profile' || previousUserId !== fresh.user?.id)
          fillProfile(fresh.user);
        switchScreen('profile', { focus: false });
      } else location.replace(returnTo);
    } else if (changed || requested === 'profile') {
      leavePrivateSession();
    } else if (initial) {
      if (requested === 'forgot') switchScreen('forgot', { focus: false });
      else if (requested === 'register') switchScreen('register', { focus: false });
    }
    if (!fresh.configured) message('errorConfig', true);
    else if (!emailEnabled() && state.screen !== 'profile' && !isRecoverySession(fresh))
      message('emailUnavailable');
    if (!fresh.configured || (!fresh.providers?.email && !fresh.providers?.google))
      byId('auth-session-retry').hidden = false;
    const authError = initial && params.get('error');
    if (authError) message(authErrorKey({ error: authError }), true);
  } catch {
    if (sequence !== sessionSequence) return;
    if (state.session?.authenticated || state.screen === 'profile' || isRecoverySession(state.session))
      leavePrivateSession();
    state.session = null;
    state.sessionFailed = true;
    byId('auth-session-retry').hidden = false;
    message('sessionCheckFailed', true);
  } finally {
    if (sequence === sessionSequence) setBusy(false);
  }
}
window.addEventListener('mutialine:session-ended', () => {
  if (state.session?.authenticated || state.screen === 'profile') leavePrivateSession();
});
onLocaleChange(renderLanguage);
renderLanguage();
await checkSession(true);
let interval = setInterval(updateResend, 1000);
window.addEventListener('pagehide', () => {
  clearInterval(interval);
  sessionSequence++;
  clearPrivateDrafts();
  state.session = null;
  switchScreen('login', { focus: false });
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    clearInterval(interval);
    interval = setInterval(updateResend, 1000);
    checkSession();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !state.busy) checkSession();
});
