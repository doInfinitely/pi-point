"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Link from "next/link";

interface Listing {
  id: string;
  user_id: string;
  city: string;
  state: string;
  postcode: string;
  resource_type: string;
  max_nights: number;
  rules: string;
  created_at?: string;
}

export default function ListingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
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

  const checkUser = async () => {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      
      if (!currentUser) {
        router.push("/login");
        return;
      }

      setUser(currentUser);
      await fetchListings(currentUser.id);
    } catch (error) {
      console.error("Error checking user:", error);
      router.push("/login");
    } finally {
      setLoading(false);
    }
  };

  const fetchListings = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setListings(data || []);
    } catch (error: any) {
      console.error("Error fetching listings:", error);
      setError("Failed to load listings. Please try again.");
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
    setMessage(null);

    if (!user) return;

    try {
      const { error: insertError } = await supabase
        .from("listings")
        .insert({
          user_id: user.id,
          city: formData.city,
          state: formData.state,
          postcode: formData.postcode,
          resource_type: formData.resource_type,
          max_nights: formData.max_nights ? parseInt(formData.max_nights) : null,
          rules: formData.rules || null,
        });

      if (insertError) throw insertError;

      setMessage("Listing added successfully!");
      setIsAdding(false);
      setFormData({
        city: "",
        state: "",
        postcode: "",
        resource_type: "",
        max_nights: "",
        rules: "",
      });
      await fetchListings(user.id);
    } catch (err: any) {
      console.error("Error adding listing:", err);
      setError(err.message || "Failed to add listing. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (listingId: string) => {
    if (!confirm("Are you sure you want to delete this listing?")) return;

    try {
      const { error } = await supabase
        .from("listings")
        .delete()
        .eq("id", listingId)
        .eq("user_id", user.id);

      if (error) throw error;

      setMessage("Listing deleted successfully!");
      await fetchListings(user.id);
    } catch (err: any) {
      console.error("Error deleting listing:", err);
      setError(err.message || "Failed to delete listing. Please try again.");
    }
  };

  const handleCancel = () => {
    setIsAdding(false);
    setFormData({
      city: "",
      state: "",
      postcode: "",
      resource_type: "",
      max_nights: "",
      rules: "",
    });
    setError(null);
    setMessage(null);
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

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="w-full max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-foreground">My Listings</h1>
          {!isAdding && (
            <button
              onClick={() => setIsAdding(true)}
              className="px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
              Add New Listing
            </button>
          )}
        </div>

        {message && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-600">{message}</p>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {isAdding && (
          <div className="bg-white rounded-lg shadow-md p-8 mb-6">
            <h2 className="text-2xl font-bold text-foreground mb-6">Add New Listing</h2>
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
                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex-1 px-6 py-3 border border-gray-300 rounded-lg text-foreground font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? "Adding..." : "Add Listing"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-4 sm:p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-foreground mb-6">Your Listings</h2>
          </div>
          
          {listings.length === 0 ? (
            <div className="text-center py-12 px-4 sm:px-6 lg:px-8">
              <p className="text-gray-600 mb-4">You don't have any listings yet.</p>
              <button
                onClick={() => setIsAdding(true)}
                className="px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
              >
                Add Your First Listing
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              {/* Desktop Table Header - Hidden on mobile */}
              <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 sm:px-6 lg:px-8 py-3 bg-gray-50 border-b border-gray-200">
                <div className="col-span-2">
                  <span className="text-sm font-semibold text-gray-700">City</span>
                </div>
                <div className="col-span-1">
                  <span className="text-sm font-semibold text-gray-700">State</span>
                </div>
                <div className="col-span-2">
                  <span className="text-sm font-semibold text-gray-700">Postcode</span>
                </div>
                <div className="col-span-2">
                  <span className="text-sm font-semibold text-gray-700">Resource Type</span>
                </div>
                <div className="col-span-1">
                  <span className="text-sm font-semibold text-gray-700">Max Nights</span>
                </div>
                <div className="col-span-3">
                  <span className="text-sm font-semibold text-gray-700">Rules</span>
                </div>
                <div className="col-span-1">
                  <span className="text-sm font-semibold text-gray-700">Actions</span>
                </div>
              </div>

              {/* Table Rows */}
              <div className="divide-y divide-gray-200">
                {listings.map((listing) => (
                  <div
                    key={listing.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-4 px-4 sm:px-6 lg:px-8 py-4 hover:bg-gray-50 transition-colors"
                  >
                    {/* Mobile Layout */}
                    <div className="md:hidden space-y-3">
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">City</span>
                        <p className="text-foreground font-medium mt-1">{listing.city}</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">State</span>
                        <p className="text-foreground mt-1">{listing.state}</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Postcode</span>
                        <p className="text-foreground mt-1">{listing.postcode}</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Resource Type</span>
                        <p className="text-foreground mt-1">{listing.resource_type}</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Max Nights</span>
                        <p className="text-foreground mt-1">{listing.max_nights || "N/A"}</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Rules</span>
                        <p className="text-foreground mt-1">{listing.rules || "N/A"}</p>
                      </div>
                      <div>
                        <button
                          onClick={() => handleDelete(listing.id)}
                          className="text-red-600 hover:text-red-800 transition-colors font-medium text-sm"
                          title="Delete listing"
                        >
                          <i className="fas fa-trash mr-2"></i>Delete
                        </button>
                      </div>
                    </div>

                    {/* Desktop Layout */}
                    <div className="hidden md:contents">
                      <div className="col-span-2 flex items-center">
                        <p className="text-foreground font-medium">{listing.city}</p>
                      </div>
                      <div className="col-span-1 flex items-center">
                        <p className="text-foreground">{listing.state}</p>
                      </div>
                      <div className="col-span-2 flex items-center">
                        <p className="text-foreground">{listing.postcode}</p>
                      </div>
                      <div className="col-span-2 flex items-center">
                        <p className="text-foreground">{listing.resource_type}</p>
                      </div>
                      <div className="col-span-1 flex items-center">
                        <p className="text-foreground">{listing.max_nights || "N/A"}</p>
                      </div>
                      <div className="col-span-3 flex items-center">
                        <p className="text-foreground text-sm truncate" title={listing.rules || ""}>
                          {listing.rules || "N/A"}
                        </p>
                      </div>
                      <div className="col-span-1 flex items-center">
                        <button
                          onClick={() => handleDelete(listing.id)}
                          className="text-red-600 hover:text-red-800 transition-colors"
                          title="Delete listing"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

