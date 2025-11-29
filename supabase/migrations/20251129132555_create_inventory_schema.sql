/*
  # Electronics Inventory Management Schema

  ## Overview
  Creates a complete inventory management system for electronics shop with barcode support.

  ## 1. New Tables

  ### categories
  - `id` (uuid, primary key) - Unique category identifier
  - `name` (text) - Category name (e.g., Refrigerator, AC, Cooler, TV)
  - `description` (text) - Category description
  - `created_at` (timestamptz) - Record creation timestamp

  ### products
  - `id` (uuid, primary key) - Unique product identifier
  - `barcode` (text, unique) - Product barcode for scanning
  - `name` (text) - Product name
  - `brand` (text) - Product brand/manufacturer
  - `model` (text) - Product model number
  - `category_id` (uuid, foreign key) - Links to categories table
  - `description` (text) - Product description
  - `price` (decimal) - Product price
  - `image_url` (text) - Product image URL
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### inventory
  - `id` (uuid, primary key) - Unique inventory record identifier
  - `product_id` (uuid, foreign key) - Links to products table
  - `total_stock` (integer) - Total units available
  - `in_stock` (integer) - Units currently in stock
  - `out_of_stock` (integer) - Units sold/removed from stock
  - `low_stock_threshold` (integer) - Alert threshold for low stock
  - `updated_at` (timestamptz) - Last update timestamp

  ## 2. Security
  - Enable RLS on all tables
  - Add policies for authenticated users to manage inventory
  - Public read access for product information

  ## 3. Important Notes
  - Barcode field is unique to prevent duplicates
  - Inventory tracks total, in-stock, and out-of-stock separately
  - Low stock threshold enables proactive inventory management
  - All timestamps use timestamptz for timezone support
*/

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  barcode text UNIQUE NOT NULL,
  name text NOT NULL,
  brand text NOT NULL,
  model text NOT NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  description text DEFAULT '',
  price decimal(10,2) DEFAULT 0.00,
  image_url text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create inventory table
CREATE TABLE IF NOT EXISTS inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE NOT NULL UNIQUE,
  total_stock integer DEFAULT 0,
  in_stock integer DEFAULT 0,
  out_of_stock integer DEFAULT 0,
  low_stock_threshold integer DEFAULT 5,
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory(product_id);

-- Enable Row Level Security
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

-- RLS Policies for categories (public read, authenticated write)
CREATE POLICY "Anyone can view categories"
  ON categories FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert categories"
  ON categories FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update categories"
  ON categories FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete categories"
  ON categories FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for products (public read, authenticated write)
CREATE POLICY "Anyone can view products"
  ON products FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert products"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update products"
  ON products FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete products"
  ON products FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for inventory (public read, authenticated write)
CREATE POLICY "Anyone can view inventory"
  ON inventory FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert inventory"
  ON inventory FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update inventory"
  ON inventory FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete inventory"
  ON inventory FOR DELETE
  TO authenticated
  USING (true);

-- Insert default categories
INSERT INTO categories (name, description) VALUES
  ('Refrigerator', 'Refrigerators and freezers'),
  ('Air Conditioner', 'AC units and cooling systems'),
  ('Cooler', 'Air coolers and desert coolers'),
  ('Television', 'TVs and display units'),
  ('Washing Machine', 'Washing machines and dryers'),
  ('Microwave', 'Microwave ovens')
ON CONFLICT DO NOTHING;