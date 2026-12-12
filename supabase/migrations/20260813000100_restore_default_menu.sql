-- Restore the starter menu only when its rows are missing.
-- This does not delete or overwrite existing categories or products.

INSERT INTO public.settings (id, restaurant_name, address, maps_embed_url, maps_link)
VALUES (
  1,
  'New Mom''s Pizza',
  'Shanti Nagar Plant Road Vijay Nagar Ghaziabad, Near By Kamla Cinema Hall, Ghaziabad, NCR, Vijay Nagar, Region, Uttar Pradesh 201009',
  'https://www.google.com/maps?q=Shanti+Nagar+Plant+Road+Vijay+Nagar+Ghaziabad+Uttar+Pradesh+201009&output=embed',
  'https://www.google.com/maps/search/?api=1&query=Shanti+Nagar+Plant+Road+Vijay+Nagar+Ghaziabad+Uttar+Pradesh+201009'
)
ON CONFLICT (id) DO UPDATE SET
  restaurant_name = EXCLUDED.restaurant_name,
  address = EXCLUDED.address,
  maps_embed_url = EXCLUDED.maps_embed_url,
  maps_link = EXCLUDED.maps_link;

INSERT INTO public.categories (name, slug, description, sort_order) VALUES
  ('Pizzas', 'pizzas', 'Hand-tossed, stone-baked pizzas', 1),
  ('Burgers', 'burgers', 'Juicy burgers with fresh buns', 2),
  ('Fries', 'fries', 'Crispy golden fries', 3),
  ('Sandwiches', 'sandwiches', 'Grilled and loaded sandwiches', 4),
  ('Wraps', 'wraps', 'Rolled goodness on the go', 5),
  ('Pasta', 'pasta', 'Creamy and spicy pastas', 6),
  ('Beverages', 'beverages', 'Chilled drinks and shakes', 7),
  ('Desserts', 'desserts', 'Sweet endings', 8),
  ('Combos', 'combos', 'Value meals for everyone', 9)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  category_id, name, slug, description, price, is_veg, is_best_seller, is_popular, is_featured, sort_order
)
SELECT c.id, v.name, v.slug, v.description, v.price, v.is_veg, v.is_best_seller, v.is_popular, v.is_featured, v.sort_order
FROM (
  VALUES
    ('pizzas', 'Margherita Classic', 'margherita-classic', 'Mozzarella, mom''s tomato sauce and fresh basil', 199, true, true, true, true, 1),
    ('pizzas', 'Farmhouse Delight', 'farmhouse-delight', 'Onion, capsicum, tomato, mushroom and extra cheese', 299, true, true, true, true, 2),
    ('pizzas', 'Peppy Paneer', 'peppy-paneer', 'Spicy paneer, crunchy capsicum and red paprika', 329, true, true, false, true, 3),
    ('pizzas', 'Chicken Tikka Pizza', 'chicken-tikka-pizza', 'Tandoori chicken tikka, onion and mint mayo drizzle', 379, false, true, true, true, 4),
    ('pizzas', 'Double Cheese Margherita', 'double-cheese-margherita', 'Twice the mozzarella, twice the happiness', 249, true, false, true, false, 5),
    ('pizzas', 'Veggie Supreme', 'veggie-supreme', 'Loaded with 7 garden vegetables', 349, true, false, true, false, 6),
    ('pizzas', 'Pepperoni Feast', 'pepperoni-feast', 'Classic pepperoni over a cheesy base', 429, false, false, true, false, 7),
    ('burgers', 'Aloo Tikki Burger', 'aloo-tikki-burger', 'Crispy potato patty with tangy sauce', 99, true, true, true, false, 1),
    ('burgers', 'Paneer Makhani Burger', 'paneer-makhani-burger', 'Paneer patty in creamy makhani sauce', 149, true, false, true, false, 2),
    ('burgers', 'Crispy Chicken Burger', 'crispy-chicken-burger', 'Golden fried chicken fillet and lettuce', 179, false, true, true, false, 3),
    ('burgers', 'Double Patty Cheese Burger', 'double-patty-cheese-burger', 'Two patties, double cheese slice', 229, false, false, false, false, 4),
    ('fries', 'Classic Salted Fries', 'classic-salted-fries', 'Crispy fries with a pinch of salt', 89, true, true, false, false, 1),
    ('fries', 'Peri Peri Fries', 'peri-peri-fries', 'Fries tossed in fiery peri peri masala', 119, true, true, true, false, 2),
    ('fries', 'Cheesy Loaded Fries', 'cheesy-loaded-fries', 'Fries drowned in molten cheese sauce', 159, true, false, true, false, 3),
    ('sandwiches', 'Grilled Veg Sandwich', 'grilled-veg-sandwich', 'Garden veggies grilled with herb butter', 119, true, false, false, false, 1),
    ('sandwiches', 'Corn Cheese Sandwich', 'corn-cheese-sandwich', 'Sweet corn and cheese, grilled golden', 139, true, false, true, false, 2),
    ('sandwiches', 'Chicken Club Sandwich', 'chicken-club-sandwich', 'Triple decker with chicken and egg', 189, false, false, false, false, 3),
    ('wraps', 'Paneer Kathi Wrap', 'paneer-kathi-wrap', 'Masala paneer rolled in a soft paratha', 159, true, true, false, false, 1),
    ('wraps', 'Veg Schezwan Wrap', 'veg-schezwan-wrap', 'Crunchy veggies in schezwan sauce', 139, true, false, false, false, 2),
    ('wraps', 'Chicken Seekh Wrap', 'chicken-seekh-wrap', 'Juicy seekh kebab with onion and chutney', 189, false, false, true, false, 3),
    ('pasta', 'White Sauce Pasta', 'white-sauce-pasta', 'Creamy alfredo penne with herbs', 199, true, true, true, false, 1),
    ('pasta', 'Red Sauce Arrabbiata', 'red-sauce-arrabbiata', 'Spicy tomato pasta with chilli flakes', 189, true, false, false, false, 2),
    ('pasta', 'Chicken Alfredo Pasta', 'chicken-alfredo-pasta', 'Grilled chicken in rich white sauce', 259, false, false, true, false, 3),
    ('beverages', 'Masala Cola', 'masala-cola', 'Chilled cola with a desi masala twist', 59, true, false, false, false, 1),
    ('beverages', 'Cold Coffee', 'cold-coffee', 'Thick and frothy cold coffee', 129, true, true, false, false, 2),
    ('beverages', 'Chocolate Shake', 'chocolate-shake', 'Rich chocolate thick shake', 149, true, false, true, false, 3),
    ('beverages', 'Fresh Lime Soda', 'fresh-lime-soda', 'Sweet or salted, your choice', 69, true, false, false, false, 4),
    ('desserts', 'Choco Lava Cake', 'choco-lava-cake', 'Molten chocolate centre, served warm', 99, true, true, true, true, 1),
    ('desserts', 'Red Velvet Pastry', 'red-velvet-pastry', 'Classic red velvet with cream cheese', 129, true, false, false, false, 2),
    ('desserts', 'Brownie Sundae', 'brownie-sundae', 'Warm brownie with vanilla ice cream', 169, true, false, true, false, 3),
    ('combos', 'Solo Meal Combo', 'solo-meal-combo', 'Regular pizza + fries + cola', 299, true, true, true, true, 1),
    ('combos', 'Family Feast Combo', 'family-feast-combo', '2 large pizzas + garlic bread + 2 colas', 899, true, true, true, true, 2),
    ('combos', 'Burger Duo Combo', 'burger-duo-combo', '2 burgers + 2 fries + 2 drinks', 499, false, false, true, false, 3)
) AS v(category_slug, name, slug, description, price, is_veg, is_best_seller, is_popular, is_featured, sort_order)
JOIN public.categories c ON c.slug = v.category_slug
ON CONFLICT (slug) DO NOTHING;
