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
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);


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
          <Link
            href="/listings/new"
            className="px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            Add New Listing
          </Link>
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

        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-4 sm:p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-foreground mb-6">Your Listings</h2>
          </div>
          
          {listings.length === 0 ? (
            <div className="text-center py-12 px-4 sm:px-6 lg:px-8">
              <p className="text-gray-600 mb-4">You don't have any listings yet.</p>
              <Link
                href="/listings/new"
                className="inline-block px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
              >
                Add Your First Listing
              </Link>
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
                    className="grid grid-cols-1 md:grid-cols-12 gap-4 px-4 sm:px-6 lg:px-8 py-4 hover:bg-gray-50 transition-colors cursor-pointer"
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
                      <div className="flex gap-4">
                        <Link
                          href={`/listings/${listing.id}/edit`}
                          className="text-blue-600 hover:text-blue-800 transition-colors font-medium text-sm"
                        >
                          <i className="fas fa-edit mr-2"></i>Edit
                        </Link>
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
                      <div className="col-span-1 flex items-center gap-3">
                        <Link
                          href={`/listings/${listing.id}/edit`}
                          className="text-blue-600 hover:text-blue-800 transition-colors"
                          title="Edit listing"
                        >
                          <i className="fas fa-edit"></i>
                        </Link>
                        <button
                          onClick={() => handleDelete(listing.id)}
                          className="text-red-600 hover:text-red-800 transition-colors cursor-pointer"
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

