function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-lg">
      {/* Main preview card representing PackPilot AI planning experience */}
      <div className="bg-white border border-slate-200 rounded-3xl shadow-lg p-5 sm:p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-700">
              <svg
                className="w-5 h-5"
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
              <p className="text-sm font-bold text-slate-900">Murree, Pakistan</p>
              <p className="text-xs text-slate-500">5 days &middot; 2 travellers &middot; Adventure</p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 border border-sky-100">
            8&deg;C – 16&deg;C
          </span>
        </div>

        {/* Clean stylized mountain & suitcase banner */}
        <div className="mt-4 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100">
          <svg
            viewBox="0 0 420 150"
            className="w-full h-36 object-cover block"
            role="img"
            aria-label="Mountain travel destination illustration"
          >
            <rect width="420" height="150" fill="#e0f2fe" />
            <circle cx="330" cy="42" r="22" fill="#fde68a" />
            <path d="M0 120 L85 52 L165 110 L245 40 L345 118 L420 75 L420 150 L0 150 Z" fill="#99f6e4" />
            <path d="M0 132 L110 68 L205 125 L300 58 L420 128 L420 150 L0 150 Z" fill="#0d9488" />
            <path d="M245 40 L272 62 L248 58 L228 66 Z" fill="#f8fafc" />
            <path d="M85 52 L106 69 L88 66 L70 72 Z" fill="#f8fafc" />
            {/* Stylized cabin path & pine dots */}
            <path d="M180 150 Q210 125 235 120 T290 150" fill="#ccfbf1" opacity="0.65" />
            <rect x="42" y="102" width="18" height="22" rx="4" fill="#0284c7" />
            <rect x="47" y="96" width="8" height="6" rx="2" fill="#0369a1" />
            <circle cx="46" cy="126" r="2" fill="#0f172a" />
            <circle cx="56" cy="126" r="2" fill="#0f172a" />
          </svg>
        </div>

        {/* Mini checklist preview */}
        <div className="mt-4 space-y-2.5">
          {[
            { label: 'Layered fleece jacket', meta: 'Clothing', done: true },
            { label: 'Grippy hiking boots', meta: 'Footwear', done: true },
            { label: 'Camera & spare battery', meta: 'Activity', done: false },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                    item.done
                      ? 'bg-teal-600 border-teal-600 text-white'
                      : 'bg-white border-slate-300'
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
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  )}
                </span>
                <span
                  className={`text-sm font-medium ${
                    item.done ? 'text-slate-400 line-through' : 'text-slate-800'
                  }`}
                >
                  {item.label}
                </span>
              </div>
              <span className="text-xs font-medium text-slate-500">{item.meta}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
            <span className="text-slate-600">Packing progress</span>
            <span className="text-teal-700">67% ready</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full w-2/3 rounded-full bg-teal-600" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default HeroIllustration;
