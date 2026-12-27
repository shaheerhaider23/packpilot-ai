import { CheckIcon, TrashIcon } from './Icons.jsx';

function ChecklistItem({ item, onToggle, onRemoveCustom }) {
  return (
    <div
      className={`flex items-start gap-3.5 rounded-xl border p-4 transition-colors ${
        item.packed
          ? 'bg-slate-50 border-slate-200'
          : 'bg-white border-slate-200 hover:border-teal-300'
      }`}
    >
      <button
        type="button"
        onClick={() => onToggle(item.id)}
        aria-pressed={item.packed}
        aria-label={item.packed ? `Unmark ${item.name}` : `Mark ${item.name} as packed`}
        className={`mt-0.5 shrink-0 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
          item.packed
            ? 'bg-teal-600 border-teal-600 text-white'
            : 'bg-white border-slate-300 hover:border-teal-500'
        }`}
      >
        {item.packed && <CheckIcon className="w-3.5 h-3.5" />}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggle(item.id)}
            className={`text-left text-sm font-semibold transition-colors ${
              item.packed
                ? 'text-slate-400 line-through'
                : 'text-slate-900 hover:text-teal-700'
            }`}
          >
            {item.name}
          </button>

          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
            Qty: {item.quantity}
          </span>

          {item.important && !item.packed && (
            <span className="inline-flex items-center rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-800">
              Important
            </span>
          )}

          {item.isCustom && (
            <span className="inline-flex items-center rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-xs font-medium text-sky-700">
              Custom
            </span>
          )}
        </div>

        <p
          className={`mt-1 text-xs leading-relaxed ${
            item.packed ? 'text-slate-400' : 'text-slate-600'
          }`}
        >
          {item.reason}
        </p>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <span
          className={`hidden sm:inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            item.packed
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {item.packed ? 'Packed' : 'Unpacked'}
        </span>

        {item.isCustom && (
          <button
            type="button"
            onClick={() => onRemoveCustom(item.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            aria-label={`Remove custom item ${item.name}`}
            title="Remove custom item"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export default ChecklistItem;
