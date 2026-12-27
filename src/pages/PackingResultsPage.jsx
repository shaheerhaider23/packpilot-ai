import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AddCustomItemForm from '../components/AddCustomItemForm.jsx';
import ChecklistItem from '../components/ChecklistItem.jsx';
import PackingProgress from '../components/PackingProgress.jsx';
import WeatherSection from '../components/WeatherSection.jsx';
import WeatherSuggestionsSection from '../components/WeatherSuggestionsSection.jsx';
import {
  AlertIcon,
  CalendarIcon,
  DownloadIcon,
  MapPinIcon,
  RefreshIcon,
  SparklesIcon,
  UsersIcon,
} from '../components/Icons.jsx';
import { generatePackingListWithGemini } from '../services/geminiService.js';
import {
  addCustomItem,
  getTripById,
  removeCustomItem,
  setAllItemsPacked,
  toggleItemPacked,
  TRIPS_CHANGED_EVENT,
  updateTripPackingList,
} from '../services/storageService.js';
import { fetchDestinationWeather } from '../services/weatherService.js';
import { generateSamplePackingList } from '../utils/packingGenerator.js';
import { exportTripToPdf } from '../utils/pdfExporter.js';
import {
  PACKING_CATEGORIES,
  formatDate,
  getTripStats,
} from '../utils/tripHelpers.js';
import { generateWeatherSuggestions } from '../utils/weatherRecommendations.js';

