"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Accordion from "./components/Accordion";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        // Check if user is admin
        const { data: profileData } = await supabase
          .from("profiles")
          .select("is_admin")
          .eq("user_id", user.id)
          .single();

        // Redirect to admin page if admin, otherwise to profile
        if (profileData?.is_admin) {
          router.push("/admin");
        } else {
          router.push("/profile");
        }
        return;
      }
    } catch (error) {
      console.error("Error checking user:", error);
    } finally {
      setLoading(false);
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
  const faqItems = [
    {
      question: "How does license verification work?",
      answer:
        "After you pay the $50 membership fee, you'll upload up to 3 files showing your valid PI license. Our admin team reviews each submission manually (usually within 24 hours). Once approved, your files are immediately deleted from our servers for privacy. We keep only the approval record, not your sensitive documents.",
    },
    {
      question: "What if I need to cancel?",
      answer:
        "You can cancel anytime, no questions asked. Simply log into your account and cancel your subscription. Your membership will remain active until the end of your current billing period. No refunds for partial months, but no cancellation fees either.",
    },
    {
      question: "How do payments between members work?",
      answer:
        "We don't handle any payments between members. When a host accepts your request, we connect you via email and step aside. You arrange payment terms, amounts, and methods directly with each other. This keeps your financial information private and gives you full control over your arrangements.",
    },
    {
      question: "Is my information private?",
      answer:
        "Yes. We never store exact addresses—only city/state or zip code. Your email address is hidden from other members until a host accepts your request. We don't read your messages (communication happens via standard email after introduction). License documents are deleted immediately after approval. We take privacy seriously because we understand the nature of your work.",
    },
    {
      question: "What if I have a dispute with another member?",
      answer:
        "Since all arrangements happen directly between members, disputes are handled peer-to-peer. We're a facilitator, not a booking platform or arbitrator. However, if a member violates our terms or engages in fraudulent behavior, you can report them to our admin team at support@pipointsolutions.com. We can suspend or ban members who abuse the platform.",
    },
    {
      question: "Can I list multiple properties or resources?",
      answer:
        "Absolutely. You can create unlimited listings for accommodations, equipment, vehicles, workspace, access passes, or local knowledge. Many members are both guests and hosts—requesting resources when traveling while offering their own back home. It's a true peer-to-peer network.",
    },
    {
      question: "Do I need to be a GAPPI member to join?",
      answer:
        "No. While we're proud to support the Georgia Association of Professional Private Investigators, PI Point Solutions is open to all licensed private investigators nationwide. You just need a valid PI license from any state. GAPPI members may receive special benefits—contact us for details.",
    },
  ];
  return (
    <>
      <section className="w-full bg-[#212529] py-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-4xl mx-auto text-center">
          {/* Main Heading */}
          <h1 className="text-5xl sm:text-6xl font-bold text-white mb-6 leading-tight">
            The Professional Network for
            <br />
            Professional Investigators
          </h1>

          {/* Sub-heading */}
          <p className="text-xl sm:text-2xl text-gray-300 mb-10 leading-relaxed">
            Licensed PIs helping licensed PIs with accommodations, resources, and local
            knowledge—nationwide.
          </p>

          {/* Call-to-Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <button className="w-full sm:w-auto bg-white text-foreground font-bold px-8 py-4 rounded-lg hover:opacity-90 transition-opacity">
              Join the Network - $50/year
            </button>
            <button className="w-full sm:w-auto border-2 border-white text-white font-bold px-8 py-4 rounded-lg hover:bg-white hover:text-foreground transition-colors">
              Learn More
            </button>
          </div>

          {/* Feature Indicators */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-12">
            <div className="flex items-center gap-3">
              <i className="fas fa-shield-alt text-white text-xl"></i>
              <span className="text-gray-300 text-lg">License Verified</span>
            </div>
            <div className="flex items-center gap-3">
              <i className="fas fa-lock text-white text-xl"></i>
              <span className="text-gray-300 text-lg">Private & Secure</span>
            </div>
            <div className="flex items-center gap-3">
              <i className="fas fa-handshake text-white text-xl"></i>
              <span className="text-gray-300 text-lg">Peer-to-Peer</span>
            </div>
          </div>
        </div>
      </section>

      {/* Supporting the PI Community Section */}
      <section className="w-full bg-white py-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
            Supporting the PI Community
          </h2>
          <p className="text-xl text-gray-600 mb-12">
            Working with professional investigators and their associations to build a nationwide network
          </p>

          {/* Landmark Image */}
          <div className="flex justify-center">
            <Image
              src="/land_mark.jpg"
              alt="GAPPI Logo"
              width={320}
              height={320}
              className="rounded-full w-64 h-64 sm:w-80 sm:h-80 object-cover"
            />
          </div>
        </div>
      </section>

      {/* You Know the Challenge Section */}
      <section className="w-full bg-gray-50 py-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
              You Know the Challenge
            </h2>
            <p className="text-xl text-foreground max-w-3xl mx-auto">
              Running surveillance 200 miles from home. Where do you park the van? Where do you sleep? Who has courthouse access you can borrow?
            </p>
          </div>

          {/* Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {/* Accommodations Card */}
            <div className="bg-white rounded-lg shadow-md p-6 border border-gray-100">
              <div className="mb-4">
                <i className="fas fa-bed text-foreground text-4xl"></i>
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-3">
                Accommodations
              </h3>
              <p className="text-foreground">
                Finding safe, affordable places to stay during multi-day surveillance operations in unfamiliar cities.
              </p>
            </div>

            {/* Resources Card */}
            <div className="bg-white rounded-lg shadow-md p-6 border border-gray-100">
              <div className="mb-4">
                <i className="fas fa-tools text-foreground text-4xl"></i>
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-3">
                Resources
              </h3>
              <p className="text-foreground">
                Accessing equipment, vehicles, and specialized tools when you're working outside your home territory.
              </p>
            </div>

            {/* Local Knowledge Card */}
            <div className="bg-white rounded-lg shadow-md p-6 border border-gray-100">
              <div className="mb-4">
                <i className="fas fa-map-marked-alt text-foreground text-4xl"></i>
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-3">
                Local Knowledge
              </h3>
              <p className="text-foreground">
                Connecting with local investigators who know the territory, contacts, and courthouse procedures.
              </p>
            </div>
          </div>

          {/* Bottom Banner */}
          <div className="w-full bg-[#212529] rounded-lg py-8 px-6 sm:px-12 text-center">
            <p className="text-xl text-white">
              PI Point Solutions connects you with fellow licensed investigators who can help—and lets you help them in return.
            </p>
          </div>
        </div>
      </section>

      {/* Simple, Private, Professional Section */}
      <section className="w-full bg-white py-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
              Simple, Private, Professional
            </h2>
            <p className="text-xl text-foreground">
              Three steps to join the network
            </p>
          </div>

          {/* Three Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {/* Step 1: Get Verified */}
            <div className="text-center">
              <div className="flex justify-center mb-6">
                <div className="w-16 h-16 rounded-full bg-foreground flex items-center justify-center">
                  <span className="text-white text-2xl font-bold">1</span>
                </div>
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-4">
                Get Verified
              </h3>
              <p className="text-foreground mb-6">
                Upload your PI license. We verify, then delete the files immediately after approval.
              </p>
              <div className="flex items-center justify-center gap-2 text-foreground">
                <i className="fas fa-check-circle text-green-600"></i>
                <span className="text-sm">Admin reviewed</span>
              </div>
            </div>

            {/* Step 2: Exchange Resources */}
            <div className="text-center">
              <div className="flex justify-center mb-6">
                <div className="w-16 h-16 rounded-full bg-foreground flex items-center justify-center">
                  <span className="text-white text-2xl font-bold">2</span>
                </div>
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-4">
                Exchange Resources
              </h3>
              <p className="text-foreground mb-6">
                Browse listings or create your own. Request what you need from fellow PIs.
              </p>
              <div className="flex items-center justify-center gap-2 text-foreground">
                <i className="fas fa-search text-foreground"></i>
                <span className="text-sm">Nationwide network</span>
              </div>
            </div>

            {/* Step 3: Connect Directly */}
            <div className="text-center">
              <div className="flex justify-center mb-6">
                <div className="w-16 h-16 rounded-full bg-foreground flex items-center justify-center">
                  <span className="text-white text-2xl font-bold">3</span>
                </div>
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-4">
                Connect Directly
              </h3>
              <p className="text-foreground mb-6">
                We introduce you, then step aside. You handle the rest via direct email.
              </p>
              <div className="flex items-center justify-center gap-2 text-foreground">
                <i className="fas fa-envelope text-foreground"></i>
                <span className="text-sm">Private communication</span>
              </div>
            </div>
          </div>

          {/* Bottom Banner */}
          <div className="w-full bg-gray-50 border-l-4 border-gray-200 py-6 px-6 sm:px-12">
            <p className="text-lg font-bold text-foreground">
              No booking fees. No payment processing. No middleman. Just professionals helping professionals.
            </p>
          </div>
        </div>
      </section>

      {/* Real Resources for Real Work Section */}
      <section className="w-full bg-gray-50 py-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
              Real Resources for Real Work
            </h2>
            <p className="text-xl text-foreground">
              What members are sharing across the network
            </p>
          </div>

          {/* Resource Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {/* Accommodations Card */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-home text-foreground text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Accommodations
                  </h3>
                  <p className="text-foreground">
                    Spare rooms, RV parking, couch space for overnight surveillance
                  </p>
                </div>
              </div>
            </div>

            {/* Vehicles Card */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-car text-foreground text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Vehicles
                  </h3>
                  <p className="text-foreground">
                    Surveillance vans, rental car access, inconspicuous vehicles
                  </p>
                </div>
              </div>
            </div>

            {/* Equipment Card */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-camera text-foreground text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Equipment
                  </h3>
                  <p className="text-foreground">
                    GPS trackers, cameras, recording devices, specialized gear
                  </p>
                </div>
              </div>
            </div>

            {/* Workspace Card */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-briefcase text-foreground text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Workspace
                  </h3>
                  <p className="text-foreground">
                    Office desk, meeting rooms, mail drops, interview spaces
                  </p>
                </div>
              </div>
            </div>

            {/* Access Card */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-key text-foreground text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Access
                  </h3>
                  <p className="text-foreground">
                    Courthouse parking, gym memberships, library cards, facility passes
                  </p>
                </div>
              </div>
            </div>

            {/* Local Knowledge Card */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-lightbulb text-foreground text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Local Knowledge
                  </h3>
                  <p className="text-foreground">
                    Area expertise, local contacts, courthouse procedures, case law
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Call-to-Action Button */}
          <div className="text-center">
            <button className="bg-foreground text-white font-bold px-8 py-4 rounded-lg hover:opacity-90 transition-opacity">
              See What's Available
            </button>
          </div>
        </div>
      </section>

      {/* Your Privacy. Your Terms. Your Network. Section */}
      <section className="w-full bg-white py-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
              Your Privacy. Your Terms. Your Network.
            </h2>
            <p className="text-xl text-foreground">
              Built with the discretion your work requires
            </p>
          </div>

          {/* Feature Descriptions - Two Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            {/* Left Column */}
            <div className="space-y-8">
              {/* License-Verified Members Only */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded bg-green-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    License-Verified Members Only
                  </h3>
                  <p className="text-foreground">
                    Every member provides a valid PI license. No public access. No exceptions.
                  </p>
                </div>
              </div>

              {/* We Never Process Payments */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded bg-green-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    We Never Process Payments
                  </h3>
                  <p className="text-foreground">
                    You arrange payment terms directly. We don't see your money, we don't take a cut.
                  </p>
                </div>
              </div>

              {/* License Documents Deleted */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded bg-green-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    License Documents Deleted
                  </h3>
                  <p className="text-foreground">
                    Files deleted immediately after approval. We keep approval records, not sensitive documents.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-8">
              {/* Your Location Stays Private */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded bg-green-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Your Location Stays Private
                  </h3>
                  <p className="text-foreground">
                    Exact addresses never stored. Only city/state or zip code until you choose to share.
                  </p>
                </div>
              </div>

              {/* Email-Based Communication */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded bg-green-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Email-Based Communication
                  </h3>
                  <p className="text-foreground">
                    We introduce you, then you communicate directly. We never read your messages.
                  </p>
                </div>
              </div>

              {/* Cancel Anytime */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded bg-green-100 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Cancel Anytime
                  </h3>
                  <p className="text-foreground">
                    No questions asked. No complicated process. Just simple, professional service.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Link */}
          <div className="text-center">
            <a href="#" className="text-foreground underline hover:opacity-80 transition-opacity">
              Read Our Privacy Policy
            </a>
          </div>
        </div>
      </section>

      {/* One Simple Price Section */}
      <section className="w-full bg-gray-50 py-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-2xl mx-auto">
          {/* Pricing Card */}
          <div className="rounded-lg p-8 sm:p-12">
            {/* Header */}
            <div className="text-center mb-8">
              <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
                One Simple Price
              </h2>
              <p className="text-xl text-foreground">
                No hidden fees. No surprises. Just access to the network.
              </p>
            </div>

            {/* Price Display */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
              <div className="text-center mb-8">
                <div className="text-6xl sm:text-7xl font-bold text-foreground py-6">
                  $50<span className="text-3xl sm:text-4xl">/year</span>
                </div>
              </div>

              {/* Benefits List */}
              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-3">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                  <span className="text-foreground">Unlimited searches nationwide</span>
                </div>
                <div className="flex items-center gap-3">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                  <span className="text-foreground">Unlimited requests to other members</span>
                </div>
                <div className="flex items-center gap-3">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                  <span className="text-foreground">Create unlimited listings</span>
                </div>
                <div className="flex items-center gap-3">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                  <span className="text-foreground">Access to license-verified community</span>
                </div>
                <div className="flex items-center gap-3">
                  <i className="fas fa-check text-green-600 text-xl"></i>
                  <span className="text-foreground">Direct communication with hosts</span>
                </div>
              </div>

              {/* CTA Button */}
              <div className="text-center mb-4">
                <button className="w-full sm:w-auto bg-foreground text-white font-bold px-8 py-4 rounded-lg hover:opacity-90 transition-opacity">
                  Get Started - $50/year
                </button>
              </div>

              {/* Renewal Text */}
              <p className="text-center text-sm text-foreground">
                Membership renews automatically. Cancel anytime.
              </p>
            </div>

            {/* GAPPI Members Link */}
            <div className="text-center">
              <p className="text-foreground">
                GAPPI members:{" "}
                <a href="#" className="underline hover:opacity-80 transition-opacity">
                  Contact us about member benefits
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Common Questions Section */}
      <section className="w-full bg-white py-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
              Common Questions
            </h2>
            <p className="text-xl text-foreground">
              Everything you need to know
            </p>
          </div>

          {/* Accordion */}
          <Accordion items={faqItems} />
        </div>
      </section>

      {/* Ready to Join the Network Section */}
      <section className="w-full bg-[#212529] py-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl sm:text-5xl font-bold text-white mb-6">
            Ready to Join the Network?
          </h2>
          <p className="text-xl text-white mb-10 leading-relaxed">
            Connect with licensed PIs across the country. Find the resources you need. Offer what you have.
          </p>
          <button className="bg-white text-foreground font-bold px-8 py-4 rounded-lg hover:opacity-90 transition-opacity">
            Get Started - $50/year
          </button>
        </div>
      </section>
    </>
  );
}
