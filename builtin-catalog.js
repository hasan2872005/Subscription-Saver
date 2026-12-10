/**
 * builtin-catalog.js — Built-in subscription catalog with 10 real-life categories,
 * 100 popular real-world services, typical pricing, and crisp vector brand logos.
 */
(function (globalScope) {
  'use strict';

  const BRAND_GLYPHS = {
    spotify:
      '<circle cx="12" cy="12" r="10" fill="#1DB954"/><path d="M7.2 9.8c3.1-.9 6.8-.6 9.6 1" stroke="#0B1410" stroke-width="1.9" stroke-linecap="round" fill="none"/><path d="M8 12.8c2.6-.7 5.5-.4 7.8.8" stroke="#0B1410" stroke-width="1.7" stroke-linecap="round" fill="none"/><path d="M8.8 15.6c2-.5 4.2-.3 6 .6" stroke="#0B1410" stroke-width="1.5" stroke-linecap="round" fill="none"/>',
    apple:
      '<path d="M15.4 12.6c0-2 1.6-3 1.7-3.1-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7-1.3 0-2.6.8-3.3 2-1.4 2.4-.4 6 1 8 .7 1 1.5 2 2.5 2 1 0 1.4-.6 2.6-.6s1.5.6 2.6.6c1.1 0 1.8-.9 2.4-1.9.8-1.1 1.1-2.2 1.1-2.3 0 0-2.1-.8-2.1-3.1zM13.5 6.4c.5-.7.9-1.6.8-2.6-.8 0-1.8.5-2.3 1.2-.5.6-.9 1.5-.8 2.4.9.1 1.8-.4 2.3-1z" fill="currentColor"/>',
    youtube:
      '<rect x="2.5" y="5.5" width="19" height="13" rx="3.8" fill="#FF0000"/><polygon points="10,9 16,12 10,15" fill="#FFFFFF"/>',
    amazon:
      '<path d="M6.2 14.8c3.5 2.4 8.2 2.5 11.7.3" stroke="#FF9900" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M16.2 13.7l2.2.8-.6 2.2" stroke="#FF9900" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M9.2 11.6c0-1.9 1.3-3.1 3-3.1 1.6 0 2.7 1.1 2.7 2.8v2.2h-1.6v-.6c-.5.5-1.1.8-1.9.8-1.3 0-2.2-.9-2.2-2.1zm4.1-.3v-.3c0-.8-.5-1.3-1.2-1.3s-1.2.6-1.2 1.4c0 .7.4 1.2 1.1 1.2.7 0 1.3-.4 1.3-1z" fill="currentColor"/>',
    netflix:
      '<path d="M7.5 4.5h2.9l3.2 9.4V4.5h2.9v15h-2.8L10.4 10v9.5H7.5v-15z" fill="#E50914"/>',
    disney:
      '<path d="M4.5 11.2c3.8-4.4 11.4-4.9 15-.8" stroke="#60A5FA" stroke-width="1.6" stroke-linecap="round" fill="none"/><text x="12" y="16.2" text-anchor="middle" font-size="8.2" font-weight="800" fill="currentColor" font-family="sans-serif">D+</text>',
    openai:
      '<circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M12 3.5v4.5M12 16v4.5M4.6 7.8l3.9 2.2M15.5 14l3.9 2.2M19.4 7.8l-3.9 2.2M8.5 14l-3.9 2.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    claude:
      '<path d="M12 3.5v17M4.5 7.8l15 8.4M19.5 7.8l-15 8.4M7 4.8l10 14.4M17 4.8L7 19.2" stroke="#F59E0B" stroke-width="1.8" stroke-linecap="round"/>',
    google:
      '<path d="M19.5 12.2c0-.6-.1-1.2-.2-1.7H12v3.3h4.2c-.2 1-.8 1.8-1.6 2.4v2h2.6c1.5-1.4 2.3-3.5 2.3-6z" fill="#4285F4"/><path d="M12 20c2.2 0 4-.7 5.3-1.9l-2.6-2c-.7.5-1.6.8-2.7.8-2.1 0-3.8-1.4-4.4-3.3H4.9v2.1C6.2 18.3 8.9 20 12 20z" fill="#34A853"/><path d="M7.6 13.6c-.2-.5-.3-1-.3-1.6s.1-1.1.3-1.6V8.3H4.9C4.3 9.4 4 10.7 4 12s.3 2.6.9 3.7l2.7-2.1z" fill="#FBBC05"/><path d="M12 7.1c1.2 0 2.2.4 3.1 1.2l2.3-2.3C16 4.7 14.2 4 12 4 8.9 4 6.2 5.7 4.9 8.3l2.7 2.1c.6-1.9 2.3-3.3 4.4-3.3z" fill="#EA4335"/>',
    adobe:
      '<rect x="3" y="3" width="18" height="18" rx="4" fill="#FF0000"/><path d="M13.5 6.5h4v11l-4-11zm-3 0h-4v11l4-11zm1.5 4.2l2.4 6.8h-1.8l-.8-2.2h-1.8l2-4.6z" fill="#FFFFFF"/>',
    figma:
      '<path d="M9.5 4h2.5v4H9.5a2 2 0 110-4z" fill="#F24E1E"/><path d="M12 4h2.5a2 2 0 110 4H12V4z" fill="#FF7262"/><path d="M9.5 8H12v4H9.5a2 2 0 110-4z" fill="#A259FF"/><circle cx="14.5" cy="10" r="2" fill="#1ABCFE"/><path d="M9.5 12H12v2a2 2 0 11-4 0 2 2 0 011.5-2z" fill="#0ACF83"/>',
    github:
      '<path d="M12 3a9 9 0 00-2.85 17.54c.45.08.62-.2.62-.43v-1.5c-2.51.55-3.04-1.07-3.04-1.07-.41-1.04-1-1.32-1-1.32-.82-.56.06-.55.06-.55.9.06 1.38.93 1.38.93.8 1.38 2.11.98 2.62.75.08-.58.31-.98.57-1.2-2-.23-4.11-1-4.11-4.46 0-.99.35-1.79.93-2.42-.09-.23-.4-1.15.09-2.39 0 0 .76-.24 2.48.92a8.6 8.6 0 014.52 0c1.72-1.16 2.48-.92 2.48-.92.49 1.24.18 2.16.09 2.39.58.63.93 1.43.93 2.42 0 3.47-2.12 4.23-4.13 4.45.32.28.61.83.61 1.68v2.49c0 .24.16.52.62.43A9 9 0 0012 3z" fill="currentColor"/>',
    microsoft:
      '<rect x="4" y="4" width="7.2" height="7.2" rx="1" fill="#F25022"/><rect x="12.8" y="4" width="7.2" height="7.2" rx="1" fill="#7FBA00"/><rect x="4" y="12.8" width="7.2" height="7.2" rx="1" fill="#00A4EF"/><rect x="12.8" y="12.8" width="7.2" height="7.2" rx="1" fill="#FFB900"/>',
    notion:
      '<path d="M5.5 5.2l10.2-.8 2.8 1.9v12.8l-10.8.7-2.2-2.1V5.2z" fill="#FFFFFF"/><path d="M8.5 8.5h1.8l3.2 5.4V8.5h1.7v7.9h-1.7l-3.3-5.6v5.6H8.5V8.5z" fill="#111827"/>',
    slack:
      '<path d="M9.5 4.5a1.5 1.5 0 00-1.5 1.5v3a1.5 1.5 0 003 0V6a1.5 1.5 0 00-1.5-1.5zM4.5 9.5A1.5 1.5 0 006 11h3a1.5 1.5 0 000-3H6a1.5 1.5 0 00-1.5 1.5z" fill="#36C5F0"/><path d="M14.5 4.5A1.5 1.5 0 0013 6v3a1.5 1.5 0 003 0V6a1.5 1.5 0 00-1.5-1.5zM15 8a1.5 1.5 0 000 3h3a1.5 1.5 0 000-3h-3z" fill="#2EB67D"/><path d="M14.5 13.5A1.5 1.5 0 0013 15v3a1.5 1.5 0 003 0v-3a1.5 1.5 0 00-1.5-1.5zM15 13a1.5 1.5 0 000 3h3a1.5 1.5 0 000-3h-3z" fill="#ECB22E"/><path d="M9.5 13.5A1.5 1.5 0 008 15v3a1.5 1.5 0 003 0v-3a1.5 1.5 0 00-1.5-1.5zM6 13a1.5 1.5 0 000 3h3a1.5 1.5 0 000-3H6z" fill="#E01E5A"/>',
    dropbox:
      '<polygon points="7.5,4.5 12,7.5 7.5,10.5 3,7.5" fill="#0061FF"/><polygon points="16.5,4.5 21,7.5 16.5,10.5 12,7.5" fill="#0061FF"/><polygon points="3,13.5 7.5,10.5 12,13.5 7.5,16.5" fill="#0061FF"/><polygon points="12,13.5 16.5,10.5 21,13.5 16.5,16.5" fill="#0061FF"/><polygon points="7.5,17.2 12,14.2 16.5,17.2 12,20.2" fill="#3B82F6"/>',
    discord:
      '<path d="M18.6 6.2a14.4 14.4 0 00-3.6-1.1l-.4.9a13 13 0 00-5.2 0l-.4-.9a14.4 14.4 0 00-3.6 1.1C3.2 9.5 2.6 12.7 2.9 15.8a14.7 14.7 0 004.4 2.2l.9-1.5a9.4 9.4 0 01-1.5-.7l.3-.3a10.4 10.4 0 0010 0l.3.3c-.5.3-1 .5-1.5.7l.9 1.5a14.7 14.7 0 004.4-2.2c.4-3.6-.6-6.8-2.5-9.6zM9.4 14c-.8 0-1.5-.8-1.5-1.7s.7-1.7 1.5-1.7 1.5.8 1.5 1.7-.6 1.7-1.5 1.7zm5.2 0c-.8 0-1.5-.8-1.5-1.7s.7-1.7 1.5-1.7 1.5.8 1.5 1.7-.6 1.7-1.5 1.7z" fill="#5865F2"/>',
    xbox:
      '<circle cx="12" cy="12" r="9.5" fill="#107C10"/><path d="M7.2 6.8c2.2 1.1 3.7 2.9 4.8 4.4 1.1-1.5 2.6-3.3 4.8-4.4M7.2 17.2c1.4-2.2 3-4.1 4.8-5.4 1.8 1.3 3.4 3.2 4.8 5.4" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" fill="none"/>',
    playstation:
      '<path d="M10.5 4.5v14.8l2.8 1V8.4c0-1 .5-1.4 1.2-1.1.8.3 1.1 1 1.1 2v3.6c2.1 1 3.7-.1 3.7-2.7 0-2.5-1.1-3.9-3.6-4.7-1.6-.5-3.6-.9-5.2-1zM4.5 16.5c-1.5.5-1.7 1.6-.3 2.1 1.5.5 3.6.5 5.4-.1v-1.7l-2.3.8c-.9.3-1.8.1-1.8-.3 0-.4.7-.7 1.6-1l2.5-.8v-1.7l-5.1 1.7zm14.9-.5c-1.4-.4-3.2-.3-4.7.2l-.9.3v1.8l2.5-.9c.9-.3 1.8-.1 1.8.3s-.7.8-1.6 1.1l-2.7.9v1.7l5.8-2c1.6-.6 1.4-2.8-.2-3.4z" fill="#3B82F6"/>',
    nintendo:
      '<rect x="4" y="4.5" width="7" height="15" rx="3" stroke="#EF4444" stroke-width="2" fill="none"/><circle cx="7.5" cy="9" r="1.3" fill="#EF4444"/><rect x="13" y="4.5" width="7" height="15" rx="3" fill="#EF4444"/><circle cx="16.5" cy="14" r="1.3" fill="#FFFFFF"/>',
    vercel:
      '<polygon points="12,5 20,18.5 4,18.5" fill="currentColor"/>',
    cloudflare:
      '<path d="M16.5 16.5H6.8a3.2 3.2 0 01-.4-6.3A4.7 4.7 0 0115.4 9a3.6 3.6 0 011.1 7.5z" fill="#F38020"/>',
    duolingo:
      '<circle cx="12" cy="12" r="9.5" fill="#58CC02"/><circle cx="9.2" cy="11" r="2.2" fill="#FFFFFF"/><circle cx="14.8" cy="11" r="2.2" fill="#FFFFFF"/><circle cx="9.4" cy="11" r="1" fill="#111827"/><circle cx="14.6" cy="11" r="1" fill="#111827"/><polygon points="10.7,13.6 13.3,13.6 12,15.6" fill="#F59E0B"/>',
    onepassword:
      '<circle cx="12" cy="12" r="9" fill="#0572EC"/><circle cx="12" cy="12" r="4.5" fill="#FFFFFF"/><rect x="10.7" y="9" width="2.6" height="6" rx="1" fill="#0F172A"/>',
    zoom:
      '<rect x="3" y="5" width="18" height="14" rx="4" fill="#2D8CFF"/><rect x="6" y="9" width="8" height="6" rx="1.4" fill="#FFFFFF"/><polygon points="15,10.5 18.5,8.5 18.5,15.5 15,13.5" fill="#FFFFFF"/>',
  };

  const CATEGORY_FALLBACK_SHAPES = {
    music:
      '<path d="M9 17.5V6.5l9-1.8v11" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="7" cy="17.5" r="2.2" fill="currentColor"/><circle cx="16" cy="15.8" r="2.2" fill="currentColor"/>',
    streaming:
      '<rect x="3.5" y="5.5" width="17" height="13" rx="3" stroke="currentColor" stroke-width="1.8" fill="none"/><polygon points="10,9 15.8,12 10,15" fill="currentColor"/>',
    education:
      '<path d="M12 4.5L3 9l9 4.5 9-4.5-9-4.5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"/><path d="M6.5 11.5v4.8c0 1.3 2.5 2.7 5.5 2.7s5.5-1.4 5.5-2.7v-4.8" stroke="currentColor" stroke-width="1.8" fill="none"/>',
    ai:
      '<path d="M12 3.5l2.2 5.3 5.3 2.2-5.3 2.2-2.2 5.3-2.2-5.3-5.3-2.2 5.3-2.2L12 3.5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"/>',
    design:
      '<path d="M4.5 19.5l3.5-.8L18.2 8.5a2 2 0 00-2.8-2.8L5.2 15.9l-.7 3.6z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"/>',
    developer:
      '<polyline points="8.5 8 4.5 12 8.5 16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polyline points="15.5 8 19.5 12 15.5 16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><line x1="13.5" y1="6.5" x2="10.5" y2="17.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    productivity:
      '<rect x="4.5" y="4.5" width="15" height="15" rx="3" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M8.5 12l2.3 2.3 4.8-4.8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    cloud:
      '<path d="M17.5 17.5H7a4 4 0 01-.5-7.95A5.5 5.5 0 0117.2 8.6a3.8 3.8 0 01.3 8.9z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"/>',
    security:
      '<path d="M12 3.5l7 3v5c0 4.6-3 8.4-7 9.5-4-1.1-7-4.9-7-9.5v-5l7-3z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"/><path d="M9.5 12l1.8 1.8 3.5-3.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    gaming:
      '<rect x="3.5" y="7.5" width="17" height="9" rx="4.5" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M8.5 10.2v3.6M6.7 12h3.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="15.2" cy="11" r="1" fill="currentColor"/><circle cx="17.2" cy="13" r="1" fill="currentColor"/>',
  };

  function getMonogram(name) {
    const words = String(name || 'S')
      .replace(/[^A-Za-z0-9 ]+/g, ' ')
      .trim()
      .split(/\s+/);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return String(words[0] || 'S').slice(0, 2).toUpperCase();
  }

  function getBuiltinServiceLogoSvg(service) {
    const glyph = service?.glyph ? BRAND_GLYPHS[service.glyph] : null;
    const bg = service?.brandColor || '#334155';
    const textColor = service?.lightText === false ? '#0F172A' : '#F8FAFC';

    if (glyph) {
      return `
        <svg class="builtin-logo-svg" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
          <rect x="0.5" y="0.5" width="23" height="23" rx="6" fill="${bg}" fill-opacity="0.22" stroke="${bg}" stroke-opacity="0.45" stroke-width="1"/>
          <g style="color:${textColor};">${glyph}</g>
        </svg>
      `;
    }

    const monogram = getMonogram(service?.name);
    return `
      <svg class="builtin-logo-svg" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <rect x="0.5" y="0.5" width="23" height="23" rx="6" fill="${bg}"/>
        <text x="12" y="15.2" text-anchor="middle" font-size="9.5" font-weight="800" fill="${textColor}" font-family="'Plus Jakarta Sans', sans-serif">${monogram}</text>
      </svg>
    `;
  }

  function getBuiltinCategoryIconSvg(categoryId) {
    const shape = CATEGORY_FALLBACK_SHAPES[categoryId] || CATEGORY_FALLBACK_SHAPES.productivity;
    return `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">${shape}</svg>`;
  }

  const BUILTIN_SUBSCRIPTION_CATALOG = [
    {
      id: 'music',
      name: 'Music & Audio',
      dashboardCategory: 'Entertainment',
      services: [
        { id: 'svc_spotify', name: 'Spotify Premium', cost: 11.99, monthlyCost: 11.99, yearlyCost: 119.0, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#1DB954', glyph: 'spotify' },
        { id: 'svc_apple_music', name: 'Apple Music', cost: 10.99, monthlyCost: 10.99, yearlyCost: 109.0, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#FA243C', glyph: 'apple' },
        { id: 'svc_yt_music', name: 'YouTube Music', cost: 10.99, monthlyCost: 10.99, yearlyCost: 109.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#FF0000', glyph: 'youtube' },
        { id: 'svc_amazon_music', name: 'Amazon Music Unlimited', cost: 10.99, monthlyCost: 10.99, yearlyCost: 109.0, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#00A8E1', glyph: 'amazon' },
        { id: 'svc_tidal', name: 'TIDAL', cost: 10.99, monthlyCost: 10.99, yearlyCost: 131.88, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#0EA5E9' },
        { id: 'svc_deezer', name: 'Deezer', cost: 11.99, monthlyCost: 11.99, yearlyCost: 107.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#A238FF' },
        { id: 'svc_soundcloud', name: 'SoundCloud Go+', cost: 9.99, monthlyCost: 9.99, yearlyCost: 119.88, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#FF5500' },
        { id: 'svc_qobuz', name: 'Qobuz', cost: 12.99, monthlyCost: 12.99, yearlyCost: 129.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#1D4ED8' },
        { id: 'svc_audible', name: 'Audible', cost: 14.95, monthlyCost: 14.95, yearlyCost: 149.5, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#F97316', glyph: 'amazon' },
        { id: 'svc_siriusxm', name: 'SiriusXM', cost: 9.99, monthlyCost: 9.99, yearlyCost: 119.88, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#0284C7' },
      ],
    },
    {
      id: 'streaming',
      name: 'Video & Streaming',
      dashboardCategory: 'Entertainment',
      services: [
        { id: 'svc_netflix', name: 'Netflix', cost: 15.49, monthlyCost: 15.49, yearlyCost: 185.88, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#E50914', glyph: 'netflix' },
        { id: 'svc_disney', name: 'Disney+', cost: 15.99, monthlyCost: 15.99, yearlyCost: 159.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#113CCF', glyph: 'disney' },
        { id: 'svc_max', name: 'Max (HBO)', cost: 16.99, monthlyCost: 16.99, yearlyCost: 169.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#002BE7' },
        { id: 'svc_hulu', name: 'Hulu', cost: 9.99, monthlyCost: 9.99, yearlyCost: 99.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#1CE783', lightText: false },
        { id: 'svc_prime_video', name: 'Amazon Prime Video', cost: 8.99, monthlyCost: 8.99, yearlyCost: 107.88, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#00A8E1', glyph: 'amazon' },
        { id: 'svc_apple_tv', name: 'Apple TV+', cost: 9.99, monthlyCost: 9.99, yearlyCost: 99.0, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#475569', glyph: 'apple' },
        { id: 'svc_paramount', name: 'Paramount+', cost: 7.99, monthlyCost: 7.99, yearlyCost: 59.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#0064FF' },
        { id: 'svc_peacock', name: 'Peacock', cost: 7.99, monthlyCost: 7.99, yearlyCost: 79.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#0EA5E9' },
        { id: 'svc_crunchyroll', name: 'Crunchyroll', cost: 7.99, monthlyCost: 7.99, yearlyCost: 79.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#F47521' },
        { id: 'svc_yt_premium', name: 'YouTube Premium', cost: 13.99, monthlyCost: 13.99, yearlyCost: 139.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#FF0000', glyph: 'youtube' },
      ],
    },
    {
      id: 'education',
      name: 'Education & Courses',
      dashboardCategory: 'Education',
      services: [
        { id: 'svc_coursera', name: 'Coursera Plus', cost: 59.0, monthlyCost: 59.0, yearlyCost: 399.0, billingCycle: 'Monthly', category: 'Education', brandColor: '#0056D2' },
        { id: 'svc_udemy', name: 'Udemy Personal Plan', cost: 20.0, monthlyCost: 20.0, yearlyCost: 198.0, billingCycle: 'Monthly', category: 'Education', brandColor: '#A435F0' },
        { id: 'svc_masterclass', name: 'MasterClass', cost: 120.0, monthlyCost: 10.0, yearlyCost: 120.0, billingCycle: 'Yearly', category: 'Education', brandColor: '#E11D48' },
        { id: 'svc_skillshare', name: 'Skillshare', cost: 167.88, monthlyCost: 13.99, yearlyCost: 167.88, billingCycle: 'Yearly', category: 'Education', brandColor: '#00FF84', lightText: false },
        { id: 'svc_edx', name: 'edX Verified', cost: 29.0, monthlyCost: 29.0, yearlyCost: 290.0, billingCycle: 'Monthly', category: 'Education', brandColor: '#02262B' },
        { id: 'svc_pluralsight', name: 'Pluralsight', cost: 29.0, monthlyCost: 29.0, yearlyCost: 299.0, billingCycle: 'Monthly', category: 'Education', brandColor: '#F15B2A' },
        { id: 'svc_codecademy', name: 'Codecademy Pro', cost: 19.99, monthlyCost: 19.99, yearlyCost: 239.88, billingCycle: 'Monthly', category: 'Education', brandColor: '#2563EB' },
        { id: 'svc_brilliant', name: 'Brilliant', cost: 24.99, monthlyCost: 24.99, yearlyCost: 161.88, billingCycle: 'Monthly', category: 'Education', brandColor: '#16A34A' },
        { id: 'svc_duolingo', name: 'Duolingo Super', cost: 6.99, monthlyCost: 6.99, yearlyCost: 83.99, billingCycle: 'Monthly', category: 'Education', brandColor: '#58CC02', glyph: 'duolingo' },
        { id: 'svc_linkedin_learn', name: 'LinkedIn Learning', cost: 39.99, monthlyCost: 39.99, yearlyCost: 239.88, billingCycle: 'Monthly', category: 'Education', brandColor: '#0A66C2' },
      ],
    },
    {
      id: 'ai',
      name: 'AI & Copilots',
      dashboardCategory: 'Software',
      services: [
        { id: 'svc_chatgpt', name: 'ChatGPT Plus', cost: 20.0, monthlyCost: 20.0, yearlyCost: 240.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#10A37F', glyph: 'openai' },
        { id: 'svc_claude', name: 'Claude Pro', cost: 20.0, monthlyCost: 20.0, yearlyCost: 216.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#D97757', glyph: 'claude' },
        { id: 'svc_google_ai', name: 'Google One AI Premium', cost: 19.99, monthlyCost: 19.99, yearlyCost: 239.88, billingCycle: 'Monthly', category: 'Software', brandColor: '#4285F4', glyph: 'google' },
        { id: 'svc_perplexity', name: 'Perplexity Pro', cost: 20.0, monthlyCost: 20.0, yearlyCost: 200.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#20B2AA' },
        { id: 'svc_midjourney', name: 'Midjourney', cost: 10.0, monthlyCost: 10.0, yearlyCost: 96.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#6366F1' },
        { id: 'svc_copilot', name: 'GitHub Copilot', cost: 10.0, monthlyCost: 10.0, yearlyCost: 100.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#64748B', glyph: 'github' },
        { id: 'svc_cursor', name: 'Cursor Pro', cost: 20.0, monthlyCost: 20.0, yearlyCost: 192.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#3B82F6' },
        { id: 'svc_poe', name: 'Poe', cost: 19.99, monthlyCost: 19.99, yearlyCost: 199.99, billingCycle: 'Monthly', category: 'Software', brandColor: '#7C3AED' },
        { id: 'svc_runway', name: 'Runway', cost: 15.0, monthlyCost: 15.0, yearlyCost: 144.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#0EA5E9' },
        { id: 'svc_elevenlabs', name: 'ElevenLabs', cost: 5.0, monthlyCost: 5.0, yearlyCost: 50.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#334155' },
      ],
    },
    {
      id: 'design',
      name: 'Design & Creative',
      dashboardCategory: 'Software',
      services: [
        { id: 'svc_adobe_cc', name: 'Adobe Creative Cloud', cost: 59.99, monthlyCost: 59.99, yearlyCost: 659.88, billingCycle: 'Monthly', category: 'Software', brandColor: '#FF0000', glyph: 'adobe' },
        { id: 'svc_figma', name: 'Figma Professional', cost: 15.0, monthlyCost: 15.0, yearlyCost: 144.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#A259FF', glyph: 'figma' },
        { id: 'svc_canva', name: 'Canva Pro', cost: 15.0, monthlyCost: 15.0, yearlyCost: 120.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#00C4CC' },
        { id: 'svc_photoshop', name: 'Adobe Photoshop', cost: 22.99, monthlyCost: 22.99, yearlyCost: 263.88, billingCycle: 'Monthly', category: 'Software', brandColor: '#31A8FF', glyph: 'adobe' },
        { id: 'svc_framer', name: 'Framer', cost: 15.0, monthlyCost: 15.0, yearlyCost: 120.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#0055FF' },
        { id: 'svc_sketch', name: 'Sketch', cost: 12.0, monthlyCost: 12.0, yearlyCost: 120.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#FDB300', lightText: false },
        { id: 'svc_affinity', name: 'Affinity Universal', cost: 164.99, monthlyCost: 13.75, yearlyCost: 164.99, billingCycle: 'Yearly', category: 'Software', brandColor: '#1B72BE' },
        { id: 'svc_webflow', name: 'Webflow', cost: 18.0, monthlyCost: 18.0, yearlyCost: 168.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#146EF5' },
        { id: 'svc_capcut', name: 'CapCut Pro', cost: 9.99, monthlyCost: 9.99, yearlyCost: 89.99, billingCycle: 'Monthly', category: 'Software', brandColor: '#06B6D4' },
        { id: 'svc_spline', name: 'Spline', cost: 9.0, monthlyCost: 9.0, yearlyCost: 84.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#EC4899' },
      ],
    },
    {
      id: 'developer',
      name: 'Developer & DevOps',
      dashboardCategory: 'Software',
      services: [
        { id: 'svc_github_pro', name: 'GitHub Pro', cost: 4.0, monthlyCost: 4.0, yearlyCost: 44.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#64748B', glyph: 'github' },
        { id: 'svc_jetbrains', name: 'JetBrains All Products', cost: 28.9, monthlyCost: 28.9, yearlyCost: 289.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#FF318C' },
        { id: 'svc_postman', name: 'Postman Basic', cost: 14.0, monthlyCost: 14.0, yearlyCost: 168.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#FF6C37' },
        { id: 'svc_linear', name: 'Linear', cost: 8.0, monthlyCost: 8.0, yearlyCost: 96.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#5E6AD2' },
        { id: 'svc_vercel', name: 'Vercel Pro', cost: 20.0, monthlyCost: 20.0, yearlyCost: 240.0, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#334155', glyph: 'vercel' },
        { id: 'svc_netlify', name: 'Netlify Pro', cost: 19.0, monthlyCost: 19.0, yearlyCost: 228.0, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#00C7B7', lightText: false },
        { id: 'svc_docker', name: 'Docker Pro', cost: 5.0, monthlyCost: 5.0, yearlyCost: 60.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#2496ED' },
        { id: 'svc_sentry', name: 'Sentry Team', cost: 26.0, monthlyCost: 26.0, yearlyCost: 312.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#362D59' },
        { id: 'svc_datadog', name: 'Datadog', cost: 15.0, monthlyCost: 15.0, yearlyCost: 180.0, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#632CA6' },
        { id: 'svc_supabase', name: 'Supabase Pro', cost: 25.0, monthlyCost: 25.0, yearlyCost: 300.0, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#3ECF8E', lightText: false },
      ],
    },
    {
      id: 'productivity',
      name: 'Productivity & Notes',
      dashboardCategory: 'Software',
      services: [
        { id: 'svc_m365', name: 'Microsoft 365', cost: 6.99, monthlyCost: 6.99, yearlyCost: 69.99, billingCycle: 'Monthly', category: 'Software', brandColor: '#0078D4', glyph: 'microsoft' },
        { id: 'svc_gworkspace', name: 'Google Workspace', cost: 7.2, monthlyCost: 7.2, yearlyCost: 72.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#4285F4', glyph: 'google' },
        { id: 'svc_notion', name: 'Notion Plus', cost: 10.0, monthlyCost: 10.0, yearlyCost: 96.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#64748B', glyph: 'notion' },
        { id: 'svc_obsidian', name: 'Obsidian Sync', cost: 4.0, monthlyCost: 4.0, yearlyCost: 48.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#7C3AED' },
        { id: 'svc_evernote', name: 'Evernote Personal', cost: 14.99, monthlyCost: 14.99, yearlyCost: 129.99, billingCycle: 'Monthly', category: 'Software', brandColor: '#00A82D' },
        { id: 'svc_todoist', name: 'Todoist Pro', cost: 4.0, monthlyCost: 4.0, yearlyCost: 48.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#E44332' },
        { id: 'svc_slack', name: 'Slack Pro', cost: 8.75, monthlyCost: 8.75, yearlyCost: 87.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#4A154B', glyph: 'slack' },
        { id: 'svc_zoom', name: 'Zoom Pro', cost: 15.99, monthlyCost: 15.99, yearlyCost: 159.9, billingCycle: 'Monthly', category: 'Software', brandColor: '#2D8CFF', glyph: 'zoom' },
        { id: 'svc_grammarly', name: 'Grammarly Pro', cost: 12.0, monthlyCost: 12.0, yearlyCost: 144.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#15C39A', lightText: false },
        { id: 'svc_loom', name: 'Loom Business', cost: 12.5, monthlyCost: 12.5, yearlyCost: 150.0, billingCycle: 'Monthly', category: 'Software', brandColor: '#625DF5' },
      ],
    },
    {
      id: 'cloud',
      name: 'Cloud Storage & Hosting',
      dashboardCategory: 'Cloud',
      services: [
        { id: 'svc_icloud', name: 'iCloud+ 2TB', cost: 9.99, monthlyCost: 9.99, yearlyCost: 119.88, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#0EA5E9', glyph: 'apple' },
        { id: 'svc_google_one', name: 'Google One', cost: 1.99, monthlyCost: 1.99, yearlyCost: 19.99, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#4285F4', glyph: 'google' },
        { id: 'svc_dropbox', name: 'Dropbox Plus', cost: 11.99, monthlyCost: 11.99, yearlyCost: 119.88, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#0061FF', glyph: 'dropbox' },
        { id: 'svc_onedrive', name: 'OneDrive 100GB', cost: 1.99, monthlyCost: 1.99, yearlyCost: 19.99, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#0078D4', glyph: 'microsoft' },
        { id: 'svc_backblaze', name: 'Backblaze', cost: 9.0, monthlyCost: 9.0, yearlyCost: 99.0, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#E21E26' },
        { id: 'svc_aws', name: 'AWS Cloud', cost: 25.0, monthlyCost: 25.0, yearlyCost: 300.0, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#FF9900', glyph: 'amazon' },
        { id: 'svc_digitalocean', name: 'DigitalOcean', cost: 12.0, monthlyCost: 12.0, yearlyCost: 144.0, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#0080FF' },
        { id: 'svc_cloudflare', name: 'Cloudflare Pro', cost: 20.0, monthlyCost: 20.0, yearlyCost: 240.0, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#F38020', glyph: 'cloudflare' },
        { id: 'svc_heroku', name: 'Heroku', cost: 7.0, monthlyCost: 7.0, yearlyCost: 84.0, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#430098' },
        { id: 'svc_linode', name: 'Akamai / Linode', cost: 5.0, monthlyCost: 5.0, yearlyCost: 60.0, billingCycle: 'Monthly', category: 'Cloud', brandColor: '#00A95C' },
      ],
    },
    {
      id: 'security',
      name: 'Security & VPN',
      dashboardCategory: 'Utilities',
      services: [
        { id: 'svc_1password', name: '1Password', cost: 2.99, monthlyCost: 2.99, yearlyCost: 35.88, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#0572EC', glyph: 'onepassword' },
        { id: 'svc_bitwarden', name: 'Bitwarden Premium', cost: 10.0, monthlyCost: 0.99, yearlyCost: 10.0, billingCycle: 'Yearly', category: 'Utilities', brandColor: '#175DDC' },
        { id: 'svc_nordvpn', name: 'NordVPN', cost: 12.99, monthlyCost: 12.99, yearlyCost: 59.88, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#4687FF' },
        { id: 'svc_expressvpn', name: 'ExpressVPN', cost: 12.95, monthlyCost: 12.95, yearlyCost: 99.95, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#DA3940' },
        { id: 'svc_protonvpn', name: 'Proton VPN Plus', cost: 9.99, monthlyCost: 9.99, yearlyCost: 71.88, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#6D4AFF' },
        { id: 'svc_surfshark', name: 'Surfshark', cost: 15.45, monthlyCost: 15.45, yearlyCost: 47.88, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#178A9E' },
        { id: 'svc_dashlane', name: 'Dashlane', cost: 4.99, monthlyCost: 4.99, yearlyCost: 59.88, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#0E353D' },
        { id: 'svc_norton', name: 'Norton 360', cost: 9.99, monthlyCost: 9.99, yearlyCost: 99.99, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#FDB813', lightText: false },
        { id: 'svc_malwarebytes', name: 'Malwarebytes', cost: 44.99, monthlyCost: 3.75, yearlyCost: 44.99, billingCycle: 'Yearly', category: 'Utilities', brandColor: '#0A5BFF' },
        { id: 'svc_mullvad', name: 'Mullvad VPN', cost: 5.5, monthlyCost: 5.5, yearlyCost: 66.0, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#294D73' },
      ],
    },
    {
      id: 'gaming',
      name: 'Gaming & Fitness',
      dashboardCategory: 'Entertainment',
      services: [
        { id: 'svc_xbox', name: 'Xbox Game Pass', cost: 19.99, monthlyCost: 19.99, yearlyCost: 239.88, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#107C10', glyph: 'xbox' },
        { id: 'svc_playstation', name: 'PlayStation Plus', cost: 9.99, monthlyCost: 9.99, yearlyCost: 79.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#003791', glyph: 'playstation' },
        { id: 'svc_nintendo', name: 'Nintendo Switch Online', cost: 19.99, monthlyCost: 3.99, yearlyCost: 19.99, billingCycle: 'Yearly', category: 'Entertainment', brandColor: '#E60012', glyph: 'nintendo' },
        { id: 'svc_ea_play', name: 'EA Play', cost: 5.99, monthlyCost: 5.99, yearlyCost: 39.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#FF4747' },
        { id: 'svc_geforce', name: 'GeForce NOW', cost: 9.99, monthlyCost: 9.99, yearlyCost: 99.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#76B900' },
        { id: 'svc_discord', name: 'Discord Nitro', cost: 9.99, monthlyCost: 9.99, yearlyCost: 99.99, billingCycle: 'Monthly', category: 'Entertainment', brandColor: '#5865F2', glyph: 'discord' },
        { id: 'svc_strava', name: 'Strava', cost: 11.99, monthlyCost: 11.99, yearlyCost: 79.99, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#FC4C02' },
        { id: 'svc_peloton', name: 'Peloton App', cost: 12.99, monthlyCost: 12.99, yearlyCost: 129.0, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#DF1C2F' },
        { id: 'svc_apple_fitness', name: 'Apple Fitness+', cost: 9.99, monthlyCost: 9.99, yearlyCost: 79.99, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#A3E635', glyph: 'apple' },
        { id: 'svc_headspace', name: 'Headspace', cost: 12.99, monthlyCost: 12.99, yearlyCost: 69.99, billingCycle: 'Monthly', category: 'Utilities', brandColor: '#F47D31' },
      ],
    },
  ];

  globalScope.SubSaverBuiltinCatalog = {
    BUILTIN_SUBSCRIPTION_CATALOG,
    getBuiltinServiceLogoSvg,
    getBuiltinCategoryIconSvg,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = globalScope.SubSaverBuiltinCatalog;
  }
})(typeof window !== 'undefined' ? window : globalThis);
