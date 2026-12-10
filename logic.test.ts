import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

// Provide minimal browser storage globals before evaluating auth.js and app.js
(globalThis as Record<string, unknown>).localStorage = createMemoryStorage();
(globalThis as Record<string, unknown>).sessionStorage = createMemoryStorage();

vm.runInThisContext(fs.readFileSync(path.resolve('auth.js'), 'utf8'), { filename: 'auth.js' });
vm.runInThisContext(fs.readFileSync(path.resolve('builtin-catalog.js'), 'utf8'), { filename: 'builtin-catalog.js' });
vm.runInThisContext(fs.readFileSync(path.resolve('app.js'), 'utf8'), { filename: 'app.js' });

const Auth = (globalThis as Record<string, any>).SubSaverAuth;
const App = (globalThis as Record<string, any>).SubSaverApp;

test('sanitizeHTML escapes XSS payloads', () => {
  const dirty = `<img src=x onerror="alert('xss')"> & <script>evil()</script>`;
  const clean = Auth.sanitizeHTML(dirty);
  assert.equal(
    clean,
    '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt; &amp; &lt;script&gt;evil()&lt;/script&gt;'
  );
});

test('demo user seeding and authentication flow', () => {
  globalThis.localStorage.clear();
  globalThis.sessionStorage.clear();

  Auth.ensureDemoSeed();
  const demoSubs = Auth.getUserSubscriptions('demo@subsaver.com');
  assert.equal(demoSubs.length, 5);

  // Wrong password must fail
  const badLogin = Auth.loginUser({ email: 'demo@subsaver.com', password: 'wrong' });
  assert.equal(badLogin.ok, false);
  assert.equal(badLogin.error, 'Invalid email or password');

  // Valid demo login succeeds and stores session
  const goodLogin = Auth.loginUser({ email: 'demo@subsaver.com', password: '123456' });
  assert.equal(goodLogin.ok, true);
  assert.equal(Auth.getActiveSession()?.email, 'demo@subsaver.com');

  // Logout clears session
  Auth.logoutUser();
  assert.equal(Auth.getActiveSession(), null);
});

test('registration validates input, blocks duplicates, and creates empty subscription array', () => {
  globalThis.localStorage.clear();
  globalThis.sessionStorage.clear();

  const shortPass = Auth.registerUser({
    fullName: 'Taylor',
    email: 'taylor@example.com',
    password: '123',
  });
  assert.equal(shortPass.ok, false);

  const created = Auth.registerUser({
    fullName: 'Taylor Swift',
    email: 'taylor@example.com',
    password: 'password123',
  });
  assert.equal(created.ok, true);
  assert.deepEqual(Auth.getUserSubscriptions('taylor@example.com'), []);

  const dup = Auth.registerUser({
    fullName: 'Taylor Two',
    email: 'TAYLOR@example.com',
    password: 'password123',
  });
  assert.equal(dup.ok, false);
});

test('subscription state machine and KPI calculations normalize yearly plans and exclude cancelled', () => {
  const refDate = new Date(2026, 11, 3); // Dec 3, 2026
  const subs = [
    {
      id: '1',
      serviceName: 'Netflix',
      category: 'Entertainment',
      cost: 20,
      billingCycle: 'Monthly',
      renewalDate: '2026-12-05', // 2 days remaining -> Nearing Renewal
      manuallyCancelled: false,
    },
    {
      id: '2',
      serviceName: 'MasterClass',
      category: 'Education',
      cost: 120,
      billingCycle: 'Yearly',
      renewalDate: '2027-01-10', // >3 days -> Active ($10/mo normalized)
      manuallyCancelled: false,
    },
    {
      id: '3',
      serviceName: 'Old App',
      category: 'Software',
      cost: 50,
      billingCycle: 'Monthly',
      renewalDate: '2026-12-04', // Would be nearing, but manually cancelled -> Cancelled
      manuallyCancelled: true,
    },
  ];

  assert.equal(App.evaluateSubscriptionStatus(subs[0], refDate), 'Nearing Renewal');
  assert.equal(App.evaluateSubscriptionStatus(subs[1], refDate), 'Active');
  assert.equal(App.evaluateSubscriptionStatus(subs[2], refDate), 'Cancelled');

  const kpis = App.calculateKPIs(subs, refDate);
  assert.equal(kpis.monthlySpend, 30);
  assert.equal(kpis.annualSpend, 360);
  assert.equal(kpis.activeCount, 2);
  assert.equal(kpis.nearingCount, 1);
  assert.equal(kpis.expiringItems.length, 1);
  assert.equal(kpis.expiringItems[0].id, '1');

  const breakdown = App.getCategoryBreakdown(subs, refDate);
  assert.deepEqual(breakdown.labels, ['Entertainment', 'Education']);
  assert.deepEqual(breakdown.values, [20, 10]);
});

