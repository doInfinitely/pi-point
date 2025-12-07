export default function Navbar() {
  const menuItems = [
    "How It Works",
    "What's Available",
    "Pricing",
    "FAQ",
    "Login",
    "Join Now",
  ];

  return (
    <nav className="w-full border-b border-gray-200">
      <div className="w-full max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between py-4 sm:py-5">
          {/* Logo Section */}
          <div className="flex items-center gap-3">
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
          </div>

          {/* Menu Items */}
          <div className="hidden md:flex items-center gap-6">
            {menuItems.map((item) => (
              <a
                key={item}
                href="#"
                className={
                  item === "Join Now"
                    ? "text-lg font-medium text-white bg-foreground px-4 py-2 rounded hover:opacity-90 transition-colors"
                    : "text-lg font-medium text-foreground hover:opacity-80 transition-colors"
                }
              >
                {item}
              </a>
            ))}
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden text-foreground">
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
          </button>
        </div>
      </div>
    </nav>
  );
}

