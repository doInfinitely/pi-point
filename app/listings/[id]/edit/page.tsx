"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Link from "next/link";

interface Listing {
  id: string;
  user_id: string;
  city: string;
  state: string;
  postcode: string;
  resource_type: string;
  max_nights: number | null;
  rules: string | null;
}

export default function EditListingPage() {
  const router = useRouter();
  const params = useParams();
  const listingId = params.id as string;
  const [user, setUser] = useState<any>(null);
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    city: "",
    state: "",
    postcode: "",
    resource_type: "",
    max_nights: "",
    rules: "",
  });

  const states = [
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
    "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
    "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
    "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
    "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"
  ];

  const resourceTypes = [
    "Apartment",
    "House",
    "Condo",
    "Townhouse",
    "Studio",
    "Room",
    "Other"
  ];

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user && listingId) {
      fetchListing();
    }
  }, [user, listingId]);

  const checkUser = async () => {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      
      if (!currentUser) {
        router.push("/login");
        return;
      }

      setUser(currentUser);
    } catch (error) {
      console.error("Error checking user:", error);
      router.push("/login");
    } finally {
      setLoading(false);
    }
  };

  const fetchListing = async () => {
    try {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .eq("id", listingId)
        .eq("user_id", user.id)
        .single();

      if (error) throw error;

      if (!data) {
        setError("Listing not found");
        return;
      }

      setListing(data);
      setFormData({
        city: data.city || "",
        state: data.state || "",
        postcode: data.postcode || "",
        resource_type: data.resource_type || "",
        max_nights: data.max_nights ? data.max_nights.toString() : "",
        rules: data.rules || "",
      });
    } catch (err: any) {
      console.error("Error fetching listing:", err);
      setError(err.message || "Failed to load listing. Please try again.");
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    if (!user || !listing) return;

    try {
      const { error: updateError } = await supabase
        .from("listings")
        .update({
          city: formData.city,
          state: formData.state,
          postcode: formData.postcode,
          resource_type: formData.resource_type,
          max_nights: formData.max_nights ? parseInt(formData.max_nights) : null,
          rules: formData.rules || null,
        })
        .eq("id", listingId)
        .eq("user_id", user.id);

      if (updateError) throw updateError;

      // Redirect to listings page after successful update
      router.push("/listings");
    } catch (err: any) {
      console.error("Error updating listing:", err);
      setError(err.message || "Failed to update listing. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error && !listing) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="w-full max-w-4xl mx-auto px-6 sm:px-8 lg:px-12">
          <div className="mb-6">
            <Link
              href="/listings"
              className="text-foreground hover:opacity-80 transition-opacity inline-flex items-center gap-2"
            >
              <i className="fas fa-arrow-left"></i>
              Back to Listings
            </Link>
          </div>
          <div className="bg-white rounded-lg shadow-md p-8">
            <div className="text-center">
              <p className="text-red-600 mb-4">{error}</p>
              <Link
                href="/listings"
                className="px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity inline-block"
              >
                Go Back to Listings
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="w-full max-w-4xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="mb-6">
          <Link
            href="/listings"
            className="text-foreground hover:opacity-80 transition-opacity inline-flex items-center gap-2"
          >
            <i className="fas fa-arrow-left"></i>
            Back to Listings
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-foreground mb-6">Edit Listing</h1>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="city" className="block text-sm font-medium text-foreground mb-2">
                  City *
                </label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                />
              </div>

              <div>
                <label htmlFor="state" className="block text-sm font-medium text-foreground mb-2">
                  State *
                </label>
                <select
                  id="state"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                >
                  <option value="">Select State</option>
                  {states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="postcode" className="block text-sm font-medium text-foreground mb-2">
                  Postcode *
                </label>
                <input
                  type="text"
                  id="postcode"
                  name="postcode"
                  value={formData.postcode}
                  onChange={handleChange}
                  required
                  placeholder="12345"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                />
              </div>

              <div>
                <label htmlFor="resource_type" className="block text-sm font-medium text-foreground mb-2">
                  Resource Type *
                </label>
                <select
                  id="resource_type"
                  name="resource_type"
                  value={formData.resource_type}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                >
                  <option value="">Select Type</option>
                  {resourceTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="max_nights" className="block text-sm font-medium text-foreground mb-2">
                  Max Nights
                </label>
                <input
                  type="number"
                  id="max_nights"
                  name="max_nights"
                  value={formData.max_nights}
                  onChange={handleChange}
                  min="1"
                  placeholder="e.g., 30"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rules" className="block text-sm font-medium text-foreground mb-2">
                Rules
              </label>
              <textarea
                id="rules"
                name="rules"
                value={formData.rules}
                onChange={handleChange}
                rows={4}
                placeholder="Enter any rules or additional information about your listing..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
              />
            </div>

            <div className="flex gap-4 pt-4">
              <Link
                href="/listings"
                className="flex-1 px-6 py-3 border border-gray-300 rounded-lg text-foreground font-medium hover:bg-gray-50 transition-colors text-center"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

