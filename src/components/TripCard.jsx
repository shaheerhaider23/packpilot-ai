import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, getTripStats } from '../utils/tripHelpers.js';
import { ArrowRightIcon, CalendarIcon, TrashIcon, UsersIcon } from './Icons.jsx';

function TripCard({ trip, onDelete }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const stats = getTripStats(trip.items);
  const isComplete = stats.total > 0 && stats.percentage === 100;

  return (
    <article className="bg-white border border-stone-200 rounded-xl p-5  hover: transition-shadow flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-stone-900 leading-snug">
            {trip.destination}
          </h3>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500">
            <CalendarIcon className="w-3.5 h-3.5 text-brand-600" />
            {formatDate(trip.departureDate)} &ndash; {formatDate(trip.returnDate)}
          </p>
        </div>

        <span
          className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
            isComplete
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
              : 'bg-stone-100 text-stone-700 border border-stone-200'
          }`}
        >
          {isComplete ? 'Packed' : trip.travelStyle}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-stone-600">
        <span className="inline-flex items-center gap-1 bg-paper border border-stone-200 rounded-lg px-2.5 py-1 font-medium">
          {trip.duration} {trip.duration === 1 ? 'day' : 'days'}
        </span>
        <span className="inline-flex items-center gap-1 bg-paper border border-stone-200 rounded-lg px-2.5 py-1 font-medium">
          <UsersIcon className="w-3.5 h-3.5 text-stone-500" />
          {trip.travellers} {trip.travellers === 1 ? 'traveller' : 'travellers'}
        </span>
        <span
          className={`inline-flex items-center rounded-lg px-2 py-1 text-[11px] font-semibold border ${
            trip.source === 'ai'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          {trip.source === 'ai' ? 'AI Generated' : 'Sample'}
        </span>
      </div>

      {trip.activities?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {trip.activities.slice(0, 3).map((activity) => (
            <span
              key={activity}
              className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700"
            >
              {activity}
            </span>
          ))}
          {trip.activities.length > 3 && (
            <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">
              +{trip.activities.length - 3} more
            </span>
          )}
        </div>
      )}

      <div className="mt-5 pt-4 border-t border-stone-100">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-medium text-stone-600">
            {stats.packed} of {stats.total} packed
          </span>
          <span className="font-semibold text-brand-700">{stats.percentage}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isComplete ? 'bg-emerald-500' : 'bg-brand-600'
            }`}
            style={{ width: `${stats.percentage}%` }}
          />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        <Link
          to={`/trips/${trip.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 transition-colors"
        >
          Open Packing List
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </Link>

        {confirmingDelete ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onDelete(trip.id)}
              className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 transition-colors"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-paper transition-colors"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="inline-flex items-center justify-center rounded-lg p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            aria-label={`Delete trip to ${trip.destination}`}
            title="Delete trip"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        )}
      </div>
    </article>
  );
}

export default TripCard;
