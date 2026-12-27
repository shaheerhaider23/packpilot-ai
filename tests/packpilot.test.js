import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';

import {
  isValidIsoDate,
  calculateDuration,
  formatDate,
  getTripStats,
  generateId,
  PACKING_CATEGORIES,
} from '../src/utils/tripHelpers.js';
import {
  generateSamplePackingList,
  createSampleTrips,
} from '../src/utils/packingGenerator.js';
import {
  EXPECTED_CATEGORIES,
  validateAiPackingResponse,
  flattenCategoriesToItems,
} from '../src/utils/packingValidator.js';
import {
  describeWeatherCode,
  getForecastCoverage,
  searchLocations,
  fetchWeatherForecast,
  fetchDestinationWeather,
} from '../src/services/weatherService.js';
import { generateWeatherSuggestions } from '../src/utils/weatherRecommendations.js';
import {
  getTrips,
  addTrip,
  getTripById,
  toggleItemPacked,
  addCustomItem,
  removeCustomItem,
  updateTripPackingList,
  setAllItemsPacked,
  deleteTrip,
  TRIPS_CHANGED_EVENT,
} from '../src/services/storageService.js';
import { generatePackingListWithGemini } from '../src/services/geminiService.js';
import {
  buildPdfFilename,
  createTripPdfDocument,
} from '../src/utils/pdfExporter.js';
import handler from '../api/generate-packing-list.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    end(raw) {
      this.body = JSON.parse(raw);
    },
  };
}

const VALID_TRIP = {
  destination: 'Murree, Pakistan',
  country: 'Pakistan',
  departureDate: '2027-01-12',
  returnDate: '2027-01-17',
  duration: 5,
  travellers: 2,
  travelStyle: 'Adventure',
  activities: ['Sightseeing', 'Hiking', 'Photography'],
  weatherForecast: null,
  weatherSuggestions: [],
};

describe('tripHelpers', () => {
  test('isValidIsoDate validates real calendar dates', () => {
    assert.equal(isValidIsoDate('2027-01-15'), true);
    assert.equal(isValidIsoDate('2024-02-29'), true);
    assert.equal(isValidIsoDate('2027-02-29'), false);
    assert.equal(isValidIsoDate('2027-02-30'), false);
    assert.equal(isValidIsoDate('2027-13-01'), false);
    assert.equal(isValidIsoDate('invalid'), false);
    assert.equal(isValidIsoDate(''), false);
  });

  test('calculateDuration handles normal, same-day, reversed, and invalid dates', () => {
    assert.equal(calculateDuration('2027-01-12', '2027-01-17'), 5);
    assert.equal(calculateDuration('2027-01-12', '2027-01-12'), 1);
    assert.equal(calculateDuration('2027-01-17', '2027-01-12'), 0);
    assert.equal(calculateDuration('2027-02-30', '2027-03-02'), 0);
    assert.equal(calculateDuration('', '2027-01-17'), 0);
  });

  test('formatDate formats valid dates and handles missing/invalid safely', () => {
    assert.equal(formatDate('2027-01-12'), 'Jan 12, 2027');
    assert.equal(formatDate(''), 'Not set');
    assert.equal(formatDate('2027-02-30'), '2027-02-30');
  });

  test('getTripStats handles empty, non-array, partial, and 100% packed lists', () => {
    assert.deepEqual(getTripStats([]), {
      total: 0,
      packed: 0,
      remaining: 0,
      percentage: 0,
      importantUnpacked: [],
    });
    assert.equal(getTripStats(null).total, 0);

    const items = [
      { id: '1', packed: true, important: true },
      { id: '2', packed: false, important: true },
      { id: '3', packed: false, important: false },
    ];
    const stats = getTripStats(items);
    assert.equal(stats.total, 3);
    assert.equal(stats.packed, 1);
    assert.equal(stats.remaining, 2);
    assert.equal(stats.percentage, 33);
    assert.equal(stats.importantUnpacked.length, 1);
  });

  test('generateId creates unique prefixed IDs', () => {
    const a = generateId('trip');
    const b = generateId('trip');
    assert.match(a, /^trip-/);
    assert.notEqual(a, b);
  });
});

