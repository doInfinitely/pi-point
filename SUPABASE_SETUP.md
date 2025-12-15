# Supabase Setup Guide

## Database Schema

You need to create the following tables and storage buckets in your Supabase project:

### 1. Profiles Table

The `profiles` table should have the following structure:

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT, -- Phone number
  postcode TEXT, -- Postcode/ZIP code
  lat TEXT, -- Latitude from geocoding (stored as text)
  lng TEXT, -- Longitude from geocoding (stored as text)
  location geography(POINT, 4326), -- PostGIS geography column for spatial queries (requires PostGIS extension)
  state_licensed TEXT NOT NULL,
  license_number TEXT NOT NULL,
  license_exp_date DATE NOT NULL,
  license_url TEXT, -- Comma-separated URLs or single URL
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  is_admin BOOLEAN DEFAULT FALSE,
  stripe_customer_id TEXT, -- Stripe customer ID
  stripe_subscription_id TEXT, -- Stripe subscription ID
  subscription_status TEXT DEFAULT 'inactive' CHECK (subscription_status IN ('active', 'canceled', 'past_due', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can read their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own profile
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- Policy: Admins can update any profile
CREATE POLICY "Admins can update any profile"
  ON profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND is_admin = TRUE
    )
  );

-- Policy: Public read access to profiles (for admin to view all users)
CREATE POLICY "Public read profiles"
  ON profiles FOR SELECT
  TO public
  USING (true);

