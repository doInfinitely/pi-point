"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { geocodePostcode } from "@/lib/geocode";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<string | null>(null);
  const [fileToDeleteName, setFileToDeleteName] = useState<string>("");
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    postcode: "",
    state_licensed: "",
    license_number: "",
    license_exp_date: "",
  });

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

      // Fetch user profile
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", currentUser.id)
        .single();

      if (!error && profileData) {
        // Redirect admin users to admin page immediately
        if (profileData.is_admin) {
          router.push("/admin");
          return;
        }
        
        setProfile(profileData);
        setFormData({
          first_name: profileData.first_name || "",
          last_name: profileData.last_name || "",
          postcode: profileData.postcode || "",
          state_licensed: profileData.state_licensed || "",
          license_number: profileData.license_number || "",
          license_exp_date: profileData.license_exp_date 
            ? new Date(profileData.license_exp_date).toISOString().split('T')[0]
            : "",
        });
        // Load existing uploaded files
        if (profileData.license_url) {
          const urls = profileData.license_url.split(',').map((url: string) => {
            const trimmed = url.trim();
            // If URL doesn't have extension info, try to extract from URL path
            if (!trimmed.includes('|')) {
              const urlPath = trimmed.split('?')[0]; // Remove query params
              const match = urlPath.match(/\.(png|jpeg|jpg|pdf)$/i);
              const ext = match ? match[1].toLowerCase() : '';
              return trimmed + (ext ? `|${ext}` : '');
            }
            return trimmed;
          }).filter(Boolean);
          setUploadedFiles(urls);
        }

        // Update location geography column in background (non-blocking)
        if (profileData.lat && profileData.lng) {
          fetch('/api/update-profile-location', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id }),
          }).catch(err => {
            console.warn('Failed to update location geography:', err);
            // Don't block profile load if location update fails
          });
        }
      }
    } catch (error) {
      console.error("Error checking user:", error);
      router.push("/login");
    } finally {
      setLoading(false);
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

  const handleEdit = () => {
    setIsEditing(true);
    setMessage(null);
    setError(null);
  };

  const handleCancel = () => {
    setIsEditing(false);
    // Reset form data to original profile data
    if (profile) {
      setFormData({
        first_name: profile.first_name || "",
        last_name: profile.last_name || "",
        postcode: profile.postcode || "",
        state_licensed: profile.state_licensed || "",
        license_number: profile.license_number || "",
        license_exp_date: profile.license_exp_date 
          ? new Date(profile.license_exp_date).toISOString().split('T')[0]
          : "",
      });
    }
    setMessage(null);
    setError(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const validateFile = (file: File): string | null => {
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!allowedTypes.includes(file.type)) {
      return 'File must be PNG, JPEG, JPG, or PDF';
    }

    if (file.size > maxSize) {
      return 'File size must be less than 10MB';
    }

    return null;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !user) return;

    const filesArray = Array.from(files);
    
    // Check total file count
    if (uploadedFiles.length + filesArray.length > 3) {
      setError(`You can only upload up to 3 files. You currently have ${uploadedFiles.length} file(s).`);
      e.target.value = '';
      return;
    }

    // Validate all files
    for (const file of filesArray) {
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        e.target.value = '';
        return;
      }
    }

    setUploading(true);
    setError(null);

    try {
      const uploadPromises = filesArray.map(async (file) => {
        const fileExt = file.name.split('.').pop()?.toLowerCase();
        const fileName = `${user.id}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('license-documents')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        // Get signed URL (works for both public and private buckets)
        const { data: signedData } = await supabase.storage
          .from('license-documents')
          .createSignedUrl(fileName, 31536000); // 1 year expiry

        if (!signedData?.signedUrl) {
          // Fallback to public URL if signed URL fails
          const { data: publicData } = supabase.storage
            .from('license-documents')
            .getPublicUrl(fileName);
          // Store URL with file extension info: url|ext
          return `${publicData.publicUrl}|${fileExt}`;
        }

        // Store URL with file extension info: url|ext
        return `${signedData.signedUrl}|${fileExt}`;
      });

      const newUrls = await Promise.all(uploadPromises);
      const updatedFiles = [...uploadedFiles, ...newUrls];
      setUploadedFiles(updatedFiles);

      // Update profile with new file URLs
      const licenseUrlString = updatedFiles.join(',');
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ license_url: licenseUrlString })
        .eq("user_id", user.id);

      if (updateError) throw updateError;

      // Refresh profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (profileData) {
        setProfile(profileData);
        // Reload uploaded files to ensure state is in sync
        if (profileData.license_url) {
          const urls = profileData.license_url.split(',').map((url: string) => {
            const trimmed = url.trim();
            // If URL doesn't have extension info, try to extract from URL path
            if (!trimmed.includes('|')) {
              const urlPath = trimmed.split('?')[0]; // Remove query params
              const match = urlPath.match(/\.(png|jpeg|jpg|pdf)$/i);
              const ext = match ? match[1].toLowerCase() : '';
              return trimmed + (ext ? `|${ext}` : '');
            }
            return trimmed;
          }).filter(Boolean);
          setUploadedFiles(urls);
        } else {
          setUploadedFiles([]);
        }
      }

      setMessage("Files uploaded successfully!");
      e.target.value = '';
    } catch (err: any) {
      console.error("Error uploading files:", err);
      setError(err.message || "Failed to upload files. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteClick = (urlToDelete: string) => {
    // Extract file name for confirmation message
    const [url] = urlToDelete.includes('|') ? urlToDelete.split('|') : [urlToDelete];
    const displayFileName = url.split('/').pop()?.split('?')[0] || 'this file';
    
    setFileToDelete(urlToDelete);
    setFileToDeleteName(displayFileName);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!user || !fileToDelete) return;

    try {
      // Extract URL (remove extension info if present)
      const url = fileToDelete.includes('|') ? fileToDelete.split('|')[0] : fileToDelete;
      
      // Extract file path from URL
      // Signed URLs format: https://[project].supabase.co/storage/v1/object/sign/license-documents/[path]?token=...
      // Public URLs format: https://[project].supabase.co/storage/v1/object/public/license-documents/[path]
      let fileName = '';
      
      // Try to find the path after 'license-documents'
      const licenseIndex = url.indexOf('license-documents/');
      if (licenseIndex !== -1) {
        // Extract everything after 'license-documents/'
        const pathAfterBucket = url.substring(licenseIndex + 'license-documents/'.length);
        // Remove query parameters
        fileName = pathAfterBucket.split('?')[0];
      } else {
        // Fallback: try to extract from URL parts
        const urlParts = url.split('/');
        const bucketIndex = urlParts.findIndex(part => part === 'license-documents');
        if (bucketIndex !== -1 && bucketIndex < urlParts.length - 1) {
          fileName = urlParts.slice(bucketIndex + 1).join('/').split('?')[0];
        } else {
          throw new Error('Could not extract file path from URL');
        }
      }

      // Delete from storage
      const { error: deleteError } = await supabase.storage
        .from('license-documents')
        .remove([fileName]);

      if (deleteError) {
        console.error('Storage delete error:', deleteError);
        throw deleteError;
      }

      // Update uploaded files list (compare URLs without extension info)
      const updatedFiles = uploadedFiles.filter(fileEntry => {
        const [fileUrl] = fileEntry.includes('|') ? fileEntry.split('|') : [fileEntry];
        const [deleteUrl] = fileToDelete.includes('|') ? fileToDelete.split('|') : [fileToDelete];
        return fileUrl !== deleteUrl;
      });
      setUploadedFiles(updatedFiles);

      // Update profile - store URLs with extension info
      const licenseUrlString = updatedFiles.length > 0 ? updatedFiles.join(',') : null;
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ license_url: licenseUrlString })
        .eq("user_id", user.id);

      if (updateError) throw updateError;

      // Refresh profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (profileData) {
        setProfile(profileData);
        // Reload uploaded files to ensure state is in sync
        if (profileData.license_url) {
          const urls = profileData.license_url.split(',').map((url: string) => {
            const trimmed = url.trim();
            // If URL doesn't have extension info, try to extract from URL path
            if (!trimmed.includes('|')) {
              const urlPath = trimmed.split('?')[0]; // Remove query params
              const match = urlPath.match(/\.(png|jpeg|jpg|pdf)$/i);
              const ext = match ? match[1].toLowerCase() : '';
              return trimmed + (ext ? `|${ext}` : '');
            }
            return trimmed;
          }).filter(Boolean);
          setUploadedFiles(urls);
        } else {
          setUploadedFiles([]);
        }
      }

      setMessage("File deleted successfully!");
      setShowDeleteModal(false);
      setFileToDelete(null);
      setFileToDeleteName("");
    } catch (err: any) {
      console.error("Error deleting file:", err);
      setError(err.message || "Failed to delete file. Please try again.");
      setShowDeleteModal(false);
      setFileToDelete(null);
      setFileToDeleteName("");
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
    setFileToDelete(null);
    setFileToDeleteName("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      // Geocode postcode if it has changed
      let lat: string | null = null;
      let lng: string | null = null;
      
      // Check if postcode has changed from the original profile
      const postcodeChanged = profile && formData.postcode !== profile.postcode;
      
      if (formData.postcode && postcodeChanged) {
        try {
          const geocodeResult = await geocodePostcode(
            formData.postcode,
            formData.state_licensed
          );
          if (geocodeResult.lat && geocodeResult.lng) {
            lat = geocodeResult.lat.toString();
            lng = geocodeResult.lng.toString();
          } else {
            console.warn(`Failed to geocode postcode ${formData.postcode}:`, geocodeResult.error);
          }
        } catch (error) {
          console.error("Error geocoding postcode:", error);
          // Continue without lat/lng if geocoding fails
        }
      } else if (profile && !postcodeChanged && profile.lat && profile.lng) {
        // Keep existing lat/lng if postcode hasn't changed
        lat = profile.lat;
        lng = profile.lng;
      }

      const updateData: any = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        postcode: formData.postcode || null,
        state_licensed: formData.state_licensed,
        license_number: formData.license_number,
        license_exp_date: formData.license_exp_date || null,
      };

      // Only update lat/lng if we have new values or postcode was cleared
      if (lat !== null && lng !== null) {
        updateData.lat = lat;
        updateData.lng = lng;
      } else if (postcodeChanged && !formData.postcode) {
        // Clear lat/lng if postcode was removed
        updateData.lat = null;
        updateData.lng = null;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update(updateData)
        .eq("user_id", user.id);

      if (updateError) {
        throw updateError;
      }

      // Refresh profile data
      const { data: profileData, error: fetchError } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (!fetchError && profileData) {
        setProfile(profileData);
        // Reload uploaded files
        if (profileData.license_url) {
          const urls = profileData.license_url.split(',').map((url: string) => {
            const trimmed = url.trim();
            // If URL doesn't have extension info, try to extract from URL path
            if (!trimmed.includes('|')) {
              const urlPath = trimmed.split('?')[0]; // Remove query params
              const match = urlPath.match(/\.(png|jpeg|jpg|pdf)$/i);
              const ext = match ? match[1].toLowerCase() : '';
              return trimmed + (ext ? `|${ext}` : '');
            }
            return trimmed;
          }).filter(Boolean);
          setUploadedFiles(urls);
        } else {
          setUploadedFiles([]);
        }
      }

      setMessage("Profile updated successfully!");
      setIsEditing(false);
    } catch (err: any) {
      console.error("Error updating profile:", err);
      setError(err.message || "Failed to update profile. Please try again.");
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

  const states = [
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
    "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
    "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
    "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
    "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="w-full max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        {/* Profile Details Card */}
        {profile && (
          <div className="bg-white rounded-lg shadow-md p-8 mb-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-foreground">Profile Information</h2>
              {!isEditing && (
                <button
                  onClick={handleEdit}
                  className="px-4 py-2 bg-foreground text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
                >
                  Edit Profile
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

            {isEditing ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Email - Read Only */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={profile.email}
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                    />
                    <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
                  </div>

                  {/* First Name */}
                  <div>
                    <label htmlFor="first_name" className="block text-sm font-medium text-foreground mb-2">
                      First Name
                    </label>
                    <input
                      type="text"
                      id="first_name"
                      name="first_name"
                      value={formData.first_name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                    />
                  </div>

                  {/* Last Name */}
                  <div>
                    <label htmlFor="last_name" className="block text-sm font-medium text-foreground mb-2">
                      Last Name
                    </label>
                    <input
                      type="text"
                      id="last_name"
                      name="last_name"
                      value={formData.last_name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                    />
                  </div>

                  {/* Postcode */}
                  <div>
                    <label htmlFor="postcode" className="block text-sm font-medium text-foreground mb-2">
                      Postcode
                    </label>
                    <input
                      type="text"
                      id="postcode"
                      name="postcode"
                      value={formData.postcode}
                      onChange={handleChange}
                      placeholder="12345"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                    />
                    <p className="text-xs text-gray-500 mt-1">Postcode will be geocoded to get location coordinates</p>
                  </div>

                  {/* State Licensed */}
                  <div>
                    <label htmlFor="state_licensed" className="block text-sm font-medium text-foreground mb-2">
                      State Licensed
                    </label>
                    <select
                      id="state_licensed"
                      name="state_licensed"
                      value={formData.state_licensed}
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

                  {/* License Number */}
                  <div>
                    <label htmlFor="license_number" className="block text-sm font-medium text-foreground mb-2">
                      License Number
                    </label>
                    <input
                      type="text"
                      id="license_number"
                      name="license_number"
                      value={formData.license_number}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                    />
                  </div>

                  {/* License Expiration Date */}
                  <div>
                    <label htmlFor="license_exp_date" className="block text-sm font-medium text-foreground mb-2">
                      License Expiration Date
                    </label>
                    <input
                      type="date"
                      id="license_exp_date"
                      name="license_exp_date"
                      value={formData.license_exp_date}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                    />
                  </div>

                  {/* Status - Read Only */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Status
                    </label>
                    <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                      profile.status === 'approved' ? 'bg-green-100 text-green-800' :
                      profile.status === 'rejected' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {profile.status.charAt(0).toUpperCase() + profile.status.slice(1)}
                    </span>
                  </div>
                </div>

                {/* File Upload Section */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    License Documents
                  </label>
                  <div className="space-y-4">
                    <div>
                      <input
                        type="file"
                        id="file-upload"
                        accept=".png,.jpeg,.jpg,.pdf,image/png,image/jpeg,image/jpg,application/pdf"
                        multiple
                        onChange={handleFileUpload}
                        disabled={uploading || uploadedFiles.length >= 3}
                        className="hidden"
                      />
                      <label
                        htmlFor="file-upload"
                        className={`inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg cursor-pointer transition-colors ${
                          uploading || uploadedFiles.length >= 3
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-white text-foreground hover:bg-gray-50'
                        }`}
                      >
                        <svg
                          className="w-5 h-5 mr-2"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                          />
                        </svg>
                        {uploading ? 'Uploading...' : uploadedFiles.length >= 3 ? 'Maximum 3 files' : 'Upload Files (PNG, JPEG, JPG, PDF)'}
                      </label>
                      <p className="text-xs text-gray-500 mt-1">
                        You can upload up to 3 files. Accepted formats: PNG, JPEG, JPG, PDF (max 10MB each)
                      </p>
                    </div>

                    {/* Display Uploaded Files */}
                    {uploadedFiles.length > 0 && (
                      <div className="space-y-2">
                    {uploadedFiles.map((urlWithExt, index) => {
                      const [url, fileExt] = urlWithExt.includes('|') ? urlWithExt.split('|') : [urlWithExt, ''];
                      const isImage = ['png', 'jpeg', 'jpg'].includes(fileExt?.toLowerCase() || '');
                      const fileName = url.split('/').pop()?.split('?')[0] || `File ${index + 1}`;
                          
                          return (
                            <div
                              key={index}
                              className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-gray-50"
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                {isImage ? (
                                  <img
                                    src={url}
                                    alt={fileName}
                                    className="w-12 h-12 object-cover rounded"
                                  />
                                ) : (
                                  <div className="w-12 h-12 bg-red-100 rounded flex items-center justify-center">
                                    <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                    </svg>
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-foreground truncate">
                                    {fileName}
                                  </p>
                                  <a
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-blue-600 hover:text-blue-800"
                                  >
                                    View
                                  </a>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteClick(url)}
                                className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Delete file"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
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
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="text-lg font-semibold text-foreground">{profile.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">First Name</p>
                  <p className="text-lg font-semibold text-foreground">{profile.first_name || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Last Name</p>
                  <p className="text-lg font-semibold text-foreground">{profile.last_name || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Postcode</p>
                  <p className="text-lg font-semibold text-foreground">{profile.postcode || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">State Licensed</p>
                  <p className="text-lg font-semibold text-foreground">{profile.state_licensed || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">License Number</p>
                  <p className="text-lg font-semibold text-foreground">{profile.license_number || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">License Expiration</p>
                  <p className="text-lg font-semibold text-foreground">
                    {profile.license_exp_date 
                      ? (() => {
                          // Parse date string directly to avoid timezone conversion issues
                          const dateStr = String(profile.license_exp_date).split('T')[0];
                          const [year, month, day] = dateStr.split('-');
                          return `${month}/${day}/${year}`;
                        })()
                      : "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                    profile.status === 'approved' ? 'bg-green-100 text-green-800' :
                    profile.status === 'rejected' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {profile.status.charAt(0).toUpperCase() + profile.status.slice(1)}
                  </span>
                </div>
              </div>

              {/* Display Uploaded Files in View Mode */}
              {uploadedFiles.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-foreground mb-4">License Documents</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {uploadedFiles.map((urlWithExt, index) => {
                      const [url, fileExt] = urlWithExt.includes('|') ? urlWithExt.split('|') : [urlWithExt, ''];
                      const isImage = ['png', 'jpeg', 'jpg'].includes(fileExt?.toLowerCase() || '');
                      const fileName = url.split('/').pop()?.split('?')[0] || `File ${index + 1}`;
                      
                      return (
                        <div
                          key={index}
                          className="border border-gray-200 rounded-lg overflow-hidden bg-gray-50"
                        >
                          {isImage ? (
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
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              </>
            )}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-gray-100 bg-opacity-10 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">
                  Delete File
                </h3>
                <p className="text-gray-700 mb-6">
                  Are you sure you want to delete <strong>"{fileToDeleteName}"</strong>? This action cannot be undone.
                </p>
                <div className="flex gap-4 justify-end">
                  <button
                    type="button"
                    onClick={handleDeleteCancel}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-foreground font-medium hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteConfirm}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

