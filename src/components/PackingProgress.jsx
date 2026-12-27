import { AlertIcon } from './Icons.jsx';

function PackingProgress({ stats }) {
  const { total, packed, remaining, percentage, importantUnpacked } = stats;
  const isComplete = total > 0 && percentage === 100;

  return (
    <section
      className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
      aria-label="Packing progress summary"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Packing Progress</h2>
          <p className="text-sm text-slate-500">
            Updates automatically as you check off items.
          </p>
        </div>
        <span
          className={`inline-flex items-center self-start sm:self-auto rounded-full px-3 py-1 text-sm font-bold ${
            isComplete
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-teal-50 text-teal-700 border border-teal-200'
          }`}
        >
          {percentage}% Complete
        </span>
      </div>

      <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden mb-5">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isComplete ? 'bg-emerald-500' : 'bg-teal-600'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
          <p className="text-xs font-medium text-slate-500">Total Items</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{total}</p>
        </div>
        <div className="rounded-xl bg-teal-50/70 border border-teal-100 p-3.5">
          <p className="text-xs font-medium text-teal-700">Packed</p>
          <p className="mt-1 text-2xl font-bold text-teal-800">{packed}</p>
        </div>
        <div className="rounded-xl bg-sky-50/70 border border-sky-100 p-3.5">
          <p className="text-xs font-medium text-sky-700">Remaining</p>
          <p className="mt-1 text-2xl font-bold text-sky-800">{remaining}</p>
        </div>
        <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-3.5">
          <p className="text-xs font-medium text-amber-700">Important Left</p>
          <p className="mt-1 text-2xl font-bold text-amber-800">
            {importantUnpacked.length}
          </p>
        </div>
      </div>

      {importantUnpacked.length > 0 && (
        <div className="mt-5 rounded-xl bg-amber-50 border border-amber-200 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <AlertIcon className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Important unpacked items</span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {importantUnpacked.slice(0, 6).map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center rounded-lg bg-white border border-amber-200 px-2.5 py-1 text-xs font-medium text-amber-900"
              >
                {item.name}
              </span>
            ))}
            {importantUnpacked.length > 6 && (
              <span className="inline-flex items-center rounded-lg px-2 py-1 text-xs font-medium text-amber-800">
                +{importantUnpacked.length - 6} more
              </span>
            )}
          </div>
        </div>
      )}

      {isComplete && (
        <div className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-medium text-emerald-800">
          Everything on your list is packed. You are ready for your trip!
        </div>
      )}
    </section>
  );
}

export default PackingProgress;
