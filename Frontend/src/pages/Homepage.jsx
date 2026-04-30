import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Lightbulb } from 'lucide-react';
import Navbar from '../component/Navbar';
import Search from '../component/Search';
import FoodCard from '../component/FoodCard';

const FOOD_ITEMS = [
  // Pizza
  {
    id: 'pizza-main-1',
    cuisine: 'pizza',
    category: 'main',
    type: 'Main Dish',
    name: 'Margherita Pizza',
    price: 18,
    distanceMinutes: 5,
    imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200',
    suggestion: 'Classic, cheesy, and perfect for a quick campus meal.',
  },
  {
    id: 'pizza-main-2',
    cuisine: 'pizza',
    category: 'main',
    type: 'Main Dish',
    name: 'Pepperoni Pizza',
    price: 22,
    distanceMinutes: 10,
    imageUrl: 'https://images.unsplash.com/photo-1548365328-9f547fb0953b?w=1200',
    suggestion: 'A richer, more filling pizza option with great student appeal.',
  },
  {
    id: 'pizza-main-3',
    cuisine: 'pizza',
    category: 'main',
    type: 'Main Dish',
    name: 'Mushroom Truffle Pizza',
    price: 27,
    distanceMinutes: 15,
    imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=1200',
    suggestion: 'A slightly more premium pizza when your budget allows.',
  },

  // Salad
  {
    id: 'salad-main-1',
    cuisine: 'salad',
    category: 'main',
    type: 'Main Dish',
    name: 'Chicken Caesar Salad',
    price: 16,
    distanceMinutes: 5,
    imageUrl: 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=1200',
    suggestion: 'Fresh, filling, and lighter than a heavy lunch.',
  },
  {
    id: 'salad-main-2',
    cuisine: 'salad',
    category: 'main',
    type: 'Main Dish',
    name: 'Avocado Garden Salad',
    price: 13,
    distanceMinutes: 10,
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200',
    suggestion: 'A healthy and balanced option that still feels satisfying.',
  },

  // Burger
  {
    id: 'burger-main-1',
    cuisine: 'burger',
    category: 'main',
    type: 'Main Dish',
    name: 'Classic Cheeseburger',
    price: 12,
    distanceMinutes: 5,
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200',
    suggestion: 'Fast, affordable, and always a safe choice.',
  },
  {
    id: 'burger-main-2',
    cuisine: 'burger',
    category: 'main',
    type: 'Main Dish',
    name: 'Double Beef Burger',
    price: 19,
    distanceMinutes: 15,
    imageUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=1200',
    suggestion: 'Heavier, richer, and great when you need a filling meal.',
  },

  // Sandwich
  {
    id: 'sandwich-main-1',
    cuisine: 'sandwich',
    category: 'main',
    type: 'Main Dish',
    name: 'Chicken Club Sandwich',
    price: 11,
    distanceMinutes: 10,
    imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=1200',
    suggestion: 'Quick to grab and easy to eat between classes.',
  },
  {
    id: 'sandwich-main-2',
    cuisine: 'sandwich',
    category: 'main',
    type: 'Main Dish',
    name: 'Ham & Cheese Panini',
    price: 10,
    distanceMinutes: 5,
    imageUrl: 'https://images.unsplash.com/photo-1539252554453-80ab65ce3586?w=1200',
    suggestion: 'Warm, simple, and budget-friendly.',
  },

  // Sushi
  {
    id: 'sushi-main-1',
    cuisine: 'sushi',
    category: 'main',
    type: 'Main Dish',
    name: 'Salmon Sushi Set',
    price: 21,
    distanceMinutes: 10,
    imageUrl: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=1200',
    suggestion: 'A neat, balanced choice with a fresher taste profile.',
  },
  {
    id: 'sushi-main-2',
    cuisine: 'sushi',
    category: 'main',
    type: 'Main Dish',
    name: 'Tuna Roll Box',
    price: 17,
    distanceMinutes: 5,
    imageUrl: 'https://images.unsplash.com/photo-1553621042-f6e147245754?w=1200',
    suggestion: 'Simple, clean, and easy on the budget.',
  },

  // Pasta
  {
    id: 'pasta-main-1',
    cuisine: 'pasta',
    category: 'main',
    type: 'Main Dish',
    name: 'Creamy Mushroom Pasta',
    price: 17,
    distanceMinutes: 10,
    imageUrl: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=1200',
    suggestion: 'Comforting and rich, ideal for a longer lunch break.',
  },
  {
    id: 'pasta-main-2',
    cuisine: 'pasta',
    category: 'main',
    type: 'Main Dish',
    name: 'Tomato Basil Pasta',
    price: 14,
    distanceMinutes: 5,
    imageUrl: 'https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=1200',
    suggestion: 'A lighter pasta option with classic flavor.',
  },

  // Dessert
  {
    id: 'dessert-main-1',
    cuisine: 'dessert',
    category: 'main',
    type: 'Dessert',
    name: 'Classic Tiramisu',
    price: 8,
    distanceMinutes: 10,
    imageUrl: 'https://images.unsplash.com/photo-1571115177098-24c42de1bd0f?w=1200',
    suggestion: 'A sweet finish when you want a treat instead of a full meal.',
  },
  {
    id: 'dessert-main-2',
    cuisine: 'dessert',
    category: 'main',
    type: 'Dessert',
    name: 'Vanilla Ice Cream Cup',
    price: 5,
    distanceMinutes: 5,
    imageUrl: 'https://images.unsplash.com/photo-1563805042-7684c8a9e9cb?w=1200',
    suggestion: 'Cool, simple, and easy on the budget.',
  },

  // Drinks
  {
    id: 'drinks-main-1',
    cuisine: 'drinks',
    category: 'main',
    type: 'Drinks',
    name: 'Iced Matcha Latte',
    price: 7,
    distanceMinutes: 5,
    imageUrl: 'https://images.unsplash.com/photo-1515823662972-da6a2e4d3002?w=1200',
    suggestion: 'A smooth and energizing drink for mid-day focus.',
  },
  {
    id: 'drinks-main-2',
    cuisine: 'drinks',
    category: 'main',
    type: 'Drinks',
    name: 'Berry Smoothie',
    price: 9,
    distanceMinutes: 10,
    imageUrl: 'https://images.unsplash.com/photo-1502741338009-cac2772e18bc?w=1200',
    suggestion: 'Fruit-forward and refreshing when you want something lighter.',
  },

  // Noodles
  {
    id: 'noodles-main-1',
    cuisine: 'noodles',
    category: 'main',
    type: 'Main Dish',
    name: 'Soy Sauce Noodles',
    price: 13,
    distanceMinutes: 5,
    imageUrl: 'https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=1200',
    suggestion: 'Quick, warm, and easy for a weekday lunch.',
  },
  {
    id: 'noodles-main-2',
    cuisine: 'noodles',
    category: 'main',
    type: 'Main Dish',
    name: 'Spicy Beef Ramen',
    price: 18,
    distanceMinutes: 15,
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1200',
    suggestion: 'A more filling noodle choice with stronger flavor.',
  },
];

