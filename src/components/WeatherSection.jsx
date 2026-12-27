import WeatherIcon from './WeatherIcon.jsx';
import {
  AlertIcon,
  CalendarIcon,
  DropletIcon,
  MapPinIcon,
  RefreshIcon,
  SunIcon,
  WindIcon,
} from './Icons.jsx';
import { formatDate } from '../utils/tripHelpers.js';

function formatShortDay(isoDate) {
  const date = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function WeatherSection({ loading, weatherState, onRetry }) {
  if (loading) {
    return (
      <section
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
        aria-label="Destination weather loading"
      >
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 rounded-full border-2 border-teal-600 border-t-transparent animate-spin" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">Destination Weather</h2>
            <p className="text-sm text-slate-500">
              Fetching live forecast from Open-Meteo...
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (!weatherState || weatherState.status === 'error' || weatherState.status === 'not_found') {
    const isNotFound = weatherState?.status === 'not_found';
    return (
      <section
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
        aria-label="Destination weather unavailable"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 shrink-0">
              <AlertIcon className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isNotFound ? 'Destination Not Found' : 'Weather Unavailable'}
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                {weatherState?.message ||
                  'Unable to load weather information right now. Your packing list still works normally.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shrink-0 self-start sm:self-auto"
          >
            <RefreshIcon className="w-4 h-4" />
            Retry
          </button>
        </div>
      </section>
    );
  }

  const { location, forecast, status, message } = weatherState;
  const locationLabel = location
    ? [location.name, location.admin1, location.country].filter(Boolean).join(', ')
    : 'Destination';

  if (status === 'out_of_range' || !forecast?.summary) {
    return (
      <section
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
        aria-label="Destination weather forecast range notice"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
                <MapPinIcon className="w-3.5 h-3.5" />
                {locationLabel}
              </span>
            </div>
            <h2 className="mt-3 text-lg font-bold text-slate-900">
              Destination Weather
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              {message ||
                'Actual forecast data is not available for these dates yet. Open-Meteo provides forecasts up to 16 days ahead.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shrink-0 self-start"
          >
            <RefreshIcon className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </section>
    );
  }

  const { summary, days, unavailableDates } = forecast;

  return (
    <section
      className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
      aria-label="Destination weather forecast"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Destination Weather</h2>
            <span className="inline-flex items-center rounded-full bg-sky-50 border border-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
              Live &middot; Open-Meteo
            </span>
          </div>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-slate-600">
            <MapPinIcon className="w-4 h-4 text-teal-600" />
            {locationLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors self-start sm:self-auto"
        >
          <RefreshIcon className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Partial coverage warning */}
      {status === 'partial' && unavailableDates?.length > 0 && (
        <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
          <p className="font-semibold">Partial forecast coverage</p>
          <p className="mt-1 leading-relaxed">
            {message} Unavailable dates:{' '}
            <span className="font-medium">
              {unavailableDates.slice(0, 5).map(formatDate).join(', ')}
              {unavailableDates.length > 5 ? ` (+${unavailableDates.length - 5} more)` : ''}
            </span>
            .
          </p>
        </div>
      )}

      {/* Summary metrics */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="col-span-2 sm:col-span-1 rounded-xl bg-slate-50 border border-slate-100 p-3.5">
          <p className="text-xs font-medium text-slate-500">Condition</p>
          <div className="mt-1.5 flex items-center gap-2">
            <WeatherIcon iconKey={summary.primaryIconKey} className="w-5 h-5 shrink-0" />
            <span className="text-sm font-bold text-slate-900">
              {summary.primaryCondition}
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-sky-50/70 border border-sky-100 p-3.5">
          <p className="text-xs font-medium text-sky-700">Temp Range</p>
          <p className="mt-1.5 text-lg font-bold text-sky-900">
            {summary.tempMin !== null && summary.tempMax !== null
              ? `${summary.tempMin}° – ${summary.tempMax}°C`
              : 'N/A'}
          </p>
        </div>

        <div className="rounded-xl bg-teal-50/70 border border-teal-100 p-3.5">
          <p className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
            <DropletIcon className="w-3.5 h-3.5" />
            Rain / Precip
          </p>
          <p className="mt-1.5 text-lg font-bold text-teal-900">
            {summary.maxRainProb !== null ? `${summary.maxRainProb}%` : 'N/A'}
          </p>
          <p className="text-xs text-teal-700">
            {summary.totalPrecipitation !== null
              ? `${summary.totalPrecipitation} mm total`
              : 'No precip data'}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
          <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <WindIcon className="w-3.5 h-3.5" />
            Max Wind
          </p>
          <p className="mt-1.5 text-lg font-bold text-slate-900">
            {summary.maxWindSpeed !== null ? `${summary.maxWindSpeed} km/h` : 'N/A'}
          </p>
        </div>

        <div className="rounded-xl bg-amber-50/60 border border-amber-100 p-3.5">
          <p className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
            <SunIcon className="w-3.5 h-3.5" />
            Peak UV Index
          </p>
          <p className="mt-1.5 text-lg font-bold text-amber-900">
            {summary.maxUvIndex !== null ? summary.maxUvIndex : 'N/A'}
          </p>
        </div>
      </div>

      {/* Daily Forecast Grid */}
      <div className="mt-6">
        <h3 className="text-sm font-bold text-slate-900 inline-flex items-center gap-1.5 mb-3">
          <CalendarIcon className="w-4 h-4 text-teal-600" />
          Daily Forecast ({days.length} {days.length === 1 ? 'day' : 'days'})
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {days.map((day) => (
            <div
              key={day.date}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    {formatShortDay(day.date)}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{day.condition}</p>
                </div>
                <WeatherIcon iconKey={day.iconKey} className="w-5 h-5 shrink-0" />
              </div>

              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-slate-900">
                  {day.tempMax !== null ? `${Math.round(day.tempMax)}°` : '—'}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  / {day.tempMin !== null ? `${Math.round(day.tempMin)}°C` : '—'}
                </span>
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 border-t border-slate-200/70 pt-2">
                <span>
                  Rain:{' '}
                  <strong>
                    {day.precipitationProbabilityMax !== null
                      ? `${Math.round(day.precipitationProbabilityMax)}%`
                      : 'N/A'}
                  </strong>
                </span>
                <span>
                  Wind:{' '}
                  <strong>
                    {day.windSpeedMax !== null
                      ? `${Math.round(day.windSpeedMax)} km/h`
                      : 'N/A'}
                  </strong>
                </span>
                {day.uvIndexMax !== null && (
                  <span>
                    UV: <strong>{Number(day.uvIndexMax).toFixed(1)}</strong>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default WeatherSection;
