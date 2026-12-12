-- Apply this migration to an existing Supabase project to update the restaurant identity.
UPDATE public.settings
SET
  restaurant_name = 'New Mom''s Pizza',
  address = 'Shanti Nagar Plant Road Vijay Nagar Ghaziabad, Near By Kamla Cinema Hall, Ghaziabad, NCR, Vijay Nagar, Region, Uttar Pradesh 201009',
  maps_embed_url = 'https://www.google.com/maps?q=Shanti+Nagar+Plant+Road+Vijay+Nagar+Ghaziabad+Uttar+Pradesh+201009&output=embed',
  maps_link = 'https://www.google.com/maps/search/?api=1&query=Shanti+Nagar+Plant+Road+Vijay+Nagar+Ghaziabad+Uttar+Pradesh+201009'
WHERE id = 1;
