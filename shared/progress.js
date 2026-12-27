// @ts-check
/**
 * Project progress: milestones, dated updates and the private budget.
 * Shared by the website, the admin panel and the API so all three count progress the same way.
 * The budget is for the admin only: publicProject() removes it before anything reaches the website.
 */

/** @typedef {{bn: string, en: string}} T */

export const milestoneStates = /** @type {Record<string, T>} */ ({
  todo: { bn: 'বাকি', en: 'Not started' },
  doing: { bn: 'চলছে', en: 'In progress' },
  done: { bn: 'শেষ', en: 'Done' },
});

/** A whole number from 0 to 100. */
export const pct = (/** @type {unknown} */ n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

const DAY = 86_400_000;
const dayNum = (/** @type {string} */ d) => Date.parse(`${d}T00:00:00Z`) / DAY;

/** Share of the planned time that has passed, 0 to 100, or null without dates. */
export function timeShare(/** @type {string} */ start, /** @type {string} */ end, /** @type {string} */ today) {
  if (!start || !end || end <= start) return null;
  return pct(((dayNum(today) - dayNum(start)) / (dayNum(end) - dayNum(start))) * 100);
}

/** Whole days from today to the planned finish (negative when it has passed), or null. */
export const daysLeft = (/** @type {string} */ end, /** @type {string} */ today) => (end ? Math.round(dayNum(end) - dayNum(today)) : null);

/** Status that follows from progress: 100% is finished, any progress means the work has started. */
export function statusFor(/** @type {string} */ status, /** @type {number} */ progress) {
  if (progress >= 100) return 'done';
  if (progress > 0 && status !== 'ongoing') return 'ongoing';
  return status;
}

/** What the website may see of a project. */
export function publicProject(/** @type {any} */ p) {
  const out = { ...p };
  delete out.budget;
  return out;
}

/** Taka with lakh and crore grouping, in Bangla or English digits. */
export function taka(/** @type {number} */ n, /** @type {'bn'|'en'} */ lang) {
  const s = Math.round(Number(n) || 0).toLocaleString('en-IN');
  return lang === 'bn' ? `৳ ${s.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])}` : `Tk ${s}`;
}
