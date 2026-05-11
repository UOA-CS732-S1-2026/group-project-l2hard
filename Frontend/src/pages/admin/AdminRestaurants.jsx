import { useEffect, useState } from 'react';
import { MapPin, Pencil, Plus, RotateCcw, Save, Soup, Store, X, XCircle } from 'lucide-react';
import {
  createAdminRestaurant,
  disableAdminRestaurant,
  getAdminRestaurants,
  updateAdminRestaurant,
} from '../../services/adminApi.js';

const initialForm = {
  name: '',
  address: '',
  cuisineTypes: 'general',
  distanceFromCampus: 0,
  googleMapsUrl: '#',
  priceRange: 'low',
  rating: 3,
  isAvailable: true,
};

const fields = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'address', label: 'Address', type: 'text' },
  { name: 'cuisineTypes', label: 'Cuisine types', type: 'text' },
  { name: 'distanceFromCampus', label: 'Distance from campus', type: 'number', min: 0, step: '0.01' },
  { name: 'googleMapsUrl', label: 'Google Maps URL', type: 'url' },
  { name: 'rating', label: 'Rating', type: 'number', min: 1, max: 5, step: '0.1' },
];

const restaurantToForm = (restaurant) => ({
  name: restaurant.name || '',
  address: restaurant.location?.address || '',
  cuisineTypes: Array.isArray(restaurant.cuisineTypes) ? restaurant.cuisineTypes.join(', ') : 'general',
  distanceFromCampus: restaurant.location?.distanceFromCampus ?? 0,
  googleMapsUrl: restaurant.location?.googleMapsUrl || '#',
  priceRange: restaurant.priceRange || 'low',
  rating: restaurant.rating ?? 3,
  isAvailable: restaurant.isAvailable !== false,
});

const buildPayload = (form) => ({
  ...form,
  distanceFromCampus: Number(form.distanceFromCampus || 0),
  rating: Number(form.rating || 3),
  cuisineTypes: String(form.cuisineTypes || 'general')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean),
  isAvailable: Boolean(form.isAvailable),
});

export default function AdminRestaurants() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const result = await getAdminRestaurants();
      setItems(result.data || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId('');
    setForm(initialForm);
  };

  const startEdit = (restaurant) => {
    setEditingId(restaurant._id);
    setForm(restaurantToForm(restaurant));
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = buildPayload(form);
      if (editingId) {
        await updateAdminRestaurant(editingId, payload);
      } else {
        await createAdminRestaurant(payload);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const setAvailability = async (restaurant, isAvailable) => {
    try {
      if (isAvailable) {
        await updateAdminRestaurant(restaurant._id, { ...restaurantToForm(restaurant), isAvailable: true });
      } else {
        await disableAdminRestaurant(restaurant._id);
      }
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="grid gap-4 xl:grid-cols-[22rem_1fr]">
      <form onSubmit={submit} className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 shadow-sm backdrop-blur-xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-lg shadow-orange-950/20">
            {editingId ? <Pencil size={22} strokeWidth={2.8} /> : <Plus size={22} strokeWidth={2.8} />}
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Catalog</p>
            <h2 className="text-xl font-black">{editingId ? 'Edit Restaurant' : 'Add Restaurant'}</h2>
          </div>
        </div>

        {fields.map((field) => (
          <label key={field.name} className="mb-3 block">
            <span className="mb-1 block text-xs font-black uppercase tracking-widest text-stone-400">{field.label}</span>
            <input
              type={field.type}
              min={field.min}
              max={field.max}
              step={field.step}
              value={form[field.name]}
              onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
              className="w-full rounded-2xl border border-orange-100 bg-white/90 px-4 py-3 text-sm font-bold text-stone-800 outline-none transition focus:border-orange-300 focus:bg-white"
            />
          </label>
        ))}

        <label className="mb-3 block">
          <span className="mb-1 block text-xs font-black uppercase tracking-widest text-stone-400">Price range</span>
          <select
            value={form.priceRange}
            onChange={(event) => setForm((current) => ({ ...current, priceRange: event.target.value }))}
            className="w-full rounded-2xl border border-orange-100 bg-white/90 px-4 py-3 text-sm font-bold text-stone-800 outline-none transition focus:border-orange-300 focus:bg-white"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>

        <label className="mb-4 flex items-center justify-between rounded-2xl border border-orange-100 bg-white/90 px-4 py-3 text-sm font-black text-stone-700">
          Available
          <input
            type="checkbox"
            checked={form.isAvailable}
            onChange={(event) => setForm((current) => ({ ...current, isAvailable: event.target.checked }))}
            className="h-5 w-5 accent-orange-600"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <button disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-600 px-5 py-3 text-sm font-black text-white shadow-lg shadow-orange-950/20 transition hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-60">
            <Save size={17} strokeWidth={3} />
            {saving ? 'Saving...' : editingId ? 'Save' : 'Create'}
          </button>
          {editingId ? (
            <button type="button" onClick={resetForm} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-stone-100 px-5 py-3 text-sm font-black text-stone-600 transition hover:bg-stone-200">
              <X size={17} strokeWidth={3} />
              Cancel
            </button>
          ) : null}
        </div>
        {error ? <p className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p> : null}
      </form>

      <div className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 shadow-sm backdrop-blur-xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Restaurant Management</p>
            <h2 className="text-2xl font-black">Restaurants</h2>
          </div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-xs font-black uppercase tracking-widest text-orange-700">{items.length} records</span>
        </div>
        <div className="grid gap-3">
          {items.map((item) => (
            <article key={item._id} className="rounded-2xl border border-orange-100 bg-[#fff9ed]/70 p-4 transition hover:bg-white">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                    <Store size={21} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-black text-stone-900">{item.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-stone-500">
                      <MapPin size={14} />
                      <span className="truncate">{item.location?.address || 'No address'} - {item.priceRange}</span>
                    </p>
                    <p className="mt-1 text-xs font-bold text-stone-400">{Array.isArray(item.cuisineTypes) ? item.cuisineTypes.join(', ') : 'general'}</p>
                    <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-cyan-50 px-3 py-1 text-xs font-black uppercase tracking-widest text-cyan-700">
                      <Soup size={13} />
                      {item.menuCount ?? 0} menus
                    </p>
                    <p className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-black uppercase tracking-widest ${item.isAvailable ? 'bg-lime-50 text-lime-700' : 'bg-red-50 text-red-600'}`}>{item.isAvailable ? 'Available' : 'Disabled'}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button type="button" onClick={() => startEdit(item)} className="inline-flex items-center gap-1 rounded-xl bg-orange-50 px-3 py-2 text-xs font-black text-orange-700 transition hover:bg-orange-100">
                    <Pencil size={15} />
                    Edit
                  </button>
                  {item.isAvailable ? (
                    <button type="button" onClick={() => setAvailability(item, false)} className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-600 transition hover:bg-red-100">
                      <XCircle size={15} />
                      Disable
                    </button>
                  ) : (
                    <button type="button" onClick={() => setAvailability(item, true)} className="inline-flex items-center gap-1 rounded-xl bg-lime-50 px-3 py-2 text-xs font-black text-lime-700 transition hover:bg-lime-100">
                      <RotateCcw size={15} />
                      Enable
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
