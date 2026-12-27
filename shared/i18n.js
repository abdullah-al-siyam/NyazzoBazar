// @ts-check
/** Interface labels. Bangla is the default language; English lives under /en/. */

export const langs = /** @type {const} */ (['bn', 'en']);

/** Pages in navigation order. `file` is the output file name inside each language folder. */
export const pages = [
  { id: 'home', file: 'index.html', nav: { bn: 'হোম', en: 'Home' } },
  { id: 'about', file: 'about.html', nav: { bn: 'আমাদের সম্পর্কে', en: 'About' } },
  { id: 'services', file: 'services.html', nav: { bn: 'সেবাসমূহ', en: 'Services' } },
  { id: 'projects', file: 'projects.html', nav: { bn: 'প্রকল্প', en: 'Projects' } },
  { id: 'capacity', file: 'capacity.html', nav: { bn: 'সক্ষমতা', en: 'Capacity' } },
  { id: 'team', file: 'team.html', nav: { bn: 'টিম', en: 'Team' } },
  { id: 'compliance', file: 'compliance.html', nav: { bn: 'লাইসেন্স ও কমপ্লায়েন্স', en: 'Licences' } },
  { id: 'clients', file: 'clients.html', nav: { bn: 'ক্লায়েন্ট', en: 'Clients' } },
  { id: 'notices', file: 'notices.html', nav: { bn: 'বিজ্ঞপ্তি', en: 'Notices' } },
  { id: 'careers', file: 'careers.html', nav: { bn: 'ক্যারিয়ার', en: 'Careers' } },
  { id: 'calendar', file: 'calendar.html', nav: { bn: 'ক্যালেন্ডার ২০২৭', en: 'Calendar 2027' } },
  { id: 'contact', file: 'contact.html', nav: { bn: 'যোগাযোগ', en: 'Contact' } },
  { id: 'hire', file: 'hire.html', nav: { bn: 'কাজ দিন', en: 'Hire us' } },
  { id: 'videos', file: 'videos.html', nav: { bn: 'কাজের ভিডিও', en: 'Work videos' } },
  { id: 'complaint', file: 'complaint.html', nav: { bn: 'অভিযোগ বাক্স', en: 'Complaints' } },
  // One page shows any project (project.html?id=...). It is reached from project cards, not from menus.
  { id: 'project', file: 'project.html', nav: { bn: 'প্রকল্পের বিবরণ', en: 'Project details' }, hidden: true },
];

/** Main menu shows the most used pages; the rest sit under "More" and in the footer. */
export const mainNav = ['home', 'about', 'services', 'projects', 'hire', 'notices', 'contact'];
export const moreNav = ['videos', 'capacity', 'team', 'compliance', 'clients', 'careers', 'calendar', 'complaint'];

