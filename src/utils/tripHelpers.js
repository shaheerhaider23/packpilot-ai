export const PACKING_CATEGORIES = [
  'Clothing',
  'Footwear',
  'Toiletries',
  'Electronics',
  'Travel Essentials',
  'Activity-Specific Items',
];

export const TRAVEL_STYLES = [
  {
    id: 'Budget',
    label: 'Budget',
    description: 'Light, versatile essentials to save space and cost.',
  },
  {
    id: 'Comfortable',
    label: 'Comfortable',
    description: 'Balanced wardrobe and convenience items for relaxed travel.',
  },
  {
    id: 'Adventure',
    label: 'Adventure',
    description: 'Durable gear and layers suited for outdoor exploration.',
  },
  {
    id: 'Business',
    label: 'Business',
    description: 'Polished outfits and work essentials for productive trips.',
  },
];

export const ACTIVITY_OPTIONS = [
  'Sightseeing',
  'Hiking',
  'Swimming',
  'Photography',
  'Shopping',
  'Business meetings',
  'Camping',
  'Beach activities',
];

/**
 * Calculates trip duration in days between departure and return dates.
 * Returns 0 if dates are missing or return date is before departure date.
 */
export function calculateDuration(departureDate, returnDate) {
  if (!departureDate || !returnDate) return 0;
  const start = new Date(departureDate + 'T00:00:00');
  const end = new Date(returnDate + 'T00:00:00');
  const diffMs = end.getTime() - start.getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 0;
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return days === 0 ? 1 : days;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a readable label.
 */
export function formatDate(dateString) {
  if (!dateString) return 'Not set';
  const date = new Date(dateString + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Computes packing checklist statistics for a single trip.
 */
export function getTripStats(items = []) {
  const total = items.length;
  const packed = items.filter((item) => item.packed).length;
  const remaining = total - packed;
  const percentage = total === 0 ? 0 : Math.round((packed / total) * 100);
  const importantUnpacked = items.filter((item) => item.important && !item.packed);

  return {
    total,
    packed,
    remaining,
    percentage,
    importantUnpacked,
  };
}

/**
 * Creates a readable unique ID for trips and checklist items.
 */
export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
