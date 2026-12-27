// @ts-check
/**
 * All page copy that is not a UI label. Each text field is { bn, en }.
 * Items with `sample: true` are demo content and must be replaced before launch.
 */

/** @typedef {{bn: string, en: string}} T */

export const services = [
  {
    id: 'building',
    icon: 'building',
    title: { bn: 'ভবন নির্মাণ', en: 'Building construction' },
    text: {
      bn: 'সরকারি অফিস, স্কুল, হাসপাতাল, আবাসিক ও শিল্প ভবনের পাইলিং থেকে ফিনিশিং পর্যন্ত সম্পূর্ণ সিভিল কাজ।',
      en: 'Complete civil works for offices, schools, hospitals, housing and factories, from piling to finishing.',
    },
    scope: {
      bn: ['পাইলিং ও ফাউন্ডেশন', 'RCC ফ্রেম ও ছাদ ঢালাই', 'ইটের গাঁথুনি ও প্লাস্টার', 'টাইলস, রং ও ফিনিশিং', 'বাউন্ডারি ওয়াল ও গেট'],
      en: ['Piling and foundations', 'RCC frame and slab casting', 'Brickwork and plaster', 'Tiles, paint and finishing', 'Boundary walls and gates'],
    },
  },
  {
    id: 'roads',
    icon: 'road',
    title: { bn: 'সড়ক নির্মাণ ও উন্নয়ন', en: 'Roads and pavements' },
    text: {
      bn: 'গ্রামীণ ও শহুরে সড়ক, BC কার্পেটিং, RCC রাস্তা, ফুটপাথ এবং নিয়মিত রক্ষণাবেক্ষণ।',
      en: 'Rural and urban roads, bituminous carpeting, RCC roads, footpaths and periodic maintenance.',
    },
    scope: {
      bn: ['মাটির কাজ ও বাঁধ', 'সাব-বেস ও বেস কোর্স', 'BC ও DBS ওয়্যারিং কোর্স', 'RCC রাস্তা ও ফুটপাথ', 'রোড মার্কিং ও সাইনেজ'],
      en: ['Earthwork and embankment', 'Sub-base and base course', 'BC and DBS wearing course', 'RCC roads and footpaths', 'Road marking and signage'],
    },
  },
  {
    id: 'bridges',
    icon: 'bridge',
    title: { bn: 'ব্রিজ ও কালভার্ট', en: 'Bridges and culverts' },
    text: {
      bn: 'RCC গার্ডার ব্রিজ, বক্স কালভার্ট ও পাইপ কালভার্ট। নকশা যাচাই থেকে হস্তান্তর পর্যন্ত সব কাজ।',
      en: 'RCC girder bridges, box and pipe culverts, from design checks to handover.',
    },
    scope: {
      bn: ['বক্স ও পাইপ কালভার্ট', 'RCC গার্ডার ব্রিজ', 'উইং ওয়াল ও প্রটেকশন', 'অ্যাপ্রোচ রোড', 'পুরনো ব্রিজ মেরামত'],
      en: ['Box and pipe culverts', 'RCC girder bridges', 'Wing walls and protection', 'Approach roads', 'Repair of old bridges'],
    },
  },
  {
    id: 'water',
    icon: 'water',
    title: { bn: 'পানি, স্যানিটেশন ও ড্রেনেজ', en: 'Water, sanitation and drainage' },
    text: {
      bn: 'RCC ড্রেন, ডিপ টিউবওয়েল, পানির লাইন, স্যানিটারি ও প্লাম্বিংয়ের কাজ, শহর ও গ্রাম দুই জায়গাতেই।',
      en: 'RCC drains, deep tube wells, water lines, sanitary and plumbing works in towns and villages.',
    },
    scope: {
      bn: ['RCC ড্রেন ও স্লাব', 'ডিপ টিউবওয়েল', 'পানি সরবরাহ লাইন', 'স্যানিটারি ও প্লাম্বিং', 'সেপটিক ট্যাংক ও সোক ওয়েল'],
      en: ['RCC drains and covers', 'Deep tube wells', 'Water supply lines', 'Sanitary and plumbing', 'Septic tanks and soak wells'],
    },
  },
  {
    id: 'em',
    icon: 'bolt',
    title: { bn: 'ইলেকট্রিক্যাল ও মেকানিক্যাল', en: 'Electrical and mechanical' },
    text: {
      bn: 'ভবনের বিদ্যুতায়ন, সাবস্টেশন, জেনারেটর, লিফট, ফায়ার ডিটেকশন ও স্ট্রিট লাইট স্থাপন।',
      en: 'Building electrification, substations, generators, lifts, fire detection and street lighting.',
    },
    scope: {
      bn: ['অভ্যন্তরীণ বিদ্যুতায়ন', 'সাবস্টেশন ও জেনারেটর', 'লিফট স্থাপন ও সার্ভিসিং', 'ফায়ার ডিটেকশন ও প্রটেকশন', 'LED স্ট্রিট লাইট'],
      en: ['Internal electrification', 'Substations and generators', 'Lift installation and servicing', 'Fire detection and protection', 'LED street lighting'],
    },
  },
  {
    id: 'maintenance',
    icon: 'wrench',
    title: { bn: 'মেরামত, রক্ষণাবেক্ষণ ও সরবরাহ', en: 'Repair, maintenance and supply' },
    text: {
      bn: 'পুরনো স্থাপনার সংস্কার, বার্ষিক রক্ষণাবেক্ষণ চুক্তি এবং নির্মাণ সামগ্রী ও যন্ত্রপাতি সরবরাহ।',
      en: 'Renovation of existing structures, annual maintenance contracts and supply of materials and equipment.',
    },
    scope: {
      bn: ['সংস্কার ও রেট্রোফিটিং', 'বার্ষিক রক্ষণাবেক্ষণ', 'রড, সিমেন্ট, ইট সরবরাহ', 'অফিস আসবাব সরবরাহ', 'জরুরি মেরামত'],
      en: ['Renovation and retrofitting', 'Annual maintenance', 'Rod, cement and brick supply', 'Office furniture supply', 'Emergency repairs'],
    },
  },
];