-- PostGIS Setup (if you've enabled the PostGIS extension)
-- Prerequisites: Enable PostGIS extension in Supabase Dashboard → Database → Extensions

-- Create spatial index for efficient spatial queries
CREATE INDEX idx_profiles_location ON profiles USING GIST (location);

```

### 1a. Listings Table

Create a table to store user listings:

```sql
CREATE TABLE listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postcode TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  max_nights INTEGER,
  rules TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own listings
CREATE POLICY "Users can view own listings"
  ON listings FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own listings
CREATE POLICY "Users can insert own listings"
  ON listings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own listings
CREATE POLICY "Users can update own listings"
  ON listings FOR UPDATE
  USING (auth.uid() = user_id);

-- Policy: Users can delete their own listings
CREATE POLICY "Users can delete own listings"
  ON listings FOR DELETE
  USING (auth.uid() = user_id);

-- Policy: Public read access to listings (for search functionality)
CREATE POLICY "Public can view listings"
  ON listings FOR SELECT
  TO public
  USING (true);

-- Create index for faster lookups
CREATE INDEX idx_listings_user_id ON listings(user_id);
CREATE INDEX idx_listings_state ON listings(state);
CREATE INDEX idx_listings_postcode ON listings(postcode);
```

### 1b. Pending Signups Table

Create a table to track pending signups with payment verification:

```sql
CREATE TABLE pending_signups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT UNIQUE NOT NULL, -- Stripe checkout session ID
  customer_email TEXT NOT NULL,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  metadata JSONB, -- Stores form data (firstName, lastName, etc.)
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX idx_pending_signups_session_id ON pending_signups(session_id);
CREATE INDEX idx_pending_signups_customer_email ON pending_signups(customer_email);

-- Enable Row Level Security
ALTER TABLE pending_signups ENABLE ROW LEVEL SECURITY;

-- Policy: Only service role can access (for webhooks and API)
-- This table should only be accessed server-side
CREATE POLICY "Service role only"
  ON pending_signups FOR ALL
  USING (false); -- No direct access, only via service role key
```

### 1c. Database Trigger

Create a database trigger that automatically creates a profile in `public.profiles` when a new user is added to `auth.users`. The trigger uses the user's metadata to populate the profile:

```sql
-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert profile from user metadata
  -- Set is_admin to true if email is admin@pipointsolutions.com
  INSERT INTO public.profiles (
    user_id,
    email,
    first_name,
    last_name,
    phone,
    postcode,
    lat,
    lng,
    state_licensed,
    license_number,
    license_exp_date,
    status,
    is_admin
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'postcode', ''),
    -- Store lat/lng as text (NULL if missing or empty)
    CASE 
      WHEN NEW.raw_user_meta_data->>'lat' IS NOT NULL 
           AND NEW.raw_user_meta_data->>'lat' != ''
           AND NEW.raw_user_meta_data->>'lat' != 'null'
      THEN NEW.raw_user_meta_data->>'lat'
      ELSE NULL
    END,
    CASE 
      WHEN NEW.raw_user_meta_data->>'lng' IS NOT NULL 
           AND NEW.raw_user_meta_data->>'lng' != ''
           AND NEW.raw_user_meta_data->>'lng' != 'null'
      THEN NEW.raw_user_meta_data->>'lng'
      ELSE NULL
    END,
    COALESCE(NEW.raw_user_meta_data->>'state_licensed', ''),
    COALESCE(NEW.raw_user_meta_data->>'license_number', ''),
    COALESCE((NEW.raw_user_meta_data->>'license_exp_date')::date),
    'pending',
    CASE WHEN LOWER(COALESCE(NEW.email, '')) = 'admin@pipointsolutions.com' THEN TRUE ELSE FALSE END
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call the function when a new user is created
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

**Important Notes:**
- This trigger runs with `SECURITY DEFINER`, so it bypasses RLS
- The profile is created automatically when a user signs up
- The trigger uses data from `raw_user_meta_data` which is set during signup
- If metadata is missing, it uses empty strings or default values
- If the email is `admin@pipointsolutions.com`, `is_admin` is automatically set to `true`

### 1d. PostGIS Location Trigger (Optional - Only if PostGIS extension is enabled)

If you've enabled the PostGIS extension, create this trigger to automatically populate the `location` column from `lat` and `lng`:

```sql
-- Backfill existing data: populate location for existing profiles with valid lat/lng
UPDATE profiles
SET location = ST_SetSRID(
  ST_MakePoint(lng::numeric, lat::numeric),
  4326
)::geography
WHERE lat IS NOT NULL 
  AND lng IS NOT NULL
  AND lat != ''
  AND lng != ''
  AND lat != 'null'
  AND lng != 'null'
  AND lat ~ '^-?[0-9]+\.?[0-9]*$'
  AND lng ~ '^-?[0-9]+\.?[0-9]*$'
  AND (lat::numeric BETWEEN -90 AND 90)
  AND (lng::numeric BETWEEN -180 AND 180);
```

### 1e. RPC Function for Frontend Location Updates

Create an RPC function that can be called from the frontend to update the location geography column:

```sql
-- RPC function to update location from lat/lng (for frontend API calls)
CREATE OR REPLACE FUNCTION update_profile_location_from_coords(
  p_user_id UUID,
  p_lat NUMERIC,
  p_lng NUMERIC
)
RETURNS VOID AS $$
BEGIN
  -- Validate coordinates
  IF p_lat IS NULL OR p_lng IS NULL 
     OR p_lat < -90 OR p_lat > 90 
     OR p_lng < -180 OR p_lng > 180 THEN
    RETURN;
  END IF;

  -- Update location using PostGIS
  BEGIN
    UPDATE profiles
    SET location = ST_SetSRID(
      ST_MakePoint(p_lng, p_lat),
      4326
    )::geography
    WHERE user_id = p_user_id;
  EXCEPTION 
    WHEN OTHERS THEN
      -- Silently fail if PostGIS is not available
      NULL;
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION update_profile_location_from_coords(UUID, NUMERIC, NUMERIC) TO authenticated;
```

### 2. Storage Bucket

Create a storage bucket named `license-documents`:

1. **Create the bucket:**
   - Go to Storage in your Supabase dashboard
   - Click "New bucket"
   - Name: `license-documents`
   - Set it to **Private** (not public)
   - Click "Create bucket"

2. **Enable RLS (Row Level Security):**
   - Make sure RLS is enabled for the bucket (it should be by default for private buckets)

3. **Add Storage Policies:**

   Go to Storage → Policies → `license-documents` bucket, and create these policies:

   **Policy 1: Allow authenticated users to upload their own files**
   ```sql
   CREATE POLICY "Users can upload own license documents"
   ON storage.objects FOR INSERT
   TO authenticated
   WITH CHECK (
     bucket_id = 'license-documents' AND
     auth.uid()::text = (storage.foldername(name))[1]
   );
   ```

   **Policy 2: Allow authenticated users to view their own files**
   ```sql
   CREATE POLICY "Users can view own license documents"
   ON storage.objects FOR SELECT
   TO authenticated
   USING (
     bucket_id = 'license-documents' AND
     auth.uid()::text = (storage.foldername(name))[1]
   );
   ```

   **Policy 3: Allow authenticated users to delete their own files (optional)**
   ```sql
   CREATE POLICY "Users can delete own license documents"
   ON storage.objects FOR DELETE
   TO authenticated
   USING (
     bucket_id = 'license-documents' AND
     auth.uid()::text = (storage.foldername(name))[1]
   );
   ```

   **Important Notes:**
   - The file path format is `{userId}/{filename}`, so the first folder name must match the user's UUID
   - Make sure the user is authenticated before uploading (they should be after `signUp`)
   - If you get a 400 error, check:
     - The bucket exists and is named exactly `license-documents`
     - RLS is enabled
     - The policies are created correctly
     - The user is authenticated (check `authData.user` exists)

### 3. Email Templates (Optional)

Configure email templates in Supabase Auth settings:
- Go to Authentication → Email Templates
- Customize the "Confirm signup" email template
- Customize the "Magic Link" email template if using passwordless auth

## Environment Variables

Make sure your `.env.local` file contains:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Stripe
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_PRICE_ID=price_your_stripe_price_id
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# MapTiler (for geocoding postcodes)
NEXT_PUBLIC_MAPTILER_API_KEY=your_maptiler_api_key
```

**Important Notes:**
- `SUPABASE_SERVICE_ROLE_KEY`: Found in Supabase Dashboard → Settings → API → service_role key (keep this secret!)
- `STRIPE_SECRET_KEY`: Found in Stripe Dashboard → Developers → API keys → Secret key
- `STRIPE_PUBLISHABLE_KEY`: Found in Stripe Dashboard → Developers → API keys → Publishable key
- `STRIPE_PRICE_ID`: Create a product and price in Stripe Dashboard → Products, then copy the Price ID
- `STRIPE_WEBHOOK_SECRET`: After setting up webhook endpoint, Stripe will provide this secret
- `NEXT_PUBLIC_MAPTILER_API_KEY`: Get your free API key from [MapTiler](https://www.maptiler.com/cloud/). Used for geocoding postcodes to latitude/longitude coordinates
  - **Troubleshooting "API key missing" error:**
    1. Create a `.env.local` file in the project root if it doesn't exist
    2. Add the line: `NEXT_PUBLIC_MAPTILER_API_KEY=your_actual_api_key_here`
    3. **Restart your development server** after adding the key (this is important!)
    4. Make sure there are no spaces around the `=` sign
    5. Don't wrap the key in quotes unless it contains special characters
    6. Verify the key is correct by checking your MapTiler dashboard
    7. Check server console logs for detailed error messages about which environment variable is missing

## Email Confirmation Redirect URL

Configure the redirect URL in your Supabase project:

1. Go to **Authentication** → **URL Configuration** in your Supabase dashboard
2. Add your site URL to **Redirect URLs**:
   - For development: `http://localhost:3000/auth/callback`
   - For production: `https://yourdomain.com/auth/callback`
3. Set **Site URL** to your application URL (e.g., `http://localhost:3000` for development)

The email confirmation flow works as follows:
- User signs up → Supabase creates `auth.users` row with metadata
- Database trigger automatically creates `public.profiles` row using metadata
- User clicks confirmation link in email
- Supabase redirects to `/auth/callback` with a code
- Callback route exchanges code for session and redirects to `/login` with success message

## Stripe Setup

### 1. Create a Product and Price in Stripe

1. Go to [Stripe Dashboard](https://dashboard.stripe.com) → Products
2. Click "Add product"
3. Set up your subscription product (name, description, pricing)
4. Copy the **Price ID** (starts with `price_`) and add it to `.env.local` as `STRIPE_PRICE_ID`

### 2. Set Up Webhook Endpoint

1. Go to Stripe Dashboard → Developers → Webhooks
2. Click "Add endpoint"
3. Set the endpoint URL:
   - For development: `http://localhost:3000/api/webhooks/stripe` (use Stripe CLI for local testing)
   - For production: `https://yourdomain.com/api/webhooks/stripe`
4. Select events to listen for:
   - `checkout.session.completed`
   - `customer.subscription.deleted`
5. Copy the **Signing secret** (starts with `whsec_`) and add it to `.env.local` as `STRIPE_WEBHOOK_SECRET`

### 3. Local Webhook Testing (Development)

For local development, use Stripe CLI to forward webhooks:

```bash
# Install Stripe CLI: https://stripe.com/docs/stripe-cli
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

This will provide a webhook secret that you can use in development.

## Testing

After setup:
1. Try signing up a new user (you'll be redirected to Stripe checkout)
2. Complete payment using Stripe test card: `4242 4242 4242 4242`
3. Check the `pending_signups` table in Supabase dashboard after payment
4. Check the `profiles` table after account creation
5. Verify subscription status is set to 'active'
6. Check the `license-documents` bucket for uploaded files
7. Verify email confirmation works

