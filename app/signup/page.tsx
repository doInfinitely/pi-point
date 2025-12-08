"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  const [successEmail, setSuccessEmail] = useState("");
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    phone: "",
    state: "",
    licenseNumber: "",
    licenseExpirationDate: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors([]);
    setSuccess(false);

    const errorMessages: string[] = [];

    try {
      // 1. Create user account with Supabase Auth
      // Store profile data in metadata for database trigger to use
      // The database trigger will automatically create the profile when user is created
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            first_name: formData.firstName,
            last_name: formData.lastName,
            state_licensed: formData.state,
            license_number: formData.licenseNumber,
            license_exp_date: formData.licenseExpirationDate,
          }
        }
      });

      if (authError) {
        // Check if email already exists - check both message and status
        const errorMsg = authError.message?.toLowerCase() || '';
        const errorStatus = authError.status || '';
        
        console.log('Auth error details:', { 
          message: authError.message, 
          status: authError.status, 
          name: authError.name 
        });
        
        if (errorMsg.includes('already registered') || 
            errorMsg.includes('user already registered') ||
            errorMsg.includes('email address is already in use') ||
            errorMsg.includes('user already exists') ||
            errorMsg.includes('email already confirmed') ||
            errorStatus === 422 ||
            errorStatus === 400) {
          errorMessages.push('This email address is already registered. Please use a different email or try logging in instead.');
        } else {
          errorMessages.push(`Authentication error: ${authError.message || 'Unknown error occurred'}`);
        }
        setErrors(errorMessages);
        setLoading(false);
        return;
      }

      // Check if user was actually created
      // Sometimes Supabase returns no error but also no user if email exists (security feature)
      if (!authData.user) {
        console.log('No user created but no error - likely email already exists');
        errorMessages.push('This email address is already registered. Please use a different email or try logging in instead.');
        setErrors(errorMessages);
        setLoading(false);
        return;
      }

      // 2. Profile will be created by database trigger automatically
      // If email confirmation is disabled and session exists, trigger creates profile immediately
      // If email confirmation is enabled, trigger creates profile when user confirms email

      // 3. Success - show success message
      setSuccessEmail(formData.email);
      setSuccess(true);
      // Reset form
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        phone: "",
        state: "",
        licenseNumber: "",
        licenseExpirationDate: "",
      });
    } catch (err: any) {
      console.error("Signup error:", err);
      errorMessages.push(err.message || "An unexpected error occurred during signup. Please try again.");
      setErrors(errorMessages);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };



  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Join PI Point Solutions</h1>
          <p className="text-gray-600">Create your account to join the network</p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-lg shadow-md p-8">
          {success && (
            <div className="mb-6 p-6 bg-green-50 border border-green-200 rounded-lg text-center">
              <div className="mb-4">
                <i className="fas fa-envelope-open-text text-green-600 text-5xl"></i>
              </div>
              <h2 className="text-2xl font-bold text-green-800 mb-2">Signup Successful!</h2>
              <p className="text-green-700 mb-4">
                Your account has been created successfully.
              </p>
              <div className="bg-white rounded-lg p-4 border border-green-200">
                <p className="text-sm font-semibold text-green-800 mb-2">Check your inbox</p>
                <p className="text-sm text-green-700">
                  We've sent a confirmation email to <strong>{successEmail}</strong>. 
                  Please check your inbox and click the confirmation link to verify your account.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  href="/login"
                  className="inline-block px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
                >
                  Go to Login
                </Link>
              </div>
            </div>
          )}
          {errors.length > 0 && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm font-semibold text-red-800 mb-2">Please fix the following errors:</p>
              <ul className="list-disc list-inside space-y-1">
                {errors.map((error, index) => (
                  <li key={index} className="text-sm text-red-600">
                    {error}
                    {error.includes('already registered') && (
                      <span className="ml-2">
                        <Link href="/login" className="text-red-700 underline hover:text-red-900">
                          Go to Login
                        </Link>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!success && (
            <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium text-foreground mb-2">
                  First Name
                </label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                />
              </div>
              <div>
                <label htmlFor="lastName" className="block text-sm font-medium text-foreground mb-2">
                  Last Name
                </label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                Email
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
                Password
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
              />
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-foreground mb-2">
                Phone
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
                placeholder="(555) 123-4567"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
              />
            </div>

            {/* State(s) Licensed */}
            <div>
              <label htmlFor="state" className="block text-sm font-medium text-foreground mb-2">
                State(s) Licensed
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
                <option value="AL">Alabama</option>
                <option value="AK">Alaska</option>
                <option value="AZ">Arizona</option>
                <option value="AR">Arkansas</option>
                <option value="CA">California</option>
                <option value="CO">Colorado</option>
                <option value="CT">Connecticut</option>
                <option value="DE">Delaware</option>
                <option value="FL">Florida</option>
                <option value="GA">Georgia</option>
                <option value="HI">Hawaii</option>
                <option value="ID">Idaho</option>
                <option value="IL">Illinois</option>
                <option value="IN">Indiana</option>
                <option value="IA">Iowa</option>
                <option value="KS">Kansas</option>
                <option value="KY">Kentucky</option>
                <option value="LA">Louisiana</option>
                <option value="ME">Maine</option>
                <option value="MD">Maryland</option>
                <option value="MA">Massachusetts</option>
                <option value="MI">Michigan</option>
                <option value="MN">Minnesota</option>
                <option value="MS">Mississippi</option>
                <option value="MO">Missouri</option>
                <option value="MT">Montana</option>
                <option value="NE">Nebraska</option>
                <option value="NV">Nevada</option>
                <option value="NH">New Hampshire</option>
                <option value="NJ">New Jersey</option>
                <option value="NM">New Mexico</option>
                <option value="NY">New York</option>
                <option value="NC">North Carolina</option>
                <option value="ND">North Dakota</option>
                <option value="OH">Ohio</option>
                <option value="OK">Oklahoma</option>
                <option value="OR">Oregon</option>
                <option value="PA">Pennsylvania</option>
                <option value="RI">Rhode Island</option>
                <option value="SC">South Carolina</option>
                <option value="SD">South Dakota</option>
                <option value="TN">Tennessee</option>
                <option value="TX">Texas</option>
                <option value="UT">Utah</option>
                <option value="VT">Vermont</option>
                <option value="VA">Virginia</option>
                <option value="WA">Washington</option>
                <option value="WV">West Virginia</option>
                <option value="WI">Wisconsin</option>
                <option value="WY">Wyoming</option>
              </select>
            </div>

            {/* License Information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="licenseNumber" className="block text-sm font-medium text-foreground mb-2">
                  License Number
                </label>
                <input
                  type="text"
                  id="licenseNumber"
                  name="licenseNumber"
                  value={formData.licenseNumber}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                />
              </div>
              <div>
                <label htmlFor="licenseExpirationDate" className="block text-sm font-medium text-foreground mb-2">
                  License Expiration Date
                </label>
                <input
                  type="date"
                  id="licenseExpirationDate"
                  name="licenseExpirationDate"
                  value={formData.licenseExpirationDate}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex gap-4 pt-4">
              <a
                href="/"
                className="flex-1 px-6 py-3 border border-gray-300 rounded-lg text-foreground font-medium hover:bg-gray-50 transition-colors text-center"
              >
                Cancel
              </a>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Creating Account..." : "Join"}
              </button>
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
}