/** Project categories match service ids so the filter and icons line up. */
export const projectCategories = [{ id: 'all', label: { bn: 'সব', en: 'All' } }, ...services.map((s) => ({ id: s.id, label: s.title }))];

export const projectStatus = {
  ongoing: { bn: 'চলমান', en: 'Ongoing' },
  done: { bn: 'সম্পন্ন', en: 'Completed' },
  planned: { bn: 'পরিকল্পিত', en: 'Planned' },
};

/**
 * Sample projects - replace with real work orders. Shown with a "sample" label.
 * `budget` (taka) is private: it is shown only in the admin panel and never sent to the website.
 */
export const seedProjects = [
  {
    id: 'p1',
    category: 'building',
    status: 'ongoing',
    year: 2026,
    title: { bn: 'চারতলা একাডেমিক ভবন নির্মাণ', en: 'Four-storey academic building' },
    client: { bn: 'সরকারি শিক্ষা প্রতিষ্ঠান', en: 'Public education institute' },
    location: { bn: 'মানিকগঞ্জ', en: 'Manikganj' },
    value: { bn: '৳ ৪.২ কোটি', en: 'Tk 4.2 crore' },
    tender: { bn: 'ই-জিপি দরপত্র আইডি ১০০০০০১ (নমুনা)', en: 'e-GP tender ID 1000001 (sample)' },
    start: '2026-09-01',
    end: '2027-08-31',
    progress: 38,
    plan: {
      bn: 'চারতলা ফাউন্ডেশনের ওপর চারতলা একাডেমিক ভবন। নিচতলায় অফিস ও লাইব্রেরি, ওপরের তিন তলায় ১২টি শ্রেণিকক্ষ, দুটি সিঁড়ি, র‍্যাম্প ও টয়লেট ব্লক।',
      en: 'A four-storey academic building on a four-storey foundation: offices and a library on the ground floor, 12 classrooms above, two stairs, a ramp and toilet blocks.',
    },
    milestones: [
      { title: { bn: 'মাটি পরীক্ষা ও লে-আউট', en: 'Soil test and layout' }, state: 'done' },
      { title: { bn: 'পাইলিং ও পাইল ক্যাপ', en: 'Piling and pile caps' }, state: 'done' },
      { title: { bn: 'নিচতলা ও দোতলার ছাদ ঢালাই', en: 'Ground and first floor slabs' }, state: 'doing' },
      { title: { bn: 'তিনতলা ও চারতলার কাঠামো', en: 'Second and third floor frame' }, state: 'todo' },
      { title: { bn: 'ইটের গাঁথুনি ও প্লাস্টার', en: 'Brickwork and plaster' }, state: 'todo' },
      { title: { bn: 'ফিনিশিং, বিদ্যুৎ ও হস্তান্তর', en: 'Finishing, electrical and handover' }, state: 'todo' },
    ],
    updates: [
      {
        id: 'u13',
        date: '2026-12-24',
        progress: 38,
        note: {
          bn: 'দোতলার ছাদের রড বাঁধাই শেষ, শাটারিং চলছে। আগামী সপ্তাহে ঢালাই।',
          en: 'First floor slab rebar done, shuttering in progress. Casting next week.',
        },
      },
      { id: 'u12', date: '2026-12-10', progress: 31, note: { bn: 'নিচতলার ছাদ ঢালাই সম্পন্ন। কিউরিং চলছে।', en: 'Ground floor slab cast. Curing in progress.' } },
      { id: 'u11', date: '2026-11-15', progress: 20, note: { bn: 'পাইল ক্যাপ ও গ্রেড বিম শেষ।', en: 'Pile caps and grade beams finished.' } },
    ],
    budget: { contract: 42000000, spent: 14500000, received: 12000000 },
  },
  {
    id: 'p2',
    category: 'roads',
    status: 'done',
    year: 2026,
    title: { bn: '২.৫ কিমি গ্রামীণ সড়ক BC কার্পেটিং', en: '2.5 km rural road carpeting' },
    client: { bn: 'স্থানীয় সরকার সংস্থা', en: 'Local government agency' },
    location: { bn: 'নওগাঁ', en: 'Naogaon' },
    value: { bn: '৳ ১.৮ কোটি', en: 'Tk 1.8 crore' },
    tender: { bn: 'ই-জিপি দরপত্র আইডি ১০০০০০২ (নমুনা)', en: 'e-GP tender ID 1000002 (sample)' },
    start: '2026-03-01',
    end: '2026-10-31',
    progress: 100,
    plan: {
      bn: '২.৫ কিমি গ্রামীণ সড়কে বেড প্রস্তুত, খোয়া বিছানো, প্রাইম কোট ও ৪০ মিমি বিটুমিনাস কার্পেটিং, দুই পাশে মাটির শোল্ডার।',
      en: 'Bed preparation, aggregate base, prime coat and 40 mm bituminous carpeting on 2.5 km of rural road, with earthen shoulders.',
    },
    milestones: [
      { title: { bn: 'বেড প্রস্তুত ও খোয়া', en: 'Bed and base course' }, state: 'done' },
      { title: { bn: 'কার্পেটিং', en: 'Carpeting' }, state: 'done' },
      { title: { bn: 'শোল্ডার ও হস্তান্তর', en: 'Shoulders and handover' }, state: 'done' },
    ],
    updates: [
      {
        id: 'u21',
        date: '2026-10-28',
        progress: 100,
        note: { bn: 'কাজ শেষ, ক্লায়েন্টের কাছে হস্তান্তর করা হয়েছে।', en: 'Work finished and handed over to the client.' },
      },
    ],
    budget: { contract: 18000000, spent: 16100000, received: 18000000 },
  },
  {
    id: 'p3',
    category: 'bridges',
    status: 'ongoing',
    year: 2026,
    title: { bn: '১২ মিটার RCC বক্স কালভার্ট', en: '12 m RCC box culvert' },
    client: { bn: 'স্থানীয় সরকার সংস্থা', en: 'Local government agency' },
    location: { bn: 'চাঁপাইনবাবগঞ্জ', en: 'Chapainawabganj' },
    value: { bn: '৳ ৮৫ লাখ', en: 'Tk 85 lakh' },
    tender: { bn: 'ই-জিপি দরপত্র আইডি ১০০০০০৩ (নমুনা)', en: 'e-GP tender ID 1000003 (sample)' },
    start: '2026-11-01',
    end: '2027-04-30',
    progress: 22,
    plan: {
      bn: 'খালের ওপর ১২ মিটার স্প্যানের RCC বক্স কালভার্ট, দুই পাশে উইং ওয়াল ও সংযোগ সড়ক।',
      en: 'A 12 m span RCC box culvert over a canal, with wing walls and approach roads on both sides.',
    },
    milestones: [
      { title: { bn: 'পানি সরানো ও খনন', en: 'Dewatering and excavation' }, state: 'done' },
      { title: { bn: 'বেস স্ল্যাব ঢালাই', en: 'Base slab' }, state: 'doing' },
      { title: { bn: 'দেয়াল ও ছাদ ঢালাই', en: 'Walls and top slab' }, state: 'todo' },
      { title: { bn: 'উইং ওয়াল ও সংযোগ সড়ক', en: 'Wing walls and approaches' }, state: 'todo' },
    ],
    updates: [
      { id: 'u31', date: '2026-12-20', progress: 22, note: { bn: 'খনন শেষ, বেস স্ল্যাবের রড বাঁধাই চলছে।', en: 'Excavation done, base slab rebar in progress.' } },
    ],
    budget: { contract: 8500000, spent: 2300000, received: 1700000 },
  },
  {
    id: 'p4',
    category: 'water',
    status: 'done',
    year: 2026,
    title: { bn: 'পৌর এলাকায় RCC ড্রেন ও ফুটপাথ', en: 'Municipal RCC drain and footpath' },
    client: { bn: 'পৌরসভা', en: 'Municipality' },
    location: { bn: 'গাজীপুর', en: 'Gazipur' },
    value: { bn: '৳ ১.২ কোটি', en: 'Tk 1.2 crore' },
    start: '2026-01-15',
    end: '2026-07-31',
    progress: 100,
    plan: { bn: '৮০০ মিটার RCC ড্রেন ও তার ওপর স্ল্যাবের ফুটপাথ।', en: '800 m of RCC drain with a slab footpath on top.' },
    milestones: [],
    updates: [{ id: 'u41', date: '2026-07-25', progress: 100, note: { bn: 'কাজ শেষ ও হস্তান্তর।', en: 'Finished and handed over.' } }],
    budget: { contract: 12000000, spent: 10400000, received: 12000000 },
  },
  {
    id: 'p5',
    category: 'em',
    status: 'planned',
    year: 2027,
    title: { bn: 'হাসপাতাল ভবনে ফায়ার ডিটেকশন সিস্টেম', en: 'Fire detection system for a hospital' },
    client: { bn: 'সরকারি স্বাস্থ্য প্রতিষ্ঠান', en: 'Public health facility' },
    location: { bn: 'জামালপুর', en: 'Jamalpur' },
    value: { bn: '৳ ৬০ লাখ', en: 'Tk 60 lakh' },
    start: '2027-02-01',
    end: '2027-06-30',
    progress: 0,
    plan: {
      bn: 'হাসপাতালের পাঁচতলা ভবনে স্মোক ও হিট ডিটেক্টর, ফায়ার অ্যালার্ম প্যানেল ও ম্যানুয়াল কল পয়েন্ট।',
      en: 'Smoke and heat detectors, an alarm panel and manual call points across a five-storey hospital building.',
    },
    milestones: [],
    updates: [],
    budget: { contract: 6000000, spent: 0, received: 0 },
  },
  {
    id: 'p6',
    category: 'maintenance',
    status: 'done',
    year: 2026,
    title: { bn: 'অফিস ভবনের সংস্কার ও রং', en: 'Office building renovation and painting' },
    client: { bn: 'বেসরকারি প্রতিষ্ঠান', en: 'Private company' },
    location: { bn: 'ঢাকা', en: 'Dhaka' },
    value: { bn: '৳ ৩৫ লাখ', en: 'Tk 35 lakh' },
    start: '2026-05-01',
    end: '2026-08-15',
    progress: 100,
    plan: {
      bn: 'পুরোনো অফিস ভবনের ছাদ মেরামত, প্লাস্টার, রং ও স্যানিটারি ফিটিংস বদল।',
      en: 'Roof repair, plaster, painting and new sanitary fittings for an old office building.',
    },
    milestones: [],
    updates: [{ id: 'u61', date: '2026-08-12', progress: 100, note: { bn: 'কাজ শেষ।', en: 'Finished.' } }],
    budget: { contract: 3500000, spent: 2950000, received: 3500000 },
  },
];

