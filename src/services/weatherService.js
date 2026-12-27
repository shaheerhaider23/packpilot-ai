const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const REGION_HINT_ALIASES = new Map([
  ['kp', 'khyber pakhtunkhwa'],
  ['kpk', 'khyber pakhtunkhwa'],
]);
export const MAX_FORECAST_DAYS = 16;

/**
 * WMO Weather interpretation codes mapped to readable labels and icon keys.
 * Reference: https://open-meteo.com/en/docs
 */
const WEATHER_CODE_MAP = {
  0: { label: 'Clear sky', iconKey: 'sun' },
  1: { label: 'Mainly clear', iconKey: 'cloud-sun' },
  2: { label: 'Partly cloudy', iconKey: 'cloud-sun' },
  3: { label: 'Overcast', iconKey: 'cloud' },
  45: { label: 'Foggy', iconKey: 'fog' },
  48: { label: 'Depositing rime fog', iconKey: 'fog' },
  51: { label: 'Light drizzle', iconKey: 'rain' },
  53: { label: 'Moderate drizzle', iconKey: 'rain' },
  55: { label: 'Dense drizzle', iconKey: 'rain' },
  56: { label: 'Light freezing drizzle', iconKey: 'snow' },
  57: { label: 'Dense freezing drizzle', iconKey: 'snow' },
  61: { label: 'Slight rain', iconKey: 'rain' },
  63: { label: 'Moderate rain', iconKey: 'rain' },
  65: { label: 'Heavy rain', iconKey: 'rain' },
  66: { label: 'Light freezing rain', iconKey: 'snow' },
  67: { label: 'Heavy freezing rain', iconKey: 'snow' },
  71: { label: 'Slight snowfall', iconKey: 'snow' },
  73: { label: 'Moderate snowfall', iconKey: 'snow' },
  75: { label: 'Heavy snowfall', iconKey: 'snow' },
  77: { label: 'Snow grains', iconKey: 'snow' },
  80: { label: 'Slight rain showers', iconKey: 'rain' },
  81: { label: 'Moderate rain showers', iconKey: 'rain' },
  82: { label: 'Violent rain showers', iconKey: 'rain' },
  85: { label: 'Slight snow showers', iconKey: 'snow' },
  86: { label: 'Heavy snow showers', iconKey: 'snow' },
  95: { label: 'Thunderstorm', iconKey: 'storm' },
  96: { label: 'Thunderstorm with slight hail', iconKey: 'storm' },
  99: { label: 'Thunderstorm with heavy hail', iconKey: 'storm' },
};

/**
 * Converts a WMO weather code into a readable description and icon key.
 */
export function describeWeatherCode(code) {
  if (code === null || code === undefined) {
    return { label: 'Unavailable', iconKey: 'cloud' };
  }
  return WEATHER_CODE_MAP[code] || { label: `Weather code ${code}`, iconKey: 'cloud' };
}

/**
 * Formats a Date object as YYYY-MM-DD in local time.
 */
function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Generates an array of ISO date strings (YYYY-MM-DD) from start through end inclusive.
 */