test('Gmail MIME parser decodes real receipts and filters promotional spam', () => {
  assert.deepEqual(Auth.SCOPES, ['https://www.googleapis.com/auth/gmail.readonly']);

  const toB64Url = (str: string) =>
    Buffer.from(str, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const refDate = new Date(2026, 11, 7);

  const rawSpotifyMsg = {
    id: 'msg_spotify_1',
    labelIds: ['INBOX'],
    payload: {
      headers: [
        { name: 'From', value: 'Spotify <no-reply@spotify.com>' },
        { name: 'Subject', value: 'Your Spotify Premium receipt' },
        { name: 'Date', value: 'Mon, 07 Dec 2026 09:00:00 +0000' },
      ],
      mimeType: 'multipart/alternative',
      parts: [
        {
          mimeType: 'text/plain',
          body: {
            data: toB64Url('Thank you for your payment. Total charged: $10.99/mo via Visa ending in 4821.'),
          },
        },
      ],
    },
  };

  const rawAnnualAwsMsg = {
    id: 'msg_aws_2',
    labelIds: ['INBOX'],
    payload: {
      headers: [
        { name: 'From', value: 'Amazon Web Services <billing@aws.amazon.com>' },
        { name: 'Subject', value: 'AWS Billing Invoice Available' },
        { name: 'Date', value: 'Sun, 06 Dec 2026 12:00:00 +0000' },
      ],
      mimeType: 'text/html',
      body: {
        data: toB64Url('<html><body><p>Annual cloud hosting plan invoice. Amount paid: $240.00 USD via Mastercard 9012.</p></body></html>'),
      },
    },
  };

  const rawPromoMsg = {
    id: 'msg_promo_3',
    labelIds: ['CATEGORY_PROMOTIONS'],
    payload: {
      headers: [
        { name: 'From', value: 'Deals <promo@deals.example>' },
        { name: 'Subject', value: '50% OFF Flash Sale! Limited Time Offer ($19.99)' },
        { name: 'Date', value: 'Mon, 07 Dec 2026 08:00:00 +0000' },
      ],
      mimeType: 'text/plain',
      body: {
        data: toB64Url('Grab this limited time offer now!'),
      },
    },
  };

  const parsedEmails = [
    App.parseGmailMessageToEmailItem(rawSpotifyMsg, refDate),
    App.parseGmailMessageToEmailItem(rawAnnualAwsMsg, refDate),
    App.parseGmailMessageToEmailItem(rawPromoMsg, refDate),
  ];

  const { verifiedReceipts, filteredSpam } = App.classifyScannedEmails(parsedEmails);
  assert.equal(verifiedReceipts.length, 2);
  assert.equal(filteredSpam.length, 1);

  assert.equal(verifiedReceipts[0].parsedSubscription.serviceName, 'Spotify Premium');
  assert.equal(verifiedReceipts[0].parsedSubscription.cost, 10.99);
  assert.equal(verifiedReceipts[0].parsedSubscription.billingCycle, 'Monthly');
  assert.equal(verifiedReceipts[0].parsedSubscription.paymentMethod, 'Visa •••• 4821');

  assert.equal(verifiedReceipts[1].parsedSubscription.serviceName, 'AWS Cloud Hosting');
  assert.equal(verifiedReceipts[1].parsedSubscription.category, 'Cloud');
  assert.equal(verifiedReceipts[1].parsedSubscription.cost, 240);
  assert.equal(verifiedReceipts[1].parsedSubscription.billingCycle, 'Yearly');
  assert.equal(verifiedReceipts[1].parsedSubscription.paymentMethod, 'Mastercard •••• 9012');

  assert.equal(filteredSpam[0].id, 'msg_promo_3');
});

test('affiliate deal matcher returns 2-3 tailored recommendations', () => {
  const refDate = new Date(2026, 11, 3);
  const subs = Auth.createDemoSubscriptions(refDate);
  const deals = App.generateAffiliateRecommendations(subs, refDate);
  assert.ok(deals.length >= 2 && deals.length <= 3);
});

test('alternatives catalog covers all 6 categories and filters by category, search, and active paid plans', () => {
  assert.equal(App.ALTERNATIVE_CATEGORIES.length, 6);

  const refDate = new Date(2026, 11, 3);
  const demoSubs = Auth.createDemoSubscriptions(refDate);

  // Full catalog populates every category
  const allResult = App.filterAlternativesCatalog({
    category: 'All',
    subscriptions: demoSubs,
    referenceDate: refDate,
  });
  assert.equal(allResult.groups.length, 6);
  assert.equal(allResult.totalCount, App.FREE_ALTERNATIVES_CATALOG.length);
  assert.ok(allResult.matchedCount > 0);

  // Category selection isolates a single section
  const aiResult = App.filterAlternativesCatalog({
    category: 'AI Models',
    subscriptions: demoSubs,
    referenceDate: refDate,
  });
  assert.equal(aiResult.groups.length, 1);
  assert.equal(aiResult.groups[0].category, 'AI Models');
  assert.ok(aiResult.groups[0].items.some((item: { name: string }) => item.name === 'Ollama'));

  // Search matches across name, description, and replaces
  const adobeSearch = App.filterAlternativesCatalog({
    category: 'All',
    search: 'Adobe',
    subscriptions: demoSubs,
    referenceDate: refDate,
  });
  assert.ok(adobeSearch.totalCount >= 4);
  assert.ok(adobeSearch.groups.some((g: { category: string }) => g.category === 'Creative & Software'));

  const ollamaSearch = App.filterAlternativesCatalog({
    category: 'All',
    search: 'Ollama',
    subscriptions: demoSubs,
    referenceDate: refDate,
  });
  assert.equal(ollamaSearch.totalCount, 1);
  assert.equal(ollamaSearch.groups[0].items[0].name, 'Ollama');

  // onlyMatched filters to alternatives replacing non-cancelled paid subscriptions and excludes cancelled-only plans
  const matchedOnly = App.filterAlternativesCatalog({
    category: 'All',
    onlyMatched: true,
    subscriptions: demoSubs,
    referenceDate: refDate,
  });
  assert.equal(matchedOnly.totalCount, matchedOnly.matchedCount);
  const matchedNames = matchedOnly.groups.flatMap((g: { items: Array<{ name: string }> }) =>
    g.items.map((i) => i.name)
  );
  assert.ok(matchedNames.includes('GIMP')); // Adobe Creative Cloud (active)
  assert.ok(matchedNames.includes('Nextcloud')); // iCloud+ 2TB Storage (active)
  assert.ok(matchedNames.includes('MIT OpenCourseWare')); // MasterClass Annual (active)
  assert.ok(matchedNames.includes('Jellyfin')); // Netflix Premium (nearing renewal)

  // Cancelled or $0 subscriptions must not trigger paid-plan matches
  const cancelledOnlyResult = App.filterAlternativesCatalog({
    category: 'All',
    onlyMatched: true,
    subscriptions: [
      {
        id: 'cancelled_1',
        serviceName: 'Adobe Creative Cloud',
        category: 'Software',
        cost: 59.99,
        billingCycle: 'Monthly',
        renewalDate: '2026-12-20',
        manuallyCancelled: true,
      },
      {
        id: 'free_1',
        serviceName: 'Netflix Premium',
        category: 'Entertainment',
        cost: 0,
        billingCycle: 'Monthly',
        renewalDate: '2026-12-20',
        manuallyCancelled: false,
      },
    ],
    referenceDate: refDate,
  });
  assert.equal(cancelledOnlyResult.matchedCount, 0);
  assert.equal(cancelledOnlyResult.totalCount, 0);
});

test('scanner rescues hidden subscription renewals from Spam and flags possible scam ads', () => {
  const toB64Url = (str: string) =>
    Buffer.from(str, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const refDate = new Date(2026, 11, 7);

  // 1. Legitimate renewal hidden inside SPAM with explicit renewal date & cost
  const spamHiddenRenewalWithPrice = App.parseGmailMessageToEmailItem(
    {
      id: 'msg_spam_renewal_1',
      labelIds: ['SPAM'],
      payload: {
        headers: [
          { name: 'From', value: 'Notion Billing <billing@makenotion.com>' },
          { name: 'Subject', value: 'Action needed: Your Notion Plus subscription will renew soon' },
          { name: 'Date', value: 'Mon, 07 Dec 2026 07:00:00 +0000' },
        ],
        mimeType: 'text/plain',
        body: {
          data: toB64Url(
            'Reminder: Your Notion Plus plan auto-renews on December 10, 2026 for $10.00/mo via Visa ending in 1122.'
          ),
        },
      },
    },
    refDate
  );

  // 2. Legitimate renewal reminder in SPAM without printed dollar price
  const spamHiddenRenewalNoPrice = App.parseGmailMessageToEmailItem(
    {
      id: 'msg_spam_renewal_2',
      labelIds: ['SPAM'],
      payload: {
        headers: [
          { name: 'From', value: 'Figma <no-reply@figma.com>' },
          { name: 'Subject', value: 'Your Figma Professional plan renews on December 14, 2026' },
          { name: 'Date', value: 'Mon, 07 Dec 2026 07:30:00 +0000' },
        ],
        mimeType: 'text/plain',
        body: {
          data: toB64Url('Your Figma membership auto-renewal is scheduled for December 14, 2026.'),
        },
      },
    },
    refDate
  );

  // 3. Fake Geek Squad / Norton callback renewal scam in SPAM
  const scamFakeRenewal = App.parseGmailMessageToEmailItem(
    {
      id: 'msg_scam_1',
      labelIds: ['SPAM'],
      payload: {
        headers: [
          { name: 'From', value: 'Geek Squad Billing <billingalerts88@gmail.com>' },
          { name: 'Subject', value: 'Geek Squad Auto-Renewal Invoice #9921 - $499.99 Charged' },
          { name: 'Date', value: 'Mon, 07 Dec 2026 08:00:00 +0000' },
        ],
        mimeType: 'text/plain',
        body: {
          data: toB64Url(
            'Your Geek Squad annual protection plan renewed for $499.99. Call +1-800-555-0199 immediately to cancel or dispute.'
          ),
        },
      },
    },
    refDate
  );

  // 4. Prize / giveaway scam ad in Spam/Promotions
  const scamPrizeAd = App.parseGmailMessageToEmailItem(
    {
      id: 'msg_scam_2',
      labelIds: ['SPAM'],
      payload: {
        headers: [
          { name: 'From', value: 'Rewards Center <promo@luckywin.xyz>' },
          { name: 'Subject', value: 'Congratulations! You have won a Free iPhone 17' },
          { name: 'Date', value: 'Mon, 07 Dec 2026 08:15:00 +0000' },
        ],
        mimeType: 'text/plain',
        body: {
          data: toB64Url('Claim your free prize now via https://bit.ly/claim-prize before it expires!'),
        },
      },
    },
    refDate
  );

  // 5. Benign promotional newsletter in Spam (no renewal, no scam signals)
  const benignPromo = App.parseGmailMessageToEmailItem(
    {
      id: 'msg_promo_benign',
      labelIds: ['SPAM'],
      payload: {
        headers: [
          { name: 'From', value: 'Weekend Reads <digest@newsletters.example>' },
          { name: 'Subject', value: 'Weekly Newsletter: Top 10 Productivity Tips' },
          { name: 'Date', value: 'Mon, 07 Dec 2026 06:00:00 +0000' },
        ],
        mimeType: 'text/plain',
        body: {
          data: toB64Url('Enjoy this week’s curated articles and product updates.'),
        },
      },
    },
    refDate
  );

  const result = App.classifyScannedEmails([
    spamHiddenRenewalWithPrice,
    spamHiddenRenewalNoPrice,
    scamFakeRenewal,
    scamPrizeAd,
    benignPromo,
  ]);

  // Rescued renewals appear in verifiedReceipts with foundInSpam=true
  assert.equal(result.verifiedReceipts.length, 2);
  assert.equal(result.verifiedReceipts[0].foundInSpam, true);
  assert.equal(result.verifiedReceipts[0].isRenewalNotice, true);
  assert.equal(result.verifiedReceipts[0].parsedSubscription.cost, 10);
  assert.equal(result.verifiedReceipts[0].parsedSubscription.renewalDate, '2026-12-10');
  assert.equal(result.verifiedReceipts[1].foundInSpam, true);
  assert.equal(result.verifiedReceipts[1].parsedSubscription, null);
  assert.equal(result.verifiedReceipts[1].renewalNotice.renewalDate, '2026-12-14');

  // Fake renewal callback + prize giveaway go to possibleScamAds and NEVER into verifiedReceipts
  assert.equal(result.possibleScamAds.length, 2);
  assert.ok(result.possibleScamAds[0].scamReasons.includes('Fake refund / support callback'));
  assert.ok(result.possibleScamAds[0].scamReasons.includes('Sender domain mismatch'));
  assert.ok(result.possibleScamAds[1].scamReasons.includes('Prize / giveaway scam ad'));

  // Benign digest stays in filteredSpam
  assert.equal(result.filteredSpam.length, 1);
  assert.equal(result.filteredSpam[0].id, 'msg_promo_benign');
});

test('fetchAndScanGmailInbox passes includeSpamTrash=true and sweeps SPAM folder', async () => {
  const requestedUrls: string[] = [];
  const origFetch = globalThis.fetch;
  const toB64Url = (str: string) =>
    Buffer.from(str, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  globalThis.fetch = (async (url: string) => {
    requestedUrls.push(String(url));
    if (url.includes('/profile')) {
      return { ok: true, status: 200, json: async () => ({ emailAddress: 'tester@gmail.com' }) } as Response;
    }
    if (url.includes('labelIds=SPAM')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ messages: [{ id: 'spam_renew_1' }, { id: 'spam_scam_1' }] }),
      } as Response;
    }
    if (url.includes('messages/spam_renew_1')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          id: 'spam_renew_1',
          labelIds: ['SPAM'],
          payload: {
            headers: [
              { name: 'From', value: 'Dropbox <no-reply@dropbox.com>' },
              { name: 'Subject', value: 'Your Dropbox Plus subscription renews on December 18, 2026' },
              { name: 'Date', value: 'Mon, 07 Dec 2026 09:00:00 +0000' },
            ],
            mimeType: 'text/plain',
            body: { data: toB64Url('Auto-renew amount: $11.99/mo.') },
          },
        }),
      } as Response;
    }
    if (url.includes('messages/spam_scam_1')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          id: 'spam_scam_1',
          labelIds: ['SPAM'],
          payload: {
            headers: [
              { name: 'From', value: 'PayPal Support <alert@gmail.com>' },
              { name: 'Subject', value: 'Account suspended — verify card within 24 hours' },
              { name: 'Date', value: 'Mon, 07 Dec 2026 09:05:00 +0000' },
            ],
            mimeType: 'text/plain',
            body: { data: toB64Url('Confirm your bank details immediately at https://bit.ly/fake-pp') },
          },
        }),
      } as Response;
    }
    return { ok: true, status: 200, json: async () => ({ messages: [] }) } as Response;
  }) as typeof fetch;

  try {
    const scanResult = await App.fetchAndScanGmailInbox('mock-oauth-token');
    assert.ok(requestedUrls.some((u) => u.includes('includeSpamTrash=true') && u.includes('labelIds=SPAM')));
    assert.ok(requestedUrls.some((u) => u.includes('includeSpamTrash=true') && u.includes('q=')));
    assert.equal(scanResult.verifiedReceipts.length, 1);
    assert.equal(scanResult.verifiedReceipts[0].foundInSpam, true);
    assert.equal(scanResult.possibleScamAds.length, 1);
    assert.ok(scanResult.possibleScamAds[0].scamReasons.includes('Urgent phishing threat'));
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('built-in subscription catalog provides >= 10 categories with >= 10 real services and brand SVG logos each', () => {
  const catalog = App.BUILTIN_SUBSCRIPTION_CATALOG;
  assert.ok(Array.isArray(catalog));
  assert.ok(catalog.length >= 10);

  const musicCategory = catalog.find((c: { id: string; name: string }) =>
    c.id === 'music' || /music/i.test(c.name)
  );
  assert.ok(musicCategory);

  const spotify = musicCategory.services.find((s: { name: string }) => /spotify/i.test(s.name));
  assert.ok(spotify);
  const spotifySvg = App.getBuiltinServiceLogoSvg(spotify);
  assert.ok(spotifySvg.includes('<svg') && spotifySvg.includes('#1DB954'));

  let totalServices = 0;
  for (const cat of catalog) {
    assert.ok(cat.id && cat.name);
    assert.ok(cat.services.length >= 10, `Expected >= 10 services in ${cat.name}`);
    const catIcon = App.getBuiltinCategoryIconSvg(cat.id);
    assert.ok(catIcon.includes('<svg'));

    for (const svc of cat.services) {
      totalServices += 1;
      assert.ok(svc.id && svc.name);
      assert.ok(typeof svc.cost === 'number' && svc.cost > 0);
      assert.ok(svc.billingCycle === 'Monthly' || svc.billingCycle === 'Yearly');
      assert.ok(App.CATEGORIES.includes(svc.category));
      const logoSvg = App.getBuiltinServiceLogoSvg(svc);
      assert.ok(logoSvg.includes('<svg') && logoSvg.includes('builtin-logo-svg'));
    }
  }

  assert.ok(totalServices >= 100);
});

test('Google cloud sessions delegate to Firestore while demo sessions stay local', async () => {
  globalThis.localStorage.clear();
  globalThis.sessionStorage.clear();

  Auth.ensureDemoSeed();
  const demoLogin = Auth.loginUser({ email: 'demo@subsaver.com', password: '123456' });
  assert.equal(demoLogin.ok, true);
  assert.equal(Auth.isCloudSession(demoLogin.session), false);

  const calls: string[] = [];
  const cloudSub = {
    id: 'sub_cloud_1',
    serviceName: 'Notion Plus',
    category: 'Software',
    cost: 10,
    billingCycle: 'Monthly',
    renewalDate: '2026-12-20',
    paymentMethod: 'Visa •••• 4821',
    manuallyCancelled: false,
    status: 'Active',
  };

  (globalThis as Record<string, unknown>).SubSaverFirebase = {
    async ensureReady() {
      calls.push('ensureReady');
    },
    getCurrentUser() {
      return { uid: 'uid_google_123', email: 'ada@gmail.com', displayName: 'Ada Lovelace' };
    },
    async syncUserProfile(user: { uid: string }) {
      calls.push(`syncUserProfile:${user.uid}`);
    },
    async fetchUserSubscriptions(uid: string) {
      calls.push(`fetch:${uid}`);
      return [cloudSub];
    },
    async upsertSubscription(uid: string, sub: { id: string }) {
      calls.push(`upsert:${uid}:${sub.id}`);
      return sub;
    },
    async cancelSubscription(uid: string, id: string) {
      calls.push(`cancel:${uid}:${id}`);
    },
    async deleteSubscription(uid: string, id: string) {
      calls.push(`delete:${uid}:${id}`);
    },
  };

  try {
    const googleRes = Auth.loginWithGoogleAccount({
      uid: 'uid_google_123',
      displayName: 'Ada Lovelace',
      email: 'ada@gmail.com',
    });
    assert.equal(googleRes.ok, true);
    assert.equal(Auth.isCloudSession(googleRes.session), true);

    const loaded = await Auth.loadCloudSubscriptions(googleRes.session);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].serviceName, 'Notion Plus');
    assert.equal(Auth.getUserSubscriptions('ada@gmail.com')[0].id, 'sub_cloud_1');

    await Auth.saveCloudSubscription(googleRes.session, cloudSub);
    await Auth.cancelCloudSubscription(googleRes.session, 'sub_cloud_1');
    await Auth.deleteCloudSubscription(googleRes.session, 'sub_cloud_1');

    assert.ok(calls.includes('syncUserProfile:uid_google_123'));
    assert.ok(calls.includes('fetch:uid_google_123'));
    assert.ok(calls.includes('upsert:uid_google_123:sub_cloud_1'));
    assert.ok(calls.includes('cancel:uid_google_123:sub_cloud_1'));
    assert.ok(calls.includes('delete:uid_google_123:sub_cloud_1'));
  } finally {
    delete (globalThis as Record<string, unknown>).SubSaverFirebase;
  }
});

