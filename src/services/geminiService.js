import {
  flattenCategoriesToItems,
  validateAiPackingResponse,
} from '../utils/packingValidator.js';

const AI_ENDPOINT = '/api/generate-packing-list';
const CLIENT_TIMEOUT_MS = 25000;

/**
 * Calls the server-side Gemini endpoint to generate a structured packing list.
 * The Gemini API key is NEVER exposed in frontend code.
 *
 * Returns:
 *   { status: 'ok', summary, items, model }
 * or:
 *   { status: 'error', code, message }
 */
export async function generatePackingListWithGemini({
  trip,
  weatherState = null,
  weatherSuggestions = [],
}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  const payload = {
    destination: trip.destination,
    country: weatherState?.location?.country || trip.location?.country || '',
    departureDate: trip.departureDate,
    returnDate: trip.returnDate,
    duration: trip.duration,
    travellers: trip.travellers,
    travelStyle: trip.travelStyle,
    activities: trip.activities || [],
    weatherForecast: weatherState?.forecast?.summary ? weatherState.forecast : null,
    weatherSuggestions: Array.isArray(weatherSuggestions) ? weatherSuggestions : [],
  };

  try {
    const response = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(payload),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        status: 'error',
        code: 'ENDPOINT_UNAVAILABLE',
        message:
          'The AI packing endpoint is not available in this environment. Using the sample packing list instead.',
      };
    }

    const result = await response.json();

    if (!response.ok || !result?.ok) {
      return {
        status: 'error',
        code: result?.code || 'GEMINI_ERROR',
        message:
          result?.error ||
          'AI packing generation failed. Using the sample packing list instead.',
      };
    }

    const validated = validateAiPackingResponse(result.data);
    const items = flattenCategoriesToItems(validated.categories);

    return {
      status: 'ok',
      summary: validated.summary,
      categories: validated.categories,
      items,
      model: result.model || 'gemini-3.5-flash-lite',
    };
  } catch (error) {
    if (error?.name === 'AbortError') {
      return {
        status: 'error',
        code: 'TIMEOUT',
        message:
          'AI generation took too long and timed out. Using the sample packing list instead.',
      };
    }

    if (error instanceof SyntaxError) {
      return {
        status: 'error',
        code: 'INVALID_RESPONSE',
        message:
          'Received an unreadable response from the AI service. Using the sample packing list instead.',
      };
    }

    return {
      status: 'error',
      code: 'NETWORK_ERROR',
      message:
        'Could not connect to the AI packing service. Check your connection and try again.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
