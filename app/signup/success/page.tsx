"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

function SignupSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [email, setEmail] = useState("");
  const [paymentEmail, setPaymentEmail] = useState(""); // Email used for payment (from Stripe)
  const [originalFormEmail, setOriginalFormEmail] = useState(""); // Email from original form (metadata)
  const [sessionId, setSessionId] = useState<string | null>(null); // Store session ID for updating pending_signups
  const [paymentData, setPaymentData] = useState<any>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    const verifyPayment = async () => {
      const sessionIdParam = searchParams.get("session_id");

      if (!sessionIdParam) {
        setError("No session ID found. Please contact support.");
        setVerifying(false);
        return;
      }

      setSessionId(sessionIdParam); // Store session ID for later use

      try {
        // Verify payment and get signup data
        const response = await fetch(`/api/verify-payment?session_id=${sessionIdParam}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to verify payment");
        }

        const { metadata, customerEmail } = data;

        if (!metadata || !customerEmail) {
          throw new Error("Invalid payment data");
        }

        // Use metadata email (original form entry) as default, fallback to customerEmail
        const emailFromForm = metadata.email || customerEmail;
        setEmail(emailFromForm);
        setOriginalFormEmail(emailFromForm);
        setPaymentEmail(customerEmail); // Store the email used for payment
        setPaymentData(data);
      } catch (err: any) {
        console.error("Payment verification error:", err);
        setError(err.message || "An unexpected error occurred. Please contact support.");
      } finally {
        setVerifying(false);
      }
    };

    verifyPayment();
  }, [searchParams]);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters long");
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      setError("Please enter a valid email address");
      setLoading(false);
      return;
    }

    try {
      if (!paymentData || !paymentData.metadata) {
        throw new Error("Payment data not found");
      }

      const { metadata, customerEmail, stripeCustomerId, stripeSubscriptionId } = paymentData;

      // Use the current email state (which may have been edited by the user)
      const emailToUse = email.trim().toLowerCase();

      // Create user account with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: emailToUse,
        password: password,
        options: {
          data: {
            first_name: metadata.firstName,
            last_name: metadata.lastName,
            phone: metadata.phone || '',
            postcode: metadata.postcode || '',
            state_licensed: metadata.state,
            license_number: metadata.licenseNumber,
            license_exp_date: metadata.licenseExpirationDate,
            stripe_customer_id: stripeCustomerId,
            stripe_subscription_id: stripeSubscriptionId,
            // Include lat/lng if available from geocoding (optional - signup succeeds even if missing)
            // Only include if they are valid numeric strings to avoid database errors
            ...(metadata.lat && metadata.lng && 
                !isNaN(parseFloat(metadata.lat)) && 
                !isNaN(parseFloat(metadata.lng)) && {
              lat: metadata.lat,
              lng: metadata.lng,
            }),
          }
        }
      });

      if (authError) {
        // Check if email already exists
        const errorMsg = authError.message?.toLowerCase() || '';
        if (errorMsg.includes('already registered') || 
            errorMsg.includes('user already registered') ||
            errorMsg.includes('email address is already in use')) {
          throw new Error('This email address is already registered. Please log in instead.');
        }
        throw authError;
      }

      // Check if user was actually created
      if (!authData.user) {
        throw new Error('Failed to create user account. Please contact support.');
      }

      // Update profile with Stripe subscription info
      if (stripeCustomerId && stripeSubscriptionId) {
        const { error: updateError } = await supabase
          .from("profiles")
          .update({
            stripe_customer_id: stripeCustomerId,
            stripe_subscription_id: stripeSubscriptionId,
            subscription_status: "active",
          })
          .eq("user_id", authData.user.id);

        if (updateError) {
          console.error("Error updating profile with subscription:", updateError);
          // Don't fail the signup if this fails, just log it
        }
      }

      // Update pending_signups table if email was corrected
      if (sessionId && emailToUse !== paymentEmail) {
        try {
          const updateResponse = await fetch('/api/update-pending-signup-email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              sessionId: sessionId,
              correctedEmail: emailToUse,
            }),
          });

          if (!updateResponse.ok) {
            console.error('Failed to update pending_signups email, but account was created successfully');
            // Don't fail the signup if this fails, just log it
          }
        } catch (updateErr) {
          console.error('Error updating pending_signups email:', updateErr);
          // Don't fail the signup if this fails, just log it
        }
      }

      setSuccess(true);
    } catch (err: any) {
      console.error("Signup completion error:", err);
      setError(err.message || "An unexpected error occurred. Please contact support.");
    } finally {
      setLoading(false);
    }
  };

  if (verifying) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-foreground mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying your payment...</p>
        </div>
      </div>
    );
  }

  if (error && !paymentData) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-md p-8">
            <div className="text-center">
              <div className="mb-4">
                <i className="fas fa-exclamation-triangle text-red-600 text-5xl"></i>
              </div>
              <h2 className="text-2xl font-bold text-red-800 mb-2">Payment Verification Error</h2>
              <p className="text-red-700 mb-4">{error}</p>
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-700">
                  Need help? Contact support at{" "}
                  <a 
                    href="mailto:admin@pipointsolutions.com" 
                    className="font-semibold underline hover:text-red-900"
                  >
                    admin@pipointsolutions.com
                  </a>
                </p>
              </div>
              <div className="flex gap-4 justify-center">
                <Link
                  href="/signup"
                  className="px-6 py-3 border border-gray-300 rounded-lg text-foreground font-medium hover:bg-gray-50 transition-colors"
                >
                  Try Again
                </Link>
                <Link
                  href="/"
                  className="px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
                >
                  Go Home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-md p-8">
            <div className="text-center">
              <div className="mb-4">
                <i className="fas fa-check-circle text-green-600 text-5xl"></i>
              </div>
              <h2 className="text-2xl font-bold text-green-800 mb-2">Signup Successful!</h2>
              <p className="text-green-700 mb-4">
                Your account has been created and your subscription is active.
              </p>
              <div className="bg-green-50 rounded-lg p-4 border border-green-200 mb-6">
                <p className="text-sm font-semibold text-green-800 mb-2">Check your inbox</p>
                <p className="text-sm text-green-700">
                  We've sent a confirmation email to <strong>{email}</strong>. 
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
          </div>
        </div>
      </div>
    );
  }

  // Show password form if payment verified but account not created
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="mb-4">
            <i className="fas fa-check-circle text-green-600 text-5xl"></i>
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Payment Successful!</h1>
          <p className="text-gray-600">Create your account password to complete signup</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600 mb-2">{error}</p>
              <p className="text-sm text-red-700">
                Need help? Contact support at{" "}
                <a 
                  href="mailto:admin@pipointsolutions.com" 
                  className="font-semibold underline hover:text-red-900"
                >
                  admin@pipointsolutions.com
                </a>
              </p>
            </div>
          )}

          <form onSubmit={handleCreateAccount} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                Email Address
                <span className="text-red-600 ml-1">*</span>
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
                placeholder="Enter your email address"
              />
              {email !== paymentEmail && paymentEmail && (
                <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-sm text-amber-800">
                    <strong>⚠️ Important:</strong> Your payment was processed with email <strong className="font-mono">{paymentEmail}</strong>. 
                    If you change this email, please contact support at{" "}
                    <a 
                      href="mailto:admin@pipointsolutions.com" 
                      className="font-semibold underline hover:text-amber-900"
                    >
                      admin@pipointsolutions.com
                    </a>{" "}
                    to ensure your subscription is properly linked to your account.
                  </p>
                </div>
              )}
              {email === originalFormEmail && email !== paymentEmail && paymentEmail && (
                <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-xs text-blue-700">
                    This is the email you originally entered. If it's incorrect, please correct it now before creating your account.
                  </p>
                </div>
              )}
              <p className="mt-1 text-xs text-gray-500">
                Make sure this email is correct. You'll receive a verification email at this address to activate your account.
              </p>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
                Password
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Enter your password (min 6 characters)"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-foreground mb-2">
                Confirm Password
              </label>
              <input
                type="password"
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Confirm your password"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-6 py-3 bg-foreground text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function SignupSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-foreground mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <SignupSuccessContent />
    </Suspense>
  );
}

