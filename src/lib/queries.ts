import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
};

export type Product = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  price: number;
  is_veg: boolean;
  is_available: boolean;
  is_featured: boolean;
  is_best_seller: boolean;
  is_popular: boolean;
  rating: number;
  sort_order: number;
};

export type ProductOption = {
  id: string;
  category_slug: string | null;
  product_id: string | null;
  kind: "size" | "crust" | "addon" | "topping";
  name: string;
  extra_price: number;
  is_default: boolean;
  sort_order: number;
};

export type Settings = {
  restaurant_name: string;
  tagline: string | null;
  logo_url: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  opening_hours: string | null;
  delivery_fee: number;
  free_delivery_above: number;
  delivery_radius_km: number;
  min_order_amount: number;
  maps_embed_url: string | null;
  maps_link: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  is_accepting_orders: boolean;
};

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async (): Promise<Category[]> => {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order");
    if (error) throw error;
    return (data ?? []) as Category[];
  },
});

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async (): Promise<Product[]> => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("sort_order");
    if (error) throw error;
    return (data ?? []) as unknown as Product[];
  },
});

export const optionsQuery = queryOptions({
  queryKey: ["product_options"],
  queryFn: async (): Promise<ProductOption[]> => {
    const { data, error } = await supabase
      .from("product_options")
      .select("*")
      .order("sort_order");
    if (error) throw error;
    return (data ?? []) as unknown as ProductOption[];
  },
});

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async (): Promise<Settings> => {
    const { data, error } = await supabase.from("settings").select("*").eq("id", 1).single();
    if (error) throw error;
    return data as unknown as Settings;
  },
});

export const reviewsQuery = queryOptions({
  queryKey: ["reviews"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(9);
    if (error) throw error;
    return data ?? [];
  },
});
