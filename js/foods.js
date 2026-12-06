// Food knowledge base.
//
// Two layers:
//   CATEGORIES – broad groups with sensible defaults (also the fallback when we
//                don't recognise a specific food).
//   FOODS      – specific foods that override their category's defaults,
//                e.g. "Sriracha mayo": sealed in the pantry for months, but
//                once opened it lives in the fridge for about a month.
//
// Profile fields (all in days unless noted):
//   defaultDays – estimated life from purchase when no date is printed
//   lead        – how many days before the date to start nudging
//   primary     – 'cook' (raw ingredients) or 'use'
//   cookedDays  – fridge life once cooked (0 = not something you cook)
//   openedDays  – life once opened / cut (0 = opening doesn't matter)
//   openVerb    – 'open' or 'cut' (what "opening" means for this food)
//   freezerDays – how long it keeps its quality frozen (0 = don't freeze)
//   thawDays    – fridge life after thawing (0 = use straight from frozen)
//   where       – where it's normally kept: 'fridge' | 'pantry' | 'freezer'
//   after       – where it goes once opened (e.g. ketchup: pantry → fridge)
//
// Figures are deliberately on the cautious side and follow common
// food-safety/storage guidance (e.g. USDA FoodKeeper): cooked meat 3–4 days,
// opened deli meat 3–5 days, opened canned food 3–4 days, and so on.

const C = (id, label, emoji, o) => ({
  id, label, emoji,
  lead: 2, primary: 'use', cookedDays: 0, openedDays: 0, openVerb: 'open', freezerDays: 90, thawDays: 2,
  defaultDays: 7, where: 'fridge', after: null, keywords: [],
  ...o,
});

