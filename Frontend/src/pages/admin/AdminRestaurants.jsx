import { useEffect, useState } from 'react';
import { MapPin, Plus, Store, XCircle } from 'lucide-react';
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
    <section className="grid gap-4 xl:grid-cols-[22rem_1fr]">
      <form onSubmit={submit} className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 shadow-sm backdrop-blur-xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-lg shadow-orange-950/20">
            <Plus size={22} strokeWidth={2.8} />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Catalog</p>
            <h2 className="text-xl font-black">Add Restaurant</h2>
          </div>
        </div>
        {['name', 'address', 'cuisineTypes', 'distanceFromCampus', 'googleMapsUrl', 'priceRange', 'rating'].map((field) => (
          <input
            key={field}
            value={form[field]}
            onChange={(e) => setForm((current) => ({ ...current, [field]: e.target.value }))}
            placeholder={field}
            className="mb-3 w-full rounded-2xl border border-orange-100 bg-white/90 px-4 py-3 text-sm font-bold text-stone-800 outline-none transition focus:border-orange-300 focus:bg-white"
          />
        ))}
        <button className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-600 px-5 py-3 text-sm font-black text-white shadow-lg shadow-orange-950/20 transition hover:bg-orange-500">
          <Plus size={17} strokeWidth={3} />
          Create
        </button>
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
              <div className="flex items-start justify-between gap-3">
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
                    <p className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-black uppercase tracking-widest ${item.isAvailable ? 'bg-lime-50 text-lime-700' : 'bg-red-50 text-red-600'}`}>{item.isAvailable ? 'Available' : 'Disabled'}</p>
                  </div>
                </div>
                <button onClick={() => disableAdminRestaurant(item._id).then(load)} className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-600 transition hover:bg-red-100">
                  <XCircle size={15} />
                  Disable
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