function PackingResultsPage() {
  const { tripId } = useParams();

  const [trip, setTrip] = useState(() => getTripById(tripId));
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherReady, setWeatherReady] = useState(false);
  const [weatherState, setWeatherState] = useState(null);
  const [weatherRefreshKey, setWeatherRefreshKey] = useState(0);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const autoGenStartedForTrip = useRef(null);

  useEffect(() => {
    const loaded = getTripById(tripId);
    setTrip(loaded);
    setSelectedCategory('All');
    setWeatherReady(false);
    setWeatherState(null);
    setAiError(loaded?.aiError || '');
    autoGenStartedForTrip.current = null;
  }, [tripId]);

  useEffect(() => {
    const syncTrip = () => setTrip(getTripById(tripId));
    window.addEventListener('storage', syncTrip);
    window.addEventListener(TRIPS_CHANGED_EVENT, syncTrip);
    return () => {
      window.removeEventListener('storage', syncTrip);
      window.removeEventListener(TRIPS_CHANGED_EVENT, syncTrip);
    };
  }, [tripId]);

  useEffect(() => {
    if (!trip) return;

    let cancelled = false;
    setWeatherLoading(true);

    fetchDestinationWeather({
      destination: trip.destination,
      departureDate: trip.departureDate,
      returnDate: trip.returnDate,
      location: trip.location || null,
    }).then((result) => {
      if (!cancelled) {
        setWeatherState(result);
        setWeatherLoading(false);
        setWeatherReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    trip?.id,
    trip?.destination,
    trip?.departureDate,
    trip?.returnDate,
    trip?.location?.latitude,
    trip?.location?.longitude,
    trip?.location?.name,
    trip?.location?.country,
    weatherRefreshKey,
  ]);

  const runAiGeneration = useCallback(
    async (currentTrip, currentWeatherState, currentSuggestions) => {
      if (!currentTrip) return;

      setAiLoading(true);
      setAiError('');

      const result = await generatePackingListWithGemini({
        trip: currentTrip,
        weatherState: currentWeatherState,
        weatherSuggestions: currentSuggestions,
      });

      if (result.status === 'ok') {
        const updated = updateTripPackingList(currentTrip.id, {
          items: result.items,
          summary: result.summary,
          source: 'ai',
          aiError: '',
          aiModel: result.model,
        });
        if (updated) {
          setTrip(updated);
        }
        setAiError('');
      } else {
        // Fallback to local sample generator so the app stays fully usable.
        // If this trip already had an AI-generated list (e.g. user clicked Regenerate
        // while offline or over quota), preserve its existing items and 'ai' metadata.
        const hasExistingItems =
          Array.isArray(currentTrip.items) &&
          currentTrip.items.some((item) => !item.isCustom);
        const keepExistingAi = hasExistingItems && currentTrip.source === 'ai';
        const fallbackItems = hasExistingItems
          ? currentTrip.items.filter((item) => !item.isCustom)
          : generateSamplePackingList(currentTrip);

        const updated = updateTripPackingList(currentTrip.id, {
          items: fallbackItems,
          summary:
            currentTrip.summary ||
            'Sample packing list generated locally because Gemini AI could not be reached.',
          source: keepExistingAi ? 'ai' : 'sample',
          aiError: result.message,
          aiModel: keepExistingAi ? currentTrip.aiModel || '' : '',
        });
        if (updated) {
          setTrip(updated);
        }
        setAiError(result.message);
      }

      setAiLoading(false);
    },
    []
  );

  // Trigger Gemini generation once for newly created trips after initial weather fetch completes.
  // Saved trips with an existing list (needsAiGeneration !== true) are NEVER overwritten.
  useEffect(() => {
    if (!trip || !trip.needsAiGeneration || !weatherReady) return;
    if (autoGenStartedForTrip.current === trip.id) return;

    autoGenStartedForTrip.current = trip.id;
    const suggestionsForPrompt = generateWeatherSuggestions(
      weatherState?.forecast,
      []
    ).suggestions;

    runAiGeneration(trip, weatherState, suggestionsForPrompt);
  }, [trip, weatherReady, weatherState, runAiGeneration]);

  if (!trip) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="bg-white border border-stone-200 rounded-xl p-10 ">
          <h1 className="text-2xl font-bold text-stone-900">Trip not found</h1>
          <p className="mt-2 text-sm text-stone-600">
            This packing plan may have been deleted or does not exist in your
            browser storage.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
            >
              Back to Dashboard
            </Link>
            <Link
              to="/create"
              className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-paper transition-colors"
            >
              Create New Trip
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stats = getTripStats(trip.items);
  const weatherSuggestions = generateWeatherSuggestions(
    weatherState?.forecast,
    trip.items
  );

  const isGenerating = aiLoading || (trip.needsAiGeneration && !weatherReady);
  const isAiGenerated = !isGenerating && trip.source === 'ai';

  const handleRetryAi = () => {
    autoGenStartedForTrip.current = trip.id;
    runAiGeneration(trip, weatherState, weatherSuggestions.suggestions);
  };

  const handleToggleItem = (itemId) => {
    const updated = toggleItemPacked(trip.id, itemId);
    if (updated) setTrip(updated);
  };

  const handleAddCustomItem = (itemData) => {
    const updated = addCustomItem(trip.id, itemData);
    if (updated) setTrip(updated);
  };

  const handleRemoveCustomItem = (itemId) => {
    const updated = removeCustomItem(trip.id, itemId);
    if (updated) setTrip(updated);
  };

  const handleAddWeatherSuggestion = (suggestion) => {
    const updated = addCustomItem(trip.id, {
      name: suggestion.name,
      category: suggestion.category,
      quantity: '1',
      reason: suggestion.reason,
      important: true,
    });
    if (updated) setTrip(updated);
  };

  const handleMarkAllPacked = (packed) => {
    const updated = setAllItemsPacked(trip.id, packed);
    if (updated) setTrip(updated);
  };

  const handleDownloadPdf = async () => {
    if (!trip || trip.items.length === 0 || isGenerating) return;
    setPdfLoading(true);
    setPdfError('');

    try {
      await exportTripToPdf(trip, weatherState);
    } catch (error) {
      console.error('PDF export failed:', error);
      setPdfError(
        'Could not generate the PDF right now. Please try again or use Print.'
      );
    } finally {
      setPdfLoading(false);
    }
  };

  const handlePrintPage = () => {
    window.print();
  };

  const categoriesToShow =
    selectedCategory === 'All' ? PACKING_CATEGORIES : [selectedCategory];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Breadcrumb */}
      <div className="text-xs font-medium text-stone-500">
        <Link to="/dashboard" className="hover:text-brand-700">
          Dashboard
        </Link>
        <span className="mx-2">/</span>
        <Link to="/trips" className="hover:text-brand-700">
          My Trips
        </Link>
        <span className="mx-2">/</span>
        <span className="text-stone-800">{trip.destination}</span>
      </div>

      {/* Trip Summary Header */}
      <section className="bg-white border border-stone-200 rounded-xl p-6 ">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 border border-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">
                <MapPinIcon className="w-3.5 h-3.5" />
                Packing Plan
              </span>
              <span className="inline-flex items-center rounded-full bg-stone-100 border border-stone-200 px-3 py-1 text-xs font-semibold text-stone-700">
                {trip.travelStyle}
              </span>

              {/* Clear Source Status Label */}
              {isGenerating ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 border border-stone-300 px-3 py-1 text-xs font-semibold text-stone-800">
                  <span className="w-2.5 h-2.5 rounded-full border-2 border-brand-600 border-t-transparent animate-spin" />
                  Generating Packing List...
                </span>
              ) : isAiGenerated ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <SparklesIcon className="w-3.5 h-3.5" />
                  AI Generated
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-800">
                  Sample Packing List
                </span>
              )}
            </div>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-stone-900">
              {trip.destination}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-600">
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="w-4 h-4 text-brand-600" />
                {formatDate(trip.departureDate)} &ndash; {formatDate(trip.returnDate)} (
                {trip.duration} {trip.duration === 1 ? 'day' : 'days'})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UsersIcon className="w-4 h-4 text-brand-600" />
                {trip.travellers} {trip.travellers === 1 ? 'traveller' : 'travellers'}
              </span>
            </div>

            {trip.activities?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {trip.activities.map((activity) => (
                  <span
                    key={activity}
                    className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700"
                  >
                    {activity}
                  </span>
                ))}
              </div>
            )}
          </div>

          {!isGenerating && (
            <div className="shrink-0">
              <button
                type="button"
                onClick={handleRetryAi}
                className="no-print inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <RefreshIcon className="w-3.5 h-3.5" />
                {isAiGenerated ? 'Regenerate List' : 'Retry AI'}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* AI Error / Fallback Banner */}
      {!isGenerating && aiError && (
        <section
          className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertIcon className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-900">
                {isAiGenerated
                  ? 'Could not regenerate list — keeping your saved AI packing list'
                  : 'AI generation unavailable — showing Sample Packing List'}
              </p>
              <p className="mt-0.5 text-xs text-amber-800 leading-relaxed">
                {aiError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRetryAi}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition-colors shrink-0 self-start sm:self-auto"
          >
            <RefreshIcon className="w-3.5 h-3.5" />
            Retry
          </button>
        </section>
      )}

      {/* Destination Weather */}
      <WeatherSection
        loading={weatherLoading}
        weatherState={weatherState}
        onRetry={() => setWeatherRefreshKey((prev) => prev + 1)}
      />

      {/* Weather-Based Packing Suggestions */}
      {!weatherLoading && weatherState?.forecast?.summary && (
        <WeatherSuggestionsSection
          suggestions={weatherSuggestions.suggestions}
          alreadyCoveredCount={weatherSuggestions.alreadyCoveredCount}
          onAddSuggestion={handleAddWeatherSuggestion}
        />
      )}

      {/* AI Loading Card */}
      {isGenerating ? (
        <section
          className="bg-white border border-stone-200 rounded-xl p-10 text-center "
          aria-live="polite"
        >
          <div className="mx-auto w-8 h-8 rounded-full border-3 border-brand-600 border-t-transparent animate-spin" />
          <h2 className="mt-4 text-lg font-bold text-stone-900">
            Generating Packing List...
          </h2>
          <p className="mt-2 text-sm text-stone-600 max-w-md mx-auto">
            PackPilot AI is personalizing your checklist for {trip.destination} using
            your trip details and available weather data.
          </p>
          <p className="mt-3 text-xs text-stone-500">
            PDF download will be enabled as soon as your packing list is ready.
          </p>
        </section>
      ) : (
        <>
          {/* Quick Actions Toolbar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white border border-stone-200 rounded-xl px-5 py-3.5 ">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleMarkAllPacked(true)}
                className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-paper transition-colors"
              >
                Mark All Packed
              </button>
              <button
                type="button"
                onClick={() => handleMarkAllPacked(false)}
                className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-paper transition-colors"
              >
                Reset Checklist
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePrintPage}
                disabled={trip.items.length === 0}
                className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-paper transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Print View
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={pdfLoading || isGenerating || trip.items.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed "
              >
                {pdfLoading ? (
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                ) : (
                  <DownloadIcon className="w-3.5 h-3.5" />
                )}
                {pdfLoading ? 'Creating PDF...' : 'Download PDF'}
              </button>
            </div>
          </div>

          {pdfError && (
            <div
              role="alert"
              className="no-print rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700 flex items-center justify-between gap-2"
            >
              <span>{pdfError}</span>
              <button
                type="button"
                onClick={() => setPdfError('')}
                className="font-semibold underline hover:text-rose-900"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Add Custom Item */}
          <div className="no-print">
            <AddCustomItemForm onAddItem={handleAddCustomItem} />
          </div>

          {/* Packing Progress */}
          <PackingProgress stats={stats} />

          {/* AI / Plan Summary above categories */}
          {trip.summary && (
            <section className="bg-white border border-stone-200 rounded-xl p-5 ">
              <div className="flex items-center gap-2 mb-1.5">
                <SparklesIcon className="w-4 h-4 text-brand-600 shrink-0" />
                <h2 className="text-sm font-bold text-stone-900">
                  {isAiGenerated ? 'AI Packing Summary' : 'Packing Plan Summary'}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-stone-600">
                {trip.summary}
              </p>
            </section>
          )}

          {/* Category Filter Tabs */}
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Filter items by category"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'All'}
              onClick={() => setSelectedCategory('All')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                selectedCategory === 'All'
                  ? 'bg-brand-600 text-white'
                  : 'bg-white border border-stone-200 text-stone-700 hover:bg-paper'
              }`}
            >
              All ({trip.items.length})
            </button>

            {PACKING_CATEGORIES.map((category) => {
              const count = trip.items.filter(
                (item) => item.category === category
              ).length;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    selectedCategory === category
                      ? 'bg-brand-600 text-white'
                      : 'bg-white border border-stone-200 text-stone-700 hover:bg-paper'
                  }`}
                >
                  {category} ({count})
                </button>
              );
            })}
          </div>

          {/* Categorized Checklist */}
          <div className="space-y-6">
            {categoriesToShow.map((category) => {
              const categoryItems = trip.items.filter(
                (item) => item.category === category
              );
              if (categoryItems.length === 0 && selectedCategory === 'All') {
                return null;
              }

              const packedCount = categoryItems.filter((item) => item.packed).length;

              return (
                <section
                  key={category}
                  className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 "
                >
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-stone-100">
                    <h2 className="text-lg font-bold text-stone-900">{category}</h2>
                    <span className="text-xs font-semibold text-stone-500">
                      {packedCount} / {categoryItems.length} packed
                    </span>
                  </div>

                  {categoryItems.length === 0 ? (
                    <p className="mt-4 text-sm text-stone-500">
                      No items in this category yet. Use the form above to add a
                      custom item.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {categoryItems.map((item) => (
                        <ChecklistItem
                          key={item.id}
                          item={item}
                          onToggle={handleToggleItem}
                          onRemoveCustom={handleRemoveCustomItem}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default PackingResultsPage;
