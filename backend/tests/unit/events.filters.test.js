const { buildEventFilter } = require('../../src/modules/events/events.filters');

describe('buildEventFilter', () => {
  test('should return empty where for empty query', () => {
    const filter = buildEventFilter({});
    expect(filter).toEqual({});
  });

  test('should filter by name (case-insensitive partial)', () => {
    const filter = buildEventFilter({ q: 'rock' });
    expect(filter).toEqual({
      name: { contains: 'rock', mode: 'insensitive' }
    });
  });

  test('should filter by venue (partial)', () => {
    const filter = buildEventFilter({ venue: 'madison' });
    expect(filter).toEqual({
      venue: { contains: 'madison', mode: 'insensitive' }
    });
  });

  test('should filter by category (exact)', () => {
    const filter = buildEventFilter({ category: 'CONCERT' });
    expect(filter).toEqual({ category: 'CONCERT' });
  });

  test('should filter by dateFrom only', () => {
    const filter = buildEventFilter({ dateFrom: '2025-06-15T00:00:00Z' });
    expect(filter).toEqual({
      startsAt: { gte: new Date('2025-06-15T00:00:00Z') }
    });
  });

  test('should filter by dateTo only', () => {
    const filter = buildEventFilter({ dateTo: '2025-06-20T00:00:00Z' });
    expect(filter).toEqual({
      startsAt: { lte: new Date('2025-06-20T00:00:00Z') }
    });
  });

  test('should filter by date range (both dateFrom and dateTo)', () => {
    const filter = buildEventFilter({ 
      dateFrom: '2025-06-15T00:00:00Z',
      dateTo: '2025-06-20T00:00:00Z'
    });
    expect(filter).toEqual({
      startsAt: { 
        gte: new Date('2025-06-15T00:00:00Z'),
        lte: new Date('2025-06-20T00:00:00Z')
      }
    });
  });

  test('should filter by minPrice only', () => {
    const filter = buildEventFilter({ minPrice: 50 });
    expect(filter).toEqual({
      priceCents: { gte: 5000 }
    });
  });

  test('should filter by maxPrice only', () => {
    const filter = buildEventFilter({ maxPrice: 100 });
    expect(filter).toEqual({
      priceCents: { lte: 10000 }
    });
  });

  test('should filter by price range (both minPrice and maxPrice)', () => {
    const filter = buildEventFilter({ minPrice: 50, maxPrice: 100 });
    expect(filter).toEqual({
      priceCents: { gte: 5000, lte: 10000 }
    });
  });

  test('should combine multiple filters', () => {
    const filter = buildEventFilter({
      q: 'concert',
      venue: 'garden',
      category: 'CONCERT',
      dateFrom: '2025-06-15T00:00:00Z',
      dateTo: '2025-06-30T00:00:00Z',
      minPrice: 50,
      maxPrice: 200
    });
    expect(filter).toEqual({
      name: { contains: 'concert', mode: 'insensitive' },
      venue: { contains: 'garden', mode: 'insensitive' },
      category: 'CONCERT',
      startsAt: {
        gte: new Date('2025-06-15T00:00:00Z'),
        lte: new Date('2025-06-30T00:00:00Z')
      },
      priceCents: { gte: 5000, lte: 20000 }
    });
  });

  test('should handle undefined values gracefully', () => {
    const filter = buildEventFilter({
      q: undefined,
      venue: undefined,
      category: undefined,
      dateFrom: undefined,
      dateTo: undefined,
      minPrice: undefined,
      maxPrice: undefined
    });
    expect(filter).toEqual({});
  });
});