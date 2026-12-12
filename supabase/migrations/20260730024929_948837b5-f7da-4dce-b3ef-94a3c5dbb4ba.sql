-- ENUMS
CREATE TYPE public.app_role AS ENUM ('admin','customer');
CREATE TYPE public.order_status AS ENUM ('pending','accepted','preparing','ready','out_for_delivery','delivered','cancelled','rejected');
CREATE TYPE public.option_kind AS ENUM ('size','crust','addon','topping');

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- PROFILES
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  email text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile read" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "own profile write" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ROLES
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own roles read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (NEW.id,
          COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
          NEW.email,
          NEW.raw_user_meta_data->>'avatar_url')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- CATEGORIES
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  image_url text,
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories public read" ON public.categories FOR SELECT TO anon, authenticated USING (true);
CREATE TRIGGER categories_updated BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- PRODUCTS
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  image_url text,
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  is_veg boolean NOT NULL DEFAULT true,
  is_available boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  is_best_seller boolean NOT NULL DEFAULT false,
  is_popular boolean NOT NULL DEFAULT false,
  rating numeric(2,1) NOT NULL DEFAULT 4.5,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products public read" ON public.products FOR SELECT TO anon, authenticated USING (true);
CREATE TRIGGER products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- PRODUCT OPTIONS
CREATE TABLE public.product_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  category_slug text,
  kind public.option_kind NOT NULL,
  name text NOT NULL,
  extra_price numeric(10,2) NOT NULL DEFAULT 0,
  is_default boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_options TO anon, authenticated;
GRANT ALL ON public.product_options TO service_role;
ALTER TABLE public.product_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "options public read" ON public.product_options FOR SELECT TO anon, authenticated USING (true);

-- ADDRESSES
CREATE TABLE public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home',
  full_name text,
  phone text,
  address_line text NOT NULL,
  landmark text,
  city text,
  pincode text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses TO authenticated;
GRANT ALL ON public.addresses TO service_role;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own addresses" ON public.addresses FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ORDERS
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_email text,
  address_line text NOT NULL,
  landmark text,
  city text,
  pincode text,
  delivery_notes text,
  items_total numeric(10,2) NOT NULL DEFAULT 0,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  grand_total numeric(10,2) NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'cod',
  payment_status text NOT NULL DEFAULT 'pending',
  status public.order_status NOT NULL DEFAULT 'pending',
  estimated_minutes int NOT NULL DEFAULT 40,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own orders read" ON public.orders FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER orders_updated BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  image_url text,
  unit_price numeric(10,2) NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0),
  line_total numeric(10,2) NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  special_instructions text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own order items read" ON public.order_items FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.has_role(auth.uid(),'admin'))));

-- NOTIFICATIONS
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text,
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin notifications read" ON public.notifications FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin notifications update" ON public.notifications FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- SETTINGS
CREATE TABLE public.settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  restaurant_name text NOT NULL DEFAULT 'New Mom''s Pizza',
  tagline text,
  logo_url text,
  phone text,
  whatsapp text,
  email text,
  address text,
  opening_hours text,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  free_delivery_above numeric(10,2) NOT NULL DEFAULT 499,
  delivery_radius_km numeric(5,1) NOT NULL DEFAULT 7,
  min_order_amount numeric(10,2) NOT NULL DEFAULT 99,
  maps_embed_url text,
  maps_link text,
  instagram_url text,
  facebook_url text,
  twitter_url text,
  is_accepting_orders boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.settings TO anon, authenticated;
GRANT ALL ON public.settings TO service_role;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "settings public read" ON public.settings FOR SELECT TO anon, authenticated USING (true);
CREATE TRIGGER settings_updated BEFORE UPDATE ON public.settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- REVIEWS
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  is_approved boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT SELECT, INSERT ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviews public read" ON public.reviews FOR SELECT TO anon, authenticated USING (is_approved);
CREATE POLICY "reviews own insert" ON public.reviews FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- SEED
INSERT INTO public.settings (id, restaurant_name, tagline, phone, whatsapp, email, address, opening_hours, delivery_fee, maps_embed_url, maps_link, instagram_url, facebook_url)
VALUES (1, 'New Mom''s Pizza', 'Baked with love, just like mom made it', '+91 98765 43210', '+91 98765 43210', 'orders@newmomspizza.in',
'Shanti Nagar Plant Road Vijay Nagar Ghaziabad, Near By Kamla Cinema Hall, Ghaziabad, NCR, Vijay Nagar, Region, Uttar Pradesh 201009', 'Mon-Sun: 11:00 AM - 11:30 PM', 39,
'https://www.google.com/maps?q=Shanti+Nagar+Plant+Road+Vijay+Nagar+Ghaziabad+Uttar+Pradesh+201009&output=embed', 'https://www.google.com/maps/search/?api=1&query=Shanti+Nagar+Plant+Road+Vijay+Nagar+Ghaziabad+Uttar+Pradesh+201009',
'https://instagram.com', 'https://facebook.com');