const CUISINE_LABELS = {
  salad: 'Salad',
  burger: 'Burger',
  sandwich: 'Sandwich',
  pizza: 'Pizza',
  sushi: 'Sushi',
  pasta: 'Pasta',
  dessert: 'Dessert',
  drinks: 'Drinks',
  noodles: 'Noodles',
};

const buildOffers = ({ budget, cuisine, distance }) => {
  const numericBudget = Number(budget);
  const numericDistance = Number(distance);

  const filteredByCuisine = FOOD_ITEMS.filter(
    (item) =>
      item.cuisine === cuisine &&
      item.price <= numericBudget &&
      item.distanceMinutes <= numericDistance
  );

  if (filteredByCuisine.length > 0) {
    return filteredByCuisine
      .sort((a, b) => {
        if (a.category !== b.category) {
          return a.category === 'main' ? -1 : 1;
        }
        if (a.distanceMinutes !== b.distanceMinutes) {
          return a.distanceMinutes - b.distanceMinutes;
        }
        return a.price - b.price;
      })
      .map((item) => ({
        ...item,
        distance: `${item.distanceMinutes} min walk`,
      }));
  }

  return FOOD_ITEMS.filter(
    (item) =>
      item.price <= numericBudget &&
      item.distanceMinutes <= numericDistance
  )
    .sort((a, b) => {
      if (a.distanceMinutes !== b.distanceMinutes) {
        return a.distanceMinutes - b.distanceMinutes;
      }
      return a.price - b.price;
    })
    .slice(0, 4)
    .map((item) => ({
      ...item,
      distance: `${item.distanceMinutes} min walk`,
    }));
};

