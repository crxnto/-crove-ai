import { LocalNotifications } from '@capacitor/local-notifications';
const SUPABASE_URL = 'https://atofuefouirlswbbltvm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Md9HhCZa7YpOuPIBZtucYw_Muw2j4g9';
const SESSION_KEY = 'cemel.auth.session.v1';
const nativeApp = Boolean(window.Capacitor?.isNativePlatform?.());
let session = null;
let imageMode = false;

const gate = document.getElementById('auth-gate');
const authForm = document.getElementById('auth-form');
const emailInput = document.getElementById('auth-email');
const passwordInput = document.getElementById('auth-password');
const authStatus = document.getElementById('auth-status');
const authTitle = document.getElementById('auth-title');
const authSubmit = document.getElementById('auth-submit');
const authSwitch = document.getElementById('auth-switch');
const accountPanel = document.getElementById('account-panel');
const accountEmail = document.getElementById('account-email');
const birthdayInput = document.getElementById('birthday-input');
const saveBirthday = document.getElementById('save-birthday');
let authMode = 'signin';

function persist(next) {
  session = next;
  if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
  else localStorage.removeItem(SESSION_KEY);
}
function showAuth(message = '') {
  gate.classList.remove('hidden');
  authStatus.textContent = message;
}
function hideAuth() {
  gate.classList.add('hidden');
  authStatus.textContent = '';
}
function headers(extra = {}) {
  return { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + session.access_token, ...extra };
}
async function authRequest(path, options = {}) {
  const response = await fetch(SUPABASE_URL + '/auth/v1/' + path, {
    ...options,
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || data.error || 'Authentication failed.');
  return data;
}
async function verify() {
  if (!session?.access_token) return false;
  try {
    const response = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: headers() });
    if (response.ok) {
      session.user = await response.json();
      persist(session);
      return true;
    }
    if (session.refresh_token) {
      persist(await authRequest('token?grant_type=refresh_token', {
        method: 'POST', body: JSON.stringify({ refresh_token: session.refresh_token })
      }));
      return Boolean(session?.access_token);
    }
  } catch (error) { console.warn('CEMEL session:', error.message); }
  persist(null);
  return false;
}
async function loadProfile() {
  if (!session?.user?.id) return;
  const response = await fetch(SUPABASE_URL + '/rest/v1/profiles?select=birthday&id=eq.' + encodeURIComponent(session.user.id), { headers: headers() });
  if (response.ok) {
    const rows = await response.json();
    birthdayInput.value = rows[0]?.birthday || '';
  }
}
function setMode(mode) {
  authMode = mode;
  const signup = mode === 'signup';
  authTitle.textContent = signup ? 'Create your account' : 'Welcome back';
  authSubmit.textContent = signup ? 'Create account' : 'Sign in';
  authSwitch.textContent = signup ? 'Already have an account? Sign in' : 'New to CEMEL AI? Create account';
  passwordInput.autocomplete = signup ? 'new-password' : 'current-password';
}
async function signedIn(next) {
  persist(next);
  if (!await verify()) throw new Error('Could not verify your session. Please sign in again.');
  hideAuth();
  accountEmail.textContent = session.user?.email || '';
  await loadProfile();
  document.getElementById('send').disabled = false;
}
authForm.addEventListener('submit', async event => {
  event.preventDefault();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  if (!email || password.length < 6) {
    authStatus.textContent = 'Enter a valid email and a password with at least 6 characters.';
    return;
  }
  authSubmit.disabled = true;
  authStatus.textContent = authMode === 'signup' ? 'Creating your account...' : 'Signing in...';
  try {
    if (authMode === 'signup') {
      const result = await authRequest('signup', { method: 'POST', body: JSON.stringify({ email, password }) });
      if (!result.access_token) {
        authStatus.textContent = 'Account created. Check your email to confirm it, then sign in here.';
      } else await signedIn(result);
    } else {
      const result = await authRequest('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
      await signedIn(result);
    }
  } catch (error) { authStatus.textContent = error.message || 'Unable to authenticate. Please try again.'; }
  finally { authSubmit.disabled = false; }
});
authSwitch.addEventListener('click', () => { setMode(authMode === 'signin' ? 'signup' : 'signin'); authStatus.textContent = ''; });

document.getElementById('account-button').addEventListener('click', () => {
  accountPanel.classList.toggle('hidden');
  if (!accountPanel.classList.contains('hidden')) loadProfile().catch(() => {});
});
document.addEventListener('click', event => {
  if (!accountPanel.contains(event.target) && !document.getElementById('account-button').contains(event.target)) accountPanel.classList.add('hidden');
});
async function scheduleBirthdayGreeting(dateValue) {
  if (!nativeApp) return 'Birthday saved. Notifications are available in the Android app.';
  const permission = await LocalNotifications.checkPermissions();
  const granted = permission.display === 'granted' ? permission : await LocalNotifications.requestPermissions();
  if (granted.display !== 'granted') throw new Error('Allow CEMEL AI notifications in Android settings first.');
  const parts = dateValue.split('-').map(Number);
  const month = parts[1];
  const day = parts[2];
  if (!month || !day) throw new Error('Invalid birthday date.');
  let exactAlarm = { exact_alarm: 'granted' };
  if (window.Capacitor.getPlatform() === 'android') {
    exactAlarm = await LocalNotifications.checkExactNotificationSetting();
    if (exactAlarm.exact_alarm !== 'granted') {
      exactAlarm = await LocalNotifications.changeExactNotificationSetting();
    }
  }
  await LocalNotifications.cancel({ notifications: [{ id: 13013 }] });
  await LocalNotifications.schedule({
    notifications: [{
      id: 13013,
      title: 'Happy Birthday!',
      body: 'CEMEL AI wishes you a wonderful birthday. Have an amazing day!',
      schedule: { on: { month, day, hour: 9, minute: 0 }, allowWhileIdle: true },
      extra: { type: 'birthday-greeting' }
    }]
  });
  return exactAlarm.exact_alarm === 'granted'
    ? 'Birthday saved. Your yearly 9:00 AM reminder is scheduled.'
    : 'Birthday saved. Reminder is scheduled, but Android may delay it until exact-alarm access is allowed.';
}
saveBirthday.addEventListener('click', async () => {
  if (!session || !birthdayInput.value) { saveBirthday.textContent = 'Choose your birthday'; return; }
  saveBirthday.disabled = true;
  try {
    const response = await fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + encodeURIComponent(session.user.id), {
      method: 'PATCH',
      headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
      body: JSON.stringify({ birthday: birthdayInput.value, birthday_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Manila', birthday_greeting_enabled: true })
    });
    if (!response.ok) throw new Error('Could not save birthday. Try again.');
    saveBirthday.textContent = await scheduleBirthdayGreeting(birthdayInput.value);
  } catch (error) { saveBirthday.textContent = error.message; }
  finally {
    saveBirthday.disabled = false;
    setTimeout(() => { saveBirthday.textContent = 'Save birthday'; }, 5000);
  }
});
document.getElementById('sign-out').addEventListener('click', async () => {
  try { if (session?.access_token) await fetch(SUPABASE_URL + '/auth/v1/logout', { method: 'POST', headers: headers() }); } catch {}
  persist(null);
  location.reload();
});

const imageModeButton = document.getElementById('image-mode');
imageModeButton.addEventListener('click', () => {
  imageMode = !imageMode;
  imageModeButton.classList.toggle('active', imageMode);
  imageModeButton.textContent = imageMode ? 'Image mode ON' : 'Create image';
  document.getElementById('input').placeholder = imageMode ? 'Describe the image you want...' : 'Message CEMEL AI...';
});

window.CEMEL = {
  get session() { return session; },
  get imageMode() { return imageMode; },
  showAuth,
  authHeaders: headers,
  async generateImage(prompt) {
    const response = await fetch('https://cemel-ai.cresantolasam13.workers.dev/api/images/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ prompt })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      let message = data.error || 'Image generation failed.';
      if (data.reset_at) message += '\nAvailable again: ' + new Date(data.reset_at).toLocaleString();
      throw new Error(message);
    }
    const usage = data.usage;
    document.getElementById('usage-status').textContent = 'Images: ' + usage.used + '/' + usage.quota + ' used';
    return data.image;
  }
};

(async () => {
  try { const saved = localStorage.getItem(SESSION_KEY); session = saved ? JSON.parse(saved) : null; } catch { session = null; }
  if (await verify()) {
    hideAuth();
    accountEmail.textContent = session.user?.email || '';
    await loadProfile().catch(() => {});
  } else if (nativeApp) showAuth();
  else gate.classList.add('hidden');
  setMode('signin');
})();