INSERT INTO public.categories (name, slug, description, sort_order) VALUES
('Pizzas','pizzas','Hand-tossed, stone-baked pizzas',1),
('Burgers','burgers','Juicy burgers with fresh buns',2),
('Fries','fries','Crispy golden fries',3),
('Sandwiches','sandwiches','Grilled and loaded sandwiches',4),
('Wraps','wraps','Rolled goodness on the go',5),
('Pasta','pasta','Creamy and spicy pastas',6),
('Beverages','beverages','Chilled drinks and shakes',7),
('Desserts','desserts','Sweet endings',8),
('Combos','combos','Value meals for everyone',9);

INSERT INTO public.products (category_id, name, slug, description, price, is_veg, is_best_seller, is_popular, is_featured, sort_order)
SELECT c.id, v.name, v.slug, v.descr, v.price, v.veg, v.bs, v.pop, v.feat, v.so FROM (VALUES
('pizzas','Margherita Classic','margherita-classic','Mozzarella, mom''s tomato sauce and fresh basil',199,true,true,true,true,1),
('pizzas','Farmhouse Delight','farmhouse-delight','Onion, capsicum, tomato, mushroom and extra cheese',299,true,true,true,true,2),
('pizzas','Peppy Paneer','peppy-paneer','Spicy paneer, crunchy capsicum and red paprika',329,true,true,false,true,3),
('pizzas','Chicken Tikka Pizza','chicken-tikka-pizza','Tandoori chicken tikka, onion and mint mayo drizzle',379,false,true,true,true,4),
('pizzas','Double Cheese Margherita','double-cheese-margherita','Twice the mozzarella, twice the happiness',249,true,false,true,false,5),
('pizzas','Veggie Supreme','veggie-supreme','Loaded with 7 garden vegetables',349,true,false,true,false,6),
('pizzas','Pepperoni Feast','pepperoni-feast','Classic pepperoni over a cheesy base',429,false,false,true,false,7),
('burgers','Aloo Tikki Burger','aloo-tikki-burger','Crispy potato patty with tangy sauce',99,true,true,true,false,1),
('burgers','Paneer Makhani Burger','paneer-makhani-burger','Paneer patty in creamy makhani sauce',149,true,false,true,false,2),
('burgers','Crispy Chicken Burger','crispy-chicken-burger','Golden fried chicken fillet and lettuce',179,false,true,true,false,3),
('burgers','Double Patty Cheese Burger','double-patty-cheese-burger','Two patties, double cheese slice',229,false,false,false,false,4),
('fries','Classic Salted Fries','classic-salted-fries','Crispy fries with a pinch of salt',89,true,true,false,false,1),
('fries','Peri Peri Fries','peri-peri-fries','Fries tossed in fiery peri peri masala',119,true,true,true,false,2),
('fries','Cheesy Loaded Fries','cheesy-loaded-fries','Fries drowned in molten cheese sauce',159,true,false,true,false,3),
('sandwiches','Grilled Veg Sandwich','grilled-veg-sandwich','Garden veggies grilled with herb butter',119,true,false,false,false,1),
('sandwiches','Corn Cheese Sandwich','corn-cheese-sandwich','Sweet corn and cheese, grilled golden',139,true,false,true,false,2),
('sandwiches','Chicken Club Sandwich','chicken-club-sandwich','Triple decker with chicken and egg',189,false,false,false,false,3),
('wraps','Paneer Kathi Wrap','paneer-kathi-wrap','Masala paneer rolled in a soft paratha',159,true,true,false,false,1),
('wraps','Veg Schezwan Wrap','veg-schezwan-wrap','Crunchy veggies in schezwan sauce',139,true,false,false,false,2),
('wraps','Chicken Seekh Wrap','chicken-seekh-wrap','Juicy seekh kebab with onion and chutney',189,false,false,true,false,3),
('pasta','White Sauce Pasta','white-sauce-pasta','Creamy alfredo penne with herbs',199,true,true,true,false,1),
('pasta','Red Sauce Arrabbiata','red-sauce-arrabbiata','Spicy tomato pasta with chilli flakes',189,true,false,false,false,2),
('pasta','Chicken Alfredo Pasta','chicken-alfredo-pasta','Grilled chicken in rich white sauce',259,false,false,true,false,3),
('beverages','Masala Cola','masala-cola','Chilled cola with a desi masala twist',59,true,false,false,false,1),
('beverages','Cold Coffee','cold-coffee','Thick and frothy cold coffee',129,true,true,false,false,2),
('beverages','Chocolate Shake','chocolate-shake','Rich chocolate thick shake',149,true,false,true,false,3),
('beverages','Fresh Lime Soda','fresh-lime-soda','Sweet or salted, your choice',69,true,false,false,false,4),
('desserts','Choco Lava Cake','choco-lava-cake','Molten chocolate centre, served warm',99,true,true,true,true,1),
('desserts','Red Velvet Pastry','red-velvet-pastry','Classic red velvet with cream cheese',129,true,false,false,false,2),
('desserts','Brownie Sundae','brownie-sundae','Warm brownie with vanilla ice cream',169,true,false,true,false,3),
('combos','Solo Meal Combo','solo-meal-combo','Regular pizza + fries + cola',299,true,true,true,true,1),
('combos','Family Feast Combo','family-feast-combo','2 large pizzas + garlic bread + 2 colas',899,true,true,true,true,2),
('combos','Burger Duo Combo','burger-duo-combo','2 burgers + 2 fries + 2 drinks',499,false,false,true,false,3)
) AS v(cat,name,slug,descr,price,veg,bs,pop,feat,so)
JOIN public.categories c ON c.slug = v.cat;

