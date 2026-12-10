/**
 * auth.js — Authentication, Session Management, Route Protection,
 * XSS Sanitization, and Demo Account Seeding.
 */
(function (globalScope) {
  'use strict';

  const STORAGE_KEYS = {
    USERS: 'subsaver_users',
    SESSION: 'subsaver_session',
    SUBSCRIPTIONS: 'subsaver_subscriptions',
  };

  const DEMO_CREDENTIALS = {
    fullName: 'Alex Morgan',
    email: 'demo@subsaver.com',
    password: '123456',
  };

  // Required Google Workspace Gmail OAuth scope (least privilege read-only)
  const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];

  // In-memory only: OAuth access tokens must NOT be stored in localStorage/sessionStorage
  let cachedAccessToken = null;
  let cachedGoogleUser = null;
  let isSigningIn = false;

  /**
   * Escapes HTML special characters to prevent Cross-Site Scripting (XSS)
   * whenever rendering user-entered strings in the DOM.
   * @param {unknown} str
   * @returns {string}
   */
  function sanitizeHTML(str) {
    if (str === null || str === undefined) {
      return '';
    }
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Formats a Date object as YYYY-MM-DD in local time.
   * @param {Date} date
   * @returns {string}
   */
  function formatLocalISODate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Returns a YYYY-MM-DD string offset by N days from baseDate.
   * @param {number} daysOffset
   * @param {Date} [baseDate]
   * @returns {string}
   */
  function getRelativeDateString(daysOffset, baseDate = new Date()) {
    const target = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate() + daysOffset
    );
    return formatLocalISODate(target);
  }

  /**
   * Builds the 5 realistic demo subscriptions relative to today so that
   * at least one is Active, one is Nearing Renewal (due in 2 days),
   * and one is Cancelled.
   * @param {Date} [baseDate]
   * @returns {Array<Object>}
   */
  function createDemoSubscriptions(baseDate = new Date()) {
    return [
      {
        id: 'sub_demo_netflix',
        serviceName: 'Netflix Premium',
        category: 'Entertainment',
        cost: 22.99,
        billingCycle: 'Monthly',
        renewalDate: getRelativeDateString(2, baseDate),
        paymentMethod: 'Visa •••• 4821',
        status: 'Nearing Renewal',
        manuallyCancelled: false,
      },
      {
        id: 'sub_demo_adobe',
        serviceName: 'Adobe Creative Cloud',
        category: 'Software',
        cost: 59.99,
        billingCycle: 'Monthly',
        renewalDate: getRelativeDateString(14, baseDate),
        paymentMethod: 'Mastercard •••• 9012',
        status: 'Active',
        manuallyCancelled: false,
      },
      {
        id: 'sub_demo_icloud',
        serviceName: 'iCloud+ 2TB Storage',
        category: 'Cloud',
        cost: 9.99,
        billingCycle: 'Monthly',
        renewalDate: getRelativeDateString(19, baseDate),
        paymentMethod: 'Apple Pay',
        status: 'Active',
        manuallyCancelled: false,
      },
      {
        id: 'sub_demo_masterclass',
        serviceName: 'MasterClass Annual',
        category: 'Education',
        cost: 120.0,
        billingCycle: 'Yearly',
        renewalDate: getRelativeDateString(45, baseDate),
        paymentMethod: 'Visa •••• 4821',
        status: 'Active',
        manuallyCancelled: false,
      },
      {
        id: 'sub_demo_starz',
        serviceName: 'Starz Streaming Add-on',
        category: 'Entertainment',
        cost: 8.99,
        billingCycle: 'Monthly',
        renewalDate: getRelativeDateString(9, baseDate),
        paymentMethod: 'PayPal',
        status: 'Cancelled',
        manuallyCancelled: true,
      },
    ];
  }

  function safeParseJSON(raw, fallback) {
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function getStoredUsers() {
    const parsed = safeParseJSON(globalScope.localStorage.getItem(STORAGE_KEYS.USERS), []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function saveStoredUsers(users) {
    globalScope.localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }

  function getSubscriptionsMap() {
    const parsed = safeParseJSON(
      globalScope.localStorage.getItem(STORAGE_KEYS.SUBSCRIPTIONS),
      {}
    );
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  }

  function saveSubscriptionsMap(map) {
    globalScope.localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(map));
  }

  /**
   * Seeds the default demo user (demo@subsaver.com / 123456) and 5 realistic
   * sample subscriptions if not already present in localStorage.
   */
  function ensureDemoSeed() {
    const users = getStoredUsers();
    const normalizedDemoEmail = DEMO_CREDENTIALS.email.toLowerCase();
    const demoExists = users.some(
      (u) => String(u.email || '').toLowerCase() === normalizedDemoEmail
    );

    if (!demoExists) {
      users.push({
        id: 'user_demo_001',
        fullName: DEMO_CREDENTIALS.fullName,
        email: normalizedDemoEmail,
        password: DEMO_CREDENTIALS.password,
        createdAt: new Date().toISOString(),
      });
      saveStoredUsers(users);
    }

    const subsMap = getSubscriptionsMap();
    if (!Array.isArray(subsMap[normalizedDemoEmail])) {
      subsMap[normalizedDemoEmail] = createDemoSubscriptions();
      saveSubscriptionsMap(subsMap);
    }
  }

  /**
   * Validates basic email format.
   * @param {string} email
   * @returns {boolean}
   */
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }

  /**
   * Generates a lightweight client-side session token.
   * @returns {string}
   */
  function generateSessionToken() {
    if (globalScope.crypto && typeof globalScope.crypto.randomUUID === 'function') {
      return `tok_${globalScope.crypto.randomUUID()}`;
    }
    return `tok_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }

  /**
   * Registers a new user, validates inputs, prevents duplicate emails,
   * saves to localStorage, and initializes an empty subscription array.
   * @param {{ fullName: string, email: string, password: string }} input
   */
  function registerUser(input) {
    ensureDemoSeed();
    const fullName = String(input?.fullName || '').trim();
    const email = String(input?.email || '').trim().toLowerCase();
    const password = String(input?.password || '');

    if (!fullName) {
      return { ok: false, field: 'fullName', error: 'Full name is required.' };
    }
    if (!email) {
      return { ok: false, field: 'email', error: 'Email address is required.' };
    }
    if (!isValidEmail(email)) {
      return { ok: false, field: 'email', error: 'Please enter a valid email address.' };
    }
    if (!password || password.length < 6) {
      return {
        ok: false,
        field: 'password',
        error: 'Password must be at least 6 characters long.',
      };
    }

    const users = getStoredUsers();
    const duplicate = users.some((u) => String(u.email || '').toLowerCase() === email);
    if (duplicate) {
      return {
        ok: false,
        field: 'email',
        error: 'An account with this email already exists.',
      };
    }

    const newUser = {
      id: `user_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      fullName,
      email,
      password,
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    saveStoredUsers(users);

    // Initialize an empty subscription array for the new user
    const subsMap = getSubscriptionsMap();
    subsMap[email] = [];
    saveSubscriptionsMap(subsMap);

    const session = createSession(newUser);
    return { ok: true, user: newUser, session };
  }

  /**
   * Persists active session in sessionStorage.
   * @param {{ id: string, fullName: string, email: string }} user
   */
  function createSession(user) {
    const session = {
      token: generateSessionToken(),
      userId: user.id,
      firebaseUid: user.firebaseUid || null,
      authProvider: user.authProvider || 'local',
      fullName: user.fullName,
      email: user.email.toLowerCase(),
      loggedInAt: new Date().toISOString(),
    };
    globalScope.sessionStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    return session;
  }

  /**
   * Authenticates a user against localStorage users.
   * @param {{ email: string, password: string }} input
   */
  function loginUser(input) {
    ensureDemoSeed();
    const email = String(input?.email || '').trim().toLowerCase();
    const password = String(input?.password || '');

    if (!email || !password) {
      return {
        ok: false,
        field: !email ? 'email' : 'password',
        error: 'Please enter both your email and password.',
      };
    }
    if (!isValidEmail(email)) {
      return {
        ok: false,
        field: 'email',
        error: 'Please enter a valid email address.',
      };
    }

    const users = getStoredUsers();
    const matched = users.find(
      (u) => String(u.email || '').toLowerCase() === email && u.password === password
    );

    if (!matched) {
      return {
        ok: false,
        field: 'form',
        error: 'Invalid email or password',
      };
    }

    // Ensure user has a subscription list initialized
    const subsMap = getSubscriptionsMap();
    if (!Array.isArray(subsMap[matched.email.toLowerCase()])) {
      subsMap[matched.email.toLowerCase()] = [];
      saveSubscriptionsMap(subsMap);
    }

    const session = createSession(matched);
    return { ok: true, session };
  }

  /**
   * Retrieves the current active session from sessionStorage (or localStorage fallback).
   * @returns {Object|null}
   */
  function getActiveSession() {
    const raw =
      globalScope.sessionStorage.getItem(STORAGE_KEYS.SESSION) ||
      globalScope.localStorage.getItem(STORAGE_KEYS.SESSION);
    const session = safeParseJSON(raw, null);
    if (!session || !session.token || !session.email) {
      return null;
    }
    return session;
  }

  /**
   * Route Guard: immediately redirects unauthorized visitors from index.html to login.html
   * when no active session exists.
   * @returns {Object|null}
   */
  function checkAuthGuard() {
    ensureDemoSeed();
    const session = getActiveSession();
    if (!session) {
      if (globalScope.location && typeof globalScope.location.replace === 'function') {
        globalScope.location.replace('login.html');
      }
      return null;
    }
    return session;
  }

  /**
   * Clears the active session and redirects to login.html.
   */
  function logoutUser() {
    cachedAccessToken = null;
    cachedGoogleUser = null;
    if (globalScope.SubSaverFirebase && typeof globalScope.SubSaverFirebase.signOutUser === 'function') {
      globalScope.SubSaverFirebase.signOutUser().catch(() => {});
    }
    globalScope.sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    globalScope.localStorage.removeItem(STORAGE_KEYS.SESSION);
    if (globalScope.location && typeof globalScope.location.replace === 'function') {
      globalScope.location.replace('login.html');
    }
  }

  /**
   * Waits for the modular Firebase client (firebase-client.js) to attach and settle.
   */
  async function ensureFirebaseAuth() {
    let client = globalScope.SubSaverFirebase;
    if (!client) {
      const deadline = Date.now() + 5000;
      while (!globalScope.SubSaverFirebase && Date.now() < deadline) {
        await new Promise((resolve) => globalScope.setTimeout(resolve, 40));
      }
      client = globalScope.SubSaverFirebase;
    }

    if (!client || typeof client.ensureReady !== 'function') {
      throw new Error('Firebase SDK is still loading. Please try again in a moment.');
    }

    await client.ensureReady();
    const current = client.getCurrentUser();
    if (current) {
      cachedGoogleUser = current;
    }
    return client;
  }

  /**
   * Signs in with Google via Firebase Auth popup and caches the Gmail OAuth
   * access token strictly in memory.
   */
  async function googleSignInForGmail() {
    const client = await ensureFirebaseAuth();
    try {
      isSigningIn = true;
      const { user, accessToken } = await client.signInWithGoogle(SCOPES);
      if (!accessToken) {
        throw new Error('Google sign-in completed, but no Gmail access token was returned.');
      }
      cachedAccessToken = accessToken;
      cachedGoogleUser = user || null;
      return { user, accessToken };
    } finally {
      isSigningIn = false;
    }
  }

  function getGmailAccessToken() {
    return cachedAccessToken;
  }

  function getGoogleUser() {
    return cachedGoogleUser;
  }

  function clearGmailAccessToken() {
    cachedAccessToken = null;
  }

  async function disconnectGmail() {
    cachedAccessToken = null;
    cachedGoogleUser = null;
    if (globalScope.SubSaverFirebase && typeof globalScope.SubSaverFirebase.signOutUser === 'function') {
      await globalScope.SubSaverFirebase.signOutUser();
    }
  }

  /**
   * Creates or signs into a session for a Google-authenticated user.
   * @param {{ uid?: string, displayName?: string, email?: string }} googleUser
   */
  function loginWithGoogleAccount(googleUser) {
    ensureDemoSeed();
    const email = String(googleUser?.email || '').trim().toLowerCase();
    if (!email) {
      return { ok: false, error: 'Google account did not provide an email address.' };
    }
    const fullName =
      String(googleUser?.displayName || '').trim() || email.split('@')[0] || 'Google User';
    const firebaseUid = googleUser?.uid ? String(googleUser.uid).trim() : null;

    const users = getStoredUsers();
    let userRecord = users.find((u) => String(u.email || '').toLowerCase() === email);
    if (!userRecord) {
      userRecord = {
        id: `user_google_${Date.now().toString(36)}`,
        firebaseUid,
        fullName,
        email,
        password: '',
        authProvider: 'google',
        createdAt: new Date().toISOString(),
      };
      users.push(userRecord);
      saveStoredUsers(users);
    } else {
      userRecord.fullName = fullName;
      userRecord.firebaseUid = firebaseUid || userRecord.firebaseUid || null;
      userRecord.authProvider = 'google';
      saveStoredUsers(users);
    }

    const subsMap = getSubscriptionsMap();
    if (!Array.isArray(subsMap[email])) {
      subsMap[email] = [];
      saveSubscriptionsMap(subsMap);
    }

    const session = createSession(userRecord);
    return { ok: true, session };
  }

  /**
   * Returns subscriptions array for the given user email from local mirror.
   * @param {string} email
   * @returns {Array<Object>}
   */
  function getUserSubscriptions(email) {
    ensureDemoSeed();
    const key = String(email || '').trim().toLowerCase();
    const map = getSubscriptionsMap();
    return Array.isArray(map[key]) ? map[key] : [];
  }

  /**
   * Saves subscriptions array for the given user email to local mirror.
   * @param {string} email
   * @param {Array<Object>} subscriptions
   */
  function saveUserSubscriptions(email, subscriptions) {
    const key = String(email || '').trim().toLowerCase();
    const map = getSubscriptionsMap();
    map[key] = Array.isArray(subscriptions) ? subscriptions : [];
    saveSubscriptionsMap(map);
  }

  function isCloudSession(session) {
    return Boolean(session && session.authProvider === 'google' && session.firebaseUid);
  }

  async function loadCloudSubscriptions(session) {
    if (!isCloudSession(session)) return null;
    const client = await ensureFirebaseAuth();
    const currentUser = client.getCurrentUser();
    if (!currentUser || currentUser.uid !== session.firebaseUid) {
      return null;
    }

    await client.syncUserProfile(currentUser);
    const cloudSubs = await client.fetchUserSubscriptions(currentUser.uid);

    if (cloudSubs.length > 0) {
      saveUserSubscriptions(session.email, cloudSubs);
      return cloudSubs;
    }

    const localSubs = getUserSubscriptions(session.email);
    if (localSubs.length > 0) {
      for (const sub of localSubs) {
        await client.upsertSubscription(currentUser.uid, sub);
      }
      return localSubs;
    }

    return [];
  }

  async function saveCloudSubscription(session, sub) {
    if (!isCloudSession(session)) return null;
    const client = await ensureFirebaseAuth();
    const currentUser = client.getCurrentUser();
    if (!currentUser || currentUser.uid !== session.firebaseUid) return null;
    return client.upsertSubscription(currentUser.uid, sub);
  }

  async function cancelCloudSubscription(session, subId) {
    if (!isCloudSession(session)) return null;
    const client = await ensureFirebaseAuth();
    const currentUser = client.getCurrentUser();
    if (!currentUser || currentUser.uid !== session.firebaseUid) return null;
    return client.cancelSubscription(currentUser.uid, subId);
  }

  async function reactivateCloudSubscription(session, subId, evaluatedStatus) {
    if (!isCloudSession(session)) return null;
    const client = await ensureFirebaseAuth();
    const currentUser = client.getCurrentUser();
    if (!currentUser || currentUser.uid !== session.firebaseUid) return null;
    return client.reactivateSubscription(currentUser.uid, subId, evaluatedStatus);
  }

  async function deleteCloudSubscription(session, subId) {
    if (!isCloudSession(session)) return null;
    const client = await ensureFirebaseAuth();
    const currentUser = client.getCurrentUser();
    if (!currentUser || currentUser.uid !== session.firebaseUid) return null;
    return client.deleteSubscription(currentUser.uid, subId);
  }

  /**
   * Initializes login.html tab switching, validation, demo quick-fill,
   * and form submissions.
   */
  function initLoginPage() {
    const loginForm = globalScope.document?.getElementById('loginForm');
    if (!loginForm) {
      return;
    }

    ensureDemoSeed();

    // Redirect already-authenticated visitors straight to the dashboard
    if (getActiveSession()) {
      globalScope.location.replace('index.html');
      return;
    }

    const doc = globalScope.document;
    const tabSignIn = doc.getElementById('tabSignIn');
    const tabRegister = doc.getElementById('tabRegister');
    const registerForm = doc.getElementById('registerForm');
    const demoHelperSection = doc.getElementById('demoHelperSection');
    const fillDemoBtn = doc.getElementById('fillDemoBtn');
    const authAlert = doc.getElementById('authAlert');

    const loginEmail = doc.getElementById('loginEmail');
    const loginPassword = doc.getElementById('loginPassword');
    const loginEmailError = doc.getElementById('loginEmailError');
    const loginPasswordError = doc.getElementById('loginPasswordError');

    const regName = doc.getElementById('regName');
    const regEmail = doc.getElementById('regEmail');
    const regPassword = doc.getElementById('regPassword');
    const regNameError = doc.getElementById('regNameError');
    const regEmailError = doc.getElementById('regEmailError');
    const regPasswordError = doc.getElementById('regPasswordError');

    function clearErrors() {
      authAlert.classList.add('hidden');
      authAlert.textContent = '';
      authAlert.className = 'alert-inline hidden';
      for (const el of [
        loginEmailError,
        loginPasswordError,
        regNameError,
        regEmailError,
        regPasswordError,
      ]) {
        if (el) el.textContent = '';
      }
      for (const input of [loginEmail, loginPassword, regName, regEmail, regPassword]) {
        if (input) input.classList.remove('is-invalid');
      }
    }

    function showAlert(message, type = 'error') {
      authAlert.textContent = message;
      authAlert.className = `alert-inline ${
        type === 'success' ? 'alert-inline-success' : 'alert-inline-error'
      }`;
      authAlert.classList.remove('hidden');
    }

    function switchTab(mode) {
      clearErrors();
      const isSignIn = mode === 'signin';
      tabSignIn.setAttribute('aria-selected', String(isSignIn));
      tabRegister.setAttribute('aria-selected', String(!isSignIn));
      loginForm.classList.toggle('hidden', !isSignIn);
      registerForm.classList.toggle('hidden', isSignIn);
      if (demoHelperSection) {
        demoHelperSection.classList.toggle('hidden', !isSignIn);
      }
    }

    tabSignIn.addEventListener('click', () => switchTab('signin'));
    tabRegister.addEventListener('click', () => switchTab('register'));

    if (fillDemoBtn) {
      fillDemoBtn.addEventListener('click', () => {
        switchTab('signin');
        loginEmail.value = DEMO_CREDENTIALS.email;
        loginPassword.value = DEMO_CREDENTIALS.password;
        clearErrors();
        loginEmail.focus();
      });
    }

    const googleSignInBtn = doc.getElementById('googleSignInBtn');
    if (googleSignInBtn) {
      googleSignInBtn.addEventListener('click', async () => {
        clearErrors();
        googleSignInBtn.disabled = true;
        try {
          const { user } = await googleSignInForGmail();
          const res = loginWithGoogleAccount(user);
          if (!res.ok) {
            showAlert(res.error);
            return;
          }
          await loadCloudSubscriptions(res.session);
          globalScope.location.replace('index.html');
        } catch (err) {
          const msg =
            err?.code === 'auth/popup-closed-by-user'
              ? 'Google sign-in was cancelled.'
              : err?.message || 'Unable to sign in with Google.';
          showAlert(msg);
        } finally {
          googleSignInBtn.disabled = false;
        }
      });
    }

    loginForm.addEventListener('submit', (event) => {
      event.preventDefault();
      clearErrors();

      const emailVal = loginEmail.value.trim();
      const passVal = loginPassword.value;
      let hasFieldError = false;

      if (!emailVal) {
        loginEmail.classList.add('is-invalid');
        loginEmailError.textContent = 'Email address is required.';
        hasFieldError = true;
      } else if (!isValidEmail(emailVal)) {
        loginEmail.classList.add('is-invalid');
        loginEmailError.textContent = 'Please enter a valid email address.';
        hasFieldError = true;
      }

      if (!passVal) {
        loginPassword.classList.add('is-invalid');
        loginPasswordError.textContent = 'Password is required.';
        hasFieldError = true;
      }

      if (hasFieldError) {
        showAlert('Please complete all required sign-in fields.');
        return;
      }

      const result = loginUser({ email: emailVal, password: passVal });
      if (!result.ok) {
        showAlert(result.error);
        return;
      }

      globalScope.location.replace('index.html');
    });

    registerForm.addEventListener('submit', (event) => {
      event.preventDefault();
      clearErrors();

      const nameVal = regName.value.trim();
      const emailVal = regEmail.value.trim();
      const passVal = regPassword.value;
      let hasFieldError = false;

      if (!nameVal) {
        regName.classList.add('is-invalid');
        regNameError.textContent = 'Full name is required.';
        hasFieldError = true;
      }
      if (!emailVal) {
        regEmail.classList.add('is-invalid');
        regEmailError.textContent = 'Email address is required.';
        hasFieldError = true;
      } else if (!isValidEmail(emailVal)) {
        regEmail.classList.add('is-invalid');
        regEmailError.textContent = 'Please enter a valid email address.';
        hasFieldError = true;
      }
      if (!passVal || passVal.length < 6) {
        regPassword.classList.add('is-invalid');
        regPasswordError.textContent = 'Password must be at least 6 characters.';
        hasFieldError = true;
      }

      if (hasFieldError) {
        showAlert('Please fix the highlighted registration fields.');
        return;
      }

      const result = registerUser({
        fullName: nameVal,
        email: emailVal,
        password: passVal,
      });

      if (!result.ok) {
        if (result.field === 'email') {
          regEmail.classList.add('is-invalid');
          regEmailError.textContent = result.error;
        }
        showAlert(result.error);
        return;
      }

      globalScope.location.replace('index.html');
    });
  }

  const SubSaverAuth = {
    STORAGE_KEYS,
    DEMO_CREDENTIALS,
    SCOPES,
    sanitizeHTML,
    formatLocalISODate,
    getRelativeDateString,
    createDemoSubscriptions,
    ensureDemoSeed,
    isValidEmail,
    registerUser,
    loginUser,
    loginWithGoogleAccount,
    getActiveSession,
    checkAuthGuard,
    logoutUser,
    getUserSubscriptions,
    saveUserSubscriptions,
    isCloudSession,
    loadCloudSubscriptions,
    saveCloudSubscription,
    cancelCloudSubscription,
    reactivateCloudSubscription,
    deleteCloudSubscription,
    ensureFirebaseAuth,
    googleSignInForGmail,
    getGmailAccessToken,
    getGoogleUser,
    clearGmailAccessToken,
    disconnectGmail,
    initLoginPage,
  };

  globalScope.SubSaverAuth = SubSaverAuth;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SubSaverAuth;
  }

  if (globalScope.document) {
    globalScope.document.addEventListener('DOMContentLoaded', initLoginPage);
  }
})(typeof window !== 'undefined' ? window : globalThis);