export const CATEGORIES = [
  C('poultry', 'Raw poultry', '🍗', {
    lead: 2, primary: 'cook', cookedDays: 4, freezerDays: 270, thawDays: 2, defaultDays: 2,
    keywords: ['chicken', 'turkey', 'duck', 'poultry', 'wing', 'drumstick', 'thigh', 'goose', 'quail'],
  }),
  C('ground', 'Ground meat', '🍔', {
    lead: 1, primary: 'cook', cookedDays: 4, freezerDays: 120, thawDays: 1, defaultDays: 2,
    keywords: ['ground beef', 'ground pork', 'ground turkey', 'ground chicken', 'ground lamb', 'ground meat',
      'mince', 'minced meat', 'burger', 'patty', 'patties', 'meatball'],
  }),
  C('meat', 'Raw meat', '🥩', {
    lead: 2, primary: 'cook', cookedDays: 4, freezerDays: 180, thawDays: 3, defaultDays: 4,
    keywords: ['beef', 'steak', 'pork', 'lamb', 'veal', 'roast', 'chop', 'rib', 'brisket', 'tenderloin',
      'venison', 'sirloin', 'ribeye', 'loin', 'goat', 'bison', 'meat'],
  }),
  C('sausage', 'Sausage & bacon', '🌭', {
    lead: 2, primary: 'cook', cookedDays: 4, freezerDays: 60, thawDays: 2, defaultDays: 2, openedDays: 7,
    keywords: ['sausage', 'bacon', 'bratwurst', 'brat', 'kielbasa', 'chorizo'],
  }),
  C('seafood', 'Fish & seafood', '🐟', {
    lead: 1, primary: 'cook', cookedDays: 3, freezerDays: 90, thawDays: 1, defaultDays: 1,
    keywords: ['fish', 'seafood', 'fillet', 'shellfish'],
  }),
  C('deli', 'Deli & cured meat', '🥓', {
    lead: 2, primary: 'use', openedDays: 5, freezerDays: 60, thawDays: 3, defaultDays: 5,
    keywords: ['deli', 'cold cut', 'lunch meat', 'sliced meat', 'charcuterie'],
  }),
  C('eggs', 'Eggs', '🥚', {
    lead: 3, primary: 'use', cookedDays: 7, freezerDays: 0, thawDays: 0, defaultDays: 28,
    keywords: ['egg'],
  }),
  C('milk', 'Milk & cream', '🥛', {
    lead: 2, primary: 'use', openedDays: 7, freezerDays: 90, thawDays: 3, defaultDays: 7,
    keywords: ['milk', 'cream', 'dairy'],
  }),
  C('yogurt', 'Yogurt & dips', '🥣', {
    lead: 2, primary: 'use', openedDays: 7, freezerDays: 0, thawDays: 0, defaultDays: 14,
    keywords: ['yogurt', 'yoghurt', 'dip', 'spread'],
  }),
  C('cheese', 'Cheese & butter', '🧀', {
    lead: 3, primary: 'use', openedDays: 21, freezerDays: 120, thawDays: 7, defaultDays: 30,
    keywords: ['cheese', 'butter'],
  }),
  C('greens', 'Greens & herbs', '🥬', {
    lead: 1, primary: 'use', cookedDays: 3, freezerDays: 0, thawDays: 0, defaultDays: 5,
    keywords: ['greens', 'herb', 'salad', 'lettuce', 'leaves'],
  }),
  C('veg', 'Vegetables', '🥦', {
    lead: 2, primary: 'cook', cookedDays: 4, freezerDays: 240, thawDays: 0, defaultDays: 7,
    keywords: ['vegetable', 'veggie', 'veg', 'produce'],
  }),
  C('fruit', 'Fruit', '🍓', {
    lead: 1, primary: 'use', freezerDays: 240, thawDays: 1, defaultDays: 5, openVerb: 'cut',
    keywords: ['fruit', 'berry', 'berries'],
  }),
  C('bread', 'Bread & bakery', '🍞', {
    lead: 1, primary: 'use', freezerDays: 90, thawDays: 3, defaultDays: 5, where: 'pantry',
    keywords: ['bread', 'loaf', 'bun', 'roll', 'bakery', 'pastry', 'pastries'],
  }),
  C('plant', 'Tofu & plant protein', '🫘', {
    lead: 2, primary: 'cook', cookedDays: 4, openedDays: 4, freezerDays: 150, thawDays: 3, defaultDays: 21,
    keywords: ['tofu', 'tempeh', 'seitan', 'plant based', 'plant-based', 'vegan'],
  }),
  C('pasta', 'Fresh pasta & dough', '🍝', {
    lead: 1, primary: 'cook', cookedDays: 4, openedDays: 3, freezerDays: 60, thawDays: 2, defaultDays: 14,
    keywords: ['fresh pasta', 'dough', 'wrappers'],
  }),
  C('prepared', 'Leftovers & prepared', '🍲', {
    lead: 1, primary: 'use', freezerDays: 90, thawDays: 3, defaultDays: 4,
    keywords: ['leftover', 'leftovers', 'takeout', 'take out', 'take-out', 'meal prep', 'homemade', 'cooked', 'meal'],
  }),
  C('sauce', 'Sauces & condiments', '🫙', {
    lead: 7, primary: 'use', openedDays: 60, freezerDays: 0, thawDays: 0, defaultDays: 365,
    where: 'pantry', after: 'fridge',
    keywords: ['sauce', 'condiment', 'dressing', 'marinade', 'paste', 'syrup'],
  }),
  C('canned', 'Canned & jarred', '🥫', {
    lead: 14, primary: 'use', openedDays: 4, freezerDays: 60, thawDays: 2, defaultDays: 730,
    where: 'pantry', after: 'fridge',
    keywords: ['canned', 'can of', 'tinned', 'jar of', 'jarred', 'carton'],
  }),
  C('dry', 'Pantry staples', '🌾', {
    lead: 14, primary: 'use', openedDays: 180, freezerDays: 0, thawDays: 0, defaultDays: 365, where: 'pantry',
    keywords: ['dried', 'dry', 'snack'],
  }),
  C('drinks', 'Drinks', '🧃', {
    lead: 2, primary: 'use', openedDays: 7, freezerDays: 0, thawDays: 0, defaultDays: 14,
    keywords: ['juice', 'drink', 'beverage'],
  }),
  C('frozen', 'Frozen foods', '🧊', {
    lead: 14, primary: 'use', openedDays: 90, freezerDays: 240, thawDays: 0, defaultDays: 240, where: 'freezer',
    keywords: ['frozen'],
  }),
  C('other', 'Other', '🛒', {
    lead: 2, primary: 'use', cookedDays: 4, freezerDays: 90, thawDays: 2, defaultDays: 7,
  }),
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

// Compact food table: F(category, 'Display name|other keyword|…', overrides).
// The display name is always a keyword too. Short override keys:
//   d=defaultDays o=openedDays c=cookedDays z=freezerDays t=thawDays l=lead
//   p=primary w=where a=after v=openVerb e=emoji
const KEYMAP = { d: 'defaultDays', o: 'openedDays', c: 'cookedDays', z: 'freezerDays', t: 'thawDays', l: 'lead',
  p: 'primary', w: 'where', a: 'after', v: 'openVerb', e: 'emoji' };
const FOOD_LIST = [];
const F = (cat, names, o = {}) => {
  const [name, ...rest] = names.split('|');
  const overrides = Object.fromEntries(Object.entries(o).map(([k, v]) => [KEYMAP[k] || k, v]));
  FOOD_LIST.push({
    id: name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    name, cat, keywords: [name.toLowerCase(), ...rest], overrides,
  });
};
const cut = { v: 'cut' };

// ---- Poultry
F('poultry', 'Chicken breasts|chicken breast|boneless chicken');
F('poultry', 'Chicken thighs|chicken thigh');
F('poultry', 'Chicken wings|wings|wingettes');
F('poultry', 'Chicken drumsticks|drumsticks|chicken legs');
F('poultry', 'Chicken tenders|chicken strips|tenderloins|chicken tenderloins');
F('poultry', 'Whole chicken|roaster|roasting chicken', { z: 365 });
F('poultry', 'Whole turkey|turkey', { z: 365, t: 3 });
F('poultry', 'Turkey breast|turkey cutlets', { z: 270 });
F('poultry', 'Duck breast|duck|duck legs', { z: 180 });
F('poultry', 'Cornish hen|cornish game hen', { z: 365 });
F('poultry', 'Marinated chicken|chicken kebabs|chicken skewers', { d: 2, z: 180 });
F('poultry', 'Chicken livers|chicken liver|giblets', { d: 1, l: 1, z: 90 });

// ---- Ground meat
F('ground', 'Ground beef|hamburger meat|minced beef|beef mince');
F('ground', 'Ground pork|pork mince');
F('ground', 'Ground turkey|turkey mince');
F('ground', 'Ground chicken|chicken mince');
F('ground', 'Ground lamb|lamb mince');
F('ground', 'Burger patties|hamburger patties|burgers|beef patties');
F('ground', 'Raw meatballs|meatballs');

// ---- Meat
F('meat', 'Steak|steaks|ribeye|sirloin|striploin|t-bone|flank steak|skirt steak|flat iron', { z: 270 });
F('meat', 'Beef roast|roast beef joint|chuck roast|prime rib|pot roast', { z: 270 });
F('meat', 'Stewing beef|stew meat|beef cubes', { z: 180 });
F('meat', 'Pork chops|pork chop', { z: 180 });
F('meat', 'Pork tenderloin|pork loin|pork roast|pork shoulder|pork butt', { z: 180 });
F('meat', 'Pork belly', { z: 180 });
F('meat', 'Ribs|spare ribs|baby back ribs|short ribs|back ribs', { z: 180 });
F('meat', 'Lamb chops|lamb leg|leg of lamb|lamb shoulder|rack of lamb|lamb shank', { z: 270 });
F('meat', 'Veal|veal cutlets', { z: 180 });
F('meat', 'Brisket', { z: 270 });
F('meat', 'Liver|beef liver|kidney|heart|tongue|offal|organ meat', { d: 1, l: 1, z: 120, t: 1 });
F('meat', 'Marinated meat|kebabs|souvlaki|bulgogi', { d: 2, z: 120 });
F('meat', 'Fresh ham|uncured ham roast', { d: 4, z: 180 });

// ---- Sausage & bacon
F('sausage', 'Fresh sausages|sausages|sausage|italian sausage|breakfast sausage|bratwurst|brats|sausage links|chipolatas|merguez',
  { d: 2, o: 2, z: 60 });
F('sausage', 'Bacon|streaky bacon|back bacon|turkey bacon|peameal bacon', { d: 14, o: 7, z: 30 });
F('sausage', 'Hot dogs|hot dog|wieners|frankfurters|franks', { d: 14, o: 7, c: 7, z: 60 });
F('sausage', 'Smoked sausage|kielbasa|andouille|precooked sausage|cooked sausage', { d: 21, o: 7, c: 7, z: 60 });
F('sausage', 'Pancetta|guanciale|lardons', { d: 21, o: 7, z: 60 });
F('sausage', 'Chorizo', { d: 14, o: 7, z: 60 });

// ---- Fish & seafood
F('seafood', 'Salmon|salmon fillet|salmon fillets|salmon steaks', { z: 90 });
F('seafood', 'White fish|cod|haddock|pollock|tilapia|halibut|sole|hake|basa|catfish|snapper|sea bass|bass|perch|walleye|flounder|mahi mahi|mahi', { z: 180 });
F('seafood', 'Trout|arctic char|mackerel|sardines fresh|fresh sardines', { z: 90 });
F('seafood', 'Tuna steak|tuna steaks|swordfish|ahi', { z: 90 });
F('seafood', 'Shrimp|prawns|prawn|raw shrimp', { d: 2, z: 180 });
F('seafood', 'Scallops', { z: 90 });
F('seafood', 'Mussels|clams|oysters|cockles', { d: 1, l: 1, z: 0 });
F('seafood', 'Crab|crab legs|lobster|lobster tails|crawfish', { d: 2, z: 180 });
F('seafood', 'Squid|calamari|octopus', { d: 2, z: 180 });
F('seafood', 'Fish cakes|fish sticks|fish fingers|breaded fish', { d: 3, z: 180 });
F('seafood', 'Sushi grade fish|sashimi|poke', { d: 1, l: 0, z: 0, p: 'use' });
F('seafood', 'Cooked shrimp|shrimp ring|cocktail shrimp|precooked shrimp', { d: 3, c: 0, p: 'use', z: 90 });

// ---- Deli & cured
F('deli', 'Deli ham|ham|sliced ham|black forest ham|honey ham', { d: 14, o: 5 });
F('deli', 'Sliced turkey|turkey slices|deli turkey|turkey breast slices|smoked turkey', { d: 14, o: 5 });
F('deli', 'Sliced chicken|chicken slices|deli chicken', { d: 14, o: 5 });
F('deli', 'Roast beef slices|sliced roast beef|deli roast beef|pastrami|corned beef|montreal smoked meat', { d: 14, o: 5 });
F('deli', 'Bologna|baloney|mortadella|luncheon meat', { d: 14, o: 7 });
F('deli', 'Salami|hard salami|genoa salami|soppressata|summer sausage', { d: 42, o: 21 });
F('deli', 'Pepperoni|pepperoni sticks', { d: 42, o: 21 });
F('deli', 'Prosciutto|serrano ham|jamon|speck|coppa|capicola|bresaola', { d: 30, o: 5 });
F('deli', 'Smoked salmon|lox|gravlax', { d: 14, o: 3, z: 60, e: '🐟' });
F('deli', 'Whole ham|spiral ham|cooked ham|ham steak', { d: 14, o: 5, z: 60 });
F('deli', 'Rotisserie chicken|roast chicken|bbq chicken', { d: 4, o: 0, z: 120, e: '🍗' });
F('deli', 'Pâté|pate|liver pâté|rillettes', { d: 14, o: 3, z: 30 });

// ---- Eggs
F('eggs', 'Eggs|egg|dozen eggs|free range eggs');
F('eggs', 'Liquid egg whites|egg whites|egg substitute|liquid eggs', { d: 10, o: 3, c: 3, z: 365, t: 3 });
F('eggs', 'Hard-boiled eggs|hard boiled eggs|boiled eggs|devilled eggs|deviled eggs', { d: 7, c: 0, z: 0 });

// ---- Milk & cream
F('milk', 'Milk|whole milk|2% milk|1% milk|skim milk|homo milk|lactose free milk|chocolate milk', { d: 10, o: 7 });
F('milk', 'Heavy cream|whipping cream|double cream|single cream|cooking cream|cream', { d: 21, o: 7 });
F('milk', 'Half and half|half & half|table cream|light cream', { d: 21, o: 7 });
F('milk', 'Buttermilk', { d: 14, o: 14 });
F('milk', 'Coffee creamer|creamer|coffee cream|flavoured creamer|flavored creamer', { d: 30, o: 14, z: 0 });
F('milk', 'Oat milk|almond milk|soy milk|cashew milk|coconut beverage|rice milk|plant milk|non-dairy milk',
  { d: 30, o: 7, z: 0 });
F('milk', 'Shelf-stable milk|uht milk|boxed milk|long life milk', { d: 180, o: 7, w: 'pantry', a: 'fridge' });
F('milk', 'Kefir', { d: 14, o: 7, z: 0 });
F('milk', 'Eggnog', { d: 10, o: 5, z: 180 });
F('milk', 'Whipped cream|whipped topping|cool whip|aerosol cream|reddi wip', { d: 21, o: 14, z: 0 });
F('milk', 'Crème fraîche|creme fraiche|clotted cream', { d: 21, o: 7, z: 0 });

// ---- Yogurt & dips
F('yogurt', 'Yogurt|yoghurt|plain yogurt|vanilla yogurt|yogurt tub|drinkable yogurt', { d: 21, o: 7, z: 60, t: 1 });
F('yogurt', 'Greek yogurt|skyr|icelandic yogurt', { d: 21, o: 7, z: 60, t: 1 });
F('yogurt', 'Yogurt cups|yogurt tubes|yogurt pots', { d: 21, o: 0 });
F('yogurt', 'Sour cream', { d: 21, o: 14 });
F('yogurt', 'Cottage cheese', { d: 14, o: 7 });
F('yogurt', 'Cream cheese|philadelphia|whipped cream cheese|neufchatel', { d: 30, o: 10, z: 60, t: 1 });
F('yogurt', 'Hummus|houmous', { d: 21, o: 7, z: 120, t: 2 });
F('yogurt', 'Tzatziki|raita', { d: 14, o: 5 });
F('yogurt', 'Guacamole|guac', { d: 7, o: 2, z: 90, t: 1 });
F('yogurt', 'Fresh salsa|pico de gallo', { d: 7, o: 5 });
F('yogurt', 'Spinach dip|french onion dip|ranch dip|veggie dip|layer dip|queso dip|queso', { d: 14, o: 7 });
F('yogurt', 'Baba ganoush|baba ghanoush|muhammara|tapenade', { d: 14, o: 7 });
F('yogurt', 'Pudding|pudding cups|custard|rice pudding', { d: 14, o: 3 });

// ---- Cheese & butter
F('cheese', 'Cheddar|cheddar cheese|aged cheddar|monterey jack|colby|marble cheese|havarti|gouda|edam|swiss|emmental|jarlsberg|gruyère|gruyere|provolone|manchego|muenster|fontina|block cheese',
  { d: 90, o: 28, z: 180 });
F('cheese', 'Parmesan|parmigiano|parmigiano reggiano|grana padano|pecorino|romano|asiago|aged gouda',
  { d: 180, o: 42, z: 180 });
F('cheese', 'Grated parmesan|shaker parmesan|grated cheese', { d: 180, o: 60, w: 'fridge' });
F('cheese', 'Shredded cheese|grated mozzarella|shredded mozzarella|pizza mozzarella|mexican blend|shredded cheddar|cheese blend',
  { d: 60, o: 7, z: 120 });
F('cheese', 'Mozzarella|low moisture mozzarella|string cheese|cheese strings', { d: 30, o: 21, z: 120 });
F('cheese', 'Fresh mozzarella|bocconcini|mozzarella ball|buffalo mozzarella|fior di latte', { d: 14, o: 3, z: 0 });
F('cheese', 'Burrata|stracciatella', { d: 7, o: 1, l: 1, z: 0 });
F('cheese', 'Brie|camembert|soft cheese|triple cream', { d: 30, o: 7, z: 0 });
F('cheese', 'Feta|feta cheese', { d: 60, o: 7, z: 90 });
F('cheese', 'Goat cheese|chèvre|chevre', { d: 30, o: 7, z: 90 });
F('cheese', 'Blue cheese|gorgonzola|stilton|roquefort|danish blue', { d: 45, o: 21, z: 90 });
F('cheese', 'Ricotta', { d: 14, o: 5, z: 60 });
F('cheese', 'Mascarpone', { d: 21, o: 5, z: 0 });
F('cheese', 'Halloumi|grilling cheese|queso fresco|queso blanco|paneer', { d: 60, o: 7, c: 3, z: 120 });
F('cheese', 'Cheese slices|sliced cheese|processed cheese|american cheese|kraft singles|cheese singles', { d: 60, o: 14 });
F('cheese', 'Babybel|cheese portions|laughing cow|cheese wedges', { d: 60, o: 0 });
F('cheese', 'Butter|salted butter|unsalted butter|cultured butter', { d: 90, o: 30, z: 365, t: 30, e: '🧈' });
F('cheese', 'Margarine|vegan butter|plant butter|buttery spread', { d: 120, o: 60, e: '🧈' });
F('cheese', 'Ghee|clarified butter', { d: 270, o: 90, w: 'pantry', z: 0, e: '🧈' });

// ---- Greens & herbs
F('greens', 'Lettuce|head of lettuce|iceberg|romaine|romaine hearts|butter lettuce|green leaf lettuce|red leaf lettuce', { d: 7 });
F('greens', 'Salad mix|spring mix|mixed greens|bagged salad|baby greens|mesclun|power greens', { d: 5, o: 2 });
F('greens', 'Salad kit|caesar salad kit|chopped salad kit', { d: 5, o: 1, l: 1 });
F('greens', 'Spinach|baby spinach', { d: 5, o: 3, c: 3, z: 240 });
F('greens', 'Arugula|rocket|watercress', { d: 4, o: 2 });
F('greens', 'Kale|baby kale|collard greens|swiss chard|chard|mustard greens|beet greens', { d: 7, c: 3, z: 240 });
F('greens', 'Bok choy|baby bok choy|pak choi|napa cabbage|gai lan', { d: 5, c: 3, p: 'cook' });
F('greens', 'Cilantro|coriander|parsley|italian parsley', { d: 7 });
F('greens', 'Basil|thai basil', { d: 5, w: 'pantry' });
F('greens', 'Mint|dill|chives|tarragon|chervil', { d: 5 });
F('greens', 'Rosemary|thyme|sage|oregano|fresh herbs|herbs', { d: 10 });
F('greens', 'Bean sprouts|sprouts|alfalfa sprouts|microgreens|pea shoots', { d: 3, l: 1, c: 3 });
F('greens', 'Green onions|scallions|spring onions', { d: 7 });

// ---- Vegetables
F('veg', 'Broccoli|broccolini|broccoli florets', { d: 5 });
F('veg', 'Cauliflower|cauliflower florets', { d: 7 });
F('veg', 'Zucchini|courgette|summer squash|yellow squash', { d: 5 });
F('veg', 'Bell peppers|bell pepper|peppers|red pepper|green pepper|yellow pepper|orange pepper|sweet peppers|mini peppers',
  { d: 7, o: 4, p: 'use', v: 'cut' });
F('veg', 'Jalapeños|jalapeno|jalapeños|chilies|chili peppers|chiles|serrano|habanero|thai chilies', { d: 10, p: 'use' });
F('veg', 'Mushrooms|mushroom|cremini|button mushrooms|portobello|shiitake|oyster mushrooms|enoki', { d: 5, z: 0 });
F('veg', 'Asparagus', { d: 4 });
F('veg', 'Green beans|string beans|haricots verts|yellow beans|wax beans', { d: 5 });
F('veg', 'Snap peas|snow peas|sugar snap peas|edamame', { d: 5 });
F('veg', 'Fresh peas|peas in pod', { d: 3 });
F('veg', 'Carrots|carrot|baby carrots|rainbow carrots', { d: 21, p: 'use' });
F('veg', 'Celery|celery hearts', { d: 14, p: 'use' });
F('veg', 'Cabbage|red cabbage|green cabbage|savoy cabbage', { d: 30, o: 5, v: 'cut', p: 'use' });
F('veg', 'Coleslaw mix|shredded cabbage|broccoli slaw', { d: 7, o: 3, p: 'use' });
F('veg', 'Eggplant|aubergine', { d: 5 });
F('veg', 'Corn on the cob|corn|sweet corn', { d: 3 });
F('veg', 'Brussels sprouts', { d: 7 });
F('veg', 'Butternut squash|acorn squash|spaghetti squash|kabocha|delicata|winter squash|pumpkin',
  { d: 60, o: 4, v: 'cut', w: 'pantry', a: 'fridge' });
F('veg', 'Tomatoes|tomato|cherry tomatoes|grape tomatoes|roma tomatoes|heirloom tomatoes|tomatoes on the vine',
  { d: 5, o: 3, v: 'cut', p: 'use', w: 'pantry', a: 'fridge' });
F('veg', 'Cucumber|cucumbers|english cucumber|mini cucumbers|persian cucumbers', { d: 7, o: 3, v: 'cut', p: 'use', z: 0 });
F('veg', 'Leeks|leek', { d: 10 });
F('veg', 'Okra', { d: 3 });
F('veg', 'Fennel|fennel bulb', { d: 7, p: 'use' });
F('veg', 'Beets|beetroot', { d: 21 });
F('veg', 'Radishes|radish|daikon', { d: 14, p: 'use' });
F('veg', 'Turnips|parsnips|rutabaga|celeriac|root vegetables', { d: 21 });
F('veg', 'Potatoes|potato|russet potatoes|yukon gold|baby potatoes|red potatoes|fingerling potatoes',
  { d: 30, o: 1, v: 'cut', w: 'pantry', z: 0 });
F('veg', 'Sweet potatoes|sweet potato|yams', { d: 21, o: 1, v: 'cut', w: 'pantry', z: 0 });
F('veg', 'Onions|onion|yellow onion|red onion|white onion|sweet onion|shallots|shallot',
  { d: 30, o: 7, v: 'cut', p: 'use', w: 'pantry', a: 'fridge', z: 240 });
F('veg', 'Garlic|garlic bulb|head of garlic', { d: 90, o: 10, v: 'cut', p: 'use', w: 'pantry', z: 0 });
F('veg', 'Peeled garlic|garlic cloves|minced garlic jar', { d: 21, o: 14, p: 'use' });
F('veg', 'Ginger|ginger root|fresh ginger|galangal|turmeric root', { d: 21, p: 'use', z: 180 });
F('veg', 'Artichokes|artichoke', { d: 5 });
F('veg', 'Pre-cut vegetables|cut vegetables|veggie tray|vegetable tray|crudités|stir fry mix|stir-fry vegetables|zoodles|zucchini noodles|riced cauliflower|cauliflower rice',
  { d: 4, l: 1, p: 'use' });
F('veg', 'Lemongrass', { d: 14, p: 'use' });
F('veg', 'Tomatillos', { d: 14 });

// ---- Fruit
F('fruit', 'Strawberries|strawberry', { d: 4 });
F('fruit', 'Raspberries|blackberries|mulberries', { d: 3, l: 1 });
F('fruit', 'Blueberries', { d: 10 });
F('fruit', 'Grapes|red grapes|green grapes|seedless grapes', { d: 10 });
F('fruit', 'Cherries', { d: 7 });
F('fruit', 'Bananas|banana', { d: 5, w: 'pantry', z: 180, t: 0 });
F('fruit', 'Apples|apple|gala|honeycrisp|granny smith|fuji|mcintosh|pink lady', { d: 30, o: 1 });
F('fruit', 'Pears|pear|asian pear', { d: 7, o: 1 });
F('fruit', 'Oranges|orange|clementines|mandarins|tangerines|satsumas|cuties|grapefruit|blood oranges',
  { d: 21, o: 3, w: 'pantry' });
F('fruit', 'Lemons|lemon|limes|lime', { d: 21, o: 4 });
F('fruit', 'Avocados|avocado', { d: 4, o: 2, w: 'pantry', a: 'fridge', e: '🥑' });
F('fruit', 'Melon|cantaloupe|honeydew|watermelon|mini watermelon', { d: 10, o: 4, w: 'pantry', a: 'fridge', e: '🍉' });
F('fruit', 'Pineapple', { d: 3, o: 4, w: 'pantry', a: 'fridge', e: '🍍' });
F('fruit', 'Mango|mangoes', { d: 5, o: 3, w: 'pantry', a: 'fridge', e: '🥭' });
F('fruit', 'Papaya', { d: 4, o: 2, w: 'pantry', a: 'fridge' });
F('fruit', 'Peaches|peach|nectarines|nectarine|plums|plum|apricots|apricot', { d: 5, o: 1, w: 'pantry', a: 'fridge', e: '🍑' });
F('fruit', 'Kiwi|kiwis|kiwifruit', { d: 14, o: 1 });
F('fruit', 'Pomegranate', { d: 30, o: 5, z: 180 });
F('fruit', 'Pomegranate seeds|pomegranate arils', { d: 7, o: 4 });
F('fruit', 'Figs|fresh figs', { d: 3, l: 1 });
F('fruit', 'Cut fruit|fruit salad|fruit cup|fruit tray|melon chunks|pineapple chunks', { d: 4, l: 1 });
F('fruit', 'Rhubarb', { d: 7, c: 7, p: 'cook' });
F('fruit', 'Cranberries|fresh cranberries', { d: 30, c: 14, p: 'cook' });
F('fruit', 'Coconut|fresh coconut', { d: 30, o: 5, w: 'pantry', a: 'fridge' });
F('fruit', 'Dragon fruit|passion fruit|lychee|guava|persimmon|starfruit', { d: 5, o: 2 });

// ---- Bread & bakery
F('bread', 'Bread|sandwich bread|white bread|whole wheat bread|multigrain bread|sliced bread|rye bread', { d: 7, z: 90 });
F('bread', 'Sourdough|artisan bread|country loaf|ciabatta|focaccia', { d: 4 });
F('bread', 'Baguette|french bread|crusty bread', { d: 2, l: 1 });
F('bread', 'Bagels|bagel', { d: 5 });
F('bread', 'English muffins|crumpets', { d: 10 });
F('bread', 'Hamburger buns|hot dog buns|buns|dinner rolls|kaiser rolls|brioche buns|slider buns|rolls', { d: 7 });
F('bread', 'Tortillas|flour tortillas|corn tortillas|wraps', { d: 30, o: 7 });
F('bread', 'Pita|pita bread|naan|flatbread|lavash', { d: 7, o: 5 });
F('bread', 'Croissants|croissant|pain au chocolat|danish|danishes', { d: 2, l: 1, z: 60 });
F('bread', 'Muffins|muffin|scones|cinnamon rolls', { d: 3, z: 90 });
F('bread', 'Donuts|doughnuts', { d: 2, l: 1, z: 60 });
F('bread', 'Cake|birthday cake|layer cake|cheesecake|cream cake|tiramisu', { d: 4, w: 'fridge', z: 60, e: '🍰' });
F('bread', 'Pie|fruit pie|apple pie|pumpkin pie|cream pie|tart|tarts', { d: 3, w: 'fridge', z: 90, e: '🥧' });
F('bread', 'Cookies|bakery cookies|brownies', { d: 7, z: 90, e: '🍪' });
F('bread', 'Cream puffs|eclairs|éclairs|profiteroles|cannoli', { d: 2, l: 1, w: 'fridge', z: 0 });
F('bread', 'Pancakes|waffles|crepes', { d: 3, w: 'fridge', z: 60 });

// ---- Tofu & plant protein
F('plant', 'Tofu|firm tofu|extra firm tofu|silken tofu|medium tofu', { d: 30, o: 4, z: 150 });
F('plant', 'Tempeh', { d: 30, o: 7 });
F('plant', 'Seitan', { d: 21, o: 7 });
F('plant', 'Plant-based burgers|beyond burger|impossible burger|veggie burgers|veggie burger|plant based meat|impossible|beyond meat',
  { d: 10, o: 3, z: 180 });
F('plant', 'Plant-based sausages|veggie sausages|vegan sausages', { d: 14, o: 5, z: 180 });
F('plant', 'Plant-based deli slices|vegan deli', { d: 21, o: 5, c: 0, p: 'use' });

// ---- Fresh pasta & dough
F('pasta', 'Fresh pasta|fresh fettuccine|fresh linguine|fresh spaghetti|fresh noodles|udon|ramen noodles fresh|fresh ramen');
F('pasta', 'Ravioli|tortellini|agnolotti|filled pasta', { d: 21, o: 3 });
F('pasta', 'Gnocchi', { d: 90, o: 3, w: 'pantry', a: 'fridge' });
F('pasta', 'Pizza dough', { d: 7, o: 2 });
F('pasta', 'Cookie dough', { d: 21, o: 7, e: '🍪' });
F('pasta', 'Crescent rolls|biscuit dough|refrigerated dough|cinnamon roll dough|pillsbury', { d: 30, o: 1, l: 2 });
F('pasta', 'Puff pastry|pie crust|pie dough|phyllo|filo|shortcrust', { d: 14, o: 3, z: 270 });
F('pasta', 'Wonton wrappers|dumpling wrappers|spring roll wrappers|egg roll wrappers|gyoza wrappers', { d: 30, o: 7 });
F('pasta', 'Fresh dumplings|dumplings|potstickers|gyoza|perogies|pierogi|pierogies', { d: 5 });

// ---- Leftovers & prepared
F('prepared', 'Leftovers|leftover');
F('prepared', 'Cooked rice|rice leftovers|leftover rice|steamed rice', { d: 4, l: 1, z: 180 });
F('prepared', 'Cooked pasta|leftover pasta|pasta leftovers|mac and cheese|macaroni and cheese', { d: 4 });
F('prepared', 'Soup|stew|chili|chilli|curry|dal|dahl|broth soup|homemade soup', { d: 4, z: 120 });
F('prepared', 'Pizza|leftover pizza|pizza slices', { d: 4, z: 60, e: '🍕' });
F('prepared', 'Takeout|take out|takeaway|chinese food|thai food|indian food|delivery', { d: 3, z: 60 });
F('prepared', 'Sushi|sushi rolls|maki|sashimi platter', { d: 1, l: 0, z: 0, e: '🍣' });
F('prepared', 'Fried rice|stir-fry|stir fry|lo mein|noodles leftovers|pad thai', { d: 3 });
F('prepared', 'Casserole|lasagna|lasagne|shepherd\'s pie|pot pie|enchiladas|baked ziti|quiche', { d: 4, z: 90 });
F('prepared', 'Meal prep|meal prep containers|prepped meals', { d: 4, z: 90 });
F('prepared', 'Ready meal|frozen meal thawed|microwave meal|prepared meal|meal kit', { d: 3 });
F('prepared', 'Potato salad|pasta salad|macaroni salad|coleslaw|egg salad|tuna salad|chicken salad|quinoa salad',
  { d: 4, z: 0 });
F('prepared', 'Mashed potatoes|roast potatoes|cooked potatoes|cooked vegetables|roasted vegetables', { d: 4, z: 60 });
F('prepared', 'Cooked chicken|cooked meat|cooked beef|cooked pork|pulled pork|shredded chicken|cooked turkey|turkey leftovers',
  { d: 4, z: 120 });
F('prepared', 'Cooked fish|cooked salmon|leftover fish', { d: 3, z: 90 });
F('prepared', 'Gravy|homemade gravy', { d: 2, l: 1, z: 120 });
F('prepared', 'Homemade sauce|homemade pasta sauce|bolognese|meat sauce', { d: 4, z: 120 });
F('prepared', 'Cooked beans|cooked lentils|cooked chickpeas|cooked quinoa|cooked grains', { d: 4, z: 180 });
F('prepared', 'Baby food|homemade baby food|puree|purée', { d: 3, l: 1, z: 60 });
F('prepared', 'Smoothie|homemade smoothie|fresh juice|cold pressed juice', { d: 2, l: 1, z: 60 });
F('prepared', 'Spring rolls|egg rolls|samosas|empanadas', { d: 3, z: 90 });
F('prepared', 'Sandwich|sandwiches|wrap sandwich|sub', { d: 2, l: 1, z: 0, e: '🥪' });
F('prepared', 'Burrito|burritos|tacos|quesadilla', { d: 3, z: 60 });
F('prepared', 'Cooked eggs|scrambled eggs|frittata|omelette', { d: 3, z: 0 });

// ---- Sauces & condiments
F('sauce', 'Mayonnaise|mayo|real mayo|light mayo|vegan mayo', { d: 180, o: 60 });
F('sauce', 'Sriracha mayo|spicy mayo|chipotle mayo|garlic mayo|aioli|garlic aioli|kewpie|kewpie mayo|kewpie mayonnaise|flavored mayo|flavoured mayo|truffle mayo|wasabi mayo|burger sauce|special sauce|secret sauce',
  { d: 180, o: 30 });
F('sauce', 'Ketchup|tomato ketchup|catsup', { d: 365, o: 180 });
F('sauce', 'Mustard|dijon|dijon mustard|yellow mustard|grainy mustard|honey mustard', { d: 365, o: 365 });
F('sauce', 'Relish|sweet relish|hot dog relish', { d: 365, o: 270 });
F('sauce', 'Hot sauce|tabasco|franks red hot|frank\'s|cholula|sriracha|tapatio|chili sauce|sambal|sambal oelek',
  { d: 730, o: 180 });
F('sauce', 'Chili crisp|chili oil|chili crunch|lao gan ma', { d: 365, o: 180 });
F('sauce', 'Soy sauce|tamari|shoyu|liquid aminos|coconut aminos', { d: 730, o: 365, a: null });
F('sauce', 'Fish sauce', { d: 730, o: 365, a: null });
F('sauce', 'Oyster sauce|hoisin|hoisin sauce|black bean sauce|plum sauce|duck sauce', { d: 545, o: 180 });
F('sauce', 'Teriyaki sauce|teriyaki|stir fry sauce|sweet and sour sauce|sweet chili sauce|ponzu|katsu sauce', { d: 365, o: 30 });
F('sauce', 'Worcestershire|worcestershire sauce', { d: 730, o: 365, a: null });
F('sauce', 'BBQ sauce|barbecue sauce|bbq|steak sauce|hp sauce|a1', { d: 365, o: 120 });
F('sauce', 'Salad dressing|vinaigrette|italian dressing|balsamic dressing|greek dressing', { d: 365, o: 60 });
F('sauce', 'Ranch|ranch dressing|caesar dressing|blue cheese dressing|thousand island|creamy dressing|poppyseed dressing|green goddess',
  { d: 270, o: 30 });
F('sauce', 'Refrigerated dressing|fresh dressing|bolthouse', { d: 60, o: 14, w: 'fridge' });
F('sauce', 'Pesto|basil pesto|sun-dried tomato pesto', { d: 365, o: 7, z: 120, t: 2 });
F('sauce', 'Fresh pesto|refrigerated pesto', { d: 14, o: 5, w: 'fridge', z: 120, t: 2 });
F('sauce', 'Pasta sauce|marinara|tomato sauce|spaghetti sauce|arrabbiata|vodka sauce|pizza sauce|passata',
  { d: 365, o: 5, z: 120, t: 2, l: 2 });
F('sauce', 'Alfredo sauce|cheese sauce|carbonara sauce|white sauce', { d: 365, o: 4, l: 1 });
F('sauce', 'Fresh pasta sauce|refrigerated pasta sauce', { d: 14, o: 4, w: 'fridge', z: 90 });
F('sauce', 'Salsa|jarred salsa|salsa verde|chunky salsa', { d: 365, o: 14 });
F('sauce', 'Curry paste|red curry paste|green curry paste|tikka masala paste|harissa', { d: 365, o: 30, z: 90 });
F('sauce', 'Tomato paste|tube tomato paste', { d: 545, o: 7, z: 90, t: 2, l: 2 });
F('sauce', 'Gochujang|miso|miso paste|doenjang|doubanjiang', { d: 365, o: 365, w: 'fridge' });
F('sauce', 'Tahini', { d: 365, o: 120, a: null });
F('sauce', 'Peanut butter|natural peanut butter|almond butter|cashew butter|sunflower butter|sunbutter|nut butter',
  { d: 270, o: 90, a: null, e: '🥜' });
F('sauce', 'Nutella|chocolate spread|hazelnut spread|biscoff spread|cookie butter', { d: 365, o: 60, a: null });
F('sauce', 'Jam|jelly|preserves|marmalade|fruit spread|conserve', { d: 365, o: 180, e: '🍓' });
F('sauce', 'Maple syrup|real maple syrup', { d: 730, o: 365 });
F('sauce', 'Pancake syrup|table syrup|chocolate syrup|caramel sauce|caramel', { d: 365, o: 180 });
F('sauce', 'Honey', { d: 730, o: 730, a: null, e: '🍯' });
F('sauce', 'Tartar sauce|cocktail sauce|seafood sauce|horseradish|prepared horseradish|wasabi', { d: 365, o: 90 });
F('sauce', 'Gravy jar|jarred gravy|canned gravy', { d: 365, o: 3, l: 1 });
F('sauce', 'Mint sauce|cranberry sauce|apple sauce|applesauce', { d: 365, o: 10 });
F('sauce', 'Chutney|mango chutney|relish chutney', { d: 365, o: 60 });
F('sauce', 'Hollandaise|bearnaise|béarnaise', { d: 30, o: 3, l: 1, w: 'fridge' });
F('sauce', 'Olive oil|extra virgin olive oil|evoo', { d: 545, o: 120, a: null, l: 14 });
F('sauce', 'Vegetable oil|canola oil|sunflower oil|avocado oil|peanut oil|cooking oil|grapeseed oil', { d: 545, o: 180, a: null, l: 14 });
F('sauce', 'Sesame oil|toasted sesame oil|walnut oil|flaxseed oil|truffle oil', { d: 365, o: 120, l: 14 });
F('sauce', 'Coconut oil', { d: 730, o: 365, a: null });
F('sauce', 'Marinade|bottled marinade', { d: 365, o: 30 });
F('sauce', 'Simmer sauce|butter chicken sauce|korma sauce|enchilada sauce', { d: 365, o: 4, l: 1, z: 90 });

// ---- Canned & jarred
F('canned', 'Canned tomatoes|diced tomatoes|crushed tomatoes|whole tomatoes|san marzano|tomato puree|tomato purée', { o: 5, z: 60 });
F('canned', 'Canned beans|black beans|kidney beans|chickpeas|garbanzo beans|cannellini beans|pinto beans|baked beans|refried beans|lentils canned|navy beans|white beans',
  { o: 4, z: 180 });
F('canned', 'Canned tuna|tuna|tuna can|tinned tuna|canned salmon|canned chicken|canned crab|spam',
  { d: 1095, o: 3, l: 1, e: '🐟' });
F('canned', 'Canned sardines|sardines|anchovies|tinned fish|smoked oysters|kippers', { d: 1095, o: 3, l: 1, e: '🐟' });
F('canned', 'Anchovy paste|anchovies in oil jar', { d: 365, o: 60 });
F('canned', 'Canned soup|soup can|condensed soup|cream of mushroom|cream of chicken', { o: 4, z: 90 });
F('canned', 'Canned corn|canned peas|canned green beans|canned vegetables|canned carrots|canned mushrooms|water chestnuts|bamboo shoots|baby corn',
  { o: 4 });
F('canned', 'Coconut milk|coconut cream|canned coconut milk', { o: 4, z: 60 });
F('canned', 'Evaporated milk|condensed milk|sweetened condensed milk', { d: 365, o: 5, e: '🥛' });
F('canned', 'Canned fruit|fruit cocktail|canned peaches|mandarin oranges|canned pineapple|canned pears', { o: 7, e: '🍑' });
F('canned', 'Applesauce jar|apple sauce cups', { d: 365, o: 10 });
F('canned', 'Pickles|dill pickles|gherkins|bread and butter pickles|pickled onions|pickled vegetables|giardiniera|pickled jalapeños|banana peppers|pepperoncini',
  { d: 545, o: 90, e: '🥒' });
F('canned', 'Olives|kalamata olives|green olives|black olives|castelvetrano', { d: 545, o: 21, e: '🫒' });
F('canned', 'Capers', { d: 545, o: 180 });
F('canned', 'Sauerkraut|pasteurized sauerkraut', { d: 365, o: 30 });
F('canned', 'Kimchi|fresh sauerkraut|fermented vegetables', { d: 90, o: 90, w: 'fridge', a: null, l: 7 });
F('canned', 'Roasted red peppers|jarred peppers|artichoke hearts|marinated artichokes|sun-dried tomatoes|sundried tomatoes|antipasto',
  { d: 545, o: 14 });
F('canned', 'Broth|stock|chicken broth|beef broth|vegetable broth|chicken stock|beef stock|bone broth|vegetable stock',
  { d: 365, o: 4, z: 120, e: '🍲' });
F('canned', 'Bouillon paste|better than bouillon|stock concentrate', { d: 545, o: 365 });
F('canned', 'Canned pumpkin|pumpkin puree', { o: 5, z: 90 });
F('canned', 'Chipotles in adobo|chipotle peppers|green chiles canned|diced green chiles', { o: 14, z: 90 });
F('canned', 'Baby food jars|baby food pouch|baby puree jar', { d: 365, o: 2, l: 1 });
F('canned', 'Infant formula|baby formula|ready to feed formula', { d: 365, o: 2, l: 1, a: 'fridge' });
F('canned', 'Powdered formula|formula powder', { d: 365, o: 30, a: null, l: 7 });

// ---- Pantry staples
F('dry', 'Flour|all-purpose flour|all purpose flour|bread flour|cake flour|self-raising flour', { d: 365, o: 240 });
F('dry', 'Whole wheat flour|whole grain flour|rye flour|spelt flour|almond flour|coconut flour|nut flour',
  { d: 180, o: 90, a: 'fridge' });
F('dry', 'Brown rice|wild rice', { d: 365, o: 180 });
F('dry', 'Oats|rolled oats|oatmeal|steel cut oats|quick oats', { d: 365, o: 270 });
F('dry', 'Cereal|breakfast cereal|cornflakes|cheerios|bran flakes', { d: 270, o: 60 });
F('dry', 'Granola|muesli', { d: 180, o: 60 });
F('dry', 'Crackers|saltines|rice crackers|graham crackers|crispbread', { d: 180, o: 30 });
F('dry', 'Chips|potato chips|crisps|tortilla chips|corn chips|pita chips|veggie chips', { d: 90, o: 14 });
F('dry', 'Pretzels|popcorn|microwave popcorn|rice cakes', { d: 180, o: 30 });
F('dry', 'Nuts|almonds|walnuts|pecans|cashews|pistachios|peanuts|hazelnuts|macadamia|mixed nuts|pine nuts|brazil nuts|trail mix',
  { d: 180, o: 90, e: '🥜' });
F('dry', 'Seeds|chia seeds|flax seeds|flaxseed|hemp hearts|hemp seeds|sunflower seeds|pumpkin seeds|pepitas|sesame seeds',
  { d: 365, o: 120 });
F('dry', 'Dried fruit|raisins|dried cranberries|craisins|dates|prunes|dried apricots|dried mango|dried figs',
  { d: 365, o: 180 });
F('dry', 'Coffee beans|whole bean coffee|espresso beans', { d: 270, o: 30, e: '☕' });
F('dry', 'Ground coffee|coffee|instant coffee', { d: 270, o: 21, e: '☕' });
F('dry', 'Tea|loose leaf tea|tea bags|matcha', { d: 545, o: 180, e: '🍵' });
F('dry', 'Cocoa powder|cocoa|hot chocolate mix|hot cocoa', { d: 545, o: 365 });
F('dry', 'Chocolate|chocolate bar|chocolate chips|baking chocolate|dark chocolate|milk chocolate', { d: 365, o: 180, e: '🍫' });
F('dry', 'Baking powder|baking soda', { d: 545, o: 180 });
F('dry', 'Yeast|active dry yeast|instant yeast', { d: 365, o: 120, a: 'fridge' });
F('dry', 'Cornmeal|polenta|grits|semolina', { d: 365, o: 180 });
F('dry', 'Breadcrumbs|panko|croutons|stuffing mix', { d: 180, o: 90 });
F('dry', 'Wheat germ|bran|ground flax', { d: 180, o: 60, a: 'fridge' });
F('dry', 'Cookies packaged|biscuits|oreos|digestives|wafers', { d: 180, o: 30, e: '🍪' });
F('dry', 'Granola bars|protein bars|energy bars|cereal bars', { d: 180, o: 0 });
F('dry', 'Marshmallows', { d: 180, o: 30 });
F('dry', 'Protein powder|whey protein', { d: 365, o: 180 });
F('dry', 'Powdered milk|milk powder', { d: 365, o: 90 });
F('dry', 'Spices|ground spices|paprika|cumin|chili powder|cinnamon|curry powder', { d: 730, o: 365, l: 30 });
F('dry', 'Dried pasta|pasta|spaghetti|penne|macaroni|noodles|egg noodles|rice noodles|ramen|instant noodles',
  { d: 730, o: 365, e: '🍝' });
F('dry', 'Rice|white rice|basmati|jasmine rice|arborio', { d: 1095, o: 730, e: '🍚' });
F('dry', 'Quinoa|couscous|bulgur|farro|barley|millet', { d: 545, o: 270 });
F('dry', 'Dried beans|dried lentils|lentils|split peas|dried chickpeas', { d: 730, o: 365 });
F('dry', 'Sugar|brown sugar|icing sugar|powdered sugar', { d: 730, o: 730, l: 30 });
F('dry', 'Potato flakes|instant potatoes|boxed mac and cheese|kraft dinner|rice mix|pasta sides', { d: 365, o: 180 });
F('dry', 'Tortilla shells|taco shells|hard taco shells', { d: 180, o: 30 });
F('dry', 'Nori|seaweed|seaweed snacks', { d: 365, o: 30 });

// ---- Drinks
F('drinks', 'Orange juice|oj|fresh orange juice|refrigerated juice|apple juice|grapefruit juice|cranberry juice|grape juice|juice',
  { d: 14, o: 7, z: 240, t: 2 });
F('drinks', 'Shelf-stable juice|juice box|juice boxes|boxed juice|bottled juice', { d: 270, o: 7, w: 'pantry', a: 'fridge' });
F('drinks', 'Kombucha', { d: 60, o: 7 });
F('drinks', 'Cold brew|iced coffee|bottled coffee', { d: 14, o: 7 });
F('drinks', 'Iced tea|lemonade|fresh lemonade', { d: 14, o: 7 });
F('drinks', 'Coconut water', { d: 270, o: 2, l: 1, w: 'pantry', a: 'fridge' });
F('drinks', 'Red wine|wine|rosé|rose wine|white wine|open wine', { d: 730, o: 5, w: 'pantry', a: 'fridge', e: '🍷' });
F('drinks', 'Sparkling wine|prosecco|champagne|cava', { d: 730, o: 2, l: 1, w: 'pantry', a: 'fridge', e: '🍾' });
F('drinks', 'Cooking wine|sherry|port|vermouth|marsala', { d: 730, o: 60, w: 'pantry', a: 'fridge', e: '🍷' });
F('drinks', 'Beer|cider', { d: 180, o: 1, w: 'pantry', a: 'fridge', e: '🍺' });
F('drinks', 'Vegetable juice|tomato juice|v8|clamato', { d: 365, o: 7, w: 'pantry', a: 'fridge' });
F('drinks', 'Smoothie drinks|bottled smoothie|naked juice', { d: 21, o: 7 });
F('drinks', 'Sports drink|gatorade|soda|pop|sparkling water|tonic', { d: 270, o: 3, w: 'pantry', e: '🥤' });
F('drinks', 'Protein shake|meal replacement shake|ensure', { d: 270, o: 2, w: 'pantry', a: 'fridge' });

// ---- Frozen foods
F('frozen', 'Ice cream|gelato|sorbet|frozen yogurt|ice cream tub', { d: 120, o: 42, z: 120, e: '🍨' });
F('frozen', 'Ice cream bars|popsicles|ice pops|freezies', { d: 240, o: 0, e: '🍦' });
F('frozen', 'Frozen vegetables|frozen peas|frozen corn|frozen broccoli|frozen spinach|frozen mixed vegetables|frozen green beans|frozen edamame',
  { d: 240, o: 90, e: '🥦' });
F('frozen', 'Frozen fruit|frozen berries|frozen strawberries|frozen blueberries|frozen mango|frozen bananas', { d: 240, o: 90, e: '🍓' });
F('frozen', 'Frozen pizza', { d: 180, z: 180, o: 0, e: '🍕' });
F('frozen', 'Frozen fries|french fries|tater tots|hash browns|frozen potatoes|potato wedges', { d: 365, o: 90, e: '🍟' });
F('frozen', 'Chicken nuggets|nuggets|chicken fingers|popcorn chicken|frozen chicken strips|chicken burgers', { d: 180, o: 90, e: '🍗' });
F('frozen', 'Frozen meals|tv dinner|frozen dinners|frozen entree|frozen burritos', { d: 180, o: 0, e: '🍱' });
F('frozen', 'Frozen dumplings|frozen potstickers|frozen perogies|frozen gyoza|frozen spring rolls', { d: 180, o: 90, e: '🥟' });
F('frozen', 'Frozen shrimp|frozen fish|frozen salmon|frozen fillets', { d: 180, o: 90, c: 3, t: 1, p: 'cook', e: '🐟' });
F('frozen', 'Frozen chicken|frozen chicken breasts|frozen wings', { d: 270, o: 90, c: 4, t: 2, p: 'cook', e: '🍗' });
F('frozen', 'Frozen waffles|frozen pancakes|eggos', { d: 180, o: 60, e: '🧇' });
F('frozen', 'Frozen bread|frozen garlic bread|frozen rolls', { d: 90, o: 60, t: 3, e: '🍞' });
F('frozen', 'Frozen pie|frozen dessert|frozen cake', { d: 180, o: 0, t: 1 });
F('frozen', 'Ice|ice cubes|ice packs', { d: 3650, o: 0, l: 0 });

export const FOODS = FOOD_LIST;
export const FOOD_BY_ID = Object.fromEntries(FOOD_LIST.map((f) => [f.id, f]));

export function getCategory(id) {
  return CATEGORY_BY_ID[id] || CATEGORY_BY_ID.other;
}

/** Category defaults with a specific food's overrides layered on top. */
export function makeProfile(categoryId, foodId) {
  const cat = getCategory(categoryId);
  const food = foodId && FOOD_BY_ID[foodId];
  if (!food || food.cat !== cat.id) return { ...cat, category: cat, food: null, categoryId: cat.id, foodId: null };
  return { ...cat, ...food.overrides, category: cat, food, categoryId: cat.id, foodId: food.id, label: cat.label };
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Keywords match on word boundaries (with an optional plural), so "ham"
// doesn't match "graham crackers".
const word = (kw) => new RegExp(`(?:^|[^a-z0-9])(${escapeRe(fold(kw))}(?:e?s)?)(?=$|[^a-z0-9])`, 'g');
const MATCHERS = [
  ...FOOD_LIST.flatMap((food) => food.keywords.map((kw) => ({ food, kw, cat: getCategory(food.cat), len: kw.length, re: word(kw) }))),
  ...CATEGORIES.flatMap((cat) => cat.keywords.map((kw) => ({ food: null, kw, cat, len: kw.length, re: word(kw) }))),
];

const PREPARED = /(^|[^a-z])(cooked|leftovers?|homemade|meal ?prep)([^a-z]|$)/;
const FROZEN = /(^|[^a-z])frozen([^a-z]|$)/;

/**
 * Recognise a food from free text.
 *
 * In English the head noun usually comes last ("chicken soup" is soup,
 * "sriracha mayo" is mayo), so the match that ends latest wins; ties go to
 * the longer keyword, then to a specific food over a generic category.
 */
export function detectFood(name) {
  const text = fold(String(name || '').trim());
  if (!text) return makeProfile('other');
  let best = null;
  for (const m of MATCHERS) {
    m.re.lastIndex = 0;
    let hit;
    while ((hit = m.re.exec(text))) {
      const end = hit.index + hit[0].length;
      const better = !best || end > best.end
        || (end === best.end && (m.len > best.len || (m.len === best.len && m.food && !best.food)));
      if (better) best = { ...m, end };
      if (m.re.lastIndex === hit.index) m.re.lastIndex++;
    }
  }
  // "Cooked chicken", "leftover steak" etc. are leftovers whatever the meat.
  if (PREPARED.test(text) && (!best || (!['prepared', 'deli'].includes(best.cat.id) && !PREPARED.test(best.kw)))) {
    return makeProfile('prepared', best?.cat.id === 'seafood' ? 'cooked-fish' : 'leftovers');
  }
  const profile = best ? makeProfile(best.cat.id, best.food?.id) : makeProfile('other');
  if (FROZEN.test(text) && profile.where !== 'freezer') return { ...profile, where: 'freezer' };
  return profile;
}

/** Backwards-compatible: just the category. */
export function detectCategory(name) {
  return detectFood(name).category;
}

// Suggestions offered while typing: every food's display name.
export const SUGGESTIONS = FOOD_LIST.map((f) => f.name);
