/**
 * Generates weather-based packing suggestions using ONLY actual forecast values.
 * Skips any rule whose required weather metric is missing (null/undefined).
 * Also avoids suggesting items that already exist in the user's packing checklist.
 */
export function generateWeatherSuggestions(forecast, existingItems = []) {
  if (!forecast || !forecast.summary || !Array.isArray(forecast.days) || forecast.days.length === 0) {
    return { suggestions: [], alreadyCoveredCount: 0 };
  }

  const { summary, days } = forecast;
  const candidates = [];

  const hasSnow = days.some((d) =>
    [56, 57, 66, 67, 71, 73, 75, 77, 85, 86].includes(d.weatherCode)
  );
  const hasThunderstorm = days.some((d) => [95, 96, 99].includes(d.weatherCode));

  // Rain expected
  if (
    (typeof summary.maxRainProb === 'number' && summary.maxRainProb >= 40) ||
    (typeof summary.totalPrecipitation === 'number' && summary.totalPrecipitation >= 2)
  ) {
    const rainDetails = [];
    if (typeof summary.maxRainProb === 'number') {
      rainDetails.push(`up to ${summary.maxRainProb}% rain probability`);
    }
    if (typeof summary.totalPrecipitation === 'number' && summary.totalPrecipitation > 0) {
      rainDetails.push(`${summary.totalPrecipitation} mm expected precipitation`);
    }

    candidates.push({
      id: 'weather-rain-gear',
      name: 'Compact umbrella or raincoat',
      category: 'Travel Essentials',
      trigger:
        typeof summary.maxRainProb === 'number'
          ? `Rain ${summary.maxRainProb}%`
          : `${summary.totalPrecipitation} mm rain`,
      reason: `Forecast shows ${rainDetails.join(' and ')} during your covered travel dates.`,
      keywords: ['umbrella', 'raincoat', 'rain shell', 'rain jacket', 'poncho'],
    });
  }

  // Low temperatures
  if (typeof summary.tempMin === 'number' && summary.tempMin <= 12) {
    candidates.push({
      id: 'weather-warm-jacket',
      name: 'Warm jacket & layered clothing',
      category: 'Clothing',
      trigger: `Low ${summary.tempMin}°C`,
      reason: `Temperatures drop as low as ${summary.tempMin}°C, so warm layers will keep you comfortable.`,
      keywords: ['fleece', 'layered jacket', 'warm jacket', 'coat', 'sweater', 'thermal'],
    });
  }

  // Very cold temperatures
  if (typeof summary.tempMin === 'number' && summary.tempMin <= 4) {
    candidates.push({
      id: 'weather-cold-accessories',
      name: 'Gloves, beanie & scarf',
      category: 'Clothing',
      trigger: `Cold ${summary.tempMin}°C`,
      reason: `Near-freezing lows of ${summary.tempMin}°C are forecast; insulating accessories help prevent heat loss.`,
      keywords: ['gloves', 'beanie', 'scarf', 'wool hat'],
    });
  }

  // High temperatures
  if (typeof summary.tempMax === 'number' && summary.tempMax >= 28) {
    candidates.push({
      id: 'weather-light-clothing',
      name: 'Lightweight breathable clothing',
      category: 'Clothing',
      trigger: `High ${summary.tempMax}°C`,
      reason: `Daytime highs reach ${summary.tempMax}°C; light cotton or moisture-wicking fabrics help you stay cool.`,
      keywords: ['lightweight tops', 'breathable', 'shorts', 'linen'],
    });
  }

  // High UV index or high heat sun protection
  if (typeof summary.maxUvIndex === 'number' && summary.maxUvIndex >= 6) {
    candidates.push(
      {
        id: 'weather-sunscreen',
        name: 'Broad-spectrum sunscreen (SPF 30+)',
        category: 'Toiletries',
        trigger: `UV ${summary.maxUvIndex}`,
        reason: `Forecast UV index peaks at ${summary.maxUvIndex} (high). Reapply sunscreen when outdoors.`,
        keywords: ['sunscreen', 'spf', 'sunblock'],
      },
      {
        id: 'weather-sunglasses',
        name: 'UV-protective sunglasses',
        category: 'Travel Essentials',
        trigger: `UV ${summary.maxUvIndex}`,
        reason: `High UV exposure (up to ${summary.maxUvIndex}) calls for proper eye protection.`,
        keywords: ['sunglasses'],
      },
      {
        id: 'weather-sun-hat',
        name: 'Wide-brim hat or cap',
        category: 'Clothing',
        trigger: `UV ${summary.maxUvIndex}`,
        reason: `Helps shield your face and neck during strong UV hours (peak UV ${summary.maxUvIndex}).`,
        keywords: ['sun hat', 'cap', 'wide-brim'],
      }
    );
  }

  // Strong winds
  if (typeof summary.maxWindSpeed === 'number' && summary.maxWindSpeed >= 28) {
    candidates.push({
      id: 'weather-windbreaker',
      name: 'Wind-resistant jacket',
      category: 'Clothing',
      trigger: `Wind ${summary.maxWindSpeed} km/h`,
      reason: `Peak wind speeds reach ${summary.maxWindSpeed} km/h, so a wind-blocking outer layer is recommended.`,
      keywords: ['windbreaker', 'wind-resistant', 'shell'],
    });
  }

  // Snow
  if (hasSnow) {
    candidates.push({
      id: 'weather-snow-boots',
      name: 'Waterproof insulated boots',
      category: 'Footwear',
      trigger: 'Snow forecast',
      reason: 'Snow or freezing precipitation appears in your forecast; insulated waterproof footwear improves grip and warmth.',
      keywords: ['snow boots', 'insulated boots', 'waterproof boots'],
    });
  }

  // Thunderstorms
  if (hasThunderstorm) {
    candidates.push({
      id: 'weather-electronics-pouch',
      name: 'Waterproof pouch for electronics',
      category: 'Electronics',
      trigger: 'Thunderstorm',
      reason: 'Thunderstorm activity is forecast; protect your phone, power bank, and documents from heavy rain.',
      keywords: ['waterproof phone pouch', 'waterproof pouch', 'dry bag'],
    });
  }

  const existingNames = existingItems.map((item) => item.name.toLowerCase());
  const suggestions = [];
  let alreadyCoveredCount = 0;

  for (const candidate of candidates) {
    const alreadyExists = existingNames.some((existingName) =>
      candidate.keywords.some((kw) => existingName.includes(kw))
    );
    if (alreadyExists) {
      alreadyCoveredCount += 1;
    } else {
      suggestions.push(candidate);
    }
  }

  return { suggestions, alreadyCoveredCount };
}
