import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import TripCard from '../components/TripCard.jsx';
import { MapPinIcon, PlusIcon } from '../components/Icons.jsx';
import {
  deleteTrip,
  getTrips,
  TRIPS_CHANGED_EVENT,
} from '../services/storageService.js';
import { getTripStats } from '../utils/tripHelpers.js';

function MyTripsPage() {
  const [trips, setTrips] = useState(() => getTrips());
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const syncTrips = () => setTrips(getTrips());
    window.addEventListener('storage', syncTrips);
    window.addEventListener(TRIPS_CHANGED_EVENT, syncTrips);
    window.addEventListener('focus', syncTrips);
    return () => {
      window.removeEventListener('storage', syncTrips);
      window.removeEventListener(TRIPS_CHANGED_EVENT, syncTrips);
      window.removeEventListener('focus', syncTrips);
    };
  }, []);

  const handleDeleteTrip = (tripId) => {
    const remaining = deleteTrip(tripId);
    setTrips(remaining);
  };

  const filteredTrips = trips.filter((trip) => {
    const matchesSearch = trip.destination
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const stats = getTripStats(trip.items);
    const isComplete = stats.total > 0 && stats.percentage === 100;

    if (filter === 'completed') return matchesSearch && isComplete;
    if (filter === 'in-progress') return matchesSearch && !isComplete;
    return matchesSearch;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            My Trips
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-stone-900">
            Saved Travel Plans
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Browse all trips stored in your browser and jump into any checklist.
          </p>
        </div>

        <Link
          to="/create"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 transition-colors  self-start sm:self-auto"
        >
          <PlusIcon className="w-4 h-4" />
          New Trip
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Trips' },
            { id: 'in-progress', label: 'In Progress' },
            { id: 'completed', label: 'Completed' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                filter === tab.id
                  ? 'bg-brand-600 text-white'
                  : 'bg-white border border-stone-200 text-stone-700 hover:bg-paper'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search destination..."
          aria-label="Search saved trips by destination"
          className="sm:w-64 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
        />
      </div>

      <div className="mt-6">
        {trips.length === 0 ? (
          <div className="bg-white border border-dashed border-stone-300 rounded-xl p-12 text-center">
            <span className="mx-auto inline-flex items-center justify-center w-12 h-12 rounded-xl bg-stone-100 text-stone-500">
              <MapPinIcon className="w-6 h-6" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-stone-900">
              No trips saved yet
            </h2>
            <p className="mt-2 text-sm text-stone-600 max-w-md mx-auto">
              Create a trip to generate a personalized packing list saved locally
              on your device.
            </p>
            <Link
              to="/create"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
            >
              <PlusIcon className="w-4 h-4" />
              Create Trip
            </Link>
          </div>
        ) : filteredTrips.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
            <p className="text-sm font-medium text-stone-700">
              No trips match your current filter or search.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilter('all');
              }}
              className="mt-3 text-sm font-semibold text-brand-700 hover:text-brand-800"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTrips.map((trip) => (
              <TripCard key={trip.id} trip={trip} onDelete={handleDeleteTrip} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyTripsPage;