export const noticeCategories = {
  general: { bn: 'সাধারণ', en: 'General' },
  tender: { bn: 'দরপত্র', en: 'Tender' },
  job: { bn: 'নিয়োগ', en: 'Jobs' },
  supply: { bn: 'সরবরাহ', en: 'Supply' },
};

/** Sample notices - the admin panel replaces these on the live site. */
export const seedNotices = [
  {
    id: 'n1',
    date: '2026-12-27',
    category: 'general',
    ticker: true,
    highlight: true,
    title: { bn: 'ন্যায্য বাজার লিমিটেডের অফিসিয়াল ওয়েবসাইট চালু হলো', en: 'Nyajjo Bazar Limited launches its official website' },
    body: {
      bn: 'আমাদের সেবা, প্রকল্প, দরপত্রের কাগজপত্র ও বিজ্ঞপ্তি এখন থেকে এই ওয়েবসাইটে পাওয়া যাবে।',
      en: 'Our services, projects, tender documents and notices are now available on this website.',
    },
  },
  {
    id: 'n2',
    date: '2026-12-24',
    category: 'job',
    ticker: true,
    highlight: true,
    title: { bn: 'নিয়োগ: সাইট ইঞ্জিনিয়ার (সিভিল), আবেদন ১৫ জানুয়ারি পর্যন্ত', en: 'Hiring: Site Engineer (Civil), apply by 15 January' },
    body: {
      bn: 'বিএসসি বা ডিপ্লোমা ইন সিভিল ইঞ্জিনিয়ারিং, ন্যূনতম ২ বছরের অভিজ্ঞতা। সিভি পাঠান অফিসিয়াল ইমেইলে।',
      en: 'BSc or Diploma in Civil Engineering with at least 2 years of experience. Send your CV to our official e-mail.',
    },
  },
  {
    id: 'n3',
    date: '2026-12-20',
    category: 'supply',
    ticker: true,
    highlight: true,
    title: { bn: 'নির্মাণ সামগ্রী সরবরাহকারী তালিকাভুক্তির আবেদন আহ্বান', en: 'Call for construction material suppliers' },
    body: {
      bn: 'রড, সিমেন্ট, ইট, বালু ও পাথর সরবরাহকারী প্রতিষ্ঠান ট্রেড লাইসেন্সসহ যোগাযোগ করুন।',
      en: 'Suppliers of rod, cement, brick, sand and stone may contact us with their trade licence.',
    },
  },
  {
    id: 'n4',
    date: '2026-12-15',
    category: 'general',
    ticker: true,
    highlight: false,
    title: { bn: 'বিজয় দিবস উপলক্ষে ১৬ ডিসেম্বর অফিস বন্ধ', en: 'Office closed on 16 December for Victory Day' },
    body: {
      bn: '১৭ ডিসেম্বর থেকে স্বাভাবিক সময়সূচিতে অফিস খোলা থাকবে।',
      en: 'The office reopens on normal hours from 17 December.',
    },
  },
  {
    id: 'n5',
    date: '2026-12-10',
    category: 'tender',
    ticker: false,
    highlight: false,
    title: { bn: 'সাব-কন্ট্রাক্টর তালিকাভুক্তি: ইলেকট্রিক্যাল ও প্লাম্বিং', en: 'Sub-contractor enlistment: electrical and plumbing' },
    body: {
      bn: 'অভিজ্ঞ সাব-কন্ট্রাক্টর প্রতিষ্ঠান কাজের তালিকা ও কাগজপত্রসহ আবেদন করতে পারবেন।',
      en: 'Experienced sub-contractors may apply with their work list and documents.',
    },
  },
];

