import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Category = {
  id: string;
  name: string;
  description: string;
  created_at: string;
};

export type Product = {
  id: string;
  barcode: string;
  name: string;
  brand: string;
  model: string;
  category_id: string;
  description: string;
  price: number;
  image_url: string;
  created_at: string;
  updated_at: string;
};

export type Inventory = {
  id: string;
  product_id: string;
  total_stock: number;
  in_stock: number;
  out_of_stock: number;
  low_stock_threshold: number;
  updated_at: string;
};

export type ProductWithInventory = Product & {
  inventory: Inventory;
  categories: Category;
};