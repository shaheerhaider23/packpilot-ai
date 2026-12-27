import { useState } from 'react';

const INITIAL_PREVIEW_ITEMS = [
  { id: 'fleece', label: 'Layered fleece jacket', meta: 'Clothing', done: true },
  { id: 'boots', label: 'Grippy hiking boots', meta: 'Footwear', done: true },
  { id: 'camera', label: 'Camera & spare battery', meta: 'Activity', done: false },
];

function HeroIllustration() {
  const [items, setItems] = useState(INITIAL_PREVIEW_ITEMS);

  const toggleItem = (id) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const completed = items.filter((item) => item.done).length;
  const percent = Math.round((completed / items.length) * 100);

  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-lg">
      {/* Main interactive preview card */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-700">
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-900">Murree, Pakistan</p>
              <p className="text-xs text-stone-500">5 days &middot; 2 travellers &middot; Adventure</p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-md bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
            8&deg;C &ndash; 16&deg;C
          </span>
        </div>

        {/* Minimalist mountain landscape */}
        <div className="mt-4 rounded-xl overflow-hidden bg-stone-100 border border-stone-200">
          <svg
            viewBox="0 0 420 140"
            className="w-full h-32 object-cover block"
            role="img"
            aria-label="Mountain travel destination illustration"
          >
            <rect width="420" height="140" fill="#f3f1eb" />
            <circle cx="330" cy="38" r="18" fill="#e5d4b3" />
            <path d="M0 112 L90 48 L170 104 L250 36 L345 110 L420 70 L420 140 L0 140 Z" fill="#c7d8ce" />
            <path d="M0 124 L115 62 L210 118 L305 52 L420 120 L420 140 L0 140 Z" fill="#1e4d3b" />
            <path d="M250 36 L275 57 L252 53 L233 61 Z" fill="#faf9f6" />
            <path d="M90 48 L110 64 L92 61 L75 67 Z" fill="#faf9f6" />
          </svg>
        </div>

        {/* Interactive checklist preview */}
        <div className="mt-5 space-y-2.5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              aria-pressed={item.done}
              className="w-full flex items-center justify-between rounded-lg border border-stone-200/80 bg-paper px-4 py-3 text-left hover:border-brand-200 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                    item.done
                      ? 'bg-brand-600 border-brand-600 text-white'
                      : 'bg-white border-stone-300'
                  }`}
                >
                  {item.done && (
                    <svg
                      className="w-3 h-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  )}
                </span>
                <span
                  className={`text-sm font-medium ${
                    item.done ? 'text-stone-400 line-through' : 'text-stone-800'
                  }`}
                >
                  {item.label}
                </span>
              </div>
              <span className="text-xs text-stone-500">{item.meta}</span>
            </button>
          ))}
        </div>

        <div className="mt-5 pt-4 border-t border-stone-100">
          <div className="flex items-center justify-between text-xs font-medium mb-1.5">
            <span className="text-stone-600">Packing progress</span>
            <span className="text-brand-700 font-semibold">{percent}% ready</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-brand-600 transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default HeroIllustration;