describe('packingGenerator', () => {
  test('generates all 6 categories tailored to trip details', () => {
    const murree = generateSamplePackingList({
      destination: 'Murree, Pakistan',
      duration: 5,
      travellers: 2,
      travelStyle: 'Adventure',
      activities: ['Sightseeing', 'Hiking', 'Photography'],
    });
    const categories = new Set(murree.map((i) => i.category));
    for (const cat of PACKING_CATEGORIES) {
      assert.ok(categories.has(cat), `Missing category: ${cat}`);
    }
    assert.ok(murree.some((i) => /hiking/i.test(i.name)));
    assert.ok(murree.some((i) => /camera/i.test(i.name)));

    const business = generateSamplePackingList({
      destination: 'Lahore, Pakistan',
      duration: 3,
      travellers: 1,
      travelStyle: 'Business',
      activities: ['Business meetings'],
    });
    assert.ok(business.some((i) => /blazer|suit/i.test(i.name)));
    assert.ok(business.some((i) => /laptop/i.test(i.name)));
  });

  test('seeded sample trips explicitly include source: sample', () => {
    const trips = createSampleTrips();
    assert.equal(trips.length, 2);
    for (const trip of trips) {
      assert.equal(trip.source, 'sample');
      assert.ok(trip.items.length > 0);
    }
  });
});

describe('packingValidator', () => {
  test('normalizes aliases, duplicates, missing reasons, and invalid quantities', () => {
    const raw = {
      summary: '  Great winter trip summary  ',
      categories: [
        {
          name: 'Clothing',
          items: [
            { id: 'dup', name: 'Jacket', quantity: 2, reason: 'Warm.', important: true },
            { id: 'dup', name: 'jacket', quantity: 5, reason: 'Duplicate.', important: false },
            { id: 'dup', name: 'Thermal top', quantity: 'abc', reason: '', important: 1 },
          ],
        },
        {
          name: 'Activity-Specific',
          items: [{ id: 'a1', name: 'Camera', quantity: 999, reason: 'Photos.', important: false }],
        },
        {
          name: 'Unknown Category',
          items: [{ id: 'u1', name: 'Ignored', quantity: 1 }],
        },
        {
          name: 'Travel Essentials',
          items: [{ id: 'e1', name: 'Passport', quantity: -4, reason: 'ID check.', important: true }],
        },
      ],
    };

    const validated = validateAiPackingResponse(raw);
    assert.equal(validated.summary, 'Great winter trip summary');
    assert.equal(validated.categories.length, EXPECTED_CATEGORIES.length);

    const flat = flattenCategoriesToItems(validated.categories);
    assert.equal(flat.length, 4);
    assert.equal(flat.find((i) => i.name === 'Thermal top').quantity, '1');
    assert.equal(flat.find((i) => i.name === 'Camera').category, 'Activity-Specific Items');
    assert.equal(flat.find((i) => i.name === 'Camera').quantity, '99');
    assert.equal(flat.find((i) => i.name === 'Passport').quantity, '1');
    assert.equal(flat.find((i) => i.name === 'Thermal top').important, true);
  });

  test('rejects fundamentally invalid AI payloads', () => {
    assert.throws(() => validateAiPackingResponse(null));
    assert.throws(() => validateAiPackingResponse([]));
    assert.throws(() => validateAiPackingResponse({ summary: 'Empty', categories: [] }));
    assert.throws(() =>
      validateAiPackingResponse({
        categories: [{ name: 'Clothing', items: [{ name: 'One item only' }] }],
      })
    );
  });
});