function listDatesBetween(startIso, endIso) {
  const dates = [];
  const cursor = new Date(startIso + 'T00:00:00');
  const end = new Date(endIso + 'T00:00:00');

  if (Number.isNaN(cursor.getTime()) || Number.isNaN(end.getTime())) {
    return dates;
  }

  while (cursor <= end) {
    dates.push(toIsoDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

/**
 * Compares the user's trip dates against Open-Meteo's 16-day forecast window.
 * Never fabricates data for dates outside the available range.
 */
export function getForecastCoverage(departureDate, returnDate, referenceDate = new Date()) {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);

  const maxDate = new Date(today);
  maxDate.setDate(today.getDate() + (MAX_FORECAST_DAYS - 1));

  const todayIso = toIsoDate(today);
  const maxIso = toIsoDate(maxDate);

  if (!departureDate || !returnDate) {
    return {
      coverage: 'invalid',
      fetchStartDate: null,
      fetchEndDate: null,
      unavailableDates: [],
      todayIso,
      maxForecastDate: maxIso,
    };
  }

  if (returnDate < todayIso) {
    return {
      coverage: 'past',
      fetchStartDate: null,
      fetchEndDate: null,
      unavailableDates: listDatesBetween(departureDate, returnDate),
      todayIso,
      maxForecastDate: maxIso,
    };
  }

  if (departureDate > maxIso) {
    return {
      coverage: 'beyond',
      fetchStartDate: null,
      fetchEndDate: null,
      unavailableDates: listDatesBetween(departureDate, returnDate),
      todayIso,
      maxForecastDate: maxIso,
    };
  }

  const fetchStartDate = departureDate < todayIso ? todayIso : departureDate;
  const fetchEndDate = returnDate > maxIso ? maxIso : returnDate;

  const allTripDates = listDatesBetween(departureDate, returnDate);
  const coveredSet = new Set(listDatesBetween(fetchStartDate, fetchEndDate));
  const unavailableDates = allTripDates.filter((date) => !coveredSet.has(date));

  return {
    coverage: unavailableDates.length === 0 ? 'full' : 'partial',
    fetchStartDate,
    fetchEndDate,
    unavailableDates,
    todayIso,
    maxForecastDate: maxIso,
  };
}

/**
 * Searches Open-Meteo Geocoding API for matching destination cities.
 * Supports inputs like "Murree", "Murree, Pakistan", and "Kalam KPK".
 */
export async function searchLocations(query, count = 5) {
  const trimmed = (query || '').trim();
  if (!trimmed) {
    return [];
  }

  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  let cityQuery = parts[0] || trimmed;
  const locationHints = parts.slice(1);
  const regionSuffix = cityQuery.match(/^(.*?)\s+(KP|KPK)$/i);
  if (regionSuffix) {
    cityQuery = regionSuffix[1].trim();
    locationHints.unshift(regionSuffix[2]);
  }
  const normalizedHints = locationHints
    .map((hint) => {
      const normalized = hint.toLowerCase();
      return REGION_HINT_ALIASES.get(normalized) || normalized;
    })
    .filter(Boolean);

  const url = `${GEOCODING_URL}?name=${encodeURIComponent(cityQuery)}&count=${count}&language=en&format=json`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Geocoding request failed (${response.status}).`);
  }

  const data = await response.json();
  const rawResults = Array.isArray(data.results) ? data.results : [];

  const normalized = rawResults.map((item) => ({
    id: item.id,
    name: item.name,
    admin1: item.admin1 || '',
    country: item.country || '',
    countryCode: item.country_code || '',
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone || 'auto',
  }));

  if (normalizedHints.length === 0) {
    return normalized;
  }

  // Move results matching any supplied country/region hint to the front.
  return [...normalized].sort((a, b) => {
    const matchesHint = (location) =>
      normalizedHints.some(
        (hint) =>
          location.country.toLowerCase().includes(hint) ||
          location.admin1.toLowerCase().includes(hint)
      );
    const aMatches = matchesHint(a);
    const bMatches = matchesHint(b);
    if (aMatches === bMatches) return 0;
    return aMatches ? -1 : 1;
  });
}

/**
 * Computes a clean weather summary from available daily forecast rows.
 * Skips missing/null values so estimates are never invented.
 */
function buildForecastSummary(days) {
  const validMins = days.map((d) => d.tempMin).filter((v) => typeof v === 'number');
  const validMaxs = days.map((d) => d.tempMax).filter((v) => typeof v === 'number');
  const validRainProb = days
    .map((d) => d.precipitationProbabilityMax)
    .filter((v) => typeof v === 'number');
  const validPrecip = days
    .map((d) => d.precipitationSum)
    .filter((v) => typeof v === 'number');
  const validWind = days.map((d) => d.windSpeedMax).filter((v) => typeof v === 'number');
  const validUv = days.map((d) => d.uvIndexMax).filter((v) => typeof v === 'number');

  // Pick the most frequent weather condition across available days
  const codeCounts = new Map();
  days.forEach((d) => {
    if (typeof d.weatherCode === 'number') {
      codeCounts.set(d.weatherCode, (codeCounts.get(d.weatherCode) || 0) + 1);
    }
  });
  let primaryCode = null;
  let maxCount = 0;
  for (const [code, count] of codeCounts.entries()) {
    if (count > maxCount) {
      primaryCode = code;
      maxCount = count;
    }
  }
  const primary = describeWeatherCode(primaryCode);

  return {
    tempMin: validMins.length ? Math.round(Math.min(...validMins)) : null,
    tempMax: validMaxs.length ? Math.round(Math.max(...validMaxs)) : null,
    maxRainProb: validRainProb.length ? Math.round(Math.max(...validRainProb)) : null,
    totalPrecipitation: validPrecip.length
      ? Number(validPrecip.reduce((sum, val) => sum + val, 0).toFixed(1))
      : null,
    maxWindSpeed: validWind.length ? Math.round(Math.max(...validWind)) : null,
    maxUvIndex: validUv.length ? Number(Math.max(...validUv).toFixed(1)) : null,
    primaryCondition: primary.label,
    primaryIconKey: primary.iconKey,
  };
}

/**
 * Fetches daily weather forecast data from Open-Meteo for the given coordinates
 * and trip date range. Uses timezone=auto as requested.
 */
export async function fetchWeatherForecast({
  latitude,
  longitude,
  departureDate,
  returnDate,
}) {
  const coverageInfo = getForecastCoverage(departureDate, returnDate);

  if (coverageInfo.coverage === 'invalid') {
    return {
      status: 'out_of_range',
      coverage: 'invalid',
      days: [],
      summary: null,
      unavailableDates: [],
      maxForecastDate: coverageInfo.maxForecastDate,
      message: 'Valid departure and return dates are required to load a forecast.',
    };
  }

  if (coverageInfo.coverage === 'past') {
    return {
      status: 'out_of_range',
      coverage: 'past',
      days: [],
      summary: null,
      unavailableDates: coverageInfo.unavailableDates,
      maxForecastDate: coverageInfo.maxForecastDate,
      message: 'These trip dates are in the past, so an upcoming forecast is not available.',
    };
  }

  if (coverageInfo.coverage === 'beyond') {
    return {
      status: 'out_of_range',
      coverage: 'beyond',
      days: [],
      summary: null,
      unavailableDates: coverageInfo.unavailableDates,
      maxForecastDate: coverageInfo.maxForecastDate,
      message: `Open-Meteo provides forecasts up to ${MAX_FORECAST_DAYS} days ahead (through ${coverageInfo.maxForecastDate}). Live forecast data is not available for these dates yet.`,
    };
  }

  const dailyParams = [
    'weather_code',
    'temperature_2m_max',
    'temperature_2m_min',
    'precipitation_probability_max',
    'precipitation_sum',
    'wind_speed_10m_max',
    'uv_index_max',
  ].join(',');

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    daily: dailyParams,
    timezone: 'auto',
    start_date: coverageInfo.fetchStartDate,
    end_date: coverageInfo.fetchEndDate,
  });

  const response = await fetch(`${FORECAST_URL}?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`Weather forecast request failed (${response.status}).`);
  }

  const data = await response.json();
  const daily = data.daily;

  if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
    throw new Error('Weather API returned empty forecast data.');
  }

  const days = daily.time.map((date, idx) => {
    const code = daily.weather_code?.[idx] ?? null;
    const described = describeWeatherCode(code);

    return {
      date,
      weatherCode: code,
      condition: described.label,
      iconKey: described.iconKey,
      tempMax: daily.temperature_2m_max?.[idx] ?? null,
      tempMin: daily.temperature_2m_min?.[idx] ?? null,
      precipitationProbabilityMax: daily.precipitation_probability_max?.[idx] ?? null,
      precipitationSum: daily.precipitation_sum?.[idx] ?? null,
      windSpeedMax: daily.wind_speed_10m_max?.[idx] ?? null,
      uvIndexMax: daily.uv_index_max?.[idx] ?? null,
    };
  });

  return {
    status: coverageInfo.coverage === 'partial' ? 'partial' : 'ok',
    coverage: coverageInfo.coverage,
    timezone: data.timezone || 'auto',
    days,
    summary: buildForecastSummary(days),
    unavailableDates: coverageInfo.unavailableDates,
    maxForecastDate: coverageInfo.maxForecastDate,
    message:
      coverageInfo.coverage === 'partial'
        ? `Live forecast data is available through ${coverageInfo.maxForecastDate}. Remaining trip dates are outside Open-Meteo's ${MAX_FORECAST_DAYS}-day forecast window.`
        : '',
  };
}

