import { PLANS, SCHOOL_SIZES, compareLine, yearByMonth, yearlySaving } from '../../content/pricing';

const amount = (text) => Number(text.replace(/[£,]/g, ''));

describe('prices', () => {
  test('savings are worked out from the prices themselves', () => {
    const home = PLANS.find((plan) => plan.id === 'home').price;
    expect(yearByMonth(home)).toBe('£29.88');
    expect(yearlySaving(home)).toBe('£10.88');
    expect(compareLine(home, 'life')).toBe('Costs less than 3 years at the yearly price');
  });

  test('paying yearly always saves over 30%, as the page says', () => {
    [...PLANS, ...SCHOOL_SIZES].forEach(({ price }) => {
      expect(amount(yearlySaving(price)) / amount(yearByMonth(price))).toBeGreaterThan(0.3);
    });
  });

  test('lifetime is never a whole number of years, so "less than" is true', () => {
    PLANS.forEach(({ price }) => expect(amount(price.life) % amount(price.year)).not.toBe(0));
  });
});