describe('weatherService & weatherRecommendations', () => {
  let originalFetch;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test('maps WMO weather codes and handles missing codes', () => {
    assert.equal(describeWeatherCode(0).label, 'Clear sky');
    assert.equal(describeWeatherCode(63).iconKey, 'rain');
    assert.equal(describeWeatherCode(95).iconKey, 'storm');
    assert.equal(describeWeatherCode(null).label, 'Unavailable');
    assert.equal(describeWeatherCode(999).label, 'Weather code 999');
  });

  test('computes 16-day forecast coverage accurately', () => {
    const ref = new Date('2026-12-27T12:00:00');
    assert.equal(getForecastCoverage('2026-12-28', '2027-01-01', ref).coverage, 'full');
    const partial = getForecastCoverage('2027-01-09', '2027-01-15', ref);
    assert.equal(partial.coverage, 'partial');
    assert.ok(partial.unavailableDates.length > 0);
    assert.equal(getForecastCoverage('2027-01-25', '2027-01-30', ref).coverage, 'beyond');
    assert.equal(getForecastCoverage('2026-12-01', '2026-12-05', ref).coverage, 'past');
    assert.equal(getForecastCoverage('', '', ref).coverage, 'invalid');
  });

  test('searchLocations prioritizes country hint and handles empty input', async () => {
    assert.deepEqual(await searchLocations('   '), []);

    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({
        results: [
          { id: 1, name: 'London', admin1: 'Ontario', country: 'Canada', latitude: 42.98, longitude: -81.24 },
          { id: 2, name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.5, longitude: -0.12 },
        ],
      }),
    });

    const matches = await searchLocations('London, United Kingdom', 5);
    assert.equal(matches[0].country, 'United Kingdom');
  });

  test('searchLocations recognizes KPK as a region suffix with or without a comma', async () => {
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({
        results: [
          {
            id: 1,
            name: 'Kalam',
            admin1: 'Lorestan Province',
            country: 'Iran',
            latitude: 34.15,
            longitude: 47.98,
          },
          {
            id: 2,
            name: 'Kalam',
            admin1: 'Khyber Pakhtunkhwa',
            country: 'Pakistan',
            latitude: 35.48,
            longitude: 72.58,
          },
        ],
      }),
    });

    for (const query of ['Kalam KPK', 'Kalam, KPK']) {
      const matches = await searchLocations(query, 5);
      assert.equal(matches[0].country, 'Pakistan');
      assert.equal(matches[0].admin1, 'Khyber Pakhtunkhwa');
    }
  });

  test('fetchWeatherForecast handles out-of-range dates without calling API', async () => {
    let fetchCalled = false;
    globalThis.fetch = async () => {
      fetchCalled = true;
      throw new Error('Should not be called');
    };

    const res = await fetchWeatherForecast({
      latitude: 33.9,
      longitude: 73.39,
      departureDate: '2029-06-01',
      returnDate: '2029-06-05',
    });
    assert.equal(res.status, 'out_of_range');
    assert.equal(res.coverage, 'beyond');
    assert.equal(fetchCalled, false);
  });

  test('fetchDestinationWeather handles not_found and network error gracefully', async () => {
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ results: [] }) });
    const notFound = await fetchDestinationWeather({
      destination: 'ZzzNoSuchCity',
      departureDate: '2027-01-01',
      returnDate: '2027-01-03',
    });
    assert.equal(notFound.status, 'not_found');

    globalThis.fetch = async () => {
      throw new Error('Offline');
    };
    const origErr = console.error;
    console.error = () => {};
    const errRes = await fetchDestinationWeather({
      destination: 'Murree',
      departureDate: '2027-01-01',
      returnDate: '2027-01-03',
    });
    console.error = origErr;
    assert.equal(errRes.status, 'error');
  });

  test('generateWeatherSuggestions covers rain, cold, hot, UV, wind, snow, storm, dedup, and nulls', () => {
    const severeWinter = {
      summary: {
        tempMin: -2,
        tempMax: 5,
        maxRainProb: 80,
        totalPrecipitation: 15,
        maxWindSpeed: 40,
        maxUvIndex: 2,
      },
      days: [{ weatherCode: 73 }, { weatherCode: 95 }],
    };
    const rWinter = generateWeatherSuggestions(severeWinter, []);
    const ids = rWinter.suggestions.map((s) => s.id);
    assert.ok(ids.includes('weather-rain-gear'));
    assert.ok(ids.includes('weather-warm-jacket'));
    assert.ok(ids.includes('weather-cold-accessories'));
    assert.ok(ids.includes('weather-windbreaker'));
    assert.ok(ids.includes('weather-snow-boots'));
    assert.ok(ids.includes('weather-electronics-pouch'));

    const hotUv = {
      summary: {
        tempMin: 24,
        tempMax: 36,
        maxRainProb: 0,
        totalPrecipitation: 0,
        maxWindSpeed: 10,
        maxUvIndex: 9,
      },
      days: [{ weatherCode: 0 }],
    };
    const rHot = generateWeatherSuggestions(hotUv, [
      { name: 'UV-protective sunglasses' },
      { name: 'Broad-spectrum sunscreen SPF 50' },
    ]);
    assert.equal(rHot.alreadyCoveredCount, 2);
    assert.ok(rHot.suggestions.some((s) => s.id === 'weather-light-clothing'));
    assert.ok(!rHot.suggestions.some((s) => s.id === 'weather-sunglasses'));

    const allNull = {
      summary: {
        tempMin: null,
        tempMax: null,
        maxRainProb: null,
        totalPrecipitation: null,
        maxWindSpeed: null,
        maxUvIndex: null,
      },
      days: [{ weatherCode: null }],
    };
    assert.equal(generateWeatherSuggestions(allNull, []).suggestions.length, 0);
  });
});

