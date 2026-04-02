import { useState, useEffect } from 'react'; 
import Navbar from '../component/Navbar'; 
import Search from '../component/Search';
import FoodCard from '../component/FoodCard';

export default function Homepage() {
  const [budget, setBudget] = useState(15);
  const [cuisine, setCuisine] = useState('Salad'); 
  const [distance, setDistance] = useState('1');

  const [currentOffers, setCurrentOffers] = useState([]);
  const [selectedOfferId, setSelectedOfferId] = useState(null);

  useEffect(() => {
    const targetBudget = Number(budget);

    const mains = [
      { id: 'm1', type: "Main Dish", name: "Premium Wagyu Steak", price: 25, cuisineEmoji: "🥩", imageUrl: "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=800", suggestion: "Indulge in a premium choice, perfectly aged." },
      { id: 'm2', type: "Main Dish", name: "Sector's Finest Ramen", price: 15, cuisineEmoji: "🍜", imageUrl: "https://images.unsplash.com/photo-1591814468924-caf88d1232e1?w=800", suggestion: "Hearty and perfectly within the UoA Sector vibes." },
      { id: 'm3', type: "Main Dish", name: "Classic Cheeseburger", price: 10, cuisineEmoji: "🍔", imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800", suggestion: "A quick and delicious bite on a budget." }
    ];

    const drinks = [
      { id: 'd1', type: "Drinks", name: "Vintage Wine Glass", price: 10, cuisineEmoji: "🍷", imageUrl: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800", suggestion: "Elegant pairing for a nice meal." },
      { id: 'd2', type: "Drinks", name: "The Keg: Craft Lager", price: 5, cuisineEmoji: "🍺", imageUrl: "https://images.unsplash.com/photo-1608270586620-248524c67de9?w=800", suggestion: "Refreshing draft lager. Perfect companion." }
    ];

    const desserts = [
      { id: 'ds1', type: "Dessert", name: "Classic Tiramisu", price: 8, cuisineEmoji: "🍰", imageUrl: "https://images.unsplash.com/photo-1571115177098-24c42de1bd0f?w=800", suggestion: "A rich Italian finish to your meal." },
      { id: 'ds2', type: "Dessert", name: "Vanilla Ice Cream", price: 4, cuisineEmoji: "🍦", imageUrl: "https://images.unsplash.com/photo-1563805042-7684c8a9e9cb?w=800", suggestion: "Simple, cooling, and sweet." }
    ];

    let bestCombo = [];
    let minDiff = Infinity;

    const optionalDrinks = [...drinks, { price: 0, isNone: true }];
    const optionalDesserts = [...desserts, { price: 0, isNone: true }];

    mains.forEach(main => {
      optionalDrinks.forEach(drink => {
        optionalDesserts.forEach(dessert => {
          const total = main.price + drink.price + dessert.price;

          if (total <= targetBudget) {
            const diff = targetBudget - total;
            if (diff < minDiff) {
              minDiff = diff;

              const combo = [{ ...main, distance: "300m" }];
              if (!drink.isNone) combo.push({ ...drink, distance: "450m" });
              if (!dessert.isNone) combo.push({ ...dessert, distance: "200m" });

              bestCombo = combo;
            }
          }
        });
      });
    });

    if (bestCombo.length > 0) {
      setCurrentOffers(bestCombo);
      setSelectedOfferId(bestCombo[0].id);
    } else {
      const affordable = [...mains, ...drinks, ...desserts].filter(item => item.price <= targetBudget);
      setCurrentOffers(affordable.map((item, index) => ({ ...item, distance: "100m", id: `single-${index}` })));
      setSelectedOfferId(null);
    }
  }, [budget]);

  const permanentEmoji = currentOffers.length > 0 ? currentOffers[0].cuisineEmoji : "🍽️";

  return (
    <div className="relative flex h-screen w-full overflow-hidden">

      {/* ✅ 背景（已改成你的菜单图） */}
      {/* ✅ 新背景（完整显示 + 不裁剪 + 高级效果） */}
{/* ✅ 真正正确的菜单背景方案 */}
<div className="absolute inset-0 z-0">

  <img
    src="/menu-bg.png"
    className="absolute inset-0 w-full h-full object-cover"
  />

</div>

      <div className="relative z-10 flex h-full w-full">
        <Navbar />

        <main className="flex-1 flex flex-col h-full min-w-0">

          <div className="flex-1 overflow-y-auto p-12 relative custom-scrollbar z-10">

            {/* 大emoji背景 */}
            

            <div className="max-w-4xl mx-auto">

              <div className="mb-10">
                <h2 className="text-2xl font-bold text-stone-800">Hi there! 👋</h2>
                <p className="text-stone-500 font-medium mt-1">Let's find your perfect meal around UoA.</p>
              </div>

              <h1 className="text-5xl font-serif text-stone-800 italic leading-tight mb-12">
                "I have <span className="text-orange-600 font-bold">${budget}</span> <br /> 
                and want a <span className="text-orange-600 font-bold">{cuisine}</span>."
              </h1>

              <div className="flex flex-col gap-8 mb-32 relative z-10">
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
                      isSelected={offer.id === selectedOfferId}
                    />
                  ))
                ) : (
                  <div className="text-stone-500 font-bold p-10 bg-white/60 border border-stone-100 rounded-3xl shadow text-center backdrop-blur-sm">
                    Budget might be too low. Try increasing it!
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* 搜索栏 */}
          <div className="p-8 bg-white/70 backdrop-blur-xl border-t border-white/50 shadow-[0_-10px_40px_rgba(0,0,0,0.03)] z-20 relative">
            <Search 
              budget={budget} setBudget={setBudget}
              cuisine={cuisine} setCuisine={setCuisine}
              distance={distance} setDistance={setDistance}
            />
          </div>

        </main>
      </div>
    </div>
  );
}