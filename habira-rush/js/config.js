/*
 * ============================================================
 *  HABIRA RUSH – BRAND & PROMOTION SETTINGS  (edit this file)
 * ============================================================
 * Business facts below come from the public site https://www.habirabike.co.il/
 * The coupon/benefit text is a PLACEHOLDER: set the real offer
 * the shop wants to give before publishing.
 */
window.HABIRA_CONFIG = {
  brand: {
    name: 'אופני הבירה',
    nameEn: 'Habira Bike',
    slogan: 'רוכבים רחוק. מתקנים קרוב.',
    tagline: 'מונעים על ידי תשוקה. מונעים על גלגלים.',
    phone: '+97225326699',
    phoneDisplay: '02-532-6699',
    address: 'רחוב בר אילן 39, ירושלים',
    website: 'https://www.habirabike.co.il/',
    waze: 'https://waze.com/ul?q=' + encodeURIComponent('בר אילן 39 ירושלים') + '&navigate=yes',
    // Optional: URL/path of the shop's own logo image (PNG/SVG). Empty = built-in text wordmark.
    logoUrl: ''
  },

  // Promotion cards shown between levels and in the "extra wheel" promo break.
  // cta.type: 'call' | 'site' | 'waze' | 'url' (with cta.url)
  promos: [
    { title: 'המעבדה שלנו', text: 'תיקונים מקצועיים לאופניים וקורקינטים – בלמים, צמיגים, הילוכים, חשמל ועוד.', cta: { label: 'הזמינו מקום', type: 'call' }, icon: 'wrench' },
    { title: 'אופניים וקורקינטים חשמליים', text: 'מבחר גדול מהחברות המוכרות ביותר בשוק – בואו להתרשם.', cta: { label: 'לאתר החנות', type: 'site' }, icon: 'bike' },
    { title: 'קסדות ואביזרים', text: 'קסדות, מנעולים, צמיגים ואביזרים נלווים. בטיחות קודם כל!', cta: { label: 'נווטו אלינו', type: 'waze' }, icon: 'helmet' },
    { title: 'תחזוקה שוטפת', text: 'שומרים על הכלי, מונעים תקלות עתידיות ומשדרגים. שירות מהיר ומסור.', cta: { label: 'התקשרו עכשיו', type: 'call' }, icon: 'gear' }
  ],

  // Reward unlocked after earning enough stars (max stars = 3 x number of levels = 18).
  reward: {
    starsRequired: 12,
    title: 'הטבה מיוחדת לשחקני גלגלי הבירה',      // PLACEHOLDER – set the real benefit
    text: 'הציגו את המסך הזה בחנות וקבלו הטבה מיוחדת!', // PLACEHOLDER – e.g. "10% הנחה על אביזרים"
    code: 'HABIRA-GAME',                            // PLACEHOLDER code
    terms: 'בתוקף בסניף בר אילן 39, ירושלים. בכפוף לתנאי החנות.'
  },

  // Optional analytics hook. Also pushes to window.dataLayer (GTM) when present.
  onEvent: function (name, data) { /* console.log('[habira]', name, data); */ }
};
