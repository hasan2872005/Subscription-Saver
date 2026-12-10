/**
 * app.js — Subscription CRUD, Renewal State Machine, Proactive Alert Banner,
 * Simulated Email Receipt Scanner, Affiliate Deal Matcher, and Chart.js Analytics.
 */
(function (globalScope) {
  'use strict';

  const Auth =
    globalScope.SubSaverAuth ||
    (typeof require === 'function' ? require('./auth.js') : null);

  const BuiltinCatalog =
    globalScope.SubSaverBuiltinCatalog ||
    (typeof require === 'function' ? require('./builtin-catalog.js') : null);

  const CATEGORIES = ['Entertainment', 'Education', 'Cloud', 'Utilities', 'Software'];

  const CATEGORY_COLORS = {
    Entertainment: '#38bdf8',
    Education: '#a78bfa',
    Cloud: '#34d399',
    Utilities: '#fbbf24',
    Software: '#f472b6',
  };

  const SPAM_KEYWORDS = [
    'flash sale',
    '50% off',
    'win a free',
    'iphone',
    'weekly newsletter',
    'daily digest',
    'congratulations',
    'prize',
    'giveaway',
    'limited time offer',
    'claim now',
    'promo code',
    'black friday',
    'cyber monday',
  ];

  const RENEWAL_KEYWORDS = [
    'renewal',
    'renew',
    'renewed',
    'auto-renew',
    'autorenew',
    'renews on',
    'will renew',
    'autopay',
    'auto-pay',
    'upcoming charge',
    'trial ending',
    'trial expires',
    'next billing',
    'membership renewal',
    'plan renews',
    'subscription continues',
  ];

  const RECEIPT_KEYWORDS = [
    'receipt',
    'billing',
    'statement',
    'payment confirmation',
    'invoice',
    'subscription',
    'renewal',
    'renewed',
    'charged',
    'payment received',
    'your order',
    'membership',
    'autopay',
    'auto-pay',
  ];

  const PROTECTED_BRAND_DOMAINS = [
    { match: /\bpaypal\b/i, domains: ['paypal.com', 'paypal.co.uk'] },
    { match: /\b(?:apple|icloud)\b/i, domains: ['apple.com', 'icloud.com'] },
    { match: /\b(?:amazon|amazon prime|aws)\b/i, domains: ['amazon.com', 'amazon.co.uk', 'amazon.ca', 'amazon.de'] },
    { match: /\bnetflix\b/i, domains: ['netflix.com'] },
    { match: /\b(?:microsoft|office 365|microsoft 365)\b/i, domains: ['microsoft.com', 'office.com', 'live.com'] },
    { match: /\b(?:google one|google workspace|youtube)\b/i, domains: ['google.com', 'youtube.com'] },
    { match: /\bspotify\b/i, domains: ['spotify.com'] },
    { match: /\badobe\b/i, domains: ['adobe.com'] },
    { match: /\bnorton\b/i, domains: ['norton.com', 'nortonlifelock.com', 'gendigital.com'] },
    { match: /\bmcafee\b/i, domains: ['mcafee.com'] },
    { match: /\b(?:geek squad|best buy)\b/i, domains: ['bestbuy.com', 'geeksquad.com'] },
  ];

  const FREE_WEBMAIL_DOMAINS = new Set([
    'gmail.com',
    'googlemail.com',
    'yahoo.com',
    'hotmail.com',
    'outlook.com',
    'live.com',
    'aol.com',
    'mail.ru',
    'yandex.com',
    'gmx.com',
  ]);

  const PAYMENT_PROCESSOR_DOMAINS = [
    'stripe.com',
    'paddle.com',
    'fastspring.com',
    'lemonsqueezy.com',
    'chargebee.com',
    'recurly.com',
  ];

  const KNOWN_VENDORS = [
    { match: /spotify/i, name: 'Spotify Premium', category: 'Entertainment' },
    { match: /netflix/i, name: 'Netflix', category: 'Entertainment' },
    { match: /aws\.amazon|amazon web services|\baws\b/i, name: 'AWS Cloud Hosting', category: 'Cloud' },
    { match: /coursera/i, name: 'Coursera Plus', category: 'Education' },
    { match: /adobe/i, name: 'Adobe Creative Cloud', category: 'Software' },
    { match: /icloud|apple\.com/i, name: 'Apple / iCloud+', category: 'Cloud' },
    { match: /openai|chatgpt/i, name: 'ChatGPT Plus', category: 'Software' },
    { match: /github/i, name: 'GitHub', category: 'Software' },
    { match: /google one|workspace\.google|google workspace/i, name: 'Google One / Workspace', category: 'Cloud' },
    { match: /youtube/i, name: 'YouTube Premium', category: 'Entertainment' },
    { match: /microsoft|office 365|microsoft 365/i, name: 'Microsoft 365', category: 'Software' },
    { match: /dropbox/i, name: 'Dropbox', category: 'Cloud' },
    { match: /notion/i, name: 'Notion', category: 'Software' },
    { match: /figma/i, name: 'Figma', category: 'Software' },
    { match: /hulu/i, name: 'Hulu', category: 'Entertainment' },
    { match: /disney/i, name: 'Disney+', category: 'Entertainment' },
    { match: /slack/i, name: 'Slack', category: 'Software' },
    { match: /zoom/i, name: 'Zoom', category: 'Software' },
    { match: /audible/i, name: 'Audible', category: 'Entertainment' },
    { match: /duolingo/i, name: 'Duolingo Plus', category: 'Education' },
    { match: /masterclass/i, name: 'MasterClass', category: 'Education' },
    { match: /linkedin/i, name: 'LinkedIn Premium', category: 'Education' },
    { match: /canva/i, name: 'Canva Pro', category: 'Software' },
    { match: /1password/i, name: '1Password', category: 'Utilities' },
    { match: /nordvpn|expressvpn|proton/i, name: 'VPN / Privacy Service', category: 'Utilities' },
    { match: /vercel|digitalocean|heroku|cloudflare/i, name: 'Cloud Hosting', category: 'Cloud' },
    { match: /amazon prime/i, name: 'Amazon Prime', category: 'Entertainment' },
  ];

  /**
   * Decodes Gmail base64url encoded UTF-8 content safely in browser and Node.
   * @param {string} data
   * @returns {string}
   */
  function decodeBase64Url(data) {
    if (!data || typeof data !== 'string') return '';
    try {
      let base64 = data.replace(/-/g, '+').replace(/_/g, '/');
      while (base64.length % 4 !== 0) {
        base64 += '=';
      }
      if (typeof globalScope.atob === 'function') {
        const binary = globalScope.atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      }
      if (typeof Buffer !== 'undefined') {
        return Buffer.from(base64, 'base64').toString('utf8');
      }
      return '';
    } catch {
      return '';
    }
  }

  /**
   * Strips HTML tags and normalizes whitespace from HTML email bodies.
   * @param {string} html
   * @returns {string}
   */
  function stripHtmlToText(html) {
    if (!html) return '';
    return String(html)
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Recursively extracts readable body text from a Gmail message payload.
   * @param {Object} payload
   * @returns {string}
   */
  function extractPlainTextFromPayload(payload) {
    if (!payload) return '';
    if (payload.mimeType === 'text/plain' && payload.body?.data) {
      return decodeBase64Url(payload.body.data);
    }
    if (Array.isArray(payload.parts) && payload.parts.length > 0) {
      for (const part of payload.parts) {
        if (part.mimeType === 'text/plain') {
          const text = extractPlainTextFromPayload(part);
          if (text) return text;
        }
      }
      for (const part of payload.parts) {
        const text = extractPlainTextFromPayload(part);
        if (text) return text;
      }
    }
    if (payload.mimeType === 'text/html' && payload.body?.data) {
      return stripHtmlToText(decodeBase64Url(payload.body.data));
    }
    if (payload.body?.data) {
      return stripHtmlToText(decodeBase64Url(payload.body.data));
    }
    return '';
  }

  function extractHeader(headers, targetName) {
    if (!Array.isArray(headers)) return '';
    const lower = targetName.toLowerCase();
    const match = headers.find((h) => String(h?.name || '').toLowerCase() === lower);
    return match ? String(match.value || '').trim() : '';
  }

  function inferVendorAndCategory(fromHeader, subject, bodyText) {
    const combined = `${fromHeader} ${subject} ${bodyText.slice(0, 500)}`;
    for (const vendor of KNOWN_VENDORS) {
      if (vendor.match.test(combined)) {
        return { serviceName: vendor.name, category: vendor.category };
      }
    }

    // Parse sender display name or domain fallback
    const displayMatch = /^"?([^"<]+?)"?\s*</.exec(fromHeader);
    let serviceName = displayMatch ? displayMatch[1].trim() : '';
    if (!serviceName || /^(no-?reply|billing|receipts|support|info|notifications)$/i.test(serviceName)) {
      const domainMatch = /@([a-z0-9.-]+)/i.exec(fromHeader);
      if (domainMatch) {
        const parts = domainMatch[1].split('.').filter(Boolean);
        const core = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
        serviceName = core ? core.charAt(0).toUpperCase() + core.slice(1) : 'Subscription';
      } else {
        serviceName = subject.slice(0, 32).trim() || 'Subscription';
      }
    }

    let category = 'Software';
    if (/stream|music|video|tv|movie|game|podcast/i.test(combined)) category = 'Entertainment';
    else if (/cloud|storage|hosting|server|backup|domain/i.test(combined)) category = 'Cloud';
    else if (/course|learn|academy|university|training|class/i.test(combined)) category = 'Education';
    else if (/internet|mobile|phone|electric|water|utility|vpn|security/i.test(combined)) category = 'Utilities';

    return { serviceName, category };
  }

  function extractCostFromText(subject, bodyText) {
    const prioritizedSources = [
      subject,
      ...((bodyText.match(/(?:total|amount(?:\s+paid)?|charged|paid|subtotal|price|plan|renew(?:s|ing|al)?|upcoming charge|auto-?renew)[^\n\r]{0,50}/gi) || [])),
      bodyText.slice(0, 1500),
    ];

    const patterns = [
      /(?:\$|USD\s*)(\d{1,4}(?:,\d{3})*(?:\.\d{2})?)/gi,
      /(\d{1,4}(?:,\d{3})*\.\d{2})\s*USD/gi,
    ];

    for (const source of prioritizedSources) {
      if (!source) continue;
      for (const regex of patterns) {
        regex.lastIndex = 0;
        let match;
        while ((match = regex.exec(source)) !== null) {
          const parsed = Number(String(match[1]).replace(/,/g, ''));
          if (Number.isFinite(parsed) && parsed > 0 && parsed <= 5000) {
            return Number(parsed.toFixed(2));
          }
        }
      }
    }
    return null;
  }

  function extractBillingCycle(text) {
    return /\b(annual|annually|yearly|per year|12 months)\b|\/yr\b/i.test(text)
      ? 'Yearly'
      : 'Monthly';
  }

  function extractPaymentMethod(text) {
    const cardMatch = /\b(Visa|Mastercard|Amex|American Express|Discover)\b[^\d]{0,16}(\d{4})/i.exec(text);
    if (cardMatch) {
      return `${cardMatch[1]} •••• ${cardMatch[2]}`;
    }
    if (/apple pay/i.test(text)) return 'Apple Pay';
    if (/google pay/i.test(text)) return 'Google Pay';
    if (/paypal/i.test(text)) return 'PayPal';
    const simpleCard = /\b(Visa|Mastercard|Amex|American Express)\b/i.exec(text);
    if (simpleCard) return simpleCard[1];
    return 'Gmail Receipt';
  }

  function computeNextRenewalDate(dateHeader, billingCycle, referenceDate = new Date()) {
    const parsedDate = dateHeader ? new Date(dateHeader) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      return Auth.getRelativeDateString(billingCycle === 'Yearly' ? 30 : 14, referenceDate);
    }

    const todayMidnight = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    );
    const candidate = new Date(
      parsedDate.getFullYear(),
      parsedDate.getMonth(),
      parsedDate.getDate()
    );

    if (billingCycle === 'Yearly') {
      candidate.setFullYear(candidate.getFullYear() + 1);
      while (candidate < todayMidnight) {
        candidate.setFullYear(candidate.getFullYear() + 1);
      }
    } else {
      candidate.setMonth(candidate.getMonth() + 1);
      while (candidate < todayMidnight) {
        candidate.setMonth(candidate.getMonth() + 1);
      }
    }

    return Auth.formatLocalISODate(candidate);
  }

  function formatEmailDateLabel(dateHeader) {
    if (!dateHeader) return 'Recent';
    const dt = new Date(dateHeader);
    if (Number.isNaN(dt.getTime())) return String(dateHeader).slice(0, 16);
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function extractExplicitRenewalDate(text, referenceDate = new Date()) {
    if (!text) return null;
    const contextRegex =
      /(?:renew(?:s|ing|al)?|next billing|upcoming charge|will be charged|expires?|trial ends?)[^\n\r]{0,95}/gi;
    const contextMatches = [];
    let ctxMatch;
    while ((ctxMatch = contextRegex.exec(text)) !== null) {
      contextMatches.push(ctxMatch[0]);
    }

    const monthMap = {
      jan: 0, january: 0,
      feb: 1, february: 1,
      mar: 2, march: 2,
      apr: 3, april: 3,
      may: 4,
      jun: 5, june: 5,
      jul: 6, july: 6,
      aug: 7, august: 7,
      sep: 8, sept: 8, september: 8,
      oct: 9, october: 9,
      nov: 10, november: 10,
      dec: 11, december: 11,
    };

    const todayMidnight = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    );

    for (const snippet of contextMatches) {
      const iso = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(snippet);
      if (iso) {
        const candidate = parseLocalISODate(iso[0]);
        if (candidate && candidate.getTime() >= todayMidnight.getTime() - 3 * 86400000) {
          return Auth.formatLocalISODate(candidate);
        }
      }

      const monthName = /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})\b/i.exec(
        snippet
      );
      if (monthName) {
        const m = monthMap[monthName[1].toLowerCase()];
        const d = Number(monthName[2]);
        const y = Number(monthName[3]);
        const candidate = new Date(y, m, d);
        if (
          !Number.isNaN(candidate.getTime()) &&
          candidate.getMonth() === m &&
          candidate.getTime() >= todayMidnight.getTime() - 3 * 86400000
        ) {
          return Auth.formatLocalISODate(candidate);
        }
      }
    }
    return null;
  }

  function extractSenderDomain(fromHeader) {
    const emailMatch = /([a-z0-9._%+-]+@([a-z0-9.-]+\.[a-z]{2,}))/i.exec(fromHeader || '');
    return emailMatch ? emailMatch[2].toLowerCase() : '';
  }

  function domainMatchesList(domain, allowedList) {
    if (!domain) return false;
    return allowedList.some((allowed) => domain === allowed || domain.endsWith(`.${allowed}`));
  }

  /**
   * Detects scam ads, fake renewal/refund phishing, giveaway lures, and
   * spoofed brand senders, returning human-readable warning reasons.
   * @param {Object} email
   * @returns {string[]}
   */
  function detectScamAdSignals(email) {
    const subject = String(email?.subject || '');
    const sender = String(email?.sender || '');
    const bodyText = String(email?.bodyText || '');
    const combined = `${subject} ${sender} ${bodyText}`;
    const subjectLower = subject.toLowerCase();
    const combinedLower = combined.toLowerCase();
    const reasons = [];

    const hasBillingContext =
      /\b(invoice|renewal|renewed|auto-?renew|charged|refund|subscription|billing|payment)\b/i.test(
        combined
      );
    const hasCallbackPhone =
      /\b(?:\+?1[-.\s]?)?(?:\(?8(?:00|33|44|55|66|77|88)\)?[-.\s]?\d{3}[-.\s]?\d{4})\b/.test(
        combined
      ) || /\b(call\s+(?:us\s+)?immediately|call\s+toll[-.\s]?free|call\s+helpline|cancel\s+(?:or\s+)?dispute\s+by\s+calling)\b/i.test(combined);

    if (hasBillingContext && hasCallbackPhone) {
      reasons.push('Fake refund / support callback');
    }

    if (
      /\b(account\s+(?:has\s+been\s+)?suspended|account\s+locked|verify\s+(?:your\s+)?(?:identity|account|card|payment)\s+immediately|within\s+24\s+hours|update\s+(?:your\s+)?(?:billing|card|payment)\s+immediately|confirm\s+your\s+bank|avoid\s+account\s+suspension|unauthorized\s+(?:login|charge)\s*[-–:]?\s*click)\b/i.test(
        combined
      )
    ) {
      reasons.push('Urgent phishing threat');
    }

    if (
      /\b(win\s+a\s+free|you(?:'ve|\s+have)?\s+won|free\s+iphone|gift\s+card\s+winner|unclaimed\s+reward|spin\s+to\s+win|cash\s+prize|claim\s+your\s+(?:free\s+)?(?:prize|reward)|selected\s+as\s+(?:a\s+)?winner)\b/i.test(
        combined
      ) ||
      (subjectLower.includes('congratulations') &&
        /\b(won|winner|prize|reward|iphone|gift card|claim)\b/i.test(combinedLower))
    ) {
      reasons.push('Prize / giveaway scam ad');
    }

    if (
      /\b(crypto\s+giveaway|double\s+your\s+(?:bitcoin|crypto|btc|eth)|earn\s+\$\d+[\d,]*\s*(?:per\s+day|daily|from\s+home)|miracle\s+(?:cure|weight))\b/i.test(
        combined
      ) ||
      ((hasBillingContext || /\b(prize|claim|reward|winner)\b/i.test(combined)) &&
        /(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|goo\.gl)\//i.test(combined))
    ) {
      reasons.push('Suspicious ad link or lure');
    }

    const senderDomain = extractSenderDomain(sender);
    if (senderDomain && !domainMatchesList(senderDomain, PAYMENT_PROCESSOR_DOMAINS)) {
      for (const brand of PROTECTED_BRAND_DOMAINS) {
        if (brand.match.test(`${sender} ${subject}`)) {
          const isLegitBrandDomain = domainMatchesList(senderDomain, brand.domains);
          const isWebmail = FREE_WEBMAIL_DOMAINS.has(senderDomain);
          const isSuspiciousTld = /\.(xyz|top|click|buzz|icu|loan|gq|tk|ml|work)$/i.test(
            senderDomain
          );
          if (!isLegitBrandDomain && (isWebmail || isSuspiciousTld || hasBillingContext)) {
            reasons.push('Sender domain mismatch');
            break;
          }
        }
      }
    }

    return Array.from(new Set(reasons));
  }

  /**
   * Parses a raw Gmail API message resource into a normalized scanner email entry.
   * @param {Object} rawMsg
   * @param {Date} [referenceDate]
   */
  function parseGmailMessageToEmailItem(rawMsg, referenceDate = new Date()) {
    const headers = rawMsg?.payload?.headers || [];
    const subject = extractHeader(headers, 'Subject') || '(No Subject)';
    const sender = extractHeader(headers, 'From') || 'Unknown sender';
    const dateHeader = extractHeader(headers, 'Date');
    const bodyText = extractPlainTextFromPayload(rawMsg?.payload) || String(rawMsg?.snippet || '');
    const labelIds = Array.isArray(rawMsg?.labelIds) ? rawMsg.labelIds : [];

    const combinedText = `${subject} ${sender} ${bodyText.slice(0, 1500)}`;
    const cost = extractCostFromText(subject, bodyText);
    const billingCycle = extractBillingCycle(combinedText);
    const { serviceName, category } = inferVendorAndCategory(sender, subject, bodyText);
    const paymentMethod = extractPaymentMethod(combinedText);
    const renewalDate =
      extractExplicitRenewalDate(bodyText.slice(0, 1500), referenceDate) ||
      extractExplicitRenewalDate(subject, referenceDate) ||
      computeNextRenewalDate(dateHeader, billingCycle, referenceDate);

    const parsedSubscription =
      cost !== null
        ? {
            serviceName,
            category,
            cost,
            billingCycle,
            renewalDate,
            paymentMethod,
          }
        : null;

    const renewalNotice = {
      serviceName,
      category,
      billingCycle,
      renewalDate,
      paymentMethod,
    };

    return {
      id: rawMsg.id,
      sender,
      subject,
      dateLabel: formatEmailDateLabel(dateHeader),
      labelIds,
      bodyText: bodyText.slice(0, 1500),
      parsedSubscription,
      renewalNotice,
    };
  }

  /**
   * Parses a YYYY-MM-DD string into a local Date at midnight to avoid UTC offset drift.
   * @param {string} dateStr
   * @returns {Date|null}
   */
  function parseLocalISODate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const dt = new Date(year, month, day);
    if (dt.getFullYear() !== year || dt.getMonth() !== month || dt.getDate() !== day) {
      return null;
    }
    return dt;
  }

  /**
   * Computes integer days remaining until renewalDateStr relative to referenceDate.
   * @param {string} renewalDateStr
   * @param {Date} [referenceDate]
   * @returns {number}
   */
  function calculateDaysRemaining(renewalDateStr, referenceDate = new Date()) {
    const renewal = parseLocalISODate(renewalDateStr);
    if (!renewal) return 999;
    const todayMidnight = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    );
    const diffMs = renewal.getTime() - todayMidnight.getTime();
    return Math.round(diffMs / 86400000);
  }

  /**
   * Automated Subscription State Machine:
   * - If manually cancelled -> 'Cancelled'
   * - Else if daysRemaining <= 3 -> 'Nearing Renewal'
   * - Else -> 'Active'
   * @param {Object} sub
   * @param {Date} [referenceDate]
   * @returns {'Active'|'Nearing Renewal'|'Cancelled'}
   */
  function evaluateSubscriptionStatus(sub, referenceDate = new Date()) {
    if (sub && (sub.manuallyCancelled === true || sub.status === 'Cancelled')) {
      return 'Cancelled';
    }
    const daysRemaining = calculateDaysRemaining(sub?.renewalDate, referenceDate);
    if (daysRemaining <= 3) {
      return 'Nearing Renewal';
    }
    return 'Active';
  }

  /**
   * Normalizes subscription cost to a monthly figure (Yearly / 12).
   * @param {Object} sub
   * @returns {number}
   */
  function normalizeMonthlyCost(sub) {
    const cost = Number(sub?.cost) || 0;
    if (sub?.billingCycle === 'Yearly') {
      return cost / 12;
    }
    return cost;
  }

  /**
   * Finds a built-in catalog service by exact id or case-insensitive name.
   * @param {string|null} serviceId
   * @param {string|null} serviceName
   */
  function findBuiltinServiceByIdOrName(serviceId, serviceName) {
    const categories = Array.isArray(BuiltinCatalog?.BUILTIN_SUBSCRIPTION_CATALOG)
      ? BuiltinCatalog.BUILTIN_SUBSCRIPTION_CATALOG
      : [];
    if (serviceId) {
      for (const cat of categories) {
        const match = cat.services.find((svc) => svc.id === serviceId);
        if (match) return match;
      }
    }
    const targetName = String(serviceName || '').trim().toLowerCase();
    if (!targetName) return null;
    for (const cat of categories) {
      const match = cat.services.find(
        (svc) => svc.name.trim().toLowerCase() === targetName
      );
      if (match) return match;
    }
    return null;
  }

  /**
   * Returns a built-in service's Monthly or Yearly price.
   * @param {Object} service
   * @param {'Monthly'|'Yearly'} billingCycle
   * @returns {number|null}
   */
  function getBuiltinServiceCostForCycle(service, billingCycle) {
    if (!service) return null;
    const isYearly = billingCycle === 'Yearly';
    const fallback = isYearly
      ? Number(service.cost || 0) * (service.billingCycle === 'Yearly' ? 1 : 12)
      : Number(service.cost || 0) / (service.billingCycle === 'Yearly' ? 12 : 1);
    const raw = isYearly ? (service.yearlyCost ?? fallback) : (service.monthlyCost ?? fallback);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? Number(num.toFixed(2)) : null;
  }

  /**
   * Resolves the updated subscription cost when switching between Monthly and Yearly.
   * Preserves exact catalog monthly/yearly pricing when matching a built-in service,
   * and converts custom prices via x12 / /12 (or restores custom anchor on toggle-back).
   */
  function resolveCostForBillingCycleChange({
    currentCost,
    fromCycle,
    toCycle,
    builtinService = null,
    anchorCost = null,
    anchorCycle = null,
  }) {
    const targetCycle = toCycle === 'Yearly' ? 'Yearly' : 'Monthly';
    const sourceCycle = fromCycle === 'Yearly' ? 'Yearly' : 'Monthly';
    const parsedCurrent = Number(currentCost);
    const hasValidCurrent =
      currentCost !== '' &&
      currentCost !== null &&
      currentCost !== undefined &&
      Number.isFinite(parsedCurrent) &&
      parsedCurrent > 0;

    if (sourceCycle === targetCycle) {
      if (hasValidCurrent) return Number(parsedCurrent.toFixed(2));
      return builtinService ? getBuiltinServiceCostForCycle(builtinService, targetCycle) : null;
    }

    if (builtinService) {
      const sourceCatalogCost = getBuiltinServiceCostForCycle(builtinService, sourceCycle);
      const targetCatalogCost = getBuiltinServiceCostForCycle(builtinService, targetCycle);
      if (
        targetCatalogCost !== null &&
        (!hasValidCurrent ||
          (sourceCatalogCost !== null && Math.abs(parsedCurrent - sourceCatalogCost) < 0.015))
      ) {
        return targetCatalogCost;
      }
    }

    if (!hasValidCurrent) {
      return null;
    }

    if (
      anchorCost !== null &&
      anchorCost !== undefined &&
      anchorCycle === targetCycle &&
      Number.isFinite(Number(anchorCost)) &&
      Number(anchorCost) > 0
    ) {
      return Number(Number(anchorCost).toFixed(2));
    }

    const converted = targetCycle === 'Yearly' ? parsedCurrent * 12 : parsedCurrent / 12;
    return Number(converted.toFixed(2));
  }

  /**
   * Calculates executive KPI metrics across all subscriptions.
   * @param {Array<Object>} subscriptions
   * @param {Date} [referenceDate]
   */
  function calculateKPIs(subscriptions, referenceDate = new Date()) {
    let monthlySpend = 0;
    let activeCount = 0;
    let nearingCount = 0;
    const expiringItems = [];

    for (const sub of subscriptions || []) {
      const status = evaluateSubscriptionStatus(sub, referenceDate);
      const daysRemaining = calculateDaysRemaining(sub.renewalDate, referenceDate);

      if (status !== 'Cancelled') {
        monthlySpend += normalizeMonthlyCost(sub);
        activeCount += 1;
      }
      if (status === 'Nearing Renewal') {
        nearingCount += 1;
        if (daysRemaining >= 0 && daysRemaining <= 3) {
          expiringItems.push({ ...sub, status, daysRemaining });
        } else if (daysRemaining < 0) {
          expiringItems.push({ ...sub, status, daysRemaining });
        }
      }
    }

    expiringItems.sort((a, b) => a.daysRemaining - b.daysRemaining);

    return {
      monthlySpend,
      annualSpend: monthlySpend * 12,
      activeCount,
      nearingCount,
      expiringItems,
    };
  }

  /**
   * Computes monthly spend grouped by category (excluding Cancelled items).
   * @param {Array<Object>} subscriptions
   * @param {Date} [referenceDate]
   */
  function getCategoryBreakdown(subscriptions, referenceDate = new Date()) {
    const totals = {};
    for (const cat of CATEGORIES) {
      totals[cat] = 0;
    }

    for (const sub of subscriptions || []) {
      const status = evaluateSubscriptionStatus(sub, referenceDate);
      if (status === 'Cancelled') continue;
      const cat = CATEGORIES.includes(sub.category) ? sub.category : 'Software';
      totals[cat] += normalizeMonthlyCost(sub);
    }

    const labels = [];
    const values = [];
    const colors = [];

    for (const cat of CATEGORIES) {
      if (totals[cat] > 0) {
        labels.push(cat);
        values.push(Number(totals[cat].toFixed(2)));
        colors.push(CATEGORY_COLORS[cat]);
      }
    }

    return { labels, values, colors, totals };
  }

  /**
   * Classifies scanned emails into:
   * 1. verifiedReceipts: legitimate billing receipts AND subscription renewals (including those rescued from Spam)
   * 2. possibleScamAds: fake renewal callback scams, phishing lures, giveaway scam ads, spoofed brand senders
   * 3. filteredSpam: regular promotional blasts, newsletters, and non-receipt messages
   * @param {Array<Object>} emails
   */
  function classifyScannedEmails(emails = []) {
    const verifiedReceipts = [];
    const possibleScamAds = [];
    const filteredSpam = [];

    for (const email of emails) {
      const subjectAndSender = `${email.subject || ''} ${email.sender || ''}`.toLowerCase();
      const bodySample = String(email.bodyText || '').toLowerCase();
      const combined = `${subjectAndSender} ${bodySample}`;
      const labels = Array.isArray(email.labelIds) ? email.labelIds : [];
      const inSpamFolder = labels.includes('SPAM');
      const folderLabel = inSpamFolder
        ? 'Spam'
        : labels.includes('CATEGORY_PROMOTIONS')
          ? 'Promotions'
          : 'Inbox';

      if (labels.includes('TRASH')) {
        filteredSpam.push({ ...email, folderLabel: 'Trash' });
        continue;
      }

      const scamReasons = detectScamAdSignals(email);
      if (scamReasons.length > 0) {
        possibleScamAds.push({
          ...email,
          scamReasons,
          folderLabel,
        });
        continue;
      }

      const isSpamKeyword = SPAM_KEYWORDS.some((kw) => subjectAndSender.includes(kw));
      const hasRenewalKeyword = RENEWAL_KEYWORDS.some((kw) => combined.includes(kw));
      const hasReceiptKeyword = RECEIPT_KEYWORDS.some((kw) => combined.includes(kw));
      const isPromoOnly =
        labels.includes('CATEGORY_PROMOTIONS') && !hasReceiptKeyword && !hasRenewalKeyword;

      if (inSpamFolder) {
        // Rescue genuine subscription renewal notices or receipts hidden inside Gmail's Spam folder
        const hasRescuableRenewal =
          hasRenewalKeyword &&
          !isSpamKeyword &&
          (Boolean(email.parsedSubscription) || /\b(subscription|membership|plan|trial|auto-?renew|autopay|billing)\b/i.test(combined));
        const hasRescuableReceipt =
          Boolean(email.parsedSubscription) && hasReceiptKeyword && !isSpamKeyword;

        if (hasRescuableRenewal || hasRescuableReceipt) {
          verifiedReceipts.push({
            ...email,
            foundInSpam: true,
            isRenewalNotice: hasRenewalKeyword,
            folderLabel: 'Spam',
          });
        } else {
          filteredSpam.push({ ...email, folderLabel: 'Spam' });
        }
        continue;
      }

      const isVerified =
        !isSpamKeyword &&
        !isPromoOnly &&
        ((Boolean(email.parsedSubscription) && (hasReceiptKeyword || hasRenewalKeyword)) ||
          (hasRenewalKeyword &&
            /\b(subscription|membership|plan|trial|auto-?renew|autopay)\b/i.test(combined) &&
            !labels.includes('CATEGORY_PROMOTIONS')));

      if (isVerified) {
        verifiedReceipts.push({
          ...email,
          foundInSpam: false,
          isRenewalNotice: hasRenewalKeyword,
          folderLabel,
        });
      } else {
        filteredSpam.push({ ...email, folderLabel });
      }
    }

    // Surface hidden-in-spam renewals/receipts first so users catch them immediately
    verifiedReceipts.sort((a, b) => Number(Boolean(b.foundInSpam)) - Number(Boolean(a.foundInSpam)));

    return { verifiedReceipts, possibleScamAds, filteredSpam };
  }

  /**
   * Fetches real messages across Inbox, Promotions, and Spam (includeSpamTrash=true)
   * to rescue hidden subscription renewal messages and flag possible scam ads.
   * @param {string} accessToken
   */
  async function fetchAndScanGmailInbox(accessToken) {
    if (!accessToken) {
      const err = new Error('Gmail authorization required.');
      err.isAuthError = true;
      throw err;
    }

    const headers = { Authorization: `Bearer ${accessToken}` };

    async function gmailGet(url) {
      const res = await globalScope.fetch(url, { headers });
      if (res.status === 401 || res.status === 403) {
        const err = new Error('Gmail access expired or permission was revoked. Please sign in again.');
        err.isAuthError = true;
        throw err;
      }
      if (!res.ok) {
        throw new Error(`Gmail request failed (${res.status}).`);
      }
      return res.json();
    }

    const receiptAndRenewalQuery = encodeURIComponent(
      '(receipt OR invoice OR billing OR subscription OR renewal OR renew OR autopay OR "will renew" OR "auto-renew" OR "upcoming charge" OR "trial ending" OR payment) -in:trash'
    );

    const [profileRes, recentListRes, receiptListRes, spamListRes] = await Promise.all([
      gmailGet('https://gmail.googleapis.com/gmail/v1/users/me/profile').catch(() => null),
      gmailGet('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=12'),
      gmailGet(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages?includeSpamTrash=true&maxResults=20&q=${receiptAndRenewalQuery}`
      ),
      gmailGet(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages?includeSpamTrash=true&labelIds=SPAM&maxResults=15'
      ).catch(() => ({ messages: [] })),
    ]);

    const idSet = new Set();
    for (const m of [
      ...(receiptListRes?.messages || []),
      ...(spamListRes?.messages || []),
      ...(recentListRes?.messages || []),
    ]) {
      if (m?.id) idSet.add(m.id);
      if (idSet.size >= 35) break;
    }

    const ids = Array.from(idSet);
    const parsedEmails = [];
    const batchSize = 5;

    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = ids.slice(i, i + batchSize);
      const messages = await Promise.all(
        batch.map((id) =>
          gmailGet(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`
          ).catch(() => null)
        )
      );
      for (const msg of messages) {
        if (msg && msg.id) {
          parsedEmails.push(parseGmailMessageToEmailItem(msg));
        }
      }
    }

    const classified = classifyScannedEmails(parsedEmails);
    return {
      emailAddress: profileRes?.emailAddress || Auth?.getGoogleUser?.()?.email || '',
      totalScanned: parsedEmails.length,
      ...classified,
    };
  }

  /**
   * Dynamically inspects active subscriptions to recommend 2-3 tailored
   * bundle, student, or annual savings deals.
   * @param {Array<Object>} subscriptions
   * @param {Date} [referenceDate]
   */
  function generateAffiliateRecommendations(subscriptions, referenceDate = new Date()) {
    const activeSubs = (subscriptions || []).filter(
      (s) => evaluateSubscriptionStatus(s, referenceDate) !== 'Cancelled'
    );

    const namesLower = activeSubs.map((s) => String(s.serviceName || '').toLowerCase());
    const categories = new Set(activeSubs.map((s) => s.category));
    const deals = [];

    const hasNetflix = namesLower.some((n) => n.includes('netflix'));
    const hasSpotify = namesLower.some((n) => n.includes('spotify'));

    if (hasNetflix || hasSpotify || categories.has('Entertainment')) {
      deals.push({
        id: 'deal_ent_bundle',
        title:
          hasNetflix && hasSpotify
            ? 'Switch Netflix + Spotify to Family Bundle'
            : 'Bundle Streaming with Entertainment Plus',
        description:
          hasNetflix && hasSpotify
            ? 'Combine your active music and video plans into a shared family bundle to cut duplicate fees.'
            : 'Consolidate streaming add-ons into an annual duo bundle and lock in lower monthly rates.',
        savingsLabel: 'Save $8.00/mo',
        annualSavings: '$96/yr',
        partner: 'StreamBundle Partner',
        promoCode: 'SAVERBUNDLE8',
      });
    }

    if (categories.has('Cloud')) {
      const cloudMonthly = activeSubs
        .filter((s) => s.category === 'Cloud')
        .reduce((sum, s) => sum + normalizeMonthlyCost(s), 0);
      const estSave = Math.max(2, cloudMonthly * 0.2);
      deals.push({
        id: 'deal_cloud_annual',
        title: 'Switch to Annual Cloud Plan & Save 20%',
        description:
          'Prepaying cloud storage and hosting annually removes monthly billing overhead.',
        savingsLabel: `Save $${estSave.toFixed(2)}/mo`,
        annualSavings: `$${(estSave * 12).toFixed(0)}/yr`,
        partner: 'CloudSave Credits',
        promoCode: 'CLOUD20ANNUAL',
      });
    }

    if (categories.has('Software')) {
      deals.push({
        id: 'deal_software_edu',
        title: 'Claim Pro Software & Creative Discount',
        description:
          'Eligible teams and verified learners can reduce monthly creative suite rates by 25%.',
        savingsLabel: 'Save $15.00/mo',
        annualSavings: '$180/yr',
        partner: 'CreatorPerks',
        promoCode: 'CREATOR25',
      });
    }

    if (categories.has('Education') && deals.length < 3) {
      deals.push({
        id: 'deal_edu_pass',
        title: 'All-Access Learning Annual Pass',
        description:
          'Consolidate individual course memberships under a single verified learner pass.',
        savingsLabel: 'Save $12.00/mo',
        annualSavings: '$144/yr',
        partner: 'EduPass Network',
        promoCode: 'LEARNSMART12',
      });
    }

    const fallbacks = [
      {
        id: 'deal_card_cashback',
        title: '2% Cashback on Recurring SaaS Bills',
        description:
          'Route monthly utilities and software renewals through a zero-fee virtual rewards card.',
        savingsLabel: 'Save $6.00/mo',
        annualSavings: '$72/yr',
        partner: 'BillBack Card',
        promoCode: 'RECUR2PCT',
      },
      {
        id: 'deal_utilities_audit',
        title: 'Annual Plan Auto-Optimizer',
        description:
          'Switch qualifying monthly utilities to annual billing and eliminate 2 months of fees.',
        savingsLabel: 'Save $10.00/mo',
        annualSavings: '$120/yr',
        partner: 'RateLock Partner',
        promoCode: 'ANNUAL2FREE',
      },
    ];

    for (const fb of fallbacks) {
      if (deals.length >= 3) break;
      if (!deals.some((d) => d.id === fb.id)) {
        deals.push(fb);
      }
    }

    return deals.slice(0, 3);
  }

  function formatCurrency(value) {
    const num = Number(value) || 0;
    return `$${num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function formatDaysLabel(daysRemaining, status) {
    if (status === 'Cancelled') {
      return 'Subscription cancelled';
    }
    if (daysRemaining < 0) {
      const overdue = Math.abs(daysRemaining);
      return `Overdue by ${overdue} day${overdue === 1 ? '' : 's'}`;
    }
    if (daysRemaining === 0) {
      return 'Renews today';
    }
    if (daysRemaining === 1) {
      return 'Renews in 1 day';
    }
    return `Renews in ${daysRemaining} days`;
  }

  /**
   * Initializes the Dashboard controller when running on index.html.
   */
  function initDashboard() {
    const doc = globalScope.document;
    if (!doc || !doc.getElementById('subscriptionList')) {
      return;
    }

    const session = Auth.checkAuthGuard();
    if (!session) {
      return;
    }

    const state = {
      session,
      subscriptions: Auth.getUserSubscriptions(session.email),
      filter: 'All',
      search: '',
      pendingDeleteId: null,
      claimedDeals: new Set(),
      importedReceiptIds: new Set(),
      scannedReceipts: [],
      possibleScamAds: [],
      filteredSpam: [],
      scannedTotal: 0,
      connectedGmailAddress: '',
      chartInstance: null,
      activeBuiltinCategoryId: null,
      activeBuiltinServiceId: null,
      lastSubCycle: 'Monthly',
      userToggledCycle: false,
      customCostAnchor: null,
      customCostAnchorCycle: null,
    };

    // DOM References
    const navUserName = doc.getElementById('navUserName');
    const navUserEmail = doc.getElementById('navUserEmail');
    const logoutBtn = doc.getElementById('logoutBtn');
    const addSubBtn = doc.getElementById('addSubBtn');
    const scanReceiptsBtn = doc.getElementById('scanReceiptsBtn');

    const renewalBanner = doc.getElementById('renewalBanner');
    const renewalBannerSummary = doc.getElementById('renewalBannerSummary');
    const renewalAlertItems = doc.getElementById('renewalAlertItems');

    const kpiMonthlySpend = doc.getElementById('kpiMonthlySpend');
    const kpiAnnualSpend = doc.getElementById('kpiAnnualSpend');
    const kpiActiveCount = doc.getElementById('kpiActiveCount');
    const kpiNearingCount = doc.getElementById('kpiNearingCount');

    const filterBtns = doc.querySelectorAll('.filter-btn');
    const searchInput = doc.getElementById('searchInput');
    const subscriptionList = doc.getElementById('subscriptionList');

    const categoryCanvas = doc.getElementById('categoryChart');
    const chartEmptyState = doc.getElementById('chartEmptyState');
    const recommendationsList = doc.getElementById('recommendationsList');

    // Modals & Forms
    const subModal = doc.getElementById('subModal');
    const subModalTitle = doc.getElementById('subModalTitle');
    const subForm = doc.getElementById('subForm');
    const subIdInput = doc.getElementById('subIdInput');
    const subNameInput = doc.getElementById('subNameInput');
    const subCategoryInput = doc.getElementById('subCategoryInput');
    const subCycleInput = doc.getElementById('subCycleInput');
    const subCostInput = doc.getElementById('subCostInput');
    const subRenewalInput = doc.getElementById('subRenewalInput');
    const subPaymentInput = doc.getElementById('subPaymentInput');
    const subNameError = doc.getElementById('subNameError');
    const subCostError = doc.getElementById('subCostError');
    const subCostHint = doc.getElementById('subCostHint');
    const subRenewalError = doc.getElementById('subRenewalError');
    const subPaymentError = doc.getElementById('subPaymentError');
    const builtinPickerSection = doc.getElementById('builtinPickerSection');
    const builtinCategoryGrid = doc.getElementById('builtinCategoryGrid');
    const builtinServicesPanel = doc.getElementById('builtinServicesPanel');
    const builtinServicesTitle = doc.getElementById('builtinServicesTitle');
    const builtinServiceGrid = doc.getElementById('builtinServiceGrid');
    const builtinSelectedHint = doc.getElementById('builtinSelectedHint');

    const deleteModal = doc.getElementById('deleteModal');
    const deleteModalMessage = doc.getElementById('deleteModalMessage');
    const confirmDeleteBtn = doc.getElementById('confirmDeleteBtn');

    const scannerModal = doc.getElementById('scannerModal');
    const scannerNeedsAuth = doc.getElementById('scannerNeedsAuth');
    const scannerAuthError = doc.getElementById('scannerAuthError');
    const scannerGoogleSignInBtn = doc.getElementById('scannerGoogleSignInBtn');
    const scannerLoading = doc.getElementById('scannerLoading');
    const scannerLoadingText = doc.getElementById('scannerLoadingText');
    const scannerErrorState = doc.getElementById('scannerErrorState');
    const scannerErrorMessage = doc.getElementById('scannerErrorMessage');
    const retryScanBtn = doc.getElementById('retryScanBtn');
    const scannerResults = doc.getElementById('scannerResults');
    const scannerConnectedAccount = doc.getElementById('scannerConnectedAccount');
    const rescanGmailBtn = doc.getElementById('rescanGmailBtn');
    const disconnectGmailBtn = doc.getElementById('disconnectGmailBtn');
    const verifiedReceiptsHeading = doc.getElementById('verifiedReceiptsHeading');
    const verifiedReceiptsList = doc.getElementById('verifiedReceiptsList');
    const scamAdsHeading = doc.getElementById('scamAdsHeading');
    const scamAdsList = doc.getElementById('scamAdsList');
    const spamToggleBtn = doc.getElementById('spamToggleBtn');
    const spamToggleLabel = doc.getElementById('spamToggleLabel');
    const spamToggleCaret = doc.getElementById('spamToggleCaret');
    const filteredSpamList = doc.getElementById('filteredSpamList');

    const dealModal = doc.getElementById('dealModal');
    const dealModalTitle = doc.getElementById('dealModalTitle');
    const dealModalBody = doc.getElementById('dealModalBody');

    const toastRegion = doc.getElementById('toastRegion');

    // Render User Identity Safely
    navUserName.textContent = session.fullName;
    navUserEmail.textContent = session.email;

    function showToast(message, variant = 'success') {
      const toast = doc.createElement('div');
      toast.className = `toast ${variant === 'warning' ? 'toast-warning' : 'toast-success'}`;
      toast.innerHTML = `
        <span>${Auth.sanitizeHTML(message)}</span>
        <button type="button" class="btn btn-ghost btn-sm" aria-label="Dismiss notification" style="min-height:28px;padding:2px 8px;">Dismiss</button>
      `;
      const dismissBtn = toast.querySelector('button');
      dismissBtn.addEventListener('click', () => toast.remove());
      toastRegion.appendChild(toast);

      globalScope.setTimeout(() => {
        if (toast.parentNode) {
          toast.remove();
        }
      }, 4200);
    }

    function openModal(modalEl) {
      modalEl.classList.remove('hidden');
      const focusTarget = modalEl.querySelector('input:not([type="hidden"]), select, button');
      if (focusTarget) {
        focusTarget.focus();
      }
    }

    function closeModal(modalEl) {
      modalEl.classList.add('hidden');
    }

    function persistSubscriptions() {
      const normalized = state.subscriptions.map((sub) => ({
        ...sub,
        status: evaluateSubscriptionStatus(sub),
      }));
      state.subscriptions = normalized;
      Auth.saveUserSubscriptions(session.email, normalized);
    }

    function renderRenewalBanner(kpis) {
      const expiring = kpis.expiringItems;
      if (!expiring.length) {
        renewalBanner.classList.add('hidden');
        renewalAlertItems.innerHTML = '';
        return;
      }

      renewalBanner.classList.remove('hidden');
      renewalBannerSummary.textContent = `${expiring.length} subscription${
        expiring.length === 1 ? '' : 's'
      } due within 3 days. Cancel before billing to avoid renewal charges.`;

      renewalAlertItems.innerHTML = expiring
        .map((item) => {
          const safeName = Auth.sanitizeHTML(item.serviceName);
          const safeDate = Auth.sanitizeHTML(item.renewalDate);
          const daysText = formatDaysLabel(item.daysRemaining, item.status);
          return `
            <div class="renewal-alert-item">
              <div class="renewal-alert-info">
                <div class="renewal-alert-name">${safeName}</div>
                <div class="renewal-alert-meta mono">
                  ${Auth.sanitizeHTML(daysText)} · ${formatCurrency(item.cost)} (${safeDate})
                </div>
              </div>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-action="quick-cancel"
                data-id="${Auth.sanitizeHTML(item.id)}"
                aria-label="Cancel ${safeName} now"
              >
                Cancel Now
              </button>
            </div>
          `;
        })
        .join('');
    }

    function renderKPIs(kpis) {
      kpiMonthlySpend.textContent = formatCurrency(kpis.monthlySpend);
      kpiAnnualSpend.textContent = formatCurrency(kpis.annualSpend);
      kpiActiveCount.textContent = String(kpis.activeCount);
      kpiNearingCount.textContent = String(kpis.nearingCount);
    }

    function getStatusBadgeMarkup(status) {
      if (status === 'Nearing Renewal') {
        return `<span class="status-badge status-badge-warning">Nearing Renewal</span>`;
      }
      if (status === 'Cancelled') {
        return `<span class="status-badge status-badge-cancelled">Cancelled</span>`;
      }
      return `<span class="status-badge status-badge-active">Active</span>`;
    }

    function renderSubscriptionList() {
      const query = state.search.trim().toLowerCase();
      const evaluated = state.subscriptions.map((sub) => {
        const status = evaluateSubscriptionStatus(sub);
        const daysRemaining = calculateDaysRemaining(sub.renewalDate);
        return { ...sub, status, daysRemaining };
      });

      const filtered = evaluated.filter((sub) => {
        const matchesFilter = state.filter === 'All' || sub.status === state.filter;
        const matchesSearch =
          !query ||
          String(sub.serviceName || '')
            .toLowerCase()
            .includes(query) ||
          String(sub.category || '')
            .toLowerCase()
            .includes(query) ||
          String(sub.paymentMethod || '')
            .toLowerCase()
            .includes(query);
        return matchesFilter && matchesSearch;
      });

      if (!filtered.length) {
        const hasAny = state.subscriptions.length > 0;
        subscriptionList.innerHTML = `
          <div class="empty-state">
            <h3>${hasAny ? 'No matching subscriptions' : 'No subscriptions tracked yet'}</h3>
            <p>${
              hasAny
                ? 'Try clearing your search term or switching the active status filter.'
                : 'Add your first subscription manually or scan your simulated email inbox to import receipts.'
            }</p>
            ${
              hasAny
                ? '<button type="button" id="resetFiltersBtn" class="btn btn-secondary btn-sm">Reset Filters</button>'
                : '<button type="button" id="emptyAddBtn" class="btn btn-primary btn-sm">+ Add Subscription</button>'
            }
          </div>
        `;
        const resetBtn = doc.getElementById('resetFiltersBtn');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            state.filter = 'All';
            state.search = '';
            searchInput.value = '';
            updateFilterButtons();
            renderSubscriptionList();
          });
        }
        const emptyAddBtn = doc.getElementById('emptyAddBtn');
        if (emptyAddBtn) {
          emptyAddBtn.addEventListener('click', openAddModal);
        }
        return;
      }

      subscriptionList.innerHTML = filtered
        .map((sub) => {
          const safeId = Auth.sanitizeHTML(sub.id);
          const safeName = Auth.sanitizeHTML(sub.serviceName);
          const safeCat = Auth.sanitizeHTML(sub.category);
          const safeCycle = Auth.sanitizeHTML(sub.billingCycle);
          const safeDate = Auth.sanitizeHTML(sub.renewalDate);
          const safePay = Auth.sanitizeHTML(sub.paymentMethod);
          const daysLabel = Auth.sanitizeHTML(formatDaysLabel(sub.daysRemaining, sub.status));
          const monthlyNorm = normalizeMonthlyCost(sub);
          const cycleNote =
            sub.billingCycle === 'Yearly'
              ? `${formatCurrency(monthlyNorm)}/mo equiv.`
              : 'Billed monthly';

          return `
            <article class="subscription-item ${sub.status === 'Cancelled' ? 'is-cancelled' : ''}" data-sub-id="${safeId}">
              <div class="sub-main">
                <div class="sub-title-row">
                  <h3 class="sub-name">${safeName}</h3>
                  ${getStatusBadgeMarkup(sub.status)}
                </div>
                <div class="sub-meta">
                  <span>${safeCat} · ${safePay}</span>
                  <span class="sub-meta-sep" aria-hidden="true">·</span>
                  <span class="mono">${safeDate} (${daysLabel})</span>
                </div>
              </div>

              <div class="sub-right">
                <div class="sub-pricing">
                  <span class="sub-amount mono">${formatCurrency(sub.cost)}<span style="font-size:0.78rem;font-weight:500;color:var(--text-muted);"> / ${safeCycle === 'Yearly' ? 'yr' : 'mo'}</span></span>
                  <span class="sub-cycle-note mono">${cycleNote}</span>
                </div>

                <div class="sub-actions">
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    data-action="edit"
                    data-id="${safeId}"
                    aria-label="Edit ${safeName}"
                  >
                    Edit
                  </button>
                  ${
                    sub.status === 'Cancelled'
                      ? `<button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          data-action="reactivate"
                          data-id="${safeId}"
                          aria-label="Reactivate ${safeName}"
                        >
                          Reactivate
                        </button>`
                      : `<button
                          type="button"
                          class="btn btn-danger btn-sm"
                          data-action="cancel"
                          data-id="${safeId}"
                          aria-label="Cancel ${safeName}"
                        >
                          Cancel
                        </button>`
                  }
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    data-action="delete"
                    data-id="${safeId}"
                    aria-label="Delete ${safeName}"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join('');
    }

    function renderCategoryChart() {
      const breakdown = getCategoryBreakdown(state.subscriptions);

      if (!breakdown.labels.length) {
        categoryCanvas.classList.add('hidden');
        chartEmptyState.classList.remove('hidden');
        if (state.chartInstance) {
          state.chartInstance.destroy();
          state.chartInstance = null;
        }
        return;
      }

      categoryCanvas.classList.remove('hidden');
      chartEmptyState.classList.add('hidden');

      if (typeof globalScope.Chart !== 'function') {
        return;
      }

      const totalMonthly = breakdown.values.reduce((a, b) => a + b, 0);

      if (state.chartInstance) {
        state.chartInstance.data.labels = breakdown.labels;
        state.chartInstance.data.datasets[0].data = breakdown.values;
        state.chartInstance.data.datasets[0].backgroundColor = breakdown.colors;
        state.chartInstance.update();
        return;
      }

      state.chartInstance = new globalScope.Chart(categoryCanvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: breakdown.labels,
          datasets: [
            {
              data: breakdown.values,
              backgroundColor: breakdown.colors,
              borderColor: 'rgba(15, 23, 42, 0.9)',
              borderWidth: 2,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: '#cbd5e1',
                padding: 16,
                usePointStyle: true,
                pointStyle: 'circle',
                font: {
                  family: "'Plus Jakarta Sans', sans-serif",
                  size: 12,
                  weight: '600',
                },
              },
            },
            tooltip: {
              backgroundColor: 'rgba(15, 23, 42, 0.95)',
              titleColor: '#f8fafc',
              bodyColor: '#e2e8f0',
              borderColor: 'rgba(255, 255, 255, 0.16)',
              borderWidth: 1,
              padding: 12,
              callbacks: {
                label(ctx) {
                  const val = Number(ctx.parsed) || 0;
                  const pct = totalMonthly > 0 ? ((val / totalMonthly) * 100).toFixed(1) : '0.0';
                  return ` ${ctx.label}: $${val.toFixed(2)}/mo (${pct}%)`;
                },
              },
            },
          },
        },
      });
    }

    function renderRecommendations() {
      const deals = generateAffiliateRecommendations(state.subscriptions);
      recommendationsList.innerHTML = deals
        .map((deal) => {
          const isClaimed = state.claimedDeals.has(deal.id);
          return `
            <article class="deal-card">
              <div class="deal-header">
                <h3 class="deal-title">${Auth.sanitizeHTML(deal.title)}</h3>
                <span class="deal-savings mono">${Auth.sanitizeHTML(deal.savingsLabel)}</span>
              </div>
              <p class="deal-description">${Auth.sanitizeHTML(deal.description)}</p>
              <div class="deal-footer">
                <span class="deal-partner">${Auth.sanitizeHTML(deal.partner)} · ${Auth.sanitizeHTML(deal.annualSavings)}</span>
                <button
                  type="button"
                  class="btn ${isClaimed ? 'btn-secondary' : 'btn-primary'} btn-sm"
                  data-action="claim-deal"
                  data-deal-id="${Auth.sanitizeHTML(deal.id)}"
                >
                  ${isClaimed ? 'Offer Claimed' : 'Claim Deal'}
                </button>
              </div>
            </article>
          `;
        })
        .join('');
    }

    function renderAll() {
      persistSubscriptions();
      const kpis = calculateKPIs(state.subscriptions);
      renderRenewalBanner(kpis);
      renderKPIs(kpis);
      renderSubscriptionList();
      renderCategoryChart();
      renderRecommendations();
    }

    function updateFilterButtons() {
      filterBtns.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.filter === state.filter);
      });
    }

    function clearSubFormErrors() {
      for (const el of [subNameError, subCostError, subRenewalError, subPaymentError]) {
        el.textContent = '';
      }
      for (const inp of [subNameInput, subCostInput, subRenewalInput, subPaymentInput]) {
        inp.classList.remove('is-invalid');
      }
    }

    function updateSubCostHint() {
      if (!subCostHint) return;
      const val = Number(subCostInput.value);
      if (!subCostInput.value || !Number.isFinite(val) || val <= 0) {
        subCostHint.textContent = '';
        return;
      }
      const cycle = subCycleInput.value === 'Yearly' ? 'Yearly' : 'Monthly';
      const matchedSvc = findBuiltinServiceByIdOrName(
        state.activeBuiltinServiceId,
        subNameInput.value
      );
      if (cycle === 'Yearly') {
        const monthlyEq = matchedSvc
          ? getBuiltinServiceCostForCycle(matchedSvc, 'Monthly')
          : val / 12;
        const matchedCatalog =
          matchedSvc &&
          Math.abs(val - (getBuiltinServiceCostForCycle(matchedSvc, 'Yearly') || 0)) < 0.015;
        subCostHint.textContent = matchedCatalog
          ? `Catalog yearly plan · Monthly plan: ${formatCurrency(monthlyEq)}/mo`
          : `Equals ${formatCurrency(val / 12)}/mo`;
      } else {
        const yearlyEq = matchedSvc
          ? getBuiltinServiceCostForCycle(matchedSvc, 'Yearly')
          : val * 12;
        const matchedCatalog =
          matchedSvc &&
          Math.abs(val - (getBuiltinServiceCostForCycle(matchedSvc, 'Monthly') || 0)) < 0.015;
        subCostHint.textContent = matchedCatalog
          ? `Catalog monthly plan · Yearly plan: ${formatCurrency(yearlyEq)}/yr`
          : `Equals ${formatCurrency(val * 12)}/yr`;
      }
    }

    function getBuiltinCategories() {
      return Array.isArray(BuiltinCatalog?.BUILTIN_SUBSCRIPTION_CATALOG)
        ? BuiltinCatalog.BUILTIN_SUBSCRIPTION_CATALOG
        : [];
    }

    function renderBuiltinCategories() {
      if (!builtinCategoryGrid) return;
      const categories = getBuiltinCategories();
      builtinCategoryGrid.innerHTML = categories
        .map((cat) => {
          const isActive = state.activeBuiltinCategoryId === cat.id;
          const iconSvg =
            typeof BuiltinCatalog?.getBuiltinCategoryIconSvg === 'function'
              ? BuiltinCatalog.getBuiltinCategoryIconSvg(cat.id)
              : '';
          return `
            <button
              type="button"
              class="builtin-cat-btn ${isActive ? 'is-active' : ''}"
              data-category-id="${Auth.sanitizeHTML(cat.id)}"
              aria-pressed="${isActive ? 'true' : 'false'}"
            >
              <span class="builtin-cat-icon">${iconSvg}</span>
              <span class="builtin-cat-label">${Auth.sanitizeHTML(cat.name)}</span>
            </button>
          `;
        })
        .join('');
    }

    function renderBuiltinServices() {
      if (!builtinServicesPanel || !builtinServiceGrid || !builtinServicesTitle) return;
      const categories = getBuiltinCategories();
      const activeCat = categories.find((cat) => cat.id === state.activeBuiltinCategoryId);

      if (!activeCat) {
        builtinServicesPanel.classList.add('hidden');
        builtinServiceGrid.innerHTML = '';
        builtinServicesTitle.textContent = '';
        return;
      }

      builtinServicesPanel.classList.remove('hidden');
      builtinServicesTitle.textContent = `${activeCat.name} (${activeCat.services.length} services)`;

      builtinServiceGrid.innerHTML = activeCat.services
        .map((svc) => {
          const isSelected = state.activeBuiltinServiceId === svc.id;
          const logoSvg =
            typeof BuiltinCatalog?.getBuiltinServiceLogoSvg === 'function'
              ? BuiltinCatalog.getBuiltinServiceLogoSvg(svc)
              : '';
          const monthlyPrice = getBuiltinServiceCostForCycle(svc, 'Monthly');
          const yearlyPrice = getBuiltinServiceCostForCycle(svc, 'Yearly');
          return `
            <button
              type="button"
              class="builtin-service-btn ${isSelected ? 'is-selected' : ''}"
              data-service-id="${Auth.sanitizeHTML(svc.id)}"
              aria-pressed="${isSelected ? 'true' : 'false'}"
            >
              ${logoSvg}
              <span class="builtin-service-meta">
                <span class="builtin-service-name">${Auth.sanitizeHTML(svc.name)}</span>
                <span class="builtin-service-price mono">${formatCurrency(monthlyPrice)}/mo · ${formatCurrency(yearlyPrice)}/yr</span>
              </span>
            </button>
          `;
        })
        .join('');
    }

    function openAddModal() {
      clearSubFormErrors();
      subModalTitle.textContent = 'Add Subscription';
      subIdInput.value = '';
      subNameInput.value = '';
      subCategoryInput.value = 'Entertainment';
      subCycleInput.value = 'Monthly';
      subCostInput.value = '';
      subRenewalInput.value = Auth.getRelativeDateString(14);
      subPaymentInput.value = '';
      state.activeBuiltinCategoryId = null;
      state.activeBuiltinServiceId = null;
      state.lastSubCycle = 'Monthly';
      state.userToggledCycle = false;
      state.customCostAnchor = null;
      state.customCostAnchorCycle = null;
      if (builtinPickerSection) {
        builtinPickerSection.classList.remove('hidden');
      }
      if (builtinSelectedHint) {
        builtinSelectedHint.classList.add('hidden');
        builtinSelectedHint.textContent = '';
      }
      renderBuiltinCategories();
      renderBuiltinServices();
      updateSubCostHint();
      openModal(subModal);
    }

    function openEditModal(id) {
      const target = state.subscriptions.find((s) => s.id === id);
      if (!target) return;
      clearSubFormErrors();
      subModalTitle.textContent = 'Edit Subscription';
      subIdInput.value = target.id;
      subNameInput.value = target.serviceName;
      subCategoryInput.value = target.category;
      const targetCycle = target.billingCycle === 'Yearly' ? 'Yearly' : 'Monthly';
      subCycleInput.value = targetCycle;
      subCostInput.value = Number(target.cost).toFixed(2);
      subRenewalInput.value = target.renewalDate;
      subPaymentInput.value = target.paymentMethod;
      state.activeBuiltinCategoryId = null;
      state.activeBuiltinServiceId = null;
      state.lastSubCycle = targetCycle;
      state.userToggledCycle = true;
      state.customCostAnchor = Number(target.cost) > 0 ? Number(target.cost) : null;
      state.customCostAnchorCycle = targetCycle;
      if (builtinPickerSection) {
        builtinPickerSection.classList.add('hidden');
      }
      if (builtinSelectedHint) {
        builtinSelectedHint.classList.add('hidden');
        builtinSelectedHint.textContent = '';
      }
      updateSubCostHint();
      openModal(subModal);
    }

    function cancelSubscriptionById(id) {
      const idx = state.subscriptions.findIndex((s) => s.id === id);
      if (idx === -1) return;
      const target = state.subscriptions[idx];
      state.subscriptions[idx] = {
        ...target,
        manuallyCancelled: true,
        status: 'Cancelled',
      };
      renderAll();
      if (typeof Auth.cancelCloudSubscription === 'function') {
        Auth.cancelCloudSubscription(session, id).catch(() => {
          showToast('Saved locally; cloud sync will retry on next sign-in.', 'warning');
        });
      }
      showToast(`${target.serviceName} has been cancelled. Alerts and totals updated.`, 'warning');
    }

    function reactivateSubscriptionById(id) {
      const idx = state.subscriptions.findIndex((s) => s.id === id);
      if (idx === -1) return;
      const target = state.subscriptions[idx];
      const nextStatus = evaluateSubscriptionStatus({ ...target, manuallyCancelled: false });
      state.subscriptions[idx] = {
        ...target,
        manuallyCancelled: false,
        status: nextStatus,
      };
      renderAll();
      if (typeof Auth.reactivateCloudSubscription === 'function') {
        Auth.reactivateCloudSubscription(session, id, nextStatus).catch(() => {
          showToast('Saved locally; cloud sync will retry on next sign-in.', 'warning');
        });
      }
      showToast(`${target.serviceName} reactivated.`, 'success');
    }

    function openDeleteModal(id) {
      const target = state.subscriptions.find((s) => s.id === id);
      if (!target) return;
      state.pendingDeleteId = id;
      deleteModalMessage.innerHTML = `Are you sure you want to permanently remove <strong>${Auth.sanitizeHTML(
        target.serviceName
      )}</strong> from your tracked subscriptions?`;
      openModal(deleteModal);
    }

    function setScannerView(viewName) {
      scannerNeedsAuth.classList.toggle('hidden', viewName !== 'auth');
      scannerLoading.classList.toggle('hidden', viewName !== 'loading');
      scannerErrorState.classList.toggle('hidden', viewName !== 'error');
      scannerResults.classList.toggle('hidden', viewName !== 'results');
    }

    function renderScannerContents() {
      const verifiedReceipts = state.scannedReceipts;
      const possibleScamAds = state.possibleScamAds || [];
      const filteredSpam = state.filteredSpam;

      const rescuedCount = verifiedReceipts.filter((e) => e.foundInSpam).length;

      scannerConnectedAccount.textContent = state.connectedGmailAddress
        ? `Connected: ${state.connectedGmailAddress} (${state.scannedTotal} emails scanned across Inbox & Spam)`
        : `Connected to Gmail (${state.scannedTotal} emails scanned across Inbox & Spam)`;

      verifiedReceiptsHeading.textContent =
        rescuedCount > 0
          ? `Verified Receipts & Hidden Renewals (${verifiedReceipts.length} · ${rescuedCount} rescued from Spam)`
          : `Verified Receipts & Hidden Renewals (${verifiedReceipts.length})`;

      if (!verifiedReceipts.length) {
        verifiedReceiptsList.innerHTML = `
          <div class="empty-state" style="padding: 24px 16px;">
            <h3>No subscription receipts or renewals found</h3>
            <p>Scanned ${state.scannedTotal} recent messages across your Inbox and Spam folders with no verified renewal notices.</p>
          </div>
        `;
      } else {
        verifiedReceiptsList.innerHTML = verifiedReceipts
          .map((email) => {
            const parsed = email.parsedSubscription;
            const info = parsed || email.renewalNotice || {
              serviceName: email.subject,
              category: 'Software',
              billingCycle: 'Monthly',
              renewalDate: Auth.getRelativeDateString(7),
            };
            const alreadyTracked =
              state.importedReceiptIds.has(email.id) ||
              state.subscriptions.some(
                (s) =>
                  s.serviceName.toLowerCase() === info.serviceName.toLowerCase() &&
                  evaluateSubscriptionStatus(s) !== 'Cancelled'
              );

            const priceDisplay = parsed
              ? `${formatCurrency(parsed.cost)}/${parsed.billingCycle === 'Yearly' ? 'yr' : 'mo'}`
              : 'Renewal Reminder';

            const originFlags = [];
            if (email.foundInSpam) originFlags.push('Found in Spam');
            if (email.isRenewalNotice) originFlags.push('Renewal Notice');
            const originMarkup = originFlags.length
              ? `<span class="receipt-flag">${Auth.sanitizeHTML(originFlags.join(' · '))}</span>`
              : '';

            const actionButton = parsed
              ? `<button
                  type="button"
                  class="btn ${alreadyTracked ? 'btn-secondary' : 'btn-primary'} btn-sm"
                  data-action="import-receipt"
                  data-email-id="${Auth.sanitizeHTML(email.id)}"
                  ${alreadyTracked ? 'disabled' : ''}
                >
                  ${alreadyTracked ? 'Imported' : '1-Click Import'}
                </button>`
              : `<button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="review-renewal"
                  data-email-id="${Auth.sanitizeHTML(email.id)}"
                  ${alreadyTracked ? 'disabled' : ''}
                >
                  ${alreadyTracked ? 'Tracked' : 'Review & Add'}
                </button>`;

            return `
              <div class="receipt-row ${email.foundInSpam ? 'receipt-row-rescued' : ''}">
                <div class="receipt-info">
                  <div class="receipt-subject">
                    ${Auth.sanitizeHTML(info.serviceName)} — <span class="mono">${Auth.sanitizeHTML(priceDisplay)}</span>
                  </div>
                  ${originMarkup}
                  <div class="receipt-meta">
                    ${Auth.sanitizeHTML(email.subject)} · ${Auth.sanitizeHTML(info.category)} · Renews ${Auth.sanitizeHTML(
                      info.renewalDate
                    )} · ${Auth.sanitizeHTML(email.dateLabel)}
                  </div>
                </div>
                ${actionButton}
              </div>
            `;
          })
          .join('');
      }

      if (scamAdsHeading && scamAdsList) {
        scamAdsHeading.textContent = `Possible Scam Ads & Phishing Alerts (${possibleScamAds.length})`;
        if (!possibleScamAds.length) {
          scamAdsList.innerHTML = `
            <div class="scam-empty">
              No suspicious scam ads or fake renewal phishing messages detected in this scan.
            </div>
          `;
        } else {
          scamAdsList.innerHTML = possibleScamAds
            .map((email) => {
              const reasonsText = (email.scamReasons || ['Suspicious ad signal']).join(' · ');
              return `
                <div class="scam-row">
                  <div class="scam-info">
                    <div class="scam-subject">${Auth.sanitizeHTML(email.subject)}</div>
                    <div class="scam-reasons">${Auth.sanitizeHTML(reasonsText)}</div>
                    <div class="scam-meta mono">
                      ${Auth.sanitizeHTML(email.folderLabel || 'Spam')} · ${Auth.sanitizeHTML(
                        email.sender
                      )} · ${Auth.sanitizeHTML(email.dateLabel)}
                    </div>
                  </div>
                </div>
              `;
            })
            .join('');
        }
      }

      spamToggleLabel.textContent = `Filtered Marketing & Non-Receipts (${filteredSpam.length})`;
      if (!filteredSpam.length) {
        filteredSpamList.innerHTML = `<div class="spam-row"><span>No marketing or non-receipt messages filtered.</span></div>`;
      } else {
        filteredSpamList.innerHTML = filteredSpam
          .map(
            (email) => `
            <div class="spam-row">
              <span>${Auth.sanitizeHTML(email.subject)}</span>
              <span class="mono">${Auth.sanitizeHTML(email.folderLabel || 'Inbox')} · ${Auth.sanitizeHTML(email.sender)}</span>
            </div>
          `
          )
          .join('');
      }
    }

    async function runRealGmailScan() {
      const token = Auth.getGmailAccessToken();
      if (!token) {
        scannerAuthError.classList.add('hidden');
        setScannerView('auth');
        return;
      }

      scannerLoadingText.textContent = 'Scanning Inbox & Spam for renewals and scam ads...';
      setScannerView('loading');
      filteredSpamList.classList.add('hidden');
      spamToggleBtn.setAttribute('aria-expanded', 'false');
      spamToggleCaret.textContent = 'Show';

      try {
        const result = await fetchAndScanGmailInbox(token);
        state.scannedReceipts = result.verifiedReceipts || [];
        state.possibleScamAds = result.possibleScamAds || [];
        state.filteredSpam = result.filteredSpam || [];
        state.scannedTotal = result.totalScanned || 0;
        state.connectedGmailAddress = result.emailAddress || '';
        renderScannerContents();
        setScannerView('results');
      } catch (err) {
        if (err?.isAuthError) {
          Auth.clearGmailAccessToken();
          scannerAuthError.textContent = err.message;
          scannerAuthError.classList.remove('hidden');
          setScannerView('auth');
          return;
        }
        scannerErrorMessage.textContent =
          err?.message || 'Unable to scan Gmail messages right now. Please try again.';
        setScannerView('error');
      }
    }

    function openScannerModal() {
      openModal(scannerModal);
      runRealGmailScan();
    }

    // Event Listeners
    logoutBtn.addEventListener('click', () => {
      Auth.logoutUser();
    });

    addSubBtn.addEventListener('click', openAddModal);
    scanReceiptsBtn.addEventListener('click', openScannerModal);

    if (builtinCategoryGrid) {
      builtinCategoryGrid.addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-category-id]');
        if (!btn) return;
        const categoryId = btn.dataset.categoryId;
        state.activeBuiltinCategoryId = categoryId;
        state.activeBuiltinServiceId = null;
        if (builtinSelectedHint) {
          builtinSelectedHint.classList.add('hidden');
          builtinSelectedHint.textContent = '';
        }
        renderBuiltinCategories();
        renderBuiltinServices();
      });
    }

    if (builtinServiceGrid) {
      builtinServiceGrid.addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-service-id]');
        if (!btn) return;
        const activeCat = getBuiltinCategories().find((cat) => cat.id === state.activeBuiltinCategoryId);
        if (!activeCat) return;
        const svc = activeCat.services.find((item) => item.id === btn.dataset.serviceId);
        if (!svc) return;

        state.activeBuiltinServiceId = svc.id;
        const chosenCycle = state.userToggledCycle
          ? (subCycleInput.value === 'Yearly' ? 'Yearly' : 'Monthly')
          : (svc.billingCycle === 'Yearly' ? 'Yearly' : 'Monthly');
        const chosenCost = getBuiltinServiceCostForCycle(svc, chosenCycle);
        subNameInput.value = svc.name;
        subCategoryInput.value = CATEGORIES.includes(svc.category) ? svc.category : 'Software';
        subCycleInput.value = chosenCycle;
        state.lastSubCycle = chosenCycle;
        subCostInput.value = Number(chosenCost).toFixed(2);
        state.customCostAnchor = chosenCost;
        state.customCostAnchorCycle = chosenCycle;
        clearSubFormErrors();
        renderBuiltinServices();
        updateSubCostHint();

        if (builtinSelectedHint) {
          const cycleSuffix = chosenCycle === 'Yearly' ? 'yr' : 'mo';
          builtinSelectedHint.textContent = `Pre-filled ${svc.name} (${formatCurrency(chosenCost)}/${cycleSuffix}). Confirm renewal date & payment method below to save.`;
          builtinSelectedHint.classList.remove('hidden');
        }

        if (!subPaymentInput.value.trim()) {
          subPaymentInput.focus();
        }
      });
    }

    subCycleInput.addEventListener('change', () => {
      const fromCycle = state.lastSubCycle === 'Yearly' ? 'Yearly' : 'Monthly';
      const toCycle = subCycleInput.value === 'Yearly' ? 'Yearly' : 'Monthly';
      state.userToggledCycle = true;

      const currentNumeric = Number(subCostInput.value);
      if (
        state.customCostAnchor === null &&
        subCostInput.value !== '' &&
        Number.isFinite(currentNumeric) &&
        currentNumeric > 0
      ) {
        state.customCostAnchor = currentNumeric;
        state.customCostAnchorCycle = fromCycle;
      }

      const matchedSvc = findBuiltinServiceByIdOrName(
        state.activeBuiltinServiceId,
        subNameInput.value
      );
      const nextCost = resolveCostForBillingCycleChange({
        currentCost: subCostInput.value,
        fromCycle,
        toCycle,
        builtinService: matchedSvc,
        anchorCost: state.customCostAnchor,
        anchorCycle: state.customCostAnchorCycle,
      });

      if (nextCost !== null) {
        subCostInput.value = nextCost.toFixed(2);
        subCostInput.classList.remove('is-invalid');
        subCostError.textContent = '';
        if (builtinSelectedHint && matchedSvc && !builtinSelectedHint.classList.contains('hidden')) {
          const cycleSuffix = toCycle === 'Yearly' ? 'yr' : 'mo';
          builtinSelectedHint.textContent = `Pre-filled ${matchedSvc.name} (${formatCurrency(nextCost)}/${cycleSuffix}). Confirm renewal date & payment method below to save.`;
        }
      }

      state.lastSubCycle = toCycle;
      updateSubCostHint();
    });

    subNameInput.addEventListener('input', () => {
      if (state.activeBuiltinServiceId) {
        const activeSvc = findBuiltinServiceByIdOrName(state.activeBuiltinServiceId, null);
        if (!activeSvc || activeSvc.name.trim().toLowerCase() !== subNameInput.value.trim().toLowerCase()) {
          state.activeBuiltinServiceId = null;
          if (builtinSelectedHint) {
            builtinSelectedHint.classList.add('hidden');
            builtinSelectedHint.textContent = '';
          }
          renderBuiltinServices();
        }
      }
      updateSubCostHint();
    });

    subCostInput.addEventListener('input', () => {
      const val = Number(subCostInput.value);
      if (subCostInput.value !== '' && Number.isFinite(val) && val > 0) {
        state.customCostAnchor = val;
        state.customCostAnchorCycle = subCycleInput.value === 'Yearly' ? 'Yearly' : 'Monthly';
      } else {
        state.customCostAnchor = null;
        state.customCostAnchorCycle = null;
      }
      updateSubCostHint();
    });

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.filter || 'All';
        updateFilterButtons();
        renderSubscriptionList();
      });
    });

    searchInput.addEventListener('input', (event) => {
      state.search = event.target.value;
      renderSubscriptionList();
    });

    // Event Delegation for Subscription List
    subscriptionList.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;

      if (action === 'edit') openEditModal(id);
      else if (action === 'cancel') cancelSubscriptionById(id);
      else if (action === 'reactivate') reactivateSubscriptionById(id);
      else if (action === 'delete') openDeleteModal(id);
    });

    // Event Delegation for Renewal Alert Banner Quick Cancel
    renewalAlertItems.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action="quick-cancel"]');
      if (!btn) return;
      cancelSubscriptionById(btn.dataset.id);
    });

    // Gmail Scanner Auth & Scan Actions
    scannerGoogleSignInBtn.addEventListener('click', async () => {
      scannerAuthError.classList.add('hidden');
      scannerGoogleSignInBtn.disabled = true;
      try {
        await Auth.googleSignInForGmail();
        await runRealGmailScan();
      } catch (err) {
        const msg =
          err?.code === 'auth/popup-closed-by-user'
            ? 'Google sign-in was cancelled. Click Sign in with Google to authorize Gmail scanning.'
            : err?.message || 'Unable to authorize Gmail access.';
        scannerAuthError.textContent = msg;
        scannerAuthError.classList.remove('hidden');
      } finally {
        scannerGoogleSignInBtn.disabled = false;
      }
    });

    rescanGmailBtn.addEventListener('click', () => {
      runRealGmailScan();
    });

    retryScanBtn.addEventListener('click', () => {
      runRealGmailScan();
    });

    disconnectGmailBtn.addEventListener('click', async () => {
      await Auth.disconnectGmail();
      state.scannedReceipts = [];
      state.possibleScamAds = [];
      state.filteredSpam = [];
      state.scannedTotal = 0;
      state.connectedGmailAddress = '';
      scannerAuthError.classList.add('hidden');
      setScannerView('auth');
      showToast('Disconnected Gmail inbox.', 'warning');
    });

    // Event Delegation for Email Receipt Import & Hidden Renewal Review
    verifiedReceiptsList.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn || btn.disabled) return;
      const action = btn.dataset.action;
      const emailId = btn.dataset.emailId;
      const email = state.scannedReceipts.find((item) => item.id === emailId);
      if (!email) return;

      if (action === 'review-renewal') {
        const notice = email.renewalNotice || {};
        closeModal(scannerModal);
        openAddModal();
        subNameInput.value = notice.serviceName || '';
        subCategoryInput.value = CATEGORIES.includes(notice.category) ? notice.category : 'Software';
        subCycleInput.value = notice.billingCycle === 'Yearly' ? 'Yearly' : 'Monthly';
        state.lastSubCycle = subCycleInput.value;
        subRenewalInput.value = notice.renewalDate || Auth.getRelativeDateString(7);
        subPaymentInput.value = notice.paymentMethod || 'Gmail Renewal';
        updateSubCostHint();
        subCostInput.focus();
        return;
      }

      if (action !== 'import-receipt' || !email.parsedSubscription) return;

      const parsed = email.parsedSubscription;
      const renewalDate =
        parsed.renewalDate || Auth.getRelativeDateString(parsed.daysUntilRenewal || 14);
      const newSub = {
        id: `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        serviceName: parsed.serviceName,
        category: parsed.category,
        cost: parsed.cost,
        billingCycle: parsed.billingCycle,
        renewalDate,
        paymentMethod: parsed.paymentMethod,
        manuallyCancelled: false,
      };
      newSub.status = evaluateSubscriptionStatus(newSub);

      state.subscriptions.unshift(newSub);
      state.importedReceiptIds.add(email.id);
      renderAll();
      renderScannerContents();
      if (typeof Auth.saveCloudSubscription === 'function') {
        Auth.saveCloudSubscription(session, newSub).catch(() => {
          showToast('Imported locally; cloud sync will retry on next sign-in.', 'warning');
        });
      }
      showToast(
        `Imported ${parsed.serviceName} (${formatCurrency(parsed.cost)}/${parsed.billingCycle === 'Yearly' ? 'yr' : 'mo'}).`,
        'success'
      );
    });

    spamToggleBtn.addEventListener('click', () => {
      const expanded = spamToggleBtn.getAttribute('aria-expanded') === 'true';
      spamToggleBtn.setAttribute('aria-expanded', String(!expanded));
      filteredSpamList.classList.toggle('hidden', expanded);
      spamToggleCaret.textContent = expanded ? 'Show' : 'Hide';
    });

    // Event Delegation for Affiliate Deals
    recommendationsList.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action="claim-deal"]');
      if (!btn) return;
      const dealId = btn.dataset.dealId;
      const deals = generateAffiliateRecommendations(state.subscriptions);
      const deal = deals.find((d) => d.id === dealId);
      if (!deal) return;

      state.claimedDeals.add(deal.id);
      renderRecommendations();

      dealModalTitle.textContent = deal.title;
      dealModalBody.innerHTML = `
        <p style="margin:0;color:var(--text-secondary);">
          ${Auth.sanitizeHTML(deal.description)}
        </p>
        <div class="demo-helper">
          <div class="demo-credentials-row">
            <span>Estimated Savings:</span>
            <strong class="mono" style="color:#6ee7b7;">${Auth.sanitizeHTML(deal.savingsLabel)} (${Auth.sanitizeHTML(deal.annualSavings)})</strong>
          </div>
          <div class="demo-credentials-row">
            <span>Partner Code:</span>
            <strong class="mono">${Auth.sanitizeHTML(deal.promoCode)}</strong>
          </div>
        </div>
      `;
      openModal(dealModal);
      showToast(`Applied partner offer: ${deal.title}`, 'success');
    });

    // Add/Edit Subscription Submit
    subForm.addEventListener('submit', (event) => {
      event.preventDefault();
      clearSubFormErrors();

      const id = subIdInput.value.trim();
      const serviceName = subNameInput.value.trim();
      const category = subCategoryInput.value;
      const billingCycle = subCycleInput.value;
      const cost = Number(subCostInput.value);
      const renewalDate = subRenewalInput.value;
      const paymentMethod = subPaymentInput.value.trim();

      let invalid = false;
      if (!serviceName) {
        subNameInput.classList.add('is-invalid');
        subNameError.textContent = 'Service name is required.';
        invalid = true;
      }
      if (!Number.isFinite(cost) || cost <= 0) {
        subCostInput.classList.add('is-invalid');
        subCostError.textContent = 'Enter a positive cost amount.';
        invalid = true;
      }
      if (!parseLocalISODate(renewalDate)) {
        subRenewalInput.classList.add('is-invalid');
        subRenewalError.textContent = 'Choose a valid renewal date.';
        invalid = true;
      }
      if (!paymentMethod) {
        subPaymentInput.classList.add('is-invalid');
        subPaymentError.textContent = 'Payment method is required.';
        invalid = true;
      }

      if (invalid) return;

      if (id) {
        const idx = state.subscriptions.findIndex((s) => s.id === id);
        if (idx !== -1) {
          const existing = state.subscriptions[idx];
          const updated = {
            ...existing,
            serviceName,
            category,
            billingCycle,
            cost: Number(cost.toFixed(2)),
            renewalDate,
            paymentMethod,
          };
          updated.status = evaluateSubscriptionStatus(updated);
          state.subscriptions[idx] = updated;
          if (typeof Auth.saveCloudSubscription === 'function') {
            Auth.saveCloudSubscription(session, updated).catch(() => {
              showToast('Saved locally; cloud sync will retry on next sign-in.', 'warning');
            });
          }
          showToast(`Updated ${serviceName}.`, 'success');
        }
      } else {
        const created = {
          id: `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          serviceName,
          category,
          billingCycle,
          cost: Number(cost.toFixed(2)),
          renewalDate,
          paymentMethod,
          manuallyCancelled: false,
        };
        created.status = evaluateSubscriptionStatus(created);
        state.subscriptions.unshift(created);
        if (typeof Auth.saveCloudSubscription === 'function') {
          Auth.saveCloudSubscription(session, created).catch(() => {
            showToast('Saved locally; cloud sync will retry on next sign-in.', 'warning');
          });
        }
        showToast(`Added ${serviceName} to your tracked plans.`, 'success');
      }

      closeModal(subModal);
      renderAll();
    });

    confirmDeleteBtn.addEventListener('click', () => {
      if (!state.pendingDeleteId) return;
      const targetId = state.pendingDeleteId;
      const target = state.subscriptions.find((s) => s.id === targetId);
      state.subscriptions = state.subscriptions.filter((s) => s.id !== targetId);
      state.pendingDeleteId = null;
      closeModal(deleteModal);
      renderAll();
      if (typeof Auth.deleteCloudSubscription === 'function') {
        Auth.deleteCloudSubscription(session, targetId).catch(() => {
          showToast('Removed locally; cloud sync will retry on next sign-in.', 'warning');
        });
      }
      if (target) {
        showToast(`Deleted ${target.serviceName}.`, 'warning');
      }
    });

    // Modal Closing Controls (Buttons, Backdrop, Escape)
    doc.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modalId = btn.dataset.closeModal;
        const modal = doc.getElementById(modalId);
        if (modal) closeModal(modal);
      });
    });

    for (const modal of [subModal, deleteModal, scannerModal, dealModal]) {
      modal.addEventListener('click', (event) => {
        if (event.target === modal) {
          closeModal(modal);
        }
      });
    }

    doc.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      for (const modal of [subModal, deleteModal, scannerModal, dealModal]) {
        if (!modal.classList.contains('hidden')) {
          closeModal(modal);
        }
      }
    });

    // Initial Dashboard Render + One-Time Cloud Firestore Sync for Google Sessions
    renderAll();
    if (typeof Auth.isCloudSession === 'function' && Auth.isCloudSession(session)) {
      Auth.loadCloudSubscriptions(session)
        .then((cloudSubs) => {
          if (Array.isArray(cloudSubs)) {
            state.subscriptions = cloudSubs;
            renderAll();
          }
        })
        .catch(() => {
          showToast('Could not refresh cloud subscriptions right now.', 'warning');
        });
    }
  }

  /* ==========================================================================
     Free Alternatives & Open-Source Tools Directory
     ========================================================================== */
  const ALTERNATIVE_CATEGORIES = [
    'AI Models',
    'Creative & Software',
    'Developer & Productivity',
    'Cloud & Hosting',
    'Education & Learning',
    'Media & Privacy',
  ];

  const FREE_ALTERNATIVES_CATALOG = [
    // AI Models
    {
      id: 'alt_ollama',
      name: 'Ollama',
      category: 'AI Models',
      dashboardCategory: 'Software',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['ChatGPT Plus', 'Claude Pro', 'OpenAI'],
      description: 'Run open-weight LLMs (Llama, Mistral, Gemma, Qwen) locally on your own machine with zero monthly API fees.',
      url: 'https://ollama.com',
    },
    {
      id: 'alt_huggingchat',
      name: 'HuggingChat',
      category: 'AI Models',
      dashboardCategory: 'Software',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['ChatGPT Plus', 'Poe', 'Claude Pro'],
      description: 'Free web chat interface powered by top open-source models with web search and custom assistants.',
      url: 'https://huggingface.co/chat',
    },
    {
      id: 'alt_ai_studio',
      name: 'Google AI Studio',
      category: 'AI Models',
      dashboardCategory: 'Software',
      license: 'Free Tier',
      costLabel: '$0 / Free Tier',
      replaces: ['Paid AI Playgrounds', 'ChatGPT Plus'],
      description: 'Prototyping workspace and generous free API tier for Gemini models with long-context multimodal input.',
      url: 'https://aistudio.google.com',
    },
    {
      id: 'alt_lmstudio',
      name: 'LM Studio',
      category: 'AI Models',
      dashboardCategory: 'Software',
      license: 'Freeware',
      costLabel: '$0 / Free',
      replaces: ['Paid AI Desktop Apps', 'ChatGPT Plus'],
      description: 'Offline desktop app for discovering, downloading, and running local GGUF language models privately.',
      url: 'https://lmstudio.ai',
    },
    {
      id: 'alt_perplexity',
      name: 'Perplexity Free',
      category: 'AI Models',
      dashboardCategory: 'Education',
      license: 'Free Tier',
      costLabel: '$0 / Free Tier',
      replaces: ['Paid Research Assistants'],
      description: 'Real-time AI answer engine with cited web sources for fast research without a paid search subscription.',
      url: 'https://www.perplexity.ai',
    },

    // Creative & Software
    {
      id: 'alt_gimp',
      name: 'GIMP',
      category: 'Creative & Software',
      dashboardCategory: 'Software',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['Adobe Creative Cloud', 'Adobe Photoshop'],
      description: 'Full-featured photo retouching, layer compositing, and image manipulation suite without subscription lock-in.',
      url: 'https://www.gimp.org',
    },
    {
      id: 'alt_photopea',
      name: 'Photopea',
      category: 'Creative & Software',
      dashboardCategory: 'Software',
      license: 'Free Tier',
      costLabel: '$0 / Free',
      replaces: ['Adobe Creative Cloud', 'Adobe Photoshop'],
      description: 'Browser-based raster and vector editor that opens PSD, XCF, Sketch, and XD files directly with no install.',
      url: 'https://www.photopea.com',
    },
    {
      id: 'alt_davinci',
      name: 'DaVinci Resolve',
      category: 'Creative & Software',
      dashboardCategory: 'Software',
      license: 'Freeware',
      costLabel: '$0 / Free',
      replaces: ['Adobe Creative Cloud', 'Adobe Premiere Pro', 'Final Cut Pro'],
      description: 'Studio-grade non-linear video editing, color grading, Fusion VFX, and Fairlight audio post-production.',
      url: 'https://www.blackmagicdesign.com/products/davinciresolve',
    },
    {
      id: 'alt_inkscape',
      name: 'Inkscape',
      category: 'Creative & Software',
      dashboardCategory: 'Software',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['Adobe Illustrator', 'Adobe Creative Cloud'],
      description: 'Precision SVG vector illustration and logo design tool supporting paths, clones, and print exports.',
      url: 'https://inkscape.org',
    },
    {
      id: 'alt_figma',
      name: 'Figma Starter',
      category: 'Creative & Software',
      dashboardCategory: 'Software',
      license: 'Free Tier',
      costLabel: '$0 / Free Tier',
      replaces: ['Sketch', 'Adobe XD'],
      description: 'Collaborative UI/UX design, wireframing, and interactive prototyping free for personal and starter projects.',
      url: 'https://www.figma.com',
    },
    {
      id: 'alt_libreoffice',
      name: 'LibreOffice',
      category: 'Creative & Software',
      dashboardCategory: 'Software',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['Microsoft 365', 'Office 365'],
      description: 'Complete offline word processor, spreadsheet, and presentation suite compatible with DOCX and XLSX files.',
      url: 'https://www.libreoffice.org',
    },

    // Developer & Productivity
    {
      id: 'alt_vscode',
      name: 'Visual Studio Code',
      category: 'Developer & Productivity',
      dashboardCategory: 'Software',
      license: 'Freeware',
      costLabel: '$0 / Free',
      replaces: ['JetBrains All Products', 'Sublime Text'],
      description: 'Extensible code editor with built-in Git, debugging, IntelliSense, and remote container support.',
      url: 'https://code.visualstudio.com',
    },
    {
      id: 'alt_obsidian',
      name: 'Obsidian',
      category: 'Developer & Productivity',
      dashboardCategory: 'Software',
      license: 'Freeware',
      costLabel: '$0 / Free',
      replaces: ['Notion Plus', 'Evernote', 'Roam Research'],
      description: 'Fast local-first Markdown knowledge base and graph notebook—free forever for personal use.',
      url: 'https://obsidian.md',
    },
    {
      id: 'alt_bitwarden',
      name: 'Bitwarden Free',
      category: 'Developer & Productivity',
      dashboardCategory: 'Utilities',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['1Password', 'Dashlane', 'LastPass'],
      description: 'Audited, end-to-end encrypted password manager with unlimited logins and cross-device sync.',
      url: 'https://bitwarden.com',
    },
    {
      id: 'alt_logseq',
      name: 'Logseq',
      category: 'Developer & Productivity',
      dashboardCategory: 'Software',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['Roam Research', 'Notion Plus'],
      description: 'Privacy-first open-source outliner, task planner, and PDF annotator stored as plain Markdown files.',
      url: 'https://logseq.com',
    },
    {
      id: 'alt_thunderbird',
      name: 'Thunderbird',
      category: 'Developer & Productivity',
      dashboardCategory: 'Utilities',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['Superhuman', 'Spark Premium'],
      description: 'Unified desktop email, calendar, and RSS client supporting multiple accounts with zero recurring cost.',
      url: 'https://www.thunderbird.net',
    },

    // Cloud & Hosting
    {
      id: 'alt_nextcloud',
      name: 'Nextcloud',
      category: 'Cloud & Hosting',
      dashboardCategory: 'Cloud',
      license: 'Open Source',
      costLabel: '$0 / Self-Hosted',
      replaces: ['iCloud+ 2TB Storage', 'Dropbox', 'Google One'],
      description: 'Self-hosted cloud file sync, photo backup, calendar, and office collaboration under your full control.',
      url: 'https://nextcloud.com',
    },
    {
      id: 'alt_cloudflare_pages',
      name: 'Cloudflare Pages',
      category: 'Cloud & Hosting',
      dashboardCategory: 'Cloud',
      license: 'Free Tier',
      costLabel: '$0 / Free Tier',
      replaces: ['Vercel Pro', 'Netlify Pro'],
      description: 'Unlimited bandwidth static site and edge worker hosting deployed directly from your Git repository.',
      url: 'https://pages.cloudflare.com',
    },
    {
      id: 'alt_github_pages',
      name: 'GitHub Pages',
      category: 'Cloud & Hosting',
      dashboardCategory: 'Cloud',
      license: 'Free Tier',
      costLabel: '$0 / Free',
      replaces: ['Paid Static Web Hosting'],
      description: 'Automatic HTTPS static website hosting straight from public or personal GitHub repositories.',
      url: 'https://pages.github.com',
    },
    {
      id: 'alt_supabase',
      name: 'Supabase Free Tier',
      category: 'Cloud & Hosting',
      dashboardCategory: 'Cloud',
      license: 'Open Source',
      costLabel: '$0 / Free Tier',
      replaces: ['Heroku', 'Managed Cloud Databases'],
      description: 'Managed PostgreSQL database, authentication, edge functions, and file storage with a generous free tier.',
      url: 'https://supabase.com',
    },
    {
      id: 'alt_oracle_cloud',
      name: 'Oracle Cloud Always Free',
      category: 'Cloud & Hosting',
      dashboardCategory: 'Cloud',
      license: 'Free Tier',
      costLabel: '$0 / Always Free',
      replaces: ['AWS Cloud Hosting', 'DigitalOcean'],
      description: 'Always-free ARM and AMD compute VMs plus block storage suitable for side projects and personal servers.',
      url: 'https://www.oracle.com/cloud/free/',
    },

    // Education & Learning
    {
      id: 'alt_mit_ocw',
      name: 'MIT OpenCourseWare',
      category: 'Education & Learning',
      dashboardCategory: 'Education',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['MasterClass Annual', 'Coursera Plus'],
      description: 'Free lecture videos, syllabi, problem sets, and exams from over 2,500 MIT university courses.',
      url: 'https://ocw.mit.edu',
    },
    {
      id: 'alt_freecodecamp',
      name: 'freeCodeCamp',
      category: 'Education & Learning',
      dashboardCategory: 'Education',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['Codecademy Pro', 'Pluralsight'],
      description: 'Interactive web development, Python, data science, and machine learning certifications completely free.',
      url: 'https://www.freecodecamp.org',
    },
    {
      id: 'alt_khan_academy',
      name: 'Khan Academy',
      category: 'Education & Learning',
      dashboardCategory: 'Education',
      license: 'Freeware',
      costLabel: '$0 / Free',
      replaces: ['Paid Tutoring Apps', 'Brilliant'],
      description: 'Structured video lessons and mastery exercises across mathematics, physics, economics, and computing.',
      url: 'https://www.khanacademy.org',
    },
    {
      id: 'alt_anki',
      name: 'Anki',
      category: 'Education & Learning',
      dashboardCategory: 'Education',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['Quizlet Plus'],
      description: 'Powerful spaced-repetition flashcard system for languages, medicine, and technical exam prep.',
      url: 'https://apps.ankiweb.net',
    },

    // Media & Privacy
    {
      id: 'alt_jellyfin',
      name: 'Jellyfin',
      category: 'Media & Privacy',
      dashboardCategory: 'Entertainment',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['Plex Pass', 'Netflix Premium', 'Starz Streaming Add-on'],
      description: 'Completely free open-source personal media server for streaming your own movie, TV, and music library.',
      url: 'https://jellyfin.org',
    },
    {
      id: 'alt_obs',
      name: 'OBS Studio',
      category: 'Media & Privacy',
      dashboardCategory: 'Software',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['Loom Pro', 'Camtasia'],
      description: 'High-performance screen recording, multi-scene mixing, and live streaming without watermarks or limits.',
      url: 'https://obsproject.com',
    },
    {
      id: 'alt_proton_vpn',
      name: 'Proton VPN Free',
      category: 'Media & Privacy',
      dashboardCategory: 'Utilities',
      license: 'Free Tier',
      costLabel: '$0 / Unlimited Data',
      replaces: ['NordVPN', 'ExpressVPN'],
      description: 'No-logs, audited privacy VPN with unlimited data bandwidth on the free tier and no ads.',
      url: 'https://protonvpn.com/free-vpn',
    },
    {
      id: 'alt_vlc',
      name: 'VLC Media Player',
      category: 'Media & Privacy',
      dashboardCategory: 'Entertainment',
      license: 'Open Source',
      costLabel: '$0 / Free',
      replaces: ['Paid Media Players'],
      description: 'Cross-platform multimedia player that decodes virtually any audio or video format out of the box.',
      url: 'https://www.videolan.org/vlc/',
    },
  ];

  /**
   * Matches a free alternative against the user's non-cancelled paid subscriptions
   * and filters/groups the catalog by category and search query.
   */
  function filterAlternativesCatalog({
    category = 'All',
    search = '',
    onlyMatched = false,
    subscriptions = [],
    referenceDate = new Date(),
  } = {}) {
    const activeSubs = (subscriptions || []).filter((sub) => {
      const status = evaluateSubscriptionStatus(sub, referenceDate);
      return status !== 'Cancelled' && Number(sub.cost) > 0;
    });

    const query = String(search || '').trim().toLowerCase();
    const enriched = FREE_ALTERNATIVES_CATALOG.map((item) => {
      const matchedSub =
        activeSubs.find((sub) => {
          const subName = String(sub.serviceName || '').toLowerCase();
          return item.replaces.some((rep) => {
            const repLower = rep.toLowerCase();
            return subName.includes(repLower) || repLower.includes(subName);
          });
        }) || null;

      return { ...item, matchedSubscription: matchedSub };
    });

    const matchedCount = enriched.filter((item) => item.matchedSubscription !== null).length;

    const filtered = enriched.filter((item) => {
      const matchesCat = category === 'All' || item.category === category;
      if (!matchesCat) return false;
      if (onlyMatched && !item.matchedSubscription) return false;
      if (!query) return true;
      const haystack = [
        item.name,
        item.category,
        item.license,
        item.description,
        ...item.replaces,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    const groups = [];
    for (const cat of ALTERNATIVE_CATEGORIES) {
      const items = filtered.filter((item) => item.category === cat);
      if (items.length > 0) {
        groups.push({ category: cat, items });
      }
    }

    return {
      groups,
      totalCount: filtered.length,
      matchedCount,
      catalogSize: FREE_ALTERNATIVES_CATALOG.length,
    };
  }

  /**
   * Initializes alternatives.html when present in the DOM.
   */
  function initAlternativesPage() {
    const doc = globalScope.document;
    if (!doc || !doc.getElementById('alternativesCatalog')) {
      return;
    }

    const session = Auth.checkAuthGuard();
    if (!session) {
      return;
    }

    const state = {
      session,
      subscriptions: Auth.getUserSubscriptions(session.email),
      category: 'All',
      search: '',
      onlyMatched: false,
    };

    const navUserName = doc.getElementById('navUserName');
    const navUserEmail = doc.getElementById('navUserEmail');
    const logoutBtn = doc.getElementById('logoutBtn');

    const altTotalCount = doc.getElementById('altTotalCount');
    const altMatchedCount = doc.getElementById('altMatchedCount');
    const categoryPicker = doc.getElementById('categoryPicker');
    const altSearchInput = doc.getElementById('altSearchInput');
    const onlyMatchedBtn = doc.getElementById('onlyMatchedBtn');
    const alternativesCatalog = doc.getElementById('alternativesCatalog');
    const toastRegion = doc.getElementById('toastRegion');

    navUserName.textContent = session.fullName;
    navUserEmail.textContent = session.email;

    function showToast(message) {
      if (!toastRegion) return;
      const toast = doc.createElement('div');
      toast.className = 'toast toast-success';
      toast.innerHTML = `
        <span>${Auth.sanitizeHTML(message)}</span>
        <button type="button" class="btn btn-ghost btn-sm" aria-label="Dismiss notification" style="min-height:28px;padding:2px 8px;">Dismiss</button>
      `;
      toast.querySelector('button').addEventListener('click', () => toast.remove());
      toastRegion.appendChild(toast);
      globalScope.setTimeout(() => {
        if (toast.parentNode) toast.remove();
      }, 4200);
    }

    function renderCategoryPicker() {
      const categories = ['All', ...ALTERNATIVE_CATEGORIES];
      categoryPicker.innerHTML = categories
        .map((cat) => {
          const isActive = state.category === cat;
          const label = cat === 'All' ? 'All Categories' : cat;
          return `
            <button
              type="button"
              class="category-btn ${isActive ? 'is-active' : ''}"
              data-category="${Auth.sanitizeHTML(cat)}"
              aria-pressed="${String(isActive)}"
            >
              ${Auth.sanitizeHTML(label)}
            </button>
          `;
        })
        .join('');
    }

    function isToolTracked(toolName) {
      const lower = toolName.toLowerCase();
      return state.subscriptions.some(
        (s) =>
          String(s.serviceName || '').toLowerCase() === lower &&
          evaluateSubscriptionStatus(s) !== 'Cancelled'
      );
    }

    function renderCatalog() {
      const result = filterAlternativesCatalog({
        category: state.category,
        search: state.search,
        onlyMatched: state.onlyMatched,
        subscriptions: state.subscriptions,
      });

      altTotalCount.textContent = String(result.catalogSize);
      altMatchedCount.textContent = String(result.matchedCount);

      if (onlyMatchedBtn) {
        onlyMatchedBtn.classList.toggle('is-active', state.onlyMatched);
        onlyMatchedBtn.setAttribute('aria-pressed', String(state.onlyMatched));
      }

      if (!result.groups.length) {
        alternativesCatalog.innerHTML = `
          <div class="glass-card empty-state">
            <h3>No matching free alternatives found</h3>
            <p>Try another category, clear your search query, or turn off the active-plan match filter.</p>
            <button type="button" id="resetAltFiltersBtn" class="btn btn-secondary btn-sm">
              Reset Filters
            </button>
          </div>
        `;
        const resetBtn = doc.getElementById('resetAltFiltersBtn');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            state.category = 'All';
            state.search = '';
            state.onlyMatched = false;
            altSearchInput.value = '';
            renderCategoryPicker();
            renderCatalog();
          });
        }
        return;
      }

      alternativesCatalog.innerHTML = result.groups
        .map((group) => {
          const cardsMarkup = group.items
            .map((item) => {
              const tracked = isToolTracked(item.name);
              const safeName = Auth.sanitizeHTML(item.name);
              const safeReplaces = Auth.sanitizeHTML(item.replaces.join(', '));
              const matchNote = item.matchedSubscription
                ? `<div class="alt-card-match mono">Can replace your ${Auth.sanitizeHTML(
                    item.matchedSubscription.serviceName
                  )} (${formatCurrency(normalizeMonthlyCost(item.matchedSubscription))}/mo)</div>`
                : '';

              return `
                <article class="glass-card alt-card" data-alt-id="${Auth.sanitizeHTML(item.id)}">
                  <div class="alt-card-head">
                    <h3 class="alt-card-title">${safeName}</h3>
                    <span class="alt-card-cost mono">${Auth.sanitizeHTML(item.costLabel)}</span>
                  </div>
                  <div class="alt-card-meta">
                    ${Auth.sanitizeHTML(item.category)} · ${Auth.sanitizeHTML(item.license)}
                  </div>
                  <div class="alt-card-replaces">
                    Replaces: ${safeReplaces}
                  </div>
                  ${matchNote}
                  <p class="alt-card-desc">${Auth.sanitizeHTML(item.description)}</p>
                  <div class="alt-card-footer">
                    <a
                      href="${Auth.sanitizeHTML(item.url)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="alt-link"
                      aria-label="Visit ${safeName} official website"
                    >
                      Official Site
                    </a>
                    <button
                      type="button"
                      class="btn ${tracked ? 'btn-secondary' : 'btn-primary'} btn-sm"
                      data-action="track-free"
                      data-alt-id="${Auth.sanitizeHTML(item.id)}"
                      ${tracked ? 'disabled' : ''}
                    >
                      ${tracked ? 'Tracked ($0)' : 'Track Free Plan'}
                    </button>
                  </div>
                </article>
              `;
            })
            .join('');

          return `
            <section class="category-section" aria-label="${Auth.sanitizeHTML(group.category)}">
              <div class="category-section-head">
                <h2>${Auth.sanitizeHTML(group.category)}</h2>
                <span class="category-section-count mono">${group.items.length} option${
                  group.items.length === 1 ? '' : 's'
                }</span>
              </div>
              <div class="alternatives-grid">
                ${cardsMarkup}
              </div>
            </section>
          `;
        })
        .join('');
    }

    logoutBtn.addEventListener('click', () => {
      Auth.logoutUser();
    });

    categoryPicker.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-category]');
      if (!btn) return;
      state.category = btn.dataset.category || 'All';
      renderCategoryPicker();
      renderCatalog();
    });

    altSearchInput.addEventListener('input', (event) => {
      state.search = event.target.value;
      renderCatalog();
    });

    if (onlyMatchedBtn) {
      onlyMatchedBtn.addEventListener('click', () => {
        state.onlyMatched = !state.onlyMatched;
        renderCatalog();
      });
    }

    alternativesCatalog.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action="track-free"]');
      if (!btn || btn.disabled) return;
      const altId = btn.dataset.altId;
      const tool = FREE_ALTERNATIVES_CATALOG.find((item) => item.id === altId);
      if (!tool) return;

      const newSub = {
        id: `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        serviceName: tool.name,
        category: tool.dashboardCategory || 'Software',
        cost: 0,
        billingCycle: 'Monthly',
        renewalDate: Auth.getRelativeDateString(30),
        paymentMethod: `Free (${tool.license})`,
        manuallyCancelled: false,
      };
      newSub.status = evaluateSubscriptionStatus(newSub);

      state.subscriptions.unshift(newSub);
      Auth.saveUserSubscriptions(session.email, state.subscriptions);
      renderCatalog();
      if (typeof Auth.saveCloudSubscription === 'function') {
        Auth.saveCloudSubscription(session, newSub).catch(() => {});
      }
      showToast(`Added ${tool.name} ($0.00/mo) to your tracked subscriptions.`);
    });

    renderCategoryPicker();
    renderCatalog();
    if (typeof Auth.isCloudSession === 'function' && Auth.isCloudSession(session)) {
      Auth.loadCloudSubscriptions(session)
        .then((cloudSubs) => {
          if (Array.isArray(cloudSubs)) {
            state.subscriptions = cloudSubs;
            renderCatalog();
          }
        })
        .catch(() => {});
    }
  }

  const SubSaverApp = {
    CATEGORIES,
    CATEGORY_COLORS,
    ALTERNATIVE_CATEGORIES,
    FREE_ALTERNATIVES_CATALOG,
    BUILTIN_SUBSCRIPTION_CATALOG: BuiltinCatalog?.BUILTIN_SUBSCRIPTION_CATALOG || [],
    getBuiltinServiceLogoSvg: BuiltinCatalog?.getBuiltinServiceLogoSvg,
    getBuiltinCategoryIconSvg: BuiltinCatalog?.getBuiltinCategoryIconSvg,
    filterAlternativesCatalog,
    decodeBase64Url,
    stripHtmlToText,
    extractPlainTextFromPayload,
    inferVendorAndCategory,
    extractCostFromText,
    extractExplicitRenewalDate,
    extractBillingCycle,
    extractPaymentMethod,
    detectScamAdSignals,
    parseGmailMessageToEmailItem,
    fetchAndScanGmailInbox,
    parseLocalISODate,
    calculateDaysRemaining,
    evaluateSubscriptionStatus,
    normalizeMonthlyCost,
    findBuiltinServiceByIdOrName,
    getBuiltinServiceCostForCycle,
    resolveCostForBillingCycleChange,
    calculateKPIs,
    getCategoryBreakdown,
    classifyScannedEmails,
    generateAffiliateRecommendations,
    initDashboard,
    initAlternativesPage,
  };

  globalScope.SubSaverApp = SubSaverApp;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SubSaverApp;
  }

  if (globalScope.document) {
    globalScope.document.addEventListener('DOMContentLoaded', () => {
      initDashboard();
      initAlternativesPage();
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
