import { useEffect, useState } from 'react';
import {
  createAdminMenu,
  disableAdminMenu,
  getAdminMenus,
  getAdminRestaurants,
  updateAdminMenu,
} from '../../services/adminApi.js';

const emptyForm = {
  restaurantId: '',
  name: '',
  category: '',
  price: 0,
  rating: 3,
  isAvailable: true,
};

const toForm = (menu) => ({
  restaurantId: menu.restaurantId?._id || menu.restaurantId || '',
  name: menu.name || '',
  category: menu.category || '',
  price: menu.price || 0,
  rating: menu.rating || 3,
  isAvailable: menu.isAvailable !== false,
});

export default function AdminMenus() {
  const [menus, setMenus] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const loadMenus = () =>
    getAdminMenus()
      .then((response) => setMenus(response.data || []))
      .catch((err) => setError(err.message || 'Failed to load menus'));

  useEffect(() => {
    loadMenus();
    getAdminRestaurants().then((response) => setRestaurants(response.data || [])).catch(() => {});
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const payload = { ...form, price: Number(form.price), rating: Number(form.rating) };

    try {
      if (editingId) await updateAdminMenu(editingId, payload);
      else await createAdminMenu(payload);
      setForm(emptyForm);
      setEditingId(null);
      await loadMenus();
    } catch (err) {
      setError(err.message || 'Failed to save menu');
    }
  };

  return (
    <section>
      <h1 className="text-4xl font-black">Menus</h1>
      <p className="mt-2 text-sm font-semibold text-stone-500">Create, edit, and soft-disable menu items used by the AI.</p>
      {error ? <p className="mt-4 rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-600">{error}</p> : null}

      <form onSubmit={submit} className="mt-6 grid gap-3 rounded-3xl border border-orange-100 bg-white/85 p-5 md:grid-cols-3">
        <label className="text-xs font-black uppercase tracking-widest text-stone-400">
          Restaurant
          <select
            value={form.restaurantId}
            onChange={(event) => setForm((current) => ({ ...current, restaurantId: event.target.value }))}
            className="mt-2 w-full rounded-2xl border border-orange-100 px-4 py-3 text-sm font-bold text-stone-700"
          >
            <option value="">Select restaurant</option>
            {restaurants.map((restaurant) => <option key={restaurant._id} value={restaurant._id}>{restaurant.name}</option>)}
          </select>
        </label>
        {[
          ['name', 'Name'],
          ['category', 'Category'],
          ['price', 'Price'],
          ['rating', 'Rating'],
        ].map(([key, label]) => (
          <label key={key} className="text-xs font-black uppercase tracking-widest text-stone-400">
            {label}
            <input
              value={form[key]}
              onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))}
              className="mt-2 w-full rounded-2xl border border-orange-100 px-4 py-3 text-sm font-bold text-stone-700 outline-none focus:border-orange-300"
            />
          </label>
        ))}
        <label className="flex items-center gap-2 text-sm font-black text-stone-600">
          <input type="checkbox" checked={form.isAvailable} onChange={(event) => setForm((current) => ({ ...current, isAvailable: event.target.checked }))} />
          Available
        </label>
        <div className="flex gap-2 md:col-span-3">
          <button type="submit" className="rounded-2xl bg-orange-600 px-5 py-3 text-sm font-black text-white">{editingId ? 'Update Menu' : 'Create Menu'}</button>
          {editingId ? <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }} className="rounded-2xl border border-stone-200 px-5 py-3 text-sm font-black text-stone-600">Cancel</button> : null}
        </div>
      </form>

      <div className="mt-6 overflow-hidden rounded-3xl border border-orange-100 bg-white/85">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-orange-50 text-xs uppercase tracking-widest text-stone-500">
            <tr><th className="p-4">Name</th><th>Restaurant</th><th>Category</th><th>Price</th><th>Rating</th><th>Available</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {menus.map((menu) => (
              <tr key={menu._id} className="border-t border-orange-50">
                <td className="p-4 font-black">{menu.name}</td>
                <td>{menu.restaurantId?.name || '-'}</td>
                <td>{menu.category}</td>
                <td>${Number(menu.price || 0).toFixed(2)}</td>
                <td>{menu.rating ?? '-'}</td>
                <td>{menu.isAvailable ? 'Yes' : 'No'}</td>
                <td className="space-x-2">
                  <button type="button" onClick={() => { setEditingId(menu._id); setForm(toForm(menu)); }} className="font-black text-orange-700">Edit</button>
                  <button type="button" onClick={async () => { await disableAdminMenu(menu._id); await loadMenus(); }} className="font-black text-red-600">Disable</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
