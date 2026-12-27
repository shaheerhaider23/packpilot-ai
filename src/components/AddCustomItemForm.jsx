import { useState } from 'react';
import { PACKING_CATEGORIES } from '../utils/tripHelpers.js';
import { PlusIcon } from './Icons.jsx';

function AddCustomItemForm({ onAddItem }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState(PACKING_CATEGORIES[0]);
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [important, setImportant] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Please enter an item name.');
      return;
    }

    onAddItem({
      name,
      category,
      quantity,
      reason,
      important,
    });

    setName('');
    setQuantity('1');
    setReason('');
    setImportant(false);
    setError('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-stone-200 rounded-xl p-5 "
    >
      <h3 className="text-base font-bold text-stone-900">Add Custom Item</h3>
      <p className="mt-1 text-xs text-stone-500">
        Need something personal? Add it to any category and it saves automatically.
      </p>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="lg:col-span-2">
          <label
            htmlFor="custom-item-name"
            className="block text-xs font-semibold text-stone-700 mb-1"
          >
            Item name *
          </label>
          <input
            id="custom-item-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Travel pillow, Umbrella"
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>

        <div>
          <label
            htmlFor="custom-item-category"
            className="block text-xs font-semibold text-stone-700 mb-1"
          >
            Category
          </label>
          <select
            id="custom-item-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          >
            {PACKING_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="custom-item-qty"
            className="block text-xs font-semibold text-stone-700 mb-1"
          >
            Quantity
          </label>
          <input
            id="custom-item-qty"
            type="text"
            maxLength={30}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="e.g., 1, 2 pairs"
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          type="text"
          maxLength={260}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Optional note (e.g., Needed for overnight bus)"
          aria-label="Optional note"
          className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
        />

        <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={important}
            onChange={(e) => setImportant(e.target.checked)}
            className="rounded border-stone-300 text-brand-600 focus:ring-brand-500"
          />
          Mark important
        </label>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 transition-colors shrink-0"
        >
          <PlusIcon className="w-4 h-4" />
          Add Item
        </button>
      </div>

      {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
    </form>
  );
}

export default AddCustomItemForm;
