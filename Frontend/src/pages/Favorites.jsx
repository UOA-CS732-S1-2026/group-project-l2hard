import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock3,
  Heart,
  MapPin,
  MessageSquareText,
  Search,
  Star,
  Trash2,
  Utensils,
  Wallet,
} from 'lucide-react';
import Navbar from '../component/Navbar';

const favoriteMeals = [
  {
    id: 'fav-salad',
    name: 'Chicken Caesar Salad',
    restaurant: 'Campus Greens',
    cuisine: 'Salad',
    price: 16,
    minutes: 8,
    match: 94,
    note: 'Fresh, filling, and easy before an afternoon lecture.',
    accent: 'bg-lime-50 text-lime-800 border-lime-100',
  },
  {
    id: 'fav-matcha',
    name: 'Iced Matcha Latte',
    restaurant: 'Library Cafe',
    cuisine: 'Drinks',
    price: 7,
    minutes: 5,
    match: 89,
    note: 'A quick focus boost when you do not need a full meal.',
    accent: 'bg-teal-50 text-teal-800 border-teal-100',
  },
  {
    id: 'fav-pasta',
    name: 'Tomato Basil Pasta',
    restaurant: 'Uni Pasta Bar',
    cuisine: 'Pasta',
    price: 14,
    minutes: 10,
    match: 86,
    note: 'Comforting and still inside a sensible student budget.',
    accent: 'bg-orange-50 text-orange-800 border-orange-100',
  },
  {
    id: 'fav-sushi',
    name: 'Tuna Roll Box',
    restaurant: 'Sushi Corner',
    cuisine: 'Sushi',
    price: 17,
    minutes: 6,
    match: 91,
    note: 'Clean, portable, and good for a short break.',
    accent: 'bg-rose-50 text-rose-800 border-rose-100',
  },
];

const filters = ['All', 'Salad', 'Drinks', 'Pasta', 'Sushi'];

export default function Favorites() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('All');
  const [removedIds, setRemovedIds] = useState([]);

  const visibleFavorites = useMemo(
    () =>
      favoriteMeals.filter(
        (meal) =>
          !removedIds.includes(meal.id) &&
          (activeFilter === 'All' || meal.cuisine === activeFilter)
      ),
    [activeFilter, removedIds]
  );

  const averagePrice = visibleFavorites.length
    ? Math.round(
        visibleFavorites.reduce((sum, meal) => sum + meal.price, 0) / visibleFavorites.length
      )
    : 0;

  const askAboutFavorite = (meal) => {
    navigate('/chat', {
      state: {
        budget: meal.price,
        cuisine: meal.cuisine.toLowerCase(),
        distance: String(meal.minutes),
        prompt: `Tell me why ${meal.name} from ${meal.restaurant} is a good choice today.`,
      },
    });
  };

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#fdf5e6] md:flex-row">
      <div className="pointer-events-none absolute inset-0 z-0">
        <img src="/menu-bg.png" className="h-full w-full object-cover opacity-90" alt="background" />
      </div>

      <Navbar />

      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        <section className="mx-auto max-w-6xl pb-10">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-[0.28em] text-orange-600/80">
                Your Kitchen
              </p>
              <h1 className="font-serif text-4xl font-black tracking-tight text-stone-950 drop-shadow-[0_3px_0_rgba(255,255,255,0.8)] md:text-5xl">
                Favorites
              </h1>
              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-stone-600 md:text-base">
                Keep your trusted campus meals close, compare the practical details, and reuse them when you are in a hurry.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#f9844a] px-5 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-orange-700 active:scale-95"
            >
              <Search size={18} />
              Find More Meals
            </button>
          </div>

          <div className="mb-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-orange-100/80 bg-white/78 p-4 shadow-sm backdrop-blur-xl">
              <Heart className="mb-2 text-rose-500" size={22} />
              <p className="text-2xl font-black text-stone-900">{visibleFavorites.length}</p>
              <p className="text-xs font-black uppercase tracking-widest text-stone-400">Saved Picks</p>
            </div>
            <div className="rounded-2xl border border-orange-100/80 bg-white/78 p-4 shadow-sm backdrop-blur-xl">
              <Wallet className="mb-2 text-orange-600" size={22} />
              <p className="text-2xl font-black text-stone-900">${averagePrice}</p>
              <p className="text-xs font-black uppercase tracking-widest text-stone-400">Average Price</p>
            </div>
            <div className="rounded-2xl border border-orange-100/80 bg-white/78 p-4 shadow-sm backdrop-blur-xl">
              <Star className="mb-2 text-amber-500" size={22} />
              <p className="text-2xl font-black text-stone-900">Best First</p>
              <p className="text-xs font-black uppercase tracking-widest text-stone-400">Sorted by Match</p>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            {filters.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`rounded-full border px-4 py-2 text-sm font-black transition active:scale-95 ${
                  activeFilter === filter
                    ? 'border-orange-200 bg-orange-100 text-orange-800 shadow-sm'
                    : 'border-white/70 bg-white/65 text-stone-500 hover:bg-white'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          {visibleFavorites.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {visibleFavorites.map((meal) => (
                <article
                  key={meal.id}
                  className="rounded-[1.5rem] border border-orange-100/80 bg-[#fff9ed]/92 p-5 shadow-[0_24px_70px_-35px_rgba(120,80,30,0.45)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-black ${meal.accent}`}>
                        {meal.match}% match
                      </span>
                      <h2 className="mt-3 text-2xl font-black text-stone-950">{meal.name}</h2>
                      <p className="mt-1 text-sm font-bold text-stone-500">{meal.restaurant}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRemovedIds((current) => [...current, meal.id])}
                      className="rounded-full p-2 text-stone-300 transition hover:bg-white hover:text-rose-500 active:scale-95"
                      aria-label={`Remove ${meal.name}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <p className="mt-4 text-sm font-semibold leading-6 text-stone-600">{meal.note}</p>

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="rounded-2xl border border-white/70 bg-white/65 p-3 text-center">
                      <Wallet className="mx-auto mb-1 text-orange-600" size={18} />
                      <p className="text-sm font-black text-stone-900">${meal.price}</p>
                    </div>
                    <div className="rounded-2xl border border-white/70 bg-white/65 p-3 text-center">
                      <Clock3 className="mx-auto mb-1 text-teal-600" size={18} />
                      <p className="text-sm font-black text-stone-900">{meal.minutes} min</p>
                    </div>
                    <div className="rounded-2xl border border-white/70 bg-white/65 p-3 text-center">
                      <MapPin className="mx-auto mb-1 text-lime-700" size={18} />
                      <p className="text-sm font-black text-stone-900">Near UoA</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => askAboutFavorite(meal)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#f8961e] px-4 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#f3722c] active:scale-95"
                    >
                      <MessageSquareText size={17} />
                      Ask AI
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/', {
                          state: {
                            budget: meal.price,
                            cuisine: meal.cuisine.toLowerCase(),
                            distance: String(meal.minutes),
                          },
                        })
                      }
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-white/70 px-4 py-3 text-sm font-black text-orange-700 transition hover:-translate-y-0.5 hover:bg-orange-50 active:scale-95"
                    >
                      Reuse Search
                      <ArrowRight size={17} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-[1.5rem] border border-orange-100/80 bg-white/80 p-8 text-center shadow-md backdrop-blur-xl">
              <Utensils className="mx-auto mb-3 text-orange-500" size={34} />
              <h2 className="text-2xl font-black text-stone-900">No favorites in this filter</h2>
              <p className="mt-2 text-sm font-semibold text-stone-500">
                Try another category or search for more meals from the homepage.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