export default function Homepage() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialContext = location.state || {};
  const [budget, setBudget] = useState(initialContext.budget || 15);
  const [cuisine, setCuisine] = useState(initialContext.cuisine || 'salad');
  const [distance, setDistance] = useState(initialContext.distance || '10');

  const currentOffers = useMemo(
    () => buildOffers({ budget, cuisine, distance }),
    [budget, cuisine, distance]
  );

  const cuisineLabel = CUISINE_LABELS[cuisine] || cuisine;
  const searchContext = { budget, cuisine, distance };

  return (
    <div className="fixed inset-0 flex flex-col md:flex-row w-full overflow-hidden bg-[#fdf5e6]">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src="/menu-bg.png"
          className="absolute inset-0 w-full h-full object-cover opacity-90"
          alt="bg"
        />
      </div>

      <Navbar />

      <main className="flex-1 flex flex-col relative h-full min-w-0 min-h-0 overflow-hidden z-10">
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 md:p-12 custom-scrollbar z-10">
          <div className="max-w-4xl mx-auto pb-4">
            <div className="mb-6 md:mb-10">
              <h2 className="text-xl md:text-2xl font-bold text-stone-800">
                Hi there! 👋
              </h2>
              <p className="text-sm md:text-base text-stone-500 font-medium mt-1">
                Let&apos;s find your perfect meal around UoA.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard', { state: searchContext })}
                  className="inline-flex items-center gap-2 rounded-2xl border border-orange-200 bg-white/75 px-4 py-2.5 text-sm font-black text-orange-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-orange-50 active:scale-95"
                >
                  <LayoutDashboard size={17} />
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/feedback')}
                  className="inline-flex items-center gap-2 rounded-2xl border border-lime-200 bg-white/75 px-4 py-2.5 text-sm font-black text-lime-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-lime-50 active:scale-95"
                >
                  <Lightbulb size={17} />
                  Feedback
                </button>
              </div>
            </div>

            <h1 className="text-3xl md:text-5xl font-serif text-stone-800 italic leading-tight mb-8 md:mb-12">
              "I have <span className="text-orange-600 font-bold">${budget}</span>
              <br className="hidden sm:block" />
              and want a <span className="text-orange-600 font-bold">{cuisineLabel}</span>."
            </h1>

            <div className="flex flex-col gap-6 md:gap-8 relative z-10">
              {currentOffers.length > 0 ? (
                currentOffers.map((offer) => (
                  <FoodCard
                    key={offer.id}
                    name={offer.name}
                    distance={offer.distance}
                    price={offer.price}
                    suggestion={offer.suggestion}
                    image={offer.imageUrl}
                    mealType={offer.type}
                  />
                ))
              ) : (
                <div className="text-orange-700 font-bold p-8 md:p-10 bg-orange-50/90 border border-orange-200 rounded-2xl md:rounded-3xl shadow-sm text-center backdrop-blur-sm transition-all">
                  <span className="text-2xl md:text-3xl block mb-2 md:mb-3">🥺</span>
                  Budget might be too low. Try increasing it!
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 w-full p-4 pb-8 md:p-8 bg-white/85 backdrop-blur-2xl border-t border-orange-100/80 shadow-[0_-20px_50px_rgba(249,115,22,0.1)] z-50">
          <Search
            budget={budget}
            setBudget={setBudget}
            cuisine={cuisine}
            setCuisine={setCuisine}
            distance={distance}
            setDistance={setDistance}
          />
        </div>
      </main>
    </div>
  );
}
