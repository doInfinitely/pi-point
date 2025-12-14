"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Helper function to check if a path is active
  const isActive = (path: string) => {
    if (path === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(path);
  };

  useEffect(() => {
    checkUser();
    
    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        checkAdminStatus(session.user.id);
      } else {
        setIsAdmin(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkUser = async () => {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);
      if (currentUser) {
        await checkAdminStatus(currentUser.id);
      }
    } catch (error) {
      console.error("Error checking user:", error);
    } finally {
      setLoading(false);
    }
  };

  const checkAdminStatus = async (userId: string) => {
    try {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("user_id", userId)
        .single();
      
      setIsAdmin(profileData?.is_admin || false);
    } catch (error) {
      console.error("Error checking admin status:", error);
      setIsAdmin(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setIsAdmin(false);
      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const menuItems = [
    "How It Works",
    "What's Available",
    "Pricing",
    "FAQ",
  ];

  return (
    <nav className="w-full border-b border-gray-200">
      <div className="w-full max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between py-4 sm:py-5">
          {/* Logo Section */}
          <Link href="/" className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 rounded bg-foreground cursor-pointer">
              <i className="fas fa-handshake text-2xl text-white"></i>
            </div>
            <div className="flex flex-col">
              <h1 className="text-2xl font-semibold text-foreground">
                PI Point Solutions
              </h1>
              <p className="text-xs text-foreground">
                By Pls, for Pls
              </p>
            </div>
          </Link>

          {/* Menu Items */}
          <div className="hidden md:flex items-center gap-6">
            {loading ? (
              <div className="text-lg text-foreground">Loading...</div>
            ) : user ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className={`text-lg font-medium transition-colors ${
                      isActive("/admin")
                        ? "text-foreground border-b-2 border-foreground pb-0"
                        : "text-foreground hover:opacity-80"
                    }`}
                  >
                    Manage
                  </Link>
                )}
                {!isAdmin && (
                  <Link
                    href="/search"
                    className={`text-lg font-medium transition-colors ${
                      isActive("/search")
                        ? "text-foreground border-b-2 border-foreground pb-0"
                        : "text-foreground hover:opacity-80"
                    }`}
                  >
                    Search
                  </Link>
                )}
                {!isAdmin && (
                  <Link
                    href="/listings"
                    className={`text-lg font-medium transition-colors ${
                      isActive("/listings")
                        ? "text-foreground border-b-2 border-foreground pb-0"
                        : "text-foreground hover:opacity-80"
                    }`}
                  >
                    Listings
                  </Link>
                )}
                {!isAdmin && (
                  <Link
                    href="/profile"
                    className={`text-lg font-medium transition-colors ${
                      isActive("/profile")
                        ? "text-foreground border-b-2 border-foreground pb-0"
                        : "text-foreground hover:opacity-80"
                    }`}
                  >
                    Profile
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="text-lg font-medium text-white bg-foreground px-4 py-2 rounded hover:opacity-90 transition-colors"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                {menuItems.map((item) => (
                  <a
                    key={item}
                    href="#"
                    className="text-lg font-medium text-foreground hover:opacity-80 transition-colors"
                  >
                    {item}
                  </a>
                ))}
                <Link
                  href="/login"
                  className={`text-lg font-medium transition-colors ${
                    isActive("/login")
                      ? "text-foreground border-b-2 border-foreground pb-0"
                      : "text-foreground hover:opacity-80"
                  }`}
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="text-lg font-medium text-white bg-foreground px-4 py-2 rounded hover:opacity-90 transition-colors"
                >
                  Join Now
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button 
            className="md:hidden text-foreground"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? (
              <svg
                className="w-6 h-6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            ) : (
              <svg
                className="w-6 h-6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M4 6h16M4 12h16M4 18h16"></path>
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 py-4">
            {loading ? (
              <div className="px-6 py-2 text-foreground">Loading...</div>
            ) : user ? (
              <div className="flex flex-col gap-4 px-6">
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`text-lg font-medium transition-colors ${
                      isActive("/admin")
                        ? "text-foreground border-b-2 border-foreground pb-0"
                        : "text-foreground hover:opacity-80"
                    }`}
                  >
                    Manage
                  </Link>
                )}
                {!isAdmin && (
                  <Link
                    href="/search"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`text-lg font-medium transition-colors ${
                      isActive("/search")
                        ? "text-foreground border-b-2 border-foreground pb-0"
                        : "text-foreground hover:opacity-80"
                    }`}
                  >
                    Search
                  </Link>
                )}
                {!isAdmin && (
                  <Link
                    href="/listings"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`text-lg font-medium transition-colors ${
                      isActive("/listings")
                        ? "text-foreground border-b-2 border-foreground pb-0"
                        : "text-foreground hover:opacity-80"
                    }`}
                  >
                    Listings
                  </Link>
                )}
                {!isAdmin && (
                  <Link
                    href="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`text-lg font-medium transition-colors ${
                      isActive("/profile")
                        ? "text-foreground border-b-2 border-foreground pb-0"
                        : "text-foreground hover:opacity-80"
                    }`}
                  >
                    Profile
                  </Link>
                )}
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="text-lg font-medium text-white bg-foreground px-4 py-2 rounded hover:opacity-90 transition-colors text-left"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4 px-6">
                {menuItems.map((item) => (
                  <a
                    key={item}
                    href="#"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-lg font-medium text-foreground hover:opacity-80 transition-colors"
                  >
                    {item}
                  </a>
                ))}
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`text-lg font-medium transition-colors ${
                    isActive("/login")
                      ? "text-foreground border-b-2 border-foreground pb-0"
                      : "text-foreground hover:opacity-80"
                  }`}
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-lg font-medium text-white bg-foreground px-4 py-2 rounded hover:opacity-90 transition-colors text-center"
                >
                  Join Now
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}

