"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);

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

      // Fetch user profile to check if admin
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", currentUser.id)
        .single();

      if (!error && profileData) {
        setProfile(profileData);
        
        // If not admin, redirect to profile page
        if (!profileData.is_admin) {
          router.push("/profile");
          return;
        }
        
        // Fetch all non-admin users
        await fetchUsers();
      } else {
        // No profile or error, redirect to profile
        router.push("/profile");
        return;
      }
    } catch (error) {
      console.error("Error checking user:", error);
      router.push("/login");
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const { data: usersData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("is_admin", false)
        .order("created_at", { ascending: false });

      if (!error && usersData) {
        setUsers(usersData);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setUsersLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Error logging out:", error);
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="w-full max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        
        {/* Users List */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-4 sm:p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-foreground mb-6">All Users</h2>
          </div>
          
          {usersLoading ? (
            <div className="text-center py-8 px-4 sm:px-6 lg:px-8">
              <p className="text-gray-600">Loading users...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 px-4 sm:px-6 lg:px-8">
              <p className="text-gray-600">No users found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              {/* Desktop Table Header - Hidden on mobile */}
              <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 sm:px-6 lg:px-8 py-3 bg-gray-50 border-b border-gray-200">
                <div className="col-span-3">
                  <span className="text-sm font-semibold text-gray-700">Name</span>
                </div>
                <div className="col-span-4">
                  <span className="text-sm font-semibold text-gray-700">Email</span>
                </div>
                <div className="col-span-2">
                  <span className="text-sm font-semibold text-gray-700">Status</span>
                </div>
                <div className="col-span-3">
                  <span className="text-sm font-semibold text-gray-700">Details</span>
                </div>
              </div>

              {/* Table Rows */}
              <div className="divide-y divide-gray-200">
                {users.map((userProfile) => (
                  <div
                    key={userProfile.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-4 px-4 sm:px-6 lg:px-8 py-4 hover:bg-gray-50 transition-colors"
                  >
                    {/* Mobile Layout */}
                    <div className="md:hidden space-y-3">
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</span>
                        <p className="text-foreground font-medium mt-1">
                          {userProfile.first_name} {userProfile.last_name}
                        </p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Email</span>
                        <p className="text-foreground break-words mt-1">{userProfile.email}</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</span>
                        <div className="mt-1">
                          <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(userProfile.status)}`}>
                            {userProfile.status ? userProfile.status.charAt(0).toUpperCase() + userProfile.status.slice(1) : 'Pending'}
                          </span>
                        </div>
                      </div>
                      <div>
                        <Link
                          href={`/admin/users/${userProfile.id}`}
                          className="inline-block text-blue-600 hover:text-blue-800 font-medium text-sm transition-colors"
                        >
                          View Details →
                        </Link>
                      </div>
                    </div>

                    {/* Desktop Layout */}
                    <div className="hidden md:contents">
                      <div className="col-span-3 flex items-center">
                        <p className="text-foreground font-medium">
                          {userProfile.first_name} {userProfile.last_name}
                        </p>
                      </div>
                      <div className="col-span-4 flex items-center">
                        <p className="text-foreground break-words">{userProfile.email}</p>
                      </div>
                      <div className="col-span-2 flex items-center">
                        <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(userProfile.status)}`}>
                          {userProfile.status ? userProfile.status.charAt(0).toUpperCase() + userProfile.status.slice(1) : 'Pending'}
                        </span>
                      </div>
                      <div className="col-span-3 flex items-center">
                        <Link
                          href={`/admin/users/${userProfile.id}`}
                          className="text-blue-600 hover:text-blue-800 font-medium text-sm transition-colors"
                        >
                          View Details →
                        </Link>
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