export const steps = [
  {
    title: { bn: 'দরপত্র ও পরিকল্পনা', en: 'Tender and planning' },
    text: { bn: 'দরপত্রের শর্ত, সাইট ও বাজেট যাচাই করে কাজের পরিকল্পনা।', en: 'We study the tender terms, the site and the budget, then plan the work.' },
  },
  {
    title: { bn: 'নকশা ও প্রাক্কলন', en: 'Design check and estimate' },
    text: { bn: 'নকশা পর্যালোচনা, পরিমাণ হিসাব ও কাজের সময়সূচি।', en: 'Drawing review, quantity take-off and a work schedule.' },
  },
  {
    title: { bn: 'নির্মাণ', en: 'Construction' },
    text: {
      bn: 'দক্ষ প্রকৌশলী ও শ্রমিক দিয়ে নিরাপদে নির্মাণ, প্রতিদিন সাইট রিপোর্ট।',
      en: 'Safe construction by skilled engineers and crews, with daily site reports.',
    },
  },
  {
    title: { bn: 'মান পরীক্ষা', en: 'Quality testing' },
    text: { bn: 'উপকরণ ও কাজের মান স্বীকৃত ল্যাবে পরীক্ষা করে রেকর্ড রাখা।', en: 'Materials and work are tested at recognised labs and the results recorded.' },
  },
  {
    title: { bn: 'হস্তান্তর ও রক্ষণাবেক্ষণ', en: 'Handover and upkeep' },
    text: { bn: 'সময়মতো হস্তান্তর, ত্রুটি দায় সময়ে বিনা খরচে মেরামত।', en: 'On-time handover and free repairs during the defect liability period.' },
  },
];