INSERT INTO public.product_options (category_slug, kind, name, extra_price, is_default, sort_order) VALUES
('pizzas','size','Regular (7")',0,true,1),
('pizzas','size','Medium (10")',120,false,2),
('pizzas','size','Large (13")',260,false,3),
('pizzas','crust','Classic Hand Tossed',0,true,1),
('pizzas','crust','Cheese Burst',99,false,2),
('pizzas','crust','Thin Crust',0,false,3),
('pizzas','crust','Wheat Thin Crust',49,false,4),
('pizzas','addon','Extra Cheese',60,false,1),
('pizzas','addon','Extra Mozzarella Dip',35,false,2),
('pizzas','addon','Garlic Bread',99,false,3),
('pizzas','topping','Onion',25,false,1),
('pizzas','topping','Capsicum',25,false,2),
('pizzas','topping','Mushroom',45,false,3),
('pizzas','topping','Sweet Corn',30,false,4),
('pizzas','topping','Paneer',60,false,5),
('pizzas','topping','Jalapeno',40,false,6),
('pizzas','topping','Black Olives',40,false,7),
('pizzas','topping','Chicken Tikka',80,false,8),
('burgers','addon','Extra Cheese Slice',30,false,1),
('burgers','addon','Add Fries',60,false,2),
('burgers','addon','Add Cola',40,false,3),
('fries','addon','Cheese Dip',35,false,1),
('fries','addon','Peri Peri Sprinkle',20,false,2),
('sandwiches','addon','Extra Cheese',30,false,1),
('wraps','addon','Extra Cheese',30,false,1),
('wraps','addon','Add Fries',60,false,2),
('pasta','addon','Extra Cheese',40,false,1),
('pasta','addon','Garlic Bread',99,false,2),
('beverages','size','Regular',0,true,1),
('beverages','size','Large',40,false,2),
('desserts','addon','Extra Ice Cream Scoop',60,false,1),
('combos','addon','Extra Cheese Dip',35,false,1);

INSERT INTO public.reviews (customer_name, rating, comment) VALUES
('Ananya Sharma',5,'The Farmhouse pizza tasted exactly like home. Delivered piping hot in 30 minutes!'),
('Rohit Verma',5,'Best value combos in the city. ₹299 for a full meal is unbeatable.'),
('Meera Iyer',4,'Loved the peri peri fries and the choco lava cake. Will order again.'),
('Imran Khan',5,'Chicken tikka pizza is a must try. Generous toppings and great crust.'),
('Sneha Patil',5,'Ordered for a house party, the family feast combo fed six people easily.'),
('Karthik Rao',4,'Fast delivery and friendly rider. Cold coffee was perfect.');
