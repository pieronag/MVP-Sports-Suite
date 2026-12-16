"use client";
import Navbar, { VENUE_LINKS } from "./Navbar";
import VenueHero from "./VenueHero";
import BeforeAfter from "./BeforeAfter";
import AdminPreview from "./AdminPreview";
import Pricing from "./Pricing";
import IntegracionesSection from "./IntegracionesSection";
import Faq from "./Faq";
import FinalCta from "./FinalCta";
import Footer from "./Footer";
import ScrollToTop from "./ScrollToTop";

// Landing para dueños de recintos (/recintos)
export default function VenueLanding() {
  return (
    <main className="min-h-screen bg-slate-950 selection:bg-[#00df82] selection:text-slate-950">
      <Navbar links={VENUE_LINKS} cta={{ label: "Probar gratis", href: "#planes" }} />
      <VenueHero />
      <BeforeAfter />
      <AdminPreview onRegisterClick={() => {}} />
      <Pricing />
      <IntegracionesSection />
      <Faq audience="venues" />
      <FinalCta audience="venues" />
      <Footer />
      <ScrollToTop />
    </main>
  );
}
