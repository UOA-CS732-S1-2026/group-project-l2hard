import { useEffect, useState } from 'react';
import { Pencil, Plus, RotateCcw, Save, Soup, Store, X, XCircle } from 'lucide-react';
import {
  createAdminMenu,
  disableAdminMenu,
  getAdminMenus,
  getAdminRestaurants,
  updateAdminMenu,
} from '../../services/adminApi.js';

const initialForm = {
  restaurantId: '',
  name: '',
  category: 'general',
  price: 0,
  rating: 3,
  isAvailable: true,
};

const getRestaurantId = (menu) => {
  if (!menu?.restaurantId) return '';
  return typeof menu.restaurantId === 'object' ? menu.restaurantId._id : menu.restaurantId;
};

const menuToForm = (menu) => ({
  restaurantId: getRestaurantId(menu),
  name: menu.name || '',
  category: menu.category || 'general',
  price: menu.price ?? 0,
  rating: menu.rating ?? 3,
  isAvailable: menu.isAvailable !== false,
});

const buildPayload = (form) => ({
  ...form,
  price: Number(form.price || 0),
  rating: Number(form.rating || 3),
  isAvailable: Boolean(form.isAvailable),
});

const getRestaurantName = (menu, restaurantLookup) => {
  const populatedName = menu.restaurantId?.name;
  if (populatedName) return populatedName;

  const restaurantId = getRestaurantId(menu);
  return restaurantLookup.get(String(restaurantId))?.name || 'Unknown restaurant';
};

export default function AdminMenus() {
  const [menus, setMenus] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const restaurantLookup = new Map(restaurants.map((restaurant) => [String(restaurant._id), restaurant]));

  const load = async () => {
    try {
      const [menuResult, restaurantResult] = await Promise.all([getAdminMenus(), getAdminRestaurants()]);
      const restaurantItems = restaurantResult.data || [];
      setMenus(menuResult.data || []);
      setRestaurants(restaurantItems);
      setForm((current) => ({
        ...current,
        restaurantId: current.restaurantId || restaurantItems[0]?._id || '',
      }));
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
    setForm((current) => ({
      ...initialForm,
      restaurantId: restaurants[0]?._id || current.restaurantId || '',
    }));
  };

  const startEdit = (menu) => {
    setEditingId(menu._id);
    setForm(menuToForm(menu));
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.restaurantId) {
      setError('Please create a restaurant before adding a menu item.');
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload(form);
      if (editingId) {
        await updateAdminMenu(editingId, payload);
      } else {
        await createAdminMenu(payload);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const setAvailability = async (menu, isAvailable) => {
    try {
      if (isAvailable) {
        await updateAdminMenu(menu._id, { ...menuToForm(menu), isAvailable: true });
      } else {
        await disableAdminMenu(menu._id);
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
            <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Menu Library</p>
            <h2 className="text-xl font-black">{editingId ? 'Edit Menu' : 'Add Menu'}</h2>
          </div>
        </div>

        <label className="mb-3 block">
          <span className="mb-1 block text-xs font-black uppercase tracking-widest text-stone-400">Restaurant</span>
          <select
            value={form.restaurantId}
            onChange={(event) => setForm((current) => ({ ...current, restaurantId: event.target.value }))}
            className="w-full rounded-2xl border border-orange-100 bg-white/90 px-4 py-3 text-sm font-bold text-stone-800 outline-none transition focus:border-orange-300 focus:bg-white"
          >
            {restaurants.length ? null : <option value="">No restaurants available</option>}
            {restaurants.map((restaurant) => (
              <option key={restaurant._id} value={restaurant._id}>
                {restaurant.name}
              </option>
            ))}
          </select>
        </label>

        <label className="mb-3 block">
          <span className="mb-1 block text-xs font-black uppercase tracking-widest text-stone-400">Name</span>
          <input
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            className="w-full rounded-2xl border border-orange-100 bg-white/90 px-4 py-3 text-sm font-bold text-stone-800 outline-none transition focus:border-orange-300 focus:bg-white"
          />
        </label>

        <label className="mb-3 block">
          <span className="mb-1 block text-xs font-black uppercase tracking-widest text-stone-400">Category</span>
          <input
            value={form.category}
            onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
            className="w-full rounded-2xl border border-orange-100 bg-white/90 px-4 py-3 text-sm font-bold text-stone-800 outline-none transition focus:border-orange-300 focus:bg-white"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
          <label className="block">
            <span className="mb-1 block text-xs font-black uppercase tracking-widest text-stone-400">Price</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
              className="w-full rounded-2xl border border-orange-100 bg-white/90 px-4 py-3 text-sm font-bold text-stone-800 outline-none transition focus:border-orange-300 focus:bg-white"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-black uppercase tracking-widest text-stone-400">Rating</span>
            <input
              type="number"
              min="1"
              max="5"
              step="0.1"
              value={form.rating}
              onChange={(event) => setForm((current) => ({ ...current, rating: event.target.value }))}
              className="w-full rounded-2xl border border-orange-100 bg-white/90 px-4 py-3 text-sm font-bold text-stone-800 outline-none transition focus:border-orange-300 focus:bg-white"
            />
          </label>
        </div>

        <label className="my-4 flex items-center justify-between rounded-2xl border border-orange-100 bg-white/90 px-4 py-3 text-sm font-black text-stone-700">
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
            <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Menu Management</p>
            <h2 className="text-2xl font-black">Menus</h2>
          </div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-xs font-black uppercase tracking-widest text-orange-700">{menus.length} records</span>
        </div>
        <div className="grid gap-3">
          {menus.map((item) => (
            <article key={item._id} className="rounded-2xl border border-orange-100 bg-[#fff9ed]/70 p-4 transition hover:bg-white">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-600">
                    <Soup size={21} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-black text-stone-900">{item.name}</h3>
                    <p className="mt-1 flex min-w-0 items-center gap-1 text-sm font-semibold text-stone-500">
                      <Store size={14} />
                      <span className="truncate">{getRestaurantName(item, restaurantLookup)} - ${Number(item.price || 0).toFixed(2)}</span>
                    </p>
                    <p className="mt-1 text-xs font-bold text-stone-400">{item.category || 'general'} - Rating {Number(item.rating || 0).toFixed(1)}</p>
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
