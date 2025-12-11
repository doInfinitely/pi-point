export default function Footer() {
  return (
    <footer className="w-full bg-[#1a1e24] text-white">
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-12">
        <div className="grid grid-cols-12 gap-8">
          {/* Left Column - PI Point Solutions */}
          <div className="col-span-12 md:col-span-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-12 h-12 rounded bg-gray-700">
                <i className="fas fa-handshake text-white text-xl"></i>
              </div>
              <h3 className="text-xl font-bold text-white">PI Point Solutions</h3>
            </div>
            <p className="text-gray-400 mb-4">
              The professional network for licensed private investigators. We connect you—you handle the rest.
            </p>
            <p className="text-gray-500 text-sm">
              PI Point Solutions is a professional network for licensed private investigators. We do not process payments, broker accommodations, or provide investigative services.
            </p>
          </div>

          {/* Middle Column - Platform */}
          <div className="col-span-12 md:col-span-3">
            <h4 className="text-lg font-bold text-white mb-4">Platform</h4>
            <ul className="space-y-2">
              <li>
                <a href="#" className="text-white hover:text-gray-300 transition-colors">
                  The Reality
                </a>
              </li>
              <li>
                <a href="#" className="text-white hover:text-gray-300 transition-colors">
                  The Solution
                </a>
              </li>
              <li>
                <a href="#" className="text-white hover:text-gray-300 transition-colors">
                  Real Stories
                </a>
              </li>
              <li>
                <a href="#" className="text-white hover:text-gray-300 transition-colors">
                  Join
                </a>
              </li>
            </ul>
          </div>

          {/* Right Column - Legal */}
          <div className="col-span-12 md:col-span-3">
            <h4 className="text-lg font-bold text-white mb-4">Legal</h4>
            <ul className="space-y-2">
              <li>
                <a href="#" className="text-white hover:text-gray-300 transition-colors">
                  About
                </a>
              </li>
              <li>
                <a href="#" className="text-white hover:text-gray-300 transition-colors">
                  Terms of Service
                </a>
              </li>
              <li>
                <a href="#" className="text-white hover:text-gray-300 transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#" className="text-white hover:text-gray-300 transition-colors">
                  Contact
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-gray-700">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Copyright */}
            <p className="text-gray-400 text-sm">
              © 2024 PI Point Solutions. All rights reserved.
            </p>

            {/* Security Indicators */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                <i className="fas fa-lock"></i>
                <span>Secured by Stripe</span>
              </div>
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                <i className="fas fa-shield-alt"></i>
                <span>SSL Encrypted</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

