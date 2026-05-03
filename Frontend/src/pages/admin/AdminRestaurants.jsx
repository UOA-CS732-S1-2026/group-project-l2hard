import { useEffect, useState } from 'react';
import {
  createAdminRestaurant,
  disableAdminRestaurant,
  getAdminRestaurants,
  updateAdminRestaurant,
} from '../../services/adminApi.js';

const emptyForm = {
  name: '',
  address: '',
  googleMapsUrl: '',
  cuisineTypes: '',
  priceRange: 'medium',
  rating: 3,
  distanceFromCampus: 0,
  lat: 0,
  lng: 0,
  isCampusVendor: false,
  isAvailable: true,
};

const toForm = (restaurant) => ({
  name: restaurant.name || '',
  address: restaurant.location?.address || '',
  googleMapsUrl: restaurant.location?.googleMapsUrl || '',
  cuisineTypes: (restaurant.cuisineTypes || []).join(', '),
  priceRange: restaurant.priceRange || 'medium',
  rating: restaurant.rating || 3,
  distanceFromCampus: restaurant.location?.distanceFromCampus || 0,
  lat: restaurant.location?.geo?.coordinates?.[1] || 0,
  lng: restaurant.location?.geo?.coordinates?.[0] || 0,
  isCampusVendor: Boolean(restaurant.isCampusVendor),
  isAvailable: restaurant.isAvailable !== false,
});

export default function AdminRestaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const loadRestaurants = () =>
    getAdminRestaurants()
      .then((response) => setRestaurants(response.data || []))
      .catch((err) => setError(err.message || 'Failed to load restaurants'));

  useEffect(() => {
    loadRestaurants();
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const payload = {
      ...form,
      cuisineTypes: form.cuisineTypes.split(',').map((item) => item.trim()).filter(Boolean),
      rating: Number(form.rating),
      distanceFromCampus: Number(form.distanceFromCampus),
      lat: Number(form.lat),
      lng: Number(form.lng),
    };

    try {
      if (editingId) await updateAdminRestaurant(editingId, payload);
      else await createAdminRestaurant(payload);
      setForm(emptyForm);
      setEditingId(null);
      await loadRestaurants();
    } catch (err) {
      setError(err.message || 'Failed to save restaurant');
    }
  };

  return (
    <section>
      <h1 className="text-4xl font-black">Restaurants</h1>
      <p className="mt-2 text-sm font-semibold text-stone-500">Create, edit, and soft-disable restaurant records.</p>
      {error ? <p className="mt-4 rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-600">{error}</p> : null}

      <form onSubmit={submit} className="mt-6 grid gap-3 rounded-3xl border border-orange-100 bg-white/85 p-5 md:grid-cols-3">
        {[
          ['name', 'Name'],
          ['address', 'Address'],
          ['googleMapsUrl', 'Google Maps URL'],
          ['cuisineTypes', 'Cuisine types, comma separated'],
          ['distanceFromCampus', 'Distance from campus'],
          ['lat', 'Latitude'],
          ['lng', 'Longitude'],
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
        <label className="text-xs font-black uppercase tracking-widest text-stone-400">
          Price range
          <select
            value={form.priceRange}
            onChange={(event) => setForm((current) => ({ ...current, priceRange: event.target.value }))}
            className="mt-2 w-full rounded-2xl border border-orange-100 px-4 py-3 text-sm font-bold text-stone-700"
          >
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm font-black text-stone-600">
          <input type="checkbox" checked={form.isCampusVendor} onChange={(event) => setForm((current) => ({ ...current, isCampusVendor: event.target.checked }))} />
          Campus vendor
        </label>
        <div className="flex gap-2 md:col-span-3">
          <button type="submit" className="rounded-2xl bg-orange-600 px-5 py-3 text-sm font-black text-white">{editingId ? 'Update Restaurant' : 'Create Restaurant'}</button>
          {editingId ? <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }} className="rounded-2xl border border-stone-200 px-5 py-3 text-sm font-black text-stone-600">Cancel</button> : null}
        </div>
      </form>

      <div className="mt-6 overflow-hidden rounded-3xl border border-orange-100 bg-white/85">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-orange-50 text-xs uppercase tracking-widest text-stone-500">
            <tr><th className="p-4">Name</th><th>Cuisine</th><th>Distance</th><th>Rating</th><th>Price</th><th>Available</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {restaurants.map((restaurant) => (
              <tr key={restaurant._id} className="border-t border-orange-50">
                <td className="p-4 font-black">{restaurant.name}</td>
                <td>{(restaurant.cuisineTypes || []).join(', ')}</td>
                <td>{restaurant.location?.distanceFromCampus ?? '-'}</td>
                <td>{restaurant.rating ?? '-'}</td>
                <td>{restaurant.priceRange}</td>
                <td>{restaurant.isAvailable ? 'Yes' : 'No'}</td>
                <td className="space-x-2">
                  <button type="button" onClick={() => { setEditingId(restaurant._id); setForm(toForm(restaurant)); }} className="font-black text-orange-700">Edit</button>
                  <button type="button" onClick={async () => { await disableAdminRestaurant(restaurant._id); await loadRestaurants(); }} className="font-black text-red-600">Disable</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
