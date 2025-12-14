"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export default function SearchPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        router.push("/login");
        return;
      }

      // Fetch user profile to check status
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (!error && profileData) {
        setProfile(profileData);
        
        // Redirect admin users to admin page
        if (profileData.is_admin) {
          router.push("/admin");
          return;
        }
      }
    } catch (error) {
      console.error("Error checking user:", error);
      router.push("/login");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    // Initialize map when profile is approved and we have coordinates
    if (!loading && profile?.status === 'approved' && mapContainer.current && !map.current) {
      // Get lat/lng from localStorage
      const savedData = localStorage.getItem('signupFormData');
      let lat: number | null = null;
      let lng: number | null = null;

      if (savedData) {
        try {
          const parsed = JSON.parse(savedData);
          if (parsed.lat && parsed.lng) {
            lat = parseFloat(parsed.lat);
            lng = parseFloat(parsed.lng);
          }
        } catch (e) {
          console.error('Error parsing localStorage data:', e);
        }
      }

      // Default to US center if no coordinates found
      const centerLat = lat && !isNaN(lat) ? lat : 39.8283;
      const centerLng = lng && !isNaN(lng) ? lng : -98.5795;

      const apiKey = process.env.NEXT_PUBLIC_MAPTILER_API_KEY;
      
      if (!apiKey) {
        console.error('MapTiler API key not configured');
        return;
      }

      // Initialize MapTiler map
      map.current = new maplibregl.Map({
        container: mapContainer.current,
        style: `https://api.maptiler.com/maps/streets-v2/style.json?key=${apiKey}`,
        center: [centerLng, centerLat],
        zoom: 10
      });

      // Add navigation controls
      map.current.addControl(new maplibregl.NavigationControl(), 'top-right');

      // Add a marker at the center location
      new maplibregl.Marker({ color: '#FF0000' })
        .setLngLat([centerLng, centerLat])
        .addTo(map.current);

      // Cleanup function
      return () => {
        if (map.current) {
          map.current.remove();
          map.current = null;
        }
      };
    }
  }, [loading, profile]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Check if user is approved
  if (profile && profile.status !== 'approved') {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="w-full max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <div className="bg-white rounded-lg shadow-md p-8">
            {profile.status === 'pending' ? (
              <div className="text-center">
                <div className="mb-4">
                  <i className="fas fa-clock text-yellow-600 text-5xl"></i>
                </div>
                <h2 className="text-2xl font-bold text-foreground mb-4">
                  Account Pending Approval
                </h2>
                <p className="text-gray-600 mb-6">
                  Your account is currently pending approval. Please wait while our admin team reviews your license information.
                </p>
                <p className="text-sm text-gray-500 mb-6">
                  You will be able to access the search page once your account has been approved.
                </p>
                <Link
                  href="/profile"
                  className="inline-block px-6 py-3 bg-foreground text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
                >
                  View Profile
                </Link>
              </div>
            ) : (
              <div className="text-center">
                <div className="mb-4">
                  <i className="fas fa-times-circle text-red-600 text-5xl"></i>
                </div>
                <h2 className="text-2xl font-bold text-foreground mb-4">
                  Account Rejected
                </h2>
                <p className="text-gray-600 mb-6">
                  Your account has been rejected. Please contact support if you believe this is an error.
                </p>
                <p className="text-sm text-gray-500 mb-6">
                  You cannot access the search page with a rejected account.
                </p>
                <Link
                  href="/profile"
                  className="inline-block px-6 py-3 bg-foreground text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
                >
                  View Profile
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // User is approved, show search page
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="w-full max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-4xl font-bold text-foreground mb-6 text-center">
            Search Page
          </h1>
          <div 
            ref={mapContainer}
            className="w-full h-[600px] rounded-lg overflow-hidden"
            style={{ minHeight: '600px' }}
          />
        </div>
      </div>
    </div>
  );
}