export const ui = {
  bn: {
    skip: 'মূল লেখায় যান',
    menu: 'মেনু',
    close: 'বন্ধ করুন',
    more: 'আরও',
    switchLang: 'English',
    switchLangLabel: 'Switch to English',
    tickerLabel: 'বিজ্ঞপ্তি',
    calendarLink: 'ছুটির ক্যালেন্ডার ২০২৭',
    toDark: 'রাতের মোড চালু করুন',
    toLight: 'দিনের মোড চালু করুন',
    whatsapp: 'হোয়াটসঅ্যাপে লিখুন',
    ask: 'প্রশ্ন করুন',
    toTop: 'পেজের শুরুতে যান',
    allNotices: 'সব বিজ্ঞপ্তি',
    sample: 'নমুনা তথ্য। ডেমোর জন্য দেওয়া, আসল তথ্য পরে যুক্ত হবে',
    callUs: 'ফোন করুন',
    emailUs: 'ইমেইল করুন',
    talk: 'প্রকল্প নিয়ে কথা বলুন',
    seeServices: 'সেবাসমূহ দেখুন',
    seeAll: 'সব দেখুন',
    details: 'বিস্তারিত',
    address: 'ঠিকানা',
    phone: 'ফোন',
    email: 'ইমেইল',
    hours: 'অফিস সময়',
    openMap: 'গুগল ম্যাপে খুলুন',
    mapTitle: 'অফিসের অবস্থান: আজিমপুর, ঢাকা',
    filterAll: 'সব',
    search: 'খুঁজুন',
    searchNotices: 'বিজ্ঞপ্তি খুঁজুন',
    noNotices: 'এই ধরনের কোনো বিজ্ঞপ্তি নেই। অন্য বিভাগ বেছে নিন।',
    noProjects: 'এই বিভাগে এখনো কোনো প্রকল্প যুক্ত হয়নি।',
    client: 'ক্লায়েন্ট',
    location: 'স্থান',
    value: 'চুক্তিমূল্য',
    year: 'সাল',
    status: 'অবস্থা',
    qty: 'সংখ্যা',
    use: 'কাজ',
    item: 'যন্ত্রপাতি',
    docStatus: 'নম্বর যুক্ত হবে',
    nameTbd: 'নাম যুক্ত হবে',
    footerAbout: 'সরকারি ও বেসরকারি অবকাঠামো প্রকল্পে সিভিল, ইলেকট্রিক্যাল ও রক্ষণাবেক্ষণ কাজ।',
    quickLinks: 'পেজসমূহ',
    contactUs: 'যোগাযোগ',
    privacy: 'গোপনীয়তা নীতি',
    rights: 'সর্বস্বত্ব সংরক্ষিত',
    form: {
      name: 'আপনার নাম',
      org: 'প্রতিষ্ঠানের নাম',
      phone: 'মোবাইল নম্বর',
      email: 'ইমেইল',
      topic: 'বিষয়',
      message: 'বার্তা',
      optional: 'ঐচ্ছিক',
      send: 'বার্তা পাঠান',
      sending: 'পাঠানো হচ্ছে',
      topics: ['দরপত্র বা প্রকল্প', 'সাব-কন্ট্রাক্ট', 'মালামাল সরবরাহ', 'চাকরি', 'অন্যান্য'],
      ok: 'ধন্যবাদ, আপনার বার্তা পৌঁছেছে। এক কর্মদিবসের মধ্যে যোগাযোগ করা হবে।',
      okDemo: 'ডেমো: বার্তাটি এই ব্রাউজারে সংরক্ষিত হয়েছে এবং অ্যাডমিন প্যানেলের "বার্তা" অংশে দেখা যাবে। আসল সাইটে এটি সার্ভারে যাবে।',
      err: 'বার্তা পাঠানো যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন, বা সরাসরি ফোন করুন।',
      invalid: 'লাল চিহ্নিত ঘরগুলো ঠিক করে আবার পাঠান।',
      needName: 'নাম লিখুন',
      needPhone: '১১ সংখ্যার মোবাইল নম্বর লিখুন (যেমন ০১৭xxxxxxxx)',
      needEmail: 'সঠিক ইমেইল লিখুন',
      needMsg: 'অন্তত ১০ অক্ষরের বার্তা লিখুন',
    },
  },
  en: {
    skip: 'Skip to content',
    menu: 'Menu',
    close: 'Close',
    more: 'More',
    switchLang: 'বাংলা',
    switchLangLabel: 'বাংলায় দেখুন',
    tickerLabel: 'Notices',
    calendarLink: 'Holiday calendar 2027',
    toDark: 'Switch to night mode',
    toLight: 'Switch to day mode',
    whatsapp: 'Chat on WhatsApp',
    ask: 'Ask us',
    toTop: 'Back to top',
    allNotices: 'All notices',
    sample: 'Sample content for the demo. Real details will replace it',
    callUs: 'Call us',
    emailUs: 'E-mail us',
    talk: 'Discuss a project',
    seeServices: 'See our services',
    seeAll: 'See all',
    details: 'Details',
    address: 'Address',
    phone: 'Phone',
    email: 'E-mail',
    hours: 'Office hours',
    openMap: 'Open in Google Maps',
    mapTitle: 'Office location: Azimpur, Dhaka',
    filterAll: 'All',
    search: 'Search',
    searchNotices: 'Search notices',
    noNotices: 'No notices of this type. Choose another category.',
    noProjects: 'No projects in this category yet.',
    client: 'Client',
    location: 'Location',
    value: 'Contract value',
    year: 'Year',
    status: 'Status',
    qty: 'Units',
    use: 'Used for',
    item: 'Equipment',
    docStatus: 'Number to be added',
    nameTbd: 'Name to be added',
    footerAbout: 'Civil, electrical and maintenance works for public and private infrastructure.',
    quickLinks: 'Pages',
    contactUs: 'Contact',
    privacy: 'Privacy policy',
    rights: 'All rights reserved',
    form: {
      name: 'Your name',
      org: 'Organisation',
      phone: 'Mobile number',
      email: 'E-mail',
      topic: 'Topic',
      message: 'Message',
      optional: 'optional',
      send: 'Send message',
      sending: 'Sending',
      topics: ['Tender or project', 'Sub-contract', 'Material supply', 'Jobs', 'Other'],
      ok: 'Thank you, your message has reached us. We will reply within one working day.',
      okDemo: 'Demo: the message was saved in this browser and shows in the admin panel under "Messages". On the live site it goes to the server.',
      err: 'The message could not be sent. Check your connection and try again, or call us.',
      invalid: 'Fix the fields marked in red and send again.',
      needName: 'Enter your name',
      needPhone: 'Enter an 11-digit mobile number (e.g. 017xxxxxxxx)',
      needEmail: 'Enter a valid e-mail',
      needMsg: 'Write at least 10 characters',
    },
  },
};

const bnDigits = '০১২৩৪৫৬৭৮৯';
/** Convert ASCII digits to Bangla digits. */
export const bnNum = (/** @type {string|number} */ v) => String(v).replace(/\d/g, (d) => bnDigits[+d]);
/** Digits for the current language. */
export const num = (/** @type {string|number} */ v, /** @type {'bn'|'en'} */ lang) => (lang === 'bn' ? bnNum(v) : String(v));

export const dayNames = {
  bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
export const dayShort = {
  bn: ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র', 'শনি'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};
export const monthNames = {
  bn: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

const bnMonths = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const enMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Format an ISO date (YYYY-MM-DD) without timezone shifts. */
export function fmtDate(/** @type {string} */ iso, /** @type {'bn'|'en'} */ lang) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return lang === 'bn' ? `${bnNum(d)} ${bnMonths[m - 1]} ${bnNum(y)}` : `${d} ${enMonths[m - 1]} ${y}`;
}
