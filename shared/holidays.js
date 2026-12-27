// @ts-check
/**
 * Bangladesh government holidays 2027.
 * Source: Ministry of Public Administration notification no. 05.00.0000.175.08.0008.25-105,
 * dated 5 November 2026 (approved by the Cabinet on 2 November 2026): 29 holidays -
 * 15 general holidays and 14 by executive order. 20 May is both Buddha Purnima (general)
 * and the last Eid-ul-Azha day (executive), so 29 holidays fall on 28 dates.
 * `moon: true` marks dates that depend on the moon sighting and may move.
 * type: 'gen' = general holiday, 'exec' = executive-order holiday.
 */

/** @typedef {{date: string, type: 'gen'|'exec', moon?: boolean, region?: boolean, name: {bn: string, en: string}}} Holiday */

export const holidaySource = {
  bn: 'জনপ্রশাসন মন্ত্রণালয়ের প্রজ্ঞাপন নং ০৫.০০.০০০০.১৭৫.০৮.০০০৮.২৫-১০৫, তারিখ ৫ নভেম্বর ২০২৬',
  en: 'Ministry of Public Administration notification no. 05.00.0000.175.08.0008.25-105, 5 November 2026',
};

/** @type {Holiday[]} */
export const holidays2027 = [
  { date: '2027-01-24', type: 'exec', moon: true, name: { bn: 'শবে বরাত', en: 'Shab-e-Barat' } },
  { date: '2027-02-21', type: 'gen', name: { bn: 'শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস', en: "Language Martyrs' Day and International Mother Language Day" } },
  { date: '2027-03-05', type: 'gen', moon: true, name: { bn: 'জুমাতুল বিদা', en: 'Jumatul Bida' } },
  { date: '2027-03-07', type: 'exec', moon: true, name: { bn: 'শবে কদর', en: 'Shab-e-Qadr' } },
  { date: '2027-03-08', type: 'exec', moon: true, name: { bn: 'ঈদুল ফিতরের আগের দিন', en: 'Day before Eid-ul-Fitr' } },
  { date: '2027-03-09', type: 'exec', moon: true, name: { bn: 'ঈদুল ফিতরের আগের দিন', en: 'Day before Eid-ul-Fitr' } },
  { date: '2027-03-10', type: 'gen', moon: true, name: { bn: 'ঈদুল ফিতর', en: 'Eid-ul-Fitr' } },
  { date: '2027-03-11', type: 'exec', moon: true, name: { bn: 'ঈদুল ফিতরের পরের দিন', en: 'Day after Eid-ul-Fitr' } },
  { date: '2027-03-12', type: 'exec', moon: true, name: { bn: 'ঈদুল ফিতরের পরের দিন', en: 'Day after Eid-ul-Fitr' } },
  { date: '2027-03-26', type: 'gen', name: { bn: 'স্বাধীনতা ও জাতীয় দিবস', en: 'Independence and National Day' } },
  {
    date: '2027-04-13',
    type: 'gen',
    region: true,
    name: { bn: 'চৈত্র সংক্রান্তি (শুধু রাঙ্গামাটি, খাগড়াছড়ি ও বান্দরবান)', en: 'Chaitra Sankranti (Rangamati, Khagrachhari and Bandarban only)' },
  },
  { date: '2027-04-14', type: 'exec', name: { bn: 'বাংলা নববর্ষ (পহেলা বৈশাখ)', en: 'Bangla New Year (Pahela Baishakh)' } },
  { date: '2027-05-01', type: 'gen', name: { bn: 'মে দিবস', en: 'May Day' } },
  { date: '2027-05-15', type: 'exec', moon: true, name: { bn: 'ঈদুল আজহার আগের দিন', en: 'Day before Eid-ul-Azha' } },
  { date: '2027-05-16', type: 'exec', moon: true, name: { bn: 'ঈদুল আজহার আগের দিন', en: 'Day before Eid-ul-Azha' } },
  { date: '2027-05-17', type: 'gen', moon: true, name: { bn: 'ঈদুল আজহা', en: 'Eid-ul-Azha' } },
  { date: '2027-05-18', type: 'exec', moon: true, name: { bn: 'ঈদুল আজহার পরের দিন', en: 'Day after Eid-ul-Azha' } },
  { date: '2027-05-19', type: 'exec', moon: true, name: { bn: 'ঈদুল আজহার পরের দিন', en: 'Day after Eid-ul-Azha' } },
  { date: '2027-05-20', type: 'gen', name: { bn: 'বুদ্ধ পূর্ণিমা (বৈশাখী পূর্ণিমা)', en: 'Buddha Purnima' } },
  { date: '2027-05-20', type: 'exec', moon: true, name: { bn: 'ঈদুল আজহার পরের দিন', en: 'Day after Eid-ul-Azha' } },
  { date: '2027-06-16', type: 'exec', moon: true, name: { bn: 'আশুরা', en: 'Ashura' } },
  { date: '2027-08-05', type: 'gen', name: { bn: 'জুলাই গণঅভ্যুত্থান দিবস', en: 'July Mass Uprising Day' } },
  { date: '2027-08-15', type: 'gen', moon: true, name: { bn: 'ঈদে মিলাদুন্নবী (সা.)', en: 'Eid-e-Miladunnabi' } },
  { date: '2027-08-25', type: 'gen', name: { bn: 'জন্মাষ্টমী', en: 'Janmashtami' } },
  { date: '2027-10-09', type: 'exec', name: { bn: 'দুর্গাপূজা (নবমী)', en: 'Durga Puja (Nabami)' } },
  { date: '2027-10-10', type: 'gen', name: { bn: 'বিজয়া দশমী', en: 'Bijoya Dashami' } },
  { date: '2027-11-07', type: 'gen', name: { bn: 'জাতীয় বিপ্লব ও সংহতি দিবস', en: 'National Revolution and Solidarity Day' } },
  { date: '2027-12-16', type: 'gen', name: { bn: 'বিজয় দিবস', en: 'Victory Day' } },
  { date: '2027-12-25', type: 'gen', name: { bn: 'যিশুখ্রিষ্টের জন্মদিন (বড়দিন)', en: 'Christmas Day' } },
];

export const optionalNote = {
  bn: 'ঐচ্ছিক ছুটি: নিজ ধর্মের পর্বে সরকারি কর্মচারীরা পূর্বানুমতি নিয়ে বছরে সর্বোচ্চ ৩ দিন ঐচ্ছিক ছুটি নিতে পারেন। পার্বত্য চট্টগ্রামসহ ক্ষুদ্র নৃ-গোষ্ঠীর কর্মচারীদের জন্য ১২ ও ১৫ এপ্রিল বৈসাবি ও অনুরূপ উৎসবে ঐচ্ছিক ছুটি।',
  en: 'Optional holidays: government employees may take up to 3 optional days a year for festivals of their own faith, with prior approval. Employees from ethnic communities, including in the Chittagong Hill Tracts, have optional holidays on 12 and 15 April for Boishabi and similar festivals.',
};

/** Day of week, 0 = Sunday, for a YYYY-MM-DD date (calendar arithmetic, no time zones). */
export function weekday(/** @type {string} */ iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Friday and Saturday are the weekly holidays in Bangladesh. */
export const isWeekend = (/** @type {string} */ iso) => {
  const w = weekday(iso);
  return w === 5 || w === 6;
};

/** First holiday on or after `today` (YYYY-MM-DD), or null. */
export function nextHoliday(/** @type {string} */ today) {
  return holidays2027.find((h) => h.date >= today) ?? null;
}