describe('storageService lifecycle & corruption safety', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage();
  });

  test('full CRUD lifecycle preserves custom items and respects empty state after delete', () => {
    const initial = getTrips();
    assert.equal(initial.length, 2);

    const trip = {
      id: 'trip-life-1',
      destination: 'Skardu, Pakistan',
      departureDate: '2027-03-01',
      returnDate: '2027-03-06',
      duration: 5,
      travellers: 2,
      travelStyle: 'Adventure',
      activities: ['Hiking'],
      source: 'pending',
      needsAiGeneration: true,
      items: [],
    };
    addTrip(trip);
    assert.equal(getTrips().length, 3);
    assert.equal(getTripById('trip-life-1').destination, 'Skardu, Pakistan');

    let updated = addCustomItem('trip-life-1', {
      name: 'Trekking poles',
      category: 'Activity-Specific Items',
      quantity: '1 pair',
      reason: 'Steep climbs.',
      important: true,
    });
    const customId = updated.items[0].id;
    assert.equal(updated.items[0].isCustom, true);

    updated = updateTripPackingList('trip-life-1', {
      items: generateSamplePackingList(trip),
      summary: 'Test summary',
      source: 'ai',
      aiModel: 'gemini-3.5-flash-lite',
    });
    assert.ok(updated.items.some((i) => i.id === customId));
    assert.equal(updated.needsAiGeneration, false);
    assert.equal(updated.source, 'ai');

    updated = toggleItemPacked('trip-life-1', updated.items[0].id);
    assert.equal(updated.items[0].packed, true);

    updated = setAllItemsPacked('trip-life-1', true);
    assert.equal(getTripStats(updated.items).percentage, 100);

    updated = setAllItemsPacked('trip-life-1', false);
    assert.equal(getTripStats(updated.items).packed, 0);

    updated = removeCustomItem('trip-life-1', customId);
    assert.ok(!updated.items.some((i) => i.id === customId));

    // Deleting all trips keeps storage empty without re-seeding
    for (const t of getTrips()) deleteTrip(t.id);
    assert.equal(getTrips().length, 0);
  });

  test('notifies open views when saved trips change in the current tab', () => {
    const originalWindow = globalThis.window;
    const events = [];
    globalThis.window = {
      dispatchEvent(event) {
        events.push(event.type);
      },
    };

    try {
      const trip = {
        id: 'trip-sync-1',
        destination: 'Lahore, Pakistan',
        items: [],
      };

      addTrip(trip);
      assert.equal(events.at(-1), TRIPS_CHANGED_EVENT);
      deleteTrip(trip.id);
      assert.equal(events.at(-1), TRIPS_CHANGED_EVENT);
      assert.equal(getTrips().some((savedTrip) => savedTrip.id === trip.id), false);
    } finally {
      if (originalWindow === undefined) {
        delete globalThis.window;
      } else {
        globalThis.window = originalWindow;
      }
    }
  });

  test('handles corrupted JSON and missing items arrays safely', () => {
    const origErr = console.error;
    console.error = () => {};
    localStorage.setItem('packpilot_trips_v1', '{not-json');
    assert.deepEqual(getTrips(), []);
    console.error = origErr;

    localStorage.setItem(
      'packpilot_trips_v1',
      JSON.stringify([{ id: 'broken-trip', destination: 'Test' }])
    );
    const updated = toggleItemPacked('broken-trip', 'missing-id');
    assert.deepEqual(updated.items, []);
  });
});

