// Everything on /pricing that is likely to change.
//
// The offer: anyone who makes an account by OFFER_ENDS keeps the whole site free
// for life. When that day has passed, the banner and the crossings-out go away by
// themselves and the page shows plain prices.
//
// The prices are PLANNED: nobody has been charged yet, and the page has to keep
// saying so while they are crossed out, because UK rules treat a crossed-out price
// that is never really charged as misleading.
export const OFFER_ENDS = '2027-03-31';
export const OFFER_ENDS_TEXT = '31 March 2027';
export const OFFER_ENDS_SHORT = '31 March';
export const offerIsOpen = (now = new Date()) => now <= new Date(`${OFFER_ENDS}T23:59:59`);

export const CLASS_SIZE = 35;

// How people can pay. `price` keys below match these ids.
export const BILLING = [
  { id: 'month', label: 'Per month', per: 'a month', note: 'Stop whenever you like.' },
  { id: 'year', label: 'Per year', per: 'a year', note: 'Saves over 30% compared with paying each month.' },
  {
    id: 'life',
    label: 'Lifetime',
    per: 'as a one-off payment',
    note: 'Pay once and never again. Every new feature is included, for as long as Startling Spelling is running.',
  },
];

export const PLANS = [
  {
    id: 'home',
    name: 'Home',
    who: 'For one family, up to 5 spellers',
    price: { month: '£2.49', year: '£19', life: '£49' },
    points: ['Every year group, Reception to Year 6', 'Practice, games, crosswords and dictation', 'Your own lessons and print sheets'],
  },
  {
    id: 'class',
    name: 'One class',
    who: `For a teacher or tutor, up to ${CLASS_SIZE} children at a time`,
    price: { month: '£3.49', year: '£29', life: '£79' },
    points: ['Everything in Home', 'Moves up a year by itself every September', 'Lessons to share with parents by link'],
  },
  {
    id: 'school',
    name: 'Whole school',
    who: 'Unlimited use across one school',
    from: true,
    price: { month: '£12', year: '£99', life: '£349' },
    points: ['Everything in One class', 'Unlimited classes, spellers and staff', 'One price for the school, not per child'],
  },
];

export const SCHOOL_SIZES = [
  { size: 'Up to 100 children', price: { month: '£12', year: '£99', life: '£349' } },
  { size: '101 to 210 children', price: { month: '£22', year: '£179', life: '£629' } },
  { size: '211 to 420 children', price: { month: '£36', year: '£299', life: '£1,049' } },
  { size: 'More than 420 children', price: { month: '£48', year: '£399', life: '£1,399' } },
];

const pence = (price) => Math.round(Number(price.replace(/[£,]/g, '')) * 100);
const pounds = (p) => `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: p % 100 ? 2 : 0 })}`;

/** What a year costs by the month, and what paying yearly saves. */
export const yearByMonth = (price) => pounds(pence(price.month) * 12);
export const yearlySaving = (price) => pounds(pence(price.month) * 12 - pence(price.year));

/** One line under a price, saying how the ways to pay compare. */
export function compareLine(price, billing) {
  if (billing === 'month') return `${yearByMonth(price)} over a year`;
  if (billing === 'year') return `Save ${yearlySaving(price)} on paying monthly`;
  return `Costs less than ${Math.ceil(pence(price.life) / pence(price.year))} years at the yearly price`;
}

export const PRICE_FAQS = [
  {
    q: 'What do I get if I sign up now?',
    a: `The whole site, with every feature, free for life. That includes new features we add later. Just make an account by ${OFFER_ENDS_TEXT}.`,
  },
  {
    q: 'What does "for life" mean?',
    a: 'For as long as Startling Spelling is running and you keep your account.',
  },
  {
    q: 'What happens in September?',
    a: `Every class moves up a year by itself, and the children keep their cards and their progress from Reception to Year 6. If you look after a different class each year, you can archive the old one once a year and add a new one, with up to ${CLASS_SIZE} children, at no extra cost.`,
  },
  {
    q: 'What if I sign up later?',
    a: `From 1 April 2027, new accounts will choose one of the plans on this page. You can pay by the month, by the year, or once for lifetime access.`,
  },
  {
    q: 'Does one account cover my whole school?',
    a: 'The offer is for the person who signs up, so ask each teacher to make their own account. It takes a minute.',
  },
  {
    q: 'Do I need to give card details?',
    a: 'No. We only ask for an email address, and nothing will ever be charged automatically.',
  },
  {
    q: 'Can I use it without an account?',
    a: `Yes, until ${OFFER_ENDS_TEXT}. An account is what keeps it free for you after that.`,
  },
];
