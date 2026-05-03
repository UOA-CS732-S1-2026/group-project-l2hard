import { useEffect, useState } from 'react';
import { createAdminRestaurant, disableAdminRestaurant, getAdminRestaurants } from '../../services/adminApi.js';

const initialForm = { name: '', address: '', cuisineTypes: 'general', distanceFromCampus: 0, googleMapsUrl: '#', priceRange: 'low', rating: 3 };

export default function AdminRestaurants() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');

  const load = () => getAdminRestaurants().then((result) => setItems(result.data || [])).catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);

  const submit = async (event) => {
    event.preventDefault();
    try {
      await createAdminRestaurant(form);
      setForm(initialForm);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
      <form onSubmit={submit} className="rounded-3xl border border-orange-100 bg-white/85 p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-black text-stone-900">Add Restaurant</h2>
        {['name', 'address', 'cuisineTypes', 'distanceFromCampus', 'googleMapsUrl', 'priceRange', 'rating'].map((field) => (
          <input key={field} value={form[field]} onChange={(e) => setForm((current) => ({ ...current, [field]: e.target.value }))} placeholder={field} className="mb-3 w-full rounded-2xl border border-stone-200 px-4 py-3 text-sm font-bold outline-none focus:border-orange-300" />
        ))}
        <button className="rounded-2xl bg-orange-600 px-5 py-3 text-sm font-black text-white">Create</button>
        {error ? <p className="mt-3 text-sm font-bold text-red-600">{error}</p> : null}
      </form>

      <div className="rounded-3xl border border-orange-100 bg-white/85 p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-black text-stone-900">Restaurants</h2>
        <div className="grid gap-3">
          {items.map((item) => (
            <article key={item._id} className="rounded-2xl border border-stone-100 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-black text-stone-900">{item.name}</h3>
                  <p className="text-sm font-semibold text-stone-500">{item.location?.address || 'No address'} · {item.priceRange}</p>
                  <p className="text-xs font-black uppercase tracking-widest text-stone-400">{item.isAvailable ? 'Available' : 'Disabled'}</p>
                </div>
                <button onClick={() => disableAdminRestaurant(item._id).then(load)} className="rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-600">Disable</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