describe('Gemini serverless API & client service', () => {
  let originalFetch;
  let originalKey;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    originalKey = process.env.GEMINI_API_KEY;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
  });

  test('rejects non-POST, missing key, and invalid trip fields', async () => {
    let res = createMockRes();
    await handler({ method: 'GET' }, res);
    assert.equal(res.statusCode, 405);

    delete process.env.GEMINI_API_KEY;
    res = createMockRes();
    await handler({ method: 'POST', body: VALID_TRIP }, res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.code, 'MISSING_API_KEY');

    process.env.GEMINI_API_KEY = 'mock-key-for-unit-test';
    const invalidBodies = [
      { ...VALID_TRIP, destination: 'A' },
      { ...VALID_TRIP, departureDate: '2027-02-30' },
      { ...VALID_TRIP, returnDate: '2027-01-01' },
      { ...VALID_TRIP, duration: 2.5 },
      { ...VALID_TRIP, travellers: 25 },
      { ...VALID_TRIP, travelStyle: 'InvalidStyle' },
      { ...VALID_TRIP, activities: [] },
      { ...VALID_TRIP, activities: [''] },
    ];
    for (const badBody of invalidBodies) {
      res = createMockRes();
      await handler({ method: 'POST', body: badBody }, res);
      assert.equal(res.statusCode, 400, `Expected 400 for ${JSON.stringify(badBody)}`);
    }
  });

  test('handles valid JSON, markdown-fenced JSON, malformed JSON, 429, 500, and timeout', async () => {
    process.env.GEMINI_API_KEY = 'mock-key-for-unit-test';
    const validPayload = {
      summary: 'Tailored list. Live weather unavailable.',
      categories: [
        { name: 'Clothing', items: [{ id: 'c1', name: 'Jacket', quantity: 2, reason: 'Warm.', important: true }] },
        { name: 'Footwear', items: [{ id: 'f1', name: 'Boots', quantity: 2, reason: 'Grip.', important: true }] },
        { name: 'Toiletries', items: [{ id: 't1', name: 'Sunscreen', quantity: 1, reason: 'UV.', important: false }] },
        { name: 'Electronics', items: [{ id: 'e1', name: 'Power bank', quantity: 1, reason: 'Charge.', important: true }] },
        { name: 'Travel Essentials', items: [{ id: 'tr1', name: 'ID card', quantity: 2, reason: 'Check-in.', important: true }] },
        { name: 'Activity-Specific', items: [{ id: 'a1', name: 'Camera', quantity: 1, reason: 'Photos.', important: false }] },
      ],
    };

    // Valid response wrapped in markdown code fence
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: '```json\n' + JSON.stringify(validPayload) + '\n```' }] } }],
      }),
    });
    let res = createMockRes();
    await handler({ method: 'POST', body: VALID_TRIP }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.data.categories.length, 6);

    // Malformed JSON
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: '{oops' }] } }],
      }),
    });
    res = createMockRes();
    await handler({ method: 'POST', body: VALID_TRIP }, res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.code, 'INVALID_RESPONSE');

    // Quota exceeded
    globalThis.fetch = async () => ({ ok: false, status: 429 });
    res = createMockRes();
    await handler({ method: 'POST', body: VALID_TRIP }, res);
    assert.equal(res.statusCode, 429);
    assert.equal(res.body.code, 'QUOTA_EXCEEDED');

    // Upstream 500
    globalThis.fetch = async () => ({ ok: false, status: 500 });
    res = createMockRes();
    await handler({ method: 'POST', body: VALID_TRIP }, res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.code, 'GEMINI_ERROR');

    // Timeout
    globalThis.fetch = async () => {
      const err = new Error('timeout');
      err.name = 'AbortError';
      throw err;
    };
    res = createMockRes();
    await handler({ method: 'POST', body: VALID_TRIP }, res);
    assert.equal(res.statusCode, 504);
    assert.equal(res.body.code, 'TIMEOUT');
  });

  test('geminiService handles non-JSON HTML endpoint response cleanly', async () => {
    globalThis.fetch = async () => ({
      ok: false,
      status: 404,
      headers: { get: () => 'text/html' },
    });
    const result = await generatePackingListWithGemini({ trip: VALID_TRIP });
    assert.equal(result.status, 'error');
    assert.equal(result.code, 'ENDPOINT_UNAVAILABLE');
  });
});

