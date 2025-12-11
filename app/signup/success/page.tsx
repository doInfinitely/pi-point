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
  const [paymentData, setPaymentData] = useState<any>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    const verifyPayment = async () => {
      const sessionId = searchParams.get("session_id");

      if (!sessionId) {
        setError("No session ID found. Please contact support.");
        setVerifying(false);
        return;
      }

      try {
        // Verify payment and get signup data
        const response = await fetch(`/api/verify-payment?session_id=${sessionId}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to verify payment");
        }

        const { metadata, customerEmail } = data;

        if (!metadata || !customerEmail) {
          throw new Error("Invalid payment data");
        }

        setEmail(customerEmail);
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

    try {
      if (!paymentData || !paymentData.metadata) {
        throw new Error("Payment data not found");
      }

      const { metadata, customerEmail, stripeCustomerId, stripeSubscriptionId } = paymentData;

      // Create user account with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: customerEmail,
        password: password,
        options: {
          data: {
            first_name: metadata.firstName,
            last_name: metadata.lastName,
            state_licensed: metadata.state,
            license_number: metadata.licenseNumber,
            license_exp_date: metadata.licenseExpirationDate,
            stripe_customer_id: stripeCustomerId,
            stripe_subscription_id: stripeSubscriptionId,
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
                Email
              </label>
              <input
                type="email"
                id="email"
                value={email}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
              />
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