export const values = [
  {
    title: { bn: 'ন্যায্যতা', en: 'Fairness' },
    text: {
      bn: 'ন্যায্য দাম, ন্যায্য মজুরি আর সবার সাথে সমান আচরণ। আমাদের নামের অর্থই এটা।',
      en: 'Fair prices, fair wages and equal treatment. That is what our name means.',
    },
  },
  {
    title: { bn: 'মান', en: 'Quality' },
    text: { bn: 'দরপত্রের স্পেসিফিকেশন মেনে উপকরণ, প্রতিটি ধাপে পরীক্ষা।', en: 'Materials to tender specification, tested at every stage.' },
  },
  { title: { bn: 'সময়', en: 'Time' }, text: { bn: 'প্রতিশ্রুত সময়ের মধ্যে কাজ শেষ করা।', en: 'We finish within the promised time.' } },
  {
    title: { bn: 'নিরাপত্তা', en: 'Safety' },
    text: { bn: 'হেলমেট, হারনেস ও প্রশিক্ষণ ছাড়া কেউ সাইটে কাজ করে না।', en: 'Nobody works on site without a helmet, harness and training.' },
  },
  {
    title: { bn: 'স্বচ্ছতা', en: 'Transparency' },
    text: { bn: 'হিসাব, বিল ও অগ্রগতির সব কাগজ ক্লায়েন্টের কাছে খোলা থাকে।', en: 'Accounts, bills and progress are documented and open to the client.' },
  },
];

