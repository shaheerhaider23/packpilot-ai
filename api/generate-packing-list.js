import { validateAiPackingResponse } from '../src/utils/packingValidator.js';

const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_TIMEOUT_MS = 20000;
const ALLOWED_TRAVEL_STYLES = new Set(['Budget', 'Comfortable', 'Adventure', 'Business']);

function isValidCalendarDate(dateString) {
  if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false;
  }
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function validateTripInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object.';
  }

  const destination = typeof body.destination === 'string' ? body.destination.trim() : '';
  if (destination.length < 2 || destination.length > 120) {
    return 'Please provide a valid destination name (2–120 characters).';
  }

  const departureDate = typeof body.departureDate === 'string' ? body.departureDate.trim() : '';
  const returnDate = typeof body.returnDate === 'string' ? body.returnDate.trim() : '';
  if (!isValidCalendarDate(departureDate) || !isValidCalendarDate(returnDate)) {
    return 'Please provide valid departure and return dates (YYYY-MM-DD).';
  }
  if (returnDate < departureDate) {
    return 'Return date cannot be earlier than departure date.';
  }

  const duration = Number(body.duration);
  if (!Number.isInteger(duration) || duration < 1 || duration > 365) {
    return 'Trip duration must be a whole number between 1 and 365 days.';
  }

  const travellers = Number(body.travellers);
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 20) {
    return 'Number of travellers must be a whole number between 1 and 20.';
  }

  const travelStyle = typeof body.travelStyle === 'string' ? body.travelStyle.trim() : '';
  if (!ALLOWED_TRAVEL_STYLES.has(travelStyle)) {
    return 'Travel style must be Budget, Comfortable, Adventure, or Business.';
  }

  if (!Array.isArray(body.activities) || body.activities.length === 0) {
    return 'Please provide at least one planned activity.';
  }

  const cleanActivities = body.activities
    .filter((act) => typeof act === 'string' && act.trim().length > 0)
    .slice(0, 15);
  if (cleanActivities.length === 0) {
    return 'Activities must contain at least one valid activity name.';
  }

  return null;
}

function buildPrompt(trip) {
  const weatherSection = trip.weatherForecast?.summary
    ? JSON.stringify(
        {
          coverage: trip.weatherForecast.coverage || 'full',
          summary: trip.weatherForecast.summary,
          dailySample: Array.isArray(trip.weatherForecast.days)
            ? trip.weatherForecast.days.slice(0, 7)
            : [],
        },
        null,
        2
      )
    : 'LIVE_WEATHER_UNAVAILABLE (Do NOT invent or fabricate a weather forecast. Provide general destination-appropriate packing advice and clearly mention in the summary that live weather data was unavailable.)';

  const suggestionsSection =
    Array.isArray(trip.weatherSuggestions) && trip.weatherSuggestions.length > 0
      ? trip.weatherSuggestions
          .map((s) => `- ${s.name} (${s.trigger}): ${s.reason}`)
          .join('\n')
      : 'None available.';

  return `You are PackPilot AI, an expert travel packing assistant.
Generate a practical, personalized packing list as valid JSON ONLY (no markdown fences, no extra commentary).

Trip details:
- Destination: ${trip.destination}
- Country: ${trip.country || 'Not specified'}
- Departure Date: ${trip.departureDate}
- Return Date: ${trip.returnDate}
- Duration: ${trip.duration} day(s)
- Number of Travellers: ${trip.travellers}
- Travel Style: ${trip.travelStyle}
- Planned Activities: ${trip.activities.join(', ')}

Available Live Weather Forecast (Open-Meteo):
${weatherSection}

Weather-Based Packing Suggestions:
${suggestionsSection}

Return a JSON object with this exact shape:
{
  "summary": "Short 2-3 sentence explanation of the packing plan. Mention whether live weather data was used or unavailable.",
  "categories": [
    {
      "name": "Clothing",
      "items": [
        {
          "id": "unique-short-id",
          "name": "T-shirts",
          "quantity": 3,
          "reason": "Brief reason tailored to the trip duration, weather, or activities.",
          "important": false
        }
      ]
    }
  ]
}

Strict rules:
1. Include ALL 6 categories in this exact order:
   - "Clothing"
   - "Footwear"
   - "Toiletries"
   - "Electronics"
   - "Travel Essentials"
   - "Activity-Specific"
2. "quantity" must be a positive integer (total recommended count for the trip).
3. "important" must be a boolean (true for must-pack essentials like ID/passport, key weather gear, critical medications, main chargers).
4. Include 3 to 6 practical items per category (no duplicates).
5. If live weather is unavailable, NEVER invent temperatures, rain probabilities, or forecasts.`;
}

function extractJsonText(geminiResponse) {
  const candidate = geminiResponse?.candidates?.[0];
  const parts = candidate?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((part) => (typeof part?.text === 'string' ? part.text : ''))
    .join('')
    .trim();
}

function parseJsonSafely(text) {
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }
  // Strip accidental markdown code fences if present
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Vercel Serverless Function: POST /api/generate-packing-list
 * Keeps GEMINI_API_KEY strictly on the server.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, {
      ok: false,
      code: 'METHOD_NOT_ALLOWED',
      error: 'Only POST requests are allowed.',
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return sendJson(res, 503, {
      ok: false,
      code: 'MISSING_API_KEY',
      error: 'Gemini API key is not configured on the server.',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return sendJson(res, 400, {
        ok: false,
        code: 'INVALID_INPUT',
        error: 'Invalid JSON request body.',
      });
    }
  }

  const validationError = validateTripInput(body);
  if (validationError) {
    return sendJson(res, 400, {
      ok: false,
      code: 'INVALID_INPUT',
      error: validationError,
    });
  }

  const prompt = buildPrompt(body);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey.trim(),
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (response.status === 429) {
      return sendJson(res, 429, {
        ok: false,
        code: 'QUOTA_EXCEEDED',
        error: 'Gemini API quota has been exceeded. Please try again later.',
      });
    }

    if (!response.ok) {
      return sendJson(res, 502, {
        ok: false,
        code: 'GEMINI_ERROR',
        error: `Gemini API request failed (status ${response.status}).`,
      });
    }

    const geminiData = await response.json();
    const rawText = extractJsonText(geminiData);

    let parsed;
    try {
      parsed = parseJsonSafely(rawText);
    } catch {
      return sendJson(res, 502, {
        ok: false,
        code: 'INVALID_RESPONSE',
        error: 'Gemini returned malformed JSON that could not be parsed.',
      });
    }

    let validated;
    try {
      validated = validateAiPackingResponse(parsed);
    } catch {
      return sendJson(res, 502, {
        ok: false,
        code: 'INVALID_RESPONSE',
        error: 'Gemini returned an incomplete or invalid packing list structure.',
      });
    }

    return sendJson(res, 200, {
      ok: true,
      model: GEMINI_MODEL,
      data: validated,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      return sendJson(res, 504, {
        ok: false,
        code: 'TIMEOUT',
        error: 'The AI generation request timed out. Please try again.',
      });
    }

    return sendJson(res, 502, {
      ok: false,
      code: 'GEMINI_ERROR',
      error: 'Unable to communicate with the Gemini service right now.',
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
