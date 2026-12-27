import { createSampleTrips } from '../utils/packingGenerator.js';
import { generateId } from '../utils/tripHelpers.js';

const TRIPS_KEY = 'packpilot_trips_v1';
const SEEDED_KEY = 'packpilot_seeded_v1';
export const TRIPS_CHANGED_EVENT = 'packpilot:trips-changed';

/**
 * Loads all saved trips from browser Local Storage.
 * On the very first visit, seeds realistic sample trips so the dashboard
 * demonstrates real data. Deleting all trips afterwards keeps it empty.
 */
export function getTrips() {
  try {
    const raw = localStorage.getItem(TRIPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }

    const alreadySeeded = localStorage.getItem(SEEDED_KEY);
    if (!alreadySeeded) {
      const sampleTrips = createSampleTrips();
      localStorage.setItem(TRIPS_KEY, JSON.stringify(sampleTrips));
      localStorage.setItem(SEEDED_KEY, 'true');
      return sampleTrips;
    }

    return [];
  } catch (error) {
    console.error('Failed to read trips from Local Storage:', error);
    return [];
  }
}

/**
 * Saves the full trips array to Local Storage.
 */
export function saveTrips(trips) {
  try {
    localStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
    localStorage.setItem(SEEDED_KEY, 'true');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(TRIPS_CHANGED_EVENT));
    }
  } catch (error) {
    console.error('Failed to save trips to Local Storage:', error);
  }
}

/**
 * Returns a single trip by its ID, or null if not found.
 */
export function getTripById(tripId) {
  const trips = getTrips();
  return trips.find((trip) => trip.id === tripId) || null;
}

/**
 * Adds a newly created trip to the front of the saved list.
 */
export function addTrip(trip) {
  const trips = getTrips();
  const updated = [trip, ...trips];
  saveTrips(updated);
  return trip;
}

/**
 * Deletes a trip by ID and returns the remaining trips.
 */
export function deleteTrip(tripId) {
  const trips = getTrips();
  const updated = trips.filter((trip) => trip.id !== tripId);
  saveTrips(updated);
  return updated;
}

/**
 * Toggles the packed status of a specific item inside a trip.
 */
export function toggleItemPacked(tripId, itemId) {
  const trips = getTrips();
  let updatedTrip = null;

  const updatedTrips = trips.map((trip) => {
    if (trip.id !== tripId) return trip;
    const safeItems = Array.isArray(trip.items) ? trip.items : [];
    const nextItems = safeItems.map((item) =>
      item.id === itemId ? { ...item, packed: !item.packed } : item
    );
    updatedTrip = { ...trip, items: nextItems };
    return updatedTrip;
  });

  saveTrips(updatedTrips);
  return updatedTrip;
}

/**
 * Adds a custom packing item to a trip.
 */
export function addCustomItem(tripId, newItemData) {
  const trips = getTrips();
  let updatedTrip = null;

  const newItem = {
    id: generateId('custom'),
    category: newItemData.category,
    name: String(newItemData.name || '').trim().slice(0, 120),
    quantity: String(newItemData.quantity || '').trim().slice(0, 30) || '1',
    reason:
      String(newItemData.reason || '').trim().slice(0, 260) ||
      'Custom item added by traveller.',
    important: Boolean(newItemData.important),
    packed: false,
    isCustom: true,
  };

  if (!newItem.name) {
    return getTripById(tripId);
  }

  const updatedTrips = trips.map((trip) => {
    if (trip.id !== tripId) return trip;
    const safeItems = Array.isArray(trip.items) ? trip.items : [];
    updatedTrip = { ...trip, items: [...safeItems, newItem] };
    return updatedTrip;
  });

  saveTrips(updatedTrips);
  return updatedTrip;
}

/**
 * Removes a custom item from a trip.
 */
export function removeCustomItem(tripId, itemId) {
  const trips = getTrips();
  let updatedTrip = null;

  const updatedTrips = trips.map((trip) => {
    if (trip.id !== tripId) return trip;
    const safeItems = Array.isArray(trip.items) ? trip.items : [];
    const nextItems = safeItems.filter((item) => item.id !== itemId);
    updatedTrip = { ...trip, items: nextItems };
    return updatedTrip;
  });

  saveTrips(updatedTrips);
  return updatedTrip;
}

/**
 * Updates a trip's generated packing list and metadata in Local Storage.
 * Preserves any custom items the user has already added.
 */
export function updateTripPackingList(
  tripId,
  { items, summary, source, aiError = '', aiModel = '' }
) {
  const trips = getTrips();
  let updatedTrip = null;

  const updatedTrips = trips.map((trip) => {
    if (trip.id !== tripId) return trip;
    const existingCustomItems = (trip.items || []).filter((item) => item.isCustom);
    updatedTrip = {
      ...trip,
      items: [...items, ...existingCustomItems],
      summary: summary || '',
      source,
      aiError,
      aiModel,
      needsAiGeneration: false,
      generatedAt: new Date().toISOString(),
    };
    return updatedTrip;
  });

  saveTrips(updatedTrips);
  return updatedTrip;
}

/**
 * Sets the packed status of all items in a trip (used by Mark All / Reset).
 */
export function setAllItemsPacked(tripId, packed) {
  const trips = getTrips();
  let updatedTrip = null;

  const updatedTrips = trips.map((trip) => {
    if (trip.id !== tripId) return trip;
    const nextItems = (trip.items || []).map((item) => ({
      ...item,
      packed: Boolean(packed),
    }));
    updatedTrip = { ...trip, items: nextItems };
    return updatedTrip;
  });

  saveTrips(updatedTrips);
  return updatedTrip;
}
