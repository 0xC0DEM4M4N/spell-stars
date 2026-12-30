// Everything on /pricing that is likely to change. The prices are PLANNED: nobody
// has been charged yet, and the page has to keep saying so, because UK rules treat
// a crossed-out price that was never charged as a misleading discount. When
// charging starts, set LAUNCH_FREE to false and the crossings-out disappear.
export const LAUNCH_FREE = true;
export const CLASS_SIZE = 35;

export const PLANS = [
  {
    id: 'home',
    name: 'Home',
    who: 'For one family, up to 5 children',
    price: '£19',
    per: 'a year',
    also: 'or £2.49 a month',
    points: ['Every year group, Reception to Year 6', 'Practice, games, crosswords and dictation', 'Your own lessons and print sheets'],
  },
  {
    id: 'class',
    name: 'One class',
    who: `For a teacher or tutor, up to ${CLASS_SIZE} children`,
    price: '£29',
    per: 'a year',
    also: 'less than £1 a child',
    points: ['Everything in Home', 'Print sheets for the whole class', 'Lessons to share with parents by link'],
    keep: true,
  },
  {
    id: 'school',
    name: 'Whole school',
    who: 'For every class and every teacher',
    price: '£99',
    per: 'a year',
    also: 'for up to 100 children',
    points: ['Everything in One class', 'No limit on teachers', 'One yearly invoice, no charge per child'],
  },
];

export const SCHOOL_SIZES = [
  { size: 'Up to 100 children', price: '£99' },
  { size: '101 to 210 children', price: '£179' },
  { size: '211 to 420 children', price: '£299' },
  { size: 'More than 420 children', price: '£399' },
];

export const PRICE_FAQS = [
  {
    q: 'When does the free launch end?',
    a: "We haven't set a date yet. We'll email everyone with an account before it ends, and nothing will be charged automatically.",
  },
  {
    q: 'What do I keep if I make an account now?',
    a: `One class, free for ever. A class is one group of up to ${CLASS_SIZE} children, or your own family at home.`,
  },
  {
    q: 'Do I need to give card details?',
    a: "No. We only ask for an email address. You'd only be asked to pay if you chose to buy a plan later.",
  },
  {
    q: 'Can I use it without an account?',
    a: 'Yes, everything works without one during the launch. An account is what keeps your free class afterwards.',
  },
];