/**
 * Convenience helper that resolves coordinates (if not already saved on the trip)
 * and loads the Open-Meteo forecast with friendly error handling.
 */
export async function fetchDestinationWeather({
  destination,
  departureDate,
  returnDate,
  location = null,
}) {
  try {
    let resolvedLocation = location;

    if (
      !resolvedLocation ||
      typeof resolvedLocation.latitude !== 'number' ||
      typeof resolvedLocation.longitude !== 'number'
    ) {
      const matches = await searchLocations(destination, 5);
      if (matches.length === 0) {
        return {
          status: 'not_found',
          location: null,
          forecast: null,
          message: `We could not find "${destination}" in the Open-Meteo geocoding directory. Try checking the spelling or entering the nearest major city.`,
        };
      }
      resolvedLocation = matches[0];
    }

    const forecast = await fetchWeatherForecast({
      latitude: resolvedLocation.latitude,
      longitude: resolvedLocation.longitude,
      departureDate,
      returnDate,
    });

    return {
      status: forecast.status,
      location: resolvedLocation,
      forecast,
      message: forecast.message || '',
    };
  } catch (error) {
    console.error('Open-Meteo weather error:', error);
    return {
      status: 'error',
      location: location || null,
      forecast: null,
      message:
        'Unable to reach the weather service right now. Please check your internet connection and try again.',
    };
  }
}
