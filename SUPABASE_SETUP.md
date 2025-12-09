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
  state_licensed TEXT NOT NULL,
  license_number TEXT NOT NULL,
  license_exp_date DATE NOT NULL,
  license_url TEXT, -- Comma-separated URLs or single URL
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  is_admin BOOLEAN DEFAULT FALSE,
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
```

### 1b. Database Trigger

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
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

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

## Testing

After setup:
1. Try signing up a new user
2. Check the `profiles` table in Supabase dashboard
3. Check the `license-documents` bucket for uploaded files
4. Verify email confirmation works