describe('pdfExporter', () => {
  test('sanitizes filenames cleanly', () => {
    assert.equal(buildPdfFilename('Murree, Pakistan'), 'PackPilot_Murree_Packing_List.pdf');
    assert.equal(buildPdfFilename('New York / USA'), 'PackPilot_New_York_USA_Packing_List.pdf');
    assert.equal(buildPdfFilename(''), 'PackPilot_Trip_Packing_List.pdf');
  });

  test('builds valid multi-page PDFs for sample, AI+weather, and long text items', () => {
    const [sampleTrip] = createSampleTrips();
    const sampleDoc = createTripPdfDocument(sampleTrip, null, jsPDF);
    const sampleBytes = sampleDoc.output('arraybuffer');
    assert.equal(new TextDecoder().decode(new Uint8Array(sampleBytes).slice(0, 5)), '%PDF-');
    assert.ok(sampleDoc.getNumberOfPages() >= 2);

    const stressTrip = {
      ...sampleTrip,
      destination: 'San Francisco Bay Area, California, United States',
      source: 'ai',
      summary: 'AI summary tailored to cool coastal conditions and long walking tours.',
      items: [
        ...sampleTrip.items,
        {
          id: 'c1',
          category: 'Travel Essentials',
          name: 'Ultra-Compact Waterproof Insulated Travel Emergency Blanket & Rain Poncho Kit',
          quantity: '2 sets',
          reason:
            'Very long explanation verifying multi-line wrapping without overlapping quantity or status badges on A4 pages.',
          important: true,
          packed: true,
          isCustom: true,
        },
      ],
    };
    const weather = {
      location: { country: 'United States' },
      forecast: {
        summary: {
          primaryCondition: 'Partly cloudy',
          tempMin: 9,
          tempMax: 16,
          maxRainProb: 45,
          totalPrecipitation: 3.2,
          maxWindSpeed: 28,
          maxUvIndex: 4.5,
        },
      },
    };
    const aiDoc = createTripPdfDocument(stressTrip, weather, jsPDF);
    const aiBytes = aiDoc.output('arraybuffer');
    assert.equal(new TextDecoder().decode(new Uint8Array(aiBytes).slice(0, 5)), '%PDF-');
    assert.ok(aiDoc.getNumberOfPages() >= 2);
  });

  test('throws clearly on empty packing list or missing constructor', () => {
    assert.throws(() => createTripPdfDocument({ destination: 'X', items: [] }, null, jsPDF));
    assert.throws(() =>
      createTripPdfDocument({ destination: 'X', items: [{ name: 'Hat' }] }, null, null)
    );
  });
});
