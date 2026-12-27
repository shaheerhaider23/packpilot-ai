import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import TripCard from '../components/TripCard.jsx';
import { ArrowRightIcon, MapPinIcon, PlusIcon } from '../components/Icons.jsx';
import {
  deleteTrip,
  getTrips,
  TRIPS_CHANGED_EVENT,
} from '../services/storageService.js';
import { getTripStats } from '../utils/tripHelpers.js';

function DashboardPage() {
  const [trips, setTrips] = useState(() => getTrips());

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

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const totalItems = trips.reduce((sum, trip) => sum + getTripStats(trip.items).total, 0);
  const totalPacked = trips.reduce(
    (sum, trip) => sum + getTripStats(trip.items).packed,
    0
  );
  const upcomingTrips = trips.filter(
    (trip) => trip.departureDate && trip.departureDate >= todayIso
  ).length;
  const overallPercentage =
    totalItems === 0 ? 0 : Math.round((totalPacked / totalItems) * 100);
  const completedTrips = trips.filter((trip) => {
    const stats = getTripStats(trip.items);
    return stats.total > 0 && stats.percentage === 100;
  }).length;

  const recentTrips = trips.slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Dashboard
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-stone-900">
            Welcome back, Traveller
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage your upcoming trips and keep every packing checklist on track.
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

      {/* Stat Cards */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-5 ">
          <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
            Total Trips
          </p>
          <p className="mt-2 text-3xl font-bold text-stone-900">{trips.length}</p>
          <p className="mt-1 text-xs text-stone-500">
            {upcomingTrips} upcoming &middot; Saved locally
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5 ">
          <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
            Items Packed
          </p>
          <p className="mt-2 text-3xl font-bold text-brand-700">
            {totalPacked}
            <span className="text-base font-medium text-stone-400">
              {' '}
              / {totalItems}
            </span>
          </p>
          <p className="mt-1 text-xs text-stone-500">Across all saved trips</p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5 ">
          <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
            Overall Readiness
          </p>
          <p className="mt-2 text-3xl font-bold text-stone-700">
            {overallPercentage}%
          </p>
          <p className="mt-1 text-xs text-stone-500">Average packing completion</p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5 ">
          <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
            Fully Packed Trips
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {completedTrips}
          </p>
          <p className="mt-1 text-xs text-stone-500">Ready for departure</p>
        </div>
      </div>

      {/* Packing Completion Summary */}
      <section className="mt-6 bg-white border border-stone-200 rounded-xl p-6 ">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base font-bold text-stone-900">
              Packing Completion Summary
            </h2>
            <p className="text-xs text-stone-500">
              {trips.length === 0
                ? 'Create a trip to begin tracking your packing readiness.'
                : `${totalItems - totalPacked} items remaining across ${trips.length} ${
                    trips.length === 1 ? 'trip' : 'trips'
                  }.`}
            </p>
          </div>
          <span className="text-sm font-bold text-brand-700">
            {overallPercentage}%
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-stone-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-brand-600 transition-all duration-300"
            style={{ width: `${overallPercentage}%` }}
          />
        </div>
      </section>

      {/* Saved / Recent Trips */}
      <section className="mt-10">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-stone-900">
              {trips.length > 0 ? 'Recent Saved Trips' : 'Saved Trips'}
            </h2>
            <p className="text-sm text-stone-500">
              Open any trip to view and update its interactive checklist.
            </p>
          </div>

          {trips.length > 3 && (
            <Link
              to="/trips"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
            >
              View all ({trips.length})
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          )}
        </div>

        {trips.length === 0 ? (
          <div className="bg-white border border-dashed border-stone-300 rounded-xl p-12 text-center">
            <span className="mx-auto inline-flex items-center justify-center w-12 h-12 rounded-xl bg-stone-100 text-stone-500">
              <MapPinIcon className="w-6 h-6" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-stone-900">
              No saved trips yet
            </h3>
            <p className="mt-2 text-sm text-stone-600 max-w-md mx-auto">
              Start planning your next adventure by entering your destination,
              travel dates, and planned activities.
            </p>
            <Link
              to="/create"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
            >
              <PlusIcon className="w-4 h-4" />
              Create Your First Trip
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recentTrips.map((trip) => (
              <TripCard key={trip.id} trip={trip} onDelete={handleDeleteTrip} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default DashboardPage;
