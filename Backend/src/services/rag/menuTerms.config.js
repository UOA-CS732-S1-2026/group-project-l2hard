/**
 * File responsibility: Curated menu terms for Forkcast slot parsing.
 * Main responsibilities:
 * - Map common user wording and noisy menu names into stable food, drink, protein, cuisine, and modifier slots.
 * - Avoid relying only on raw category values when menu data has category noise.
 * - Keep queryParser.service.js focused on parsing flow rather than term storage.
 */

export const FOOD_BASE_TERMS = {
  rice: [
    'rice',
    'fried rice',
    'yang zhou fried rice',
    'bbq pork fried rice',
    'barbeque pork fried rice',
    'chicken fried rice',
    'vegan fried rice',
    'curry rice',
    'rice bowl',
    'bowl',
  ],
  noodles: [
    'noodle',
    'noodles',
    'noodle soup',
    'fried noodles',
    'stir fried noodles',
    'vermicelli',
    'ho fun',
    'biang biang',
    'laksa',
    'laska',
    'tom yum',
    'wonton noodle',
    'rice noodle',
  ],
  dumpling: ['dumpling', 'dumplings', 'wonton'],
  bento: ['bento', 'bento box'],
  sushi: ['sushi', 'maki', 'nigiri', 'sashimi'],
  burger: ['burger', 'hamburger', 'cheeseburger'],
  wrap: ['wrap', 'roll', 'burrito'],
  salad: ['salad', 'greens'],
  pasta: ['pasta', 'carbonara', 'bolognese', 'pesto', 'marinara', 'mac and cheese', 'mac & cheese'],
  bun: ['bun', 'buns', 'steamed bun', 'bao', 'baoger'],
  curry: ['curry'],
  soup: ['soup', 'miso soup'],
  breakfast: ['breakfast', 'eggs', 'omelette', 'benedict', 'toast'],
  dessert: ['dessert', 'cake', 'cookie', 'ice cream', 'pudding', 'waffle'],
  fries: ['fries', 'chips', 'french fries', 'hot chips'],
  snack: ['snack', 'small bite', 'light bite'],
};

export const PROTEIN_TERMS = {
  chicken: ['chicken', 'crispy chicken', 'popcorn chicken', 'grilled chicken', 'teriyaki chicken', 'thai chicken', 'wings', 'chicken chop'],
  beef: ['beef', 'angus beef', 'beef brisket', 'beef cubes', 'diced beef', 'thai beef'],
  pork: ['pork belly', 'bbq pork', 'barbeque pork', 'braised pork', 'chives pork', 'pork'],
  lamb: ['lamb', 'lamb ragu', 'ragú', 'ragu'],
  seafood: ['seafood', 'fish', 'fish ball', 'shrimp', 'prawn', 'prawns', 'squid', 'giant squid', 'salmon', 'smoked salmon', 'tuna'],
  tofu: ['tofu', 'organic tofu'],
  egg: ['egg', 'eggs', 'omelette', 'benedict', 'poached egg'],
  vegan: ['vegan', 'plant based', 'plant-based'],
};

export const DRINK_TERMS = {
  drink: ['drink', 'drinks', 'beverage', 'beverages'],
  tea: ['tea', 'green tea', 'black tea', 'earl grey', 'oolong', 'wintermelon tea', 'lemon tea', 'grapefruit tea', 'peach tea', 'lychee tea', 'mango tea'],
  bubble_tea: ['milk tea', 'pearl milk tea', 'bubble tea', 'boba', 'boba tea', 'brown milk tea', 'caramel milk tea', 'chocolate milk tea', 'honey milk tea', 'fresh milk tea'],
  coffee: ['coffee', 'frappuccino', 'mocha', 'caramel coffee', 'espresso', 'latte', 'flat white', 'americano', 'cappuccino'],
  smoothie: ['smoothie', 'ice smoothie', 'yogurt smoothie', 'mango smoothie', 'lychee smoothie', 'peach smoothie'],
  yogurt_drink: ['yogurt drink', 'yogurt'],
  juice: ['juice'],
  lassi: ['lassi', 'mango lassi'],
  soda: ['softdrink', 'softdrinks', 'soft drink', 'soft drinks', 'coke', 'cola', 'coca cola', 'coca-cola', 'sprite', 'soda'],
  lemonade: ['lemonade', 'lemon soda', 'lemon drink'],
};

export const CUISINE_TERMS = {
  chinese: ['chinese', 'shanghai', 'yang zhou', 'sichuan', 'biang biang', 'wonton'],
  taiwanese: ['taiwanese', 'taiwan style', 'popcorn chicken', 'baoger'],
  thai: ['thai', 'tom yum', 'satay'],
  vietnamese: ['vietnamese', 'viet'],
  japanese: ['japanese', 'teriyaki', 'miso', 'bento', 'matcha', 'sushi', 'sashimi', 'donburi'],
  korean: ['korean'],
  western: ['western', 'burger', 'pasta', 'frappuccino'],
  mexican: ['mexico', 'mexican', 'burrito'],
  italian: ['italian', 'pasta', 'carbonara', 'bolognese'],
  indian: ['indian', 'curry', 'lassi'],
};

export const MODIFIER_TERMS = {
  cheap: ['cheap', 'budget', 'affordable', 'low price', 'value'],
  filling: ['filling', 'full', 'big portion', 'large portion', 'hearty'],
  healthy: ['healthy', 'light', 'fresh', 'clean'],
  spicy: ['spicy', 'hot', 'chilli', 'chili', 'sichuan'],
  cold: ['cold', 'iced', 'refreshing'],
  warm: ['warm', 'hot meal', 'soup'],
  quick: ['quick', 'fast', 'grab and go', 'takeaway', 'take away'],
  snack: ['snack', 'small bite', 'light bite'],
};

export const LOW_VALUE_ITEM_TERMS = [
  'take away box',
  'takeaway box',
  'container',
  'extra cheese',
  'extra olives',
  'extra sauce',
  'sauce',
  'braised pork sauce',
  '1 scoop rice',
  'scoop rice',
  'plain rice',
  'steamed rice',
  '1 scoop pudding',
  'side salad',
  'add:',
  'add ',
];

export const LOW_VALUE_DRINK_TERMS = [
  'softdrinks',
  'soft drinks',
  'softdrink',
  'soy bean milk',
  'coca-cola',
  'coca cola',
];

export const SIDE_SNACK_TERMS = [
  'hot chips',
  'chips',
  'fries',
  'hash brown',
  'shrimp cracker',
  'cookie',
  'bun',
  'steamed bun',
  'nugget tub',
];

export const COMBO_TERMS = ['combo', 'combo meal', 'meal deal', 'set meal', 'with drink', 'food and drink'];
export const DRINK_COMBO_TERMS = ['drink', 'tea', 'coffee', 'milk tea', 'bubble tea', 'boba', 'smoothie', 'juice', 'softdrink', 'soft drink', 'soda', 'lemonade'];
