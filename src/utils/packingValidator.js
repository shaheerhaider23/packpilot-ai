/**
 * Shared validation and normalization helpers for AI-generated packing lists.
 * Used by both the Vercel serverless function and the React client so malformed
 * responses can never crash the application.
 */

export const EXPECTED_CATEGORIES = [
  'Clothing',
  'Footwear',
  'Toiletries',
  'Electronics',
  'Travel Essentials',
  'Activity-Specific Items',
];

const CATEGORY_ALIASES = {
  clothing: 'Clothing',
  clothes: 'Clothing',
  footwear: 'Footwear',
  shoes: 'Footwear',
  toiletries: 'Toiletries',
  'personal care': 'Toiletries',
  electronics: 'Electronics',
  tech: 'Electronics',
  'travel essentials': 'Travel Essentials',
  essentials: 'Travel Essentials',
  documents: 'Travel Essentials',
  'activity-specific': 'Activity-Specific Items',
  'activity-specific items': 'Activity-Specific Items',
  'activity specific': 'Activity-Specific Items',
  'activity specific items': 'Activity-Specific Items',
  activities: 'Activity-Specific Items',
};

function normalizeCategoryName(rawName) {
  if (typeof rawName !== 'string') return null;
  const key = rawName.trim().toLowerCase();
  return CATEGORY_ALIASES[key] || null;
}

function normalizeQuantity(rawQuantity) {
  if (typeof rawQuantity === 'number' && Number.isFinite(rawQuantity) && rawQuantity > 0) {
    return Math.min(Math.round(rawQuantity), 99);
  }
  if (typeof rawQuantity === 'string') {
    const parsed = parseInt(rawQuantity, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.min(parsed, 99);
    }
  }
  return 1;
}

function makeFallbackId(category, index) {
  const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `ai-${slug}-${index + 1}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Validates and normalizes Gemini's structured JSON output.
 * Ensures all 6 expected categories exist and every item has safe fields.
 * Throws an Error if the payload is fundamentally unusable.
 */
export function validateAiPackingResponse(rawData) {
  if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
    throw new Error('AI response is not a valid JSON object.');
  }

  if (!Array.isArray(rawData.categories) || rawData.categories.length === 0) {
    throw new Error('AI response is missing packing categories.');
  }

  const buckets = new Map();
  for (const cat of EXPECTED_CATEGORIES) {
    buckets.set(cat, []);
  }

  const seenIds = new Set();
  const seenNameInCategory = new Map();
  let totalValidItems = 0;

  for (const rawCategory of rawData.categories) {
    if (!rawCategory || typeof rawCategory !== 'object') continue;
    const normalizedCat = normalizeCategoryName(rawCategory.name);
    if (!normalizedCat) continue;

    if (!Array.isArray(rawCategory.items)) continue;
    const existingList = buckets.get(normalizedCat);

    if (!seenNameInCategory.has(normalizedCat)) {
      seenNameInCategory.set(normalizedCat, new Set());
    }
    const nameSet = seenNameInCategory.get(normalizedCat);

    for (let i = 0; i < rawCategory.items.length; i += 1) {
      const rawItem = rawCategory.items[i];
      if (!rawItem || typeof rawItem !== 'object') continue;

      const name = typeof rawItem.name === 'string' ? rawItem.name.trim() : '';
      if (!name) continue;

      const lowerName = name.toLowerCase();
      if (nameSet.has(lowerName)) continue;
      nameSet.add(lowerName);

      let id =
        typeof rawItem.id === 'string' && rawItem.id.trim()
          ? rawItem.id.trim()
          : makeFallbackId(normalizedCat, existingList.length);

      if (seenIds.has(id)) {
        id = makeFallbackId(normalizedCat, existingList.length);
      }
      seenIds.add(id);

      const reason =
        typeof rawItem.reason === 'string' && rawItem.reason.trim()
          ? rawItem.reason.trim()
          : `Recommended for your trip.`;

      existingList.push({
        id,
        name: name.slice(0, 120),
        quantity: normalizeQuantity(rawItem.quantity),
        reason: reason.slice(0, 260),
        important: Boolean(rawItem.important),
      });
      totalValidItems += 1;
    }
  }

  if (totalValidItems < 3) {
    throw new Error('AI response did not contain enough valid packing items.');
  }

  const summary =
    typeof rawData.summary === 'string' && rawData.summary.trim()
      ? rawData.summary.trim().slice(0, 600)
      : 'Personalized packing list generated for your trip details.';

  const categories = EXPECTED_CATEGORIES.map((name) => ({
    name,
    items: buckets.get(name) || [],
  }));

  return { summary, categories };
}

/**
 * Flattens validated categories into the checklist item format used by the UI.
 */
export function flattenCategoriesToItems(categories = []) {
  const items = [];
  for (const category of categories) {
    const categoryName = normalizeCategoryName(category.name) || 'Travel Essentials';
    if (!Array.isArray(category.items)) continue;
    for (const item of category.items) {
      items.push({
        id: item.id,
        category: categoryName,
        name: item.name,
        quantity: String(item.quantity),
        reason: item.reason,
        important: Boolean(item.important),
        packed: false,
        isCustom: false,
      });
    }
  }
  return items;
}