export const sectors = [
  {
    title: { bn: 'সরকারি প্রকৌশল সংস্থা', en: 'Government engineering agencies' },
    text: { bn: 'গণপূর্ত, এলজিইডি, সড়ক ও জনপথ, পানি উন্নয়ন বোর্ড, জনস্বাস্থ্য প্রকৌশল', en: 'PWD, LGED, RHD, BWDB, DPHE' },
  },
  {
    title: { bn: 'সিটি কর্পোরেশন ও পৌরসভা', en: 'City corporations and municipalities' },
    text: { bn: 'রাস্তা, ড্রেন, ফুটপাথ, মার্কেট ও কমিউনিটি স্থাপনা', en: 'Roads, drains, footpaths, markets and community buildings' },
  },
  {
    title: { bn: 'শিক্ষা ও স্বাস্থ্য প্রতিষ্ঠান', en: 'Education and health' },
    text: { bn: 'স্কুল, কলেজ, বিশ্ববিদ্যালয় ও হাসপাতাল ভবন', en: 'Schools, colleges, universities and hospitals' },
  },
  {
    title: { bn: 'শিল্প ও বেসরকারি প্রতিষ্ঠান', en: 'Industry and private sector' },
    text: { bn: 'কারখানা, গুদাম, অফিস ও অভ্যন্তরীণ সড়ক', en: 'Factories, warehouses, offices and internal roads' },
  },
  { title: { bn: 'আবাসন ডেভেলপার', en: 'Housing developers' }, text: { bn: 'আবাসিক ভবনের সিভিল ও ফিনিশিং কাজ', en: 'Civil and finishing works for housing' } },
  {
    title: { bn: 'উন্নয়ন সহযোগী প্রকল্প', en: 'Development partner projects' },
    text: { bn: 'দাতা সংস্থার অর্থায়নে অবকাঠামো প্রকল্প', en: 'Donor-funded infrastructure projects' },
  },
];

