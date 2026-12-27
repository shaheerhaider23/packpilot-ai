import { CheckIcon, CloudSunIcon, PlusIcon } from './Icons.jsx';

function WeatherSuggestionsSection({
  suggestions = [],
  alreadyCoveredCount = 0,
  onAddSuggestion,
}) {
  if (suggestions.length === 0 && alreadyCoveredCount === 0) {
    return null;
  }

  return (
    <section
      className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
      aria-label="Weather-based packing suggestions"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
            <CloudSunIcon className="w-5 h-5 text-teal-600" />
            Weather-Based Packing Suggestions
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Generated from your live Open-Meteo forecast. Add any item directly
            to your checklist in one click.
          </p>
        </div>

        {alreadyCoveredCount > 0 && (
          <span className="inline-flex items-center gap-1 self-start sm:self-auto rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
            <CheckIcon className="w-3.5 h-3.5" />
            {alreadyCoveredCount} already in checklist
          </span>
        )}
      </div>

      {suggestions.length === 0 ? (
        <p className="mt-4 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          Your current checklist already covers all weather-based recommendations
          for this forecast.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {suggestions.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>
                  <span className="inline-flex items-center rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-xs font-semibold text-sky-700">
                    {item.trigger}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.reason}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                <p className="text-[11px] font-medium text-slate-500">
                  Category: {item.category}
                </p>
                {onAddSuggestion && (
                  <button
                    type="button"
                    onClick={() => onAddSuggestion(item)}
                    className="no-print inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-700 transition-colors"
                  >
                    <PlusIcon className="w-3 h-3" />
                    Add to Checklist
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default WeatherSuggestionsSection;
