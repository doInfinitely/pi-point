"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function UserDetailPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params?.id as string;
  
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    if (userId) {
      checkUser();
      fetchUserProfile();
    }
  }, [userId]);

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
      } else {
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

  const fetchUserProfile = async () => {
    try {
      setProfileLoading(true);
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (!error && profileData) {
        setUserProfile(profileData);
      } else {
        console.error("Error fetching user profile:", error);
      }
    } catch (error) {
      console.error("Error fetching user profile:", error);
    } finally {
      setProfileLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'suspended':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!userProfile || !userId) return;

    setUpdatingStatus(true);
    setStatusMessage(null);
    setStatusError(null);

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ status: newStatus })
        .eq("id", userId);

      if (updateError) throw updateError;

      // Refresh user profile
      const { data: profileData, error: fetchError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (!fetchError && profileData) {
        setUserProfile(profileData);
      }

      setStatusMessage(`User status updated to ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)} successfully!`);
      
      // Clear message after 3 seconds
      setTimeout(() => {
        setStatusMessage(null);
      }, 3000);
    } catch (err: any) {
      console.error("Error updating status:", err);
      setStatusError(err.message || "Failed to update status. Please try again.");
      
      // Clear error after 5 seconds
      setTimeout(() => {
        setStatusError(null);
      }, 5000);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  if (loading || profileLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">User not found.</p>
          <Link href="/admin" className="text-blue-600 hover:text-blue-800">
            ← Back to Users
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 sm:py-12">
      <div className="w-full max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="mb-6">
          <Link
            href="/admin"
            className="text-blue-600 hover:text-blue-800 font-medium inline-flex items-center"
          >
            ← Back to Users
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-6">
            User Details
          </h1>

          {statusMessage && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-600">{statusMessage}</p>
            </div>
          )}

          {statusError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{statusError}</p>
            </div>
          )}

          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  First Name
                </label>
                <p className="text-foreground">{userProfile.first_name || 'N/A'}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Name
                </label>
                <p className="text-foreground">{userProfile.last_name || 'N/A'}</p>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <p className="text-foreground break-words">{userProfile.email || 'N/A'}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  State Licensed
                </label>
                <p className="text-foreground">{userProfile.state_licensed || 'N/A'}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  License Number
                </label>
                <p className="text-foreground">{userProfile.license_number || 'N/A'}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  License Expiration Date
                </label>
                <p className="text-foreground">
                  {formatDate(userProfile.license_exp_date)}
                </p>
              </div>

              <div>
                <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  id="status"
                  value={userProfile.status || 'pending'}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  disabled={updatingStatus}
                  className={`px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-foreground disabled:opacity-50 disabled:cursor-not-allowed ${
                    getStatusColor(userProfile.status || 'pending')
                  } font-semibold text-sm`}
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="suspended">Suspended</option>
                </select>
                {updatingStatus && (
                  <p className="text-xs text-gray-500 mt-1">Updating status...</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Created At
                </label>
                <p className="text-foreground text-sm">
                  {userProfile.created_at ? formatDate(userProfile.created_at) : 'N/A'}
                </p>
              </div>

              {userProfile.license_url && (
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-4">
                    License Document(s)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {userProfile.license_url.split(',').map((urlWithExt: string, index: number) => {
                      const trimmed = urlWithExt.trim();
                      // Extract URL and extension info
                      const [url, fileExt] = trimmed.includes('|') ? trimmed.split('|') : [trimmed, ''];
                      // Determine if image or PDF
                      const isImage = ['png', 'jpeg', 'jpg'].includes(fileExt?.toLowerCase() || '');
                      // If no extension info, try to extract from URL
                      const finalIsImage = isImage || (!fileExt && url.match(/\.(png|jpeg|jpg)$/i));
                      const fileName = url.split('/').pop()?.split('?')[0] || `File ${index + 1}`;
                      
                      return (
                        <div
                          key={index}
                          className="border border-gray-200 rounded-lg overflow-hidden bg-gray-50"
                        >
                          {finalIsImage ? (
                            <a href={url} target="_blank" rel="noopener noreferrer">
                              <img
                                src={url}
                                alt={fileName}
                                className="w-full h-48 object-cover hover:opacity-90 transition-opacity"
                              />
                            </a>
                          ) : (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block p-8 text-center hover:bg-gray-100 transition-colors"
                            >
                              <svg className="w-16 h-16 text-red-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                              </svg>
                              <p className="text-sm font-medium text-foreground">PDF Document</p>
                            </a>
                          )}
                          <div className="p-3">
                            <p className="text-xs text-gray-600 truncate">{fileName}</p>
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-600 hover:text-blue-800 mt-1 inline-block"
                            >
                              View Full Size
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

