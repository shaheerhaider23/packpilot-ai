import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ACTIVITY_OPTIONS,
  TRAVEL_STYLES,
  calculateDuration,
  generateId,
  isValidIsoDate,
} from '../utils/tripHelpers.js';
import { addTrip } from '../services/storageService.js';
import { searchLocations } from '../services/weatherService.js';
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  MapPinIcon,
} from '../components/Icons.jsx';

function CreateTripPage() {
  const navigate = useNavigate();

  const [destination, setDestination] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [travellers, setTravellers] = useState(1);
  const [travelStyle, setTravelStyle] = useState('Comfortable');
  const [activities, setActivities] = useState(['Sightseeing']);
  const [errors, setErrors] = useState({});

  const [locationMatches, setLocationMatches] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const duration = calculateDuration(departureDate, returnDate);

  const handleSearchLocation = async () => {
    const query = destination.trim();
    if (query.length < 2) {
      setErrors((prev) => ({
        ...prev,
        destination: 'Enter at least 2 characters to search locations.',
      }));
      return;
    }

    setIsSearchingLocation(true);
    setLocationMessage('');
    setLocationMatches([]);

    try {
      const results = await searchLocations(query, 5);
      if (results.length === 0) {
        setSelectedLocation(null);
        setLocationMessage(
          `No exact match found for "${query}". You can still create the trip and retry weather lookup later.`
        );
      } else {
        setLocationMatches(results);
        setSelectedLocation(results[0]);
      }
    } catch {
      setLocationMessage(
        'Could not reach the geocoding service right now. You can still create your trip.'
      );
    } finally {
      setIsSearchingLocation(false);
    }
  };

  const toggleActivity = (activity) => {
    setActivities((prev) =>
      prev.includes(activity)
        ? prev.filter((item) => item !== activity)
        : [...prev, activity]
    );
    if (errors.activities) {
      setErrors((prev) => ({ ...prev, activities: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!destination.trim()) {
      nextErrors.destination = 'Please enter a destination (city or country).';
    } else if (destination.trim().length < 2) {
      nextErrors.destination = 'Destination name must be at least 2 characters.';
    }

    if (!departureDate) {
      nextErrors.departureDate = 'Please select a departure date.';
    } else if (!isValidIsoDate(departureDate)) {
      nextErrors.departureDate = 'Please enter a valid calendar date.';
    }

    if (!returnDate) {
      nextErrors.returnDate = 'Please select a return date.';
    } else if (!isValidIsoDate(returnDate)) {
      nextErrors.returnDate = 'Please enter a valid calendar date.';
    } else if (departureDate && returnDate < departureDate) {
      nextErrors.returnDate = 'Return date cannot be earlier than departure date.';
    }

    const travellerNum = Number(travellers);
    if (!Number.isInteger(travellerNum) || travellerNum < 1 || travellerNum > 20) {
      nextErrors.travellers = 'Enter a whole number between 1 and 20 travellers.';
    }

    if (activities.length === 0) {
      nextErrors.activities = 'Select at least one planned activity.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);

    let resolvedLocation = selectedLocation;
    if (!resolvedLocation) {
      try {
        const matches = await searchLocations(destination.trim(), 5);
        if (matches.length > 0) {
          resolvedLocation = matches[0];
        }
      } catch {
        // Offline or API error — still allow creating the trip gracefully
        resolvedLocation = null;
      }
    }

    const tripId = generateId('trip');
    const savedTrip = {
      id: tripId,
      destination: destination.trim(),
      location: resolvedLocation,
      departureDate,
      returnDate,
      duration,
      travellers: Number(travellers),
      travelStyle,
      activities,
      createdAt: new Date().toISOString(),
      source: 'pending',
      needsAiGeneration: true,
      summary: '',
      aiError: '',
      items: [],
    };

    addTrip(savedTrip);
    setIsSubmitting(false);
    navigate(`/trips/${tripId}`, { state: { trip: savedTrip } });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-teal-600">
          Create Trip
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
          Plan a New Packing List
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Tell us about your upcoming trip and PackPilot AI will pair live
          Open-Meteo weather with a personalized packing checklist you can
          customize and save.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6"
      >
        {/* Destination */}
        <div>
          <label
            htmlFor="destination"
            className="block text-sm font-semibold text-slate-900 mb-1.5"
          >
            Destination (city / country) *
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="destination"
              type="text"
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value);
                setSelectedLocation(null);
                setLocationMatches([]);
                setLocationMessage('');
                if (errors.destination) setErrors((p) => ({ ...p, destination: '' }));
              }}
              placeholder="e.g., Murree, Pakistan or London, UK"
              className={`flex-1 rounded-xl border px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                errors.destination ? 'border-rose-400' : 'border-slate-300'
              }`}
            />
            <button
              type="button"
              onClick={handleSearchLocation}
              disabled={isSearchingLocation}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60 shrink-0"
            >
              {isSearchingLocation ? 'Searching...' : 'Find Location'}
            </button>
          </div>
          {errors.destination && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.destination}
            </p>
          )}
          {locationMessage && (
            <p className="mt-2 text-xs font-medium text-amber-700">
              {locationMessage}
            </p>
          )}

          {locationMatches.length > 0 && (
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Select the best matching location for weather forecast:
              </p>
              <div className="space-y-1.5">
                {locationMatches.map((loc) => {
                  const isSelected = selectedLocation?.id === loc.id;
                  const label = [loc.name, loc.admin1, loc.country]
                    .filter(Boolean)
                    .join(', ');
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setSelectedLocation(loc)}
                      className={`w-full text-left flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                        isSelected
                          ? 'bg-teal-50 border-teal-500 text-teal-900 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <MapPinIcon className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        {label}
                      </span>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {loc.latitude.toFixed(2)}, {loc.longitude.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="departureDate"
              className="block text-sm font-semibold text-slate-900 mb-1.5"
            >
              Departure date *
            </label>
            <input
              id="departureDate"
              type="date"
              value={departureDate}
              onChange={(e) => {
                setDepartureDate(e.target.value);
                if (errors.departureDate) {
                  setErrors((p) => ({ ...p, departureDate: '' }));
                }
              }}
              className={`w-full rounded-xl border px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                errors.departureDate ? 'border-rose-400' : 'border-slate-300'
              }`}
            />
            {errors.departureDate && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.departureDate}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="returnDate"
              className="block text-sm font-semibold text-slate-900 mb-1.5"
            >
              Return date *
            </label>
            <input
              id="returnDate"
              type="date"
              value={returnDate}
              min={departureDate || undefined}
              onChange={(e) => {
                setReturnDate(e.target.value);
                if (errors.returnDate) {
                  setErrors((p) => ({ ...p, returnDate: '' }));
                }
              }}
              className={`w-full rounded-xl border px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                errors.returnDate ? 'border-rose-400' : 'border-slate-300'
              }`}
            />
            {errors.returnDate && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.returnDate}
              </p>
            )}
          </div>
        </div>

        {/* Auto-calculated Duration */}
        <div className="rounded-xl bg-sky-50 border border-sky-100 px-4 py-3 flex items-center gap-3">
          <CalendarIcon className="w-5 h-5 text-sky-700 shrink-0" />
          <div className="text-sm">
            {duration > 0 ? (
              <p className="text-sky-900">
                Trip duration:{' '}
                <strong className="font-bold">
                  {duration} {duration === 1 ? 'day' : 'days'}
                </strong>{' '}
                (calculated automatically from your selected dates)
              </p>
            ) : (
              <p className="text-sky-800">
                Select both dates to automatically calculate your trip duration.
              </p>
            )}
          </div>
        </div>

        {/* Travellers */}
        <div>
          <label
            htmlFor="travellers"
            className="block text-sm font-semibold text-slate-900 mb-1.5"
          >
            Number of travellers *
          </label>
          <input
            id="travellers"
            type="number"
            min="1"
            max="20"
            value={travellers}
            onChange={(e) => {
              setTravellers(e.target.value);
              if (errors.travellers) setErrors((p) => ({ ...p, travellers: '' }));
            }}
            className={`w-36 rounded-xl border px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 ${
              errors.travellers ? 'border-rose-400' : 'border-slate-300'
            }`}
          />
          {errors.travellers && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.travellers}
            </p>
          )}
        </div>

        {/* Travel Style */}
        <div>
          <span className="block text-sm font-semibold text-slate-900 mb-2">
            Travel style *
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TRAVEL_STYLES.map((style) => {
              const active = travelStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setTravelStyle(style.id)}
                  className={`text-left rounded-xl border p-4 transition-colors ${
                    active
                      ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      {style.label}
                    </span>
                    {active && (
                      <span className="w-5 h-5 rounded-full bg-teal-600 text-white flex items-center justify-center">
                        <CheckIcon className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{style.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Planned Activities */}
        <div>
          <span className="block text-sm font-semibold text-slate-900 mb-1">
            Planned activities *
          </span>
          <p className="text-xs text-slate-500 mb-3">
            Select all activities that apply to your trip.
          </p>
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_OPTIONS.map((activity) => {
              const selected = activities.includes(activity);
              return (
                <button
                  key={activity}
                  type="button"
                  onClick={() => toggleActivity(activity)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-teal-600 border-teal-600 text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {selected && <CheckIcon className="w-3.5 h-3.5" />}
                  {activity}
                </button>
              );
            })}
          </div>
          {errors.activities && (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {errors.activities}
            </p>
          )}
        </div>

        {/* Submit */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Weather comes live from Open-Meteo. Packing lists are generated with Gemini AI (with local sample fallback).
          </p>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-700 transition-colors shadow-sm disabled:opacity-60"
          >
            {isSubmitting ? 'Creating Trip...' : 'Generate Packing List'}
            <ArrowRightIcon className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreateTripPage;