/** Legal and tender documents. Numbers are added once issued - never invent them. */
export const documents = [
  { title: { bn: 'যৌথ মূলধন কোম্পানি (RJSC) নিবন্ধন', en: 'RJSC incorporation' } },
  { title: { bn: 'ট্রেড লাইসেন্স', en: 'Trade licence' } },
  { title: { bn: 'ই-টিআইএন (TIN) সনদ', en: 'e-TIN certificate' } },
  { title: { bn: 'ভ্যাট নিবন্ধন (BIN)', en: 'VAT registration (BIN)' } },
  { title: { bn: 'e-GP দরপত্রদাতা নিবন্ধন', en: 'e-GP tenderer registration' } },
  { title: { bn: 'গণপূর্ত / এলজিইডি তালিকাভুক্তি', en: 'PWD / LGED enlistment' } },
  { title: { bn: 'ব্যাংক সলভেন্সি সনদ', en: 'Bank solvency certificate' } },
  { title: { bn: 'আমদানি-রপ্তানি নিবন্ধন (IRC)', en: 'Import registration (IRC)' } },
];

export const policies = [
  {
    title: { bn: 'স্বাস্থ্য ও নিরাপত্তা', en: 'Health and safety' },
    text: {
      bn: 'প্রতিটি সাইটে নিরাপত্তা কর্মকর্তা, দৈনিক টুলবক্স মিটিং, প্রাথমিক চিকিৎসা ব্যবস্থা।',
      en: 'A safety officer on every site, daily toolbox talks and first-aid cover.',
    },
  },
  {
    title: { bn: 'মান নিয়ন্ত্রণ', en: 'Quality control' },
    text: { bn: 'স্লাম্প, সিলিন্ডার ও রড পরীক্ষা; প্রতিটি ঢালাইয়ের রেকর্ড।', en: 'Slump, cylinder and rebar tests, with a record of every pour.' },
  },
  {
    title: { bn: 'পরিবেশ', en: 'Environment' },
    text: { bn: 'ধুলা নিয়ন্ত্রণ, বর্জ্য পৃথকীকরণ ও গাছ রক্ষা।', en: 'Dust control, waste separation and tree protection.' },
  },
  {
    title: { bn: 'সততা ও দুর্নীতিবিরোধী নীতি', en: 'Integrity and anti-corruption' },
    text: {
      bn: 'কোনো ঘুষ বা অনৈতিক সুবিধা দেওয়া-নেওয়া নয়; অভিযোগ সরাসরি ব্যবস্থাপনা পরিচালকের কাছে।',
      en: 'No bribes or improper benefits; complaints go straight to the managing director.',
    },
  },
];

/** Sample equipment plan - quantities are illustrative. */
export const equipment = [
  { name: { bn: 'এক্সকাভেটর', en: 'Excavator' }, use: { bn: 'মাটি কাটা ও ভরাট', en: 'Excavation and filling' }, qty: 2 },
  { name: { bn: 'রোড রোলার', en: 'Road roller' }, use: { bn: 'সড়ক কম্প্যাকশন', en: 'Road compaction' }, qty: 2 },
  { name: { bn: 'কংক্রিট মিক্সার', en: 'Concrete mixer' }, use: { bn: 'ঢালাই', en: 'Concrete casting' }, qty: 4 },
  { name: { bn: 'বিটুমিন হিটার ও স্প্রেয়ার', en: 'Bitumen heater and sprayer' }, use: { bn: 'BC কার্পেটিং', en: 'Bituminous carpeting' }, qty: 1 },
  { name: { bn: 'পাইলিং রিগ', en: 'Piling rig' }, use: { bn: 'ফাউন্ডেশন', en: 'Foundations' }, qty: 1 },
  { name: { bn: 'স্টিল শাটার ও প্রপ (সেট)', en: 'Steel shutters and props (sets)' }, use: { bn: 'ফর্মওয়ার্ক', en: 'Formwork' }, qty: 20 },
  { name: { bn: 'টোটাল স্টেশন', en: 'Total station' }, use: { bn: 'সার্ভে ও লেভেলিং', en: 'Survey and levelling' }, qty: 1 },
  { name: { bn: 'ডাম্প ট্রাক', en: 'Dump truck' }, use: { bn: 'মালামাল পরিবহন', en: 'Material transport' }, qty: 3 },
];

export const team = [
  { role: { bn: 'ব্যবস্থাপনা পরিচালক', en: 'Managing Director' } },
  { role: { bn: 'পরিচালক (প্রকৌশল)', en: 'Director (Engineering)' } },
  { role: { bn: 'প্রধান প্রকৌশলী (সিভিল)', en: 'Chief Engineer (Civil)' } },
  { role: { bn: 'প্রকৌশলী (ইলেকট্রিক্যাল)', en: 'Engineer (Electrical)' } },
  { role: { bn: 'দরপত্র ও হিসাব কর্মকর্তা', en: 'Tender and Accounts Officer' } },
  { role: { bn: 'নিরাপত্তা কর্মকর্তা', en: 'Safety Officer' } },
];

