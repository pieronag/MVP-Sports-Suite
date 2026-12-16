"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import Navbar from "../components/landing/Navbar";
import Hero from "../components/landing/Hero";
import TrustBand from "../components/landing/TrustBand";
import HowItWorks from "../components/landing/HowItWorks";
import AppFunctions from "../components/landing/AppFunctions";
import SupportedSports from "../components/landing/SupportedSports";
import FinalCta from "../components/landing/FinalCta";
import Faq from "../components/landing/Faq";
import Footer from "../components/landing/Footer";
import ScrollToTop from "../components/landing/ScrollToTop";

const RegistrationModal = dynamic(() => import("../components/landing/RegistrationModal"));

// Landing de jugadores. La de recintos vive en /recintos (components/landing/VenueLanding.tsx).
export default function Home() {
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const openRegister = () => setIsRegisterOpen(true);

  return (
    <main className="min-h-screen bg-slate-950 selection:bg-[#00df82] selection:text-slate-950">
      <Navbar onRegisterClick={openRegister} />
      <Hero onRegisterClick={openRegister} />
      <TrustBand />
      <HowItWorks />
      <AppFunctions onRegisterClick={openRegister} />
      <SupportedSports />
      <Faq audience="players" />
      <FinalCta onRegisterClick={openRegister} />
      <Footer onRegisterClick={openRegister} />
      <ScrollToTop />
      <RegistrationModal isOpen={isRegisterOpen} onClose={() => setIsRegisterOpen(false)} />
    </main>
  );
}