export const jobs = [
  {
    title: { bn: 'সাইট ইঞ্জিনিয়ার (সিভিল)', en: 'Site Engineer (Civil)' },
    meta: { bn: 'পূর্ণকালীন, ঢাকা ও প্রকল্প এলাকা', en: 'Full time, Dhaka and project sites' },
    req: { bn: 'বিএসসি/ডিপ্লোমা ইন সিভিল, ২+ বছর অভিজ্ঞতা, AutoCAD জানা', en: 'BSc/Diploma in Civil, 2+ years, AutoCAD' },
  },
  {
    title: { bn: 'দরপত্র সহকারী (e-GP)', en: 'Tender Assistant (e-GP)' },
    meta: { bn: 'পূর্ণকালীন, আজিমপুর অফিস', en: 'Full time, Azimpur office' },
    req: { bn: 'স্নাতক, e-GP তে দরপত্র জমার অভিজ্ঞতা, MS Excel দক্ষতা', en: 'Graduate, e-GP submission experience, MS Excel' },
  },
  {
    title: { bn: 'সাইট সুপারভাইজার', en: 'Site Supervisor' },
    meta: { bn: 'চুক্তিভিত্তিক, প্রকল্প এলাকা', en: 'Contract, project sites' },
    req: { bn: 'নির্মাণ কাজে ৩+ বছর অভিজ্ঞতা, শ্রমিক পরিচালনায় দক্ষ', en: '3+ years in construction, crew management' },
  },
];

export const faqs = [
  {
    q: { bn: 'আপনারা কি সরকারি দরপত্রে অংশ নেন?', en: 'Do you bid for government tenders?' },
    a: {
      bn: 'হ্যাঁ। e-GP পোর্টালের মাধ্যমে সরকারি দরপত্রে অংশ নিই এবং বেসরকারি কাজের জন্য সরাসরি প্রস্তাব দিই।',
      en: 'Yes. We bid through the e-GP portal and send direct proposals for private work.',
    },
  },
  {
    q: { bn: 'ঢাকার বাইরে কাজ করেন?', en: 'Do you work outside Dhaka?' },
    a: { bn: 'হ্যাঁ, দেশের যেকোনো জেলায় প্রকল্প এলাকায় সাইট অফিস করে কাজ করি।', en: 'Yes. We set up a site office wherever the project is.' },
  },
  {
    q: { bn: 'কাগজপত্র যাচাই করতে চাইলে কী করব?', en: 'How can I verify your documents?' },
    a: {
      bn: 'লাইসেন্স ও কমপ্লায়েন্স পেজে তালিকা আছে। মূল কপি দেখতে অফিসে আসুন বা ইমেইলে অনুরোধ করুন।',
      en: 'See the licences page for the list. Visit the office or e-mail us to see the originals.',
    },
  },
];

/**
 * Sample client records for the demo. The real list lives in the database and is kept from the admin
 * panel; only records marked "show on website" appear on the Clients page, and only their names.
 */
export const seedClients = [
  {
    id: 'c1',
    name: { bn: 'একটি উপজেলা পরিষদ (নমুনা)', en: 'An upazila council (sample)' },
    type: 'local',
    since: 2026,
    person: '',
    phone: '',
    email: '',
    address: '',
    note: '',
    public: true,
  },
  {
    id: 'c2',
    name: { bn: 'একটি সরকারি মাধ্যমিক বিদ্যালয় (নমুনা)', en: 'A government secondary school (sample)' },
    type: 'govt',
    since: 2026,
    person: '',
    phone: '',
    email: '',
    address: '',
    note: '',
    public: true,
  },
  {
    id: 'c3',
    name: { bn: 'একটি বেসরকারি পোশাক কারখানা (নমুনা)', en: 'A private garment factory (sample)' },
    type: 'private',
    since: 2026,
    person: '',
    phone: '',
    email: '',
    address: '',
    note: '',
    public: true,
  },
];

/** No sample videos: a video must show real work. The admin adds them from the panel. */
export const seedVideos = /** @type {any[]} */ ([]);
