import React, { useState, useEffect, useCallback } from 'react';
import { LangProvider } from './context/LangContext';
import BCIDisclaimerModal from './components/BCIDisclaimerModal';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import ConsultOptions from './components/ConsultOptions';
import PracticeAreas from './components/PracticeAreas';
import BookingSection from './components/BookingSection';
import AboutSection from './components/AboutSection';
import ChamberLocation from './components/ChamberLocation';
import FAQSection from './components/FAQSection';
import Footer from './components/Footer';
import ClientPortal from './components/ClientPortal';
import LawyerDashboard from './components/LawyerDashboard';

function readRouteFromHash() {
  if (typeof window === 'undefined') return 'home';
  const h = window.location.hash.replace(/^#\/?/, '').toLowerCase().trim();
  if (h === 'portal' || h.startsWith('portal?') || h.startsWith('p=')) return 'portal';
  if (h === 'admin' || h.startsWith('admin?')) return 'admin';
  return 'home';
}

function AppContent() {
  const [route, setRoute] = useState(readRouteFromHash);
  const [agreed, setAgreed] = useState(() => {
    try {
      return sessionStorage.getItem('bci_agreed') === 'true';
    } catch {
      return false;
    }
  });
  const [mode, setMode] = useState('chamber');
  const [category, setCategory] = useState('property-land');
  const [bookTrigger, setBookTrigger] = useState(0);
  const [bookInView, setBookInView] = useState(false);

  useEffect(() => {
    const syncRoute = () => {
      const next = readRouteFromHash();
      setRoute(next);
      if (next === 'portal' || next === 'admin') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  useEffect(() => {
    if (route !== 'home') {
      setBookInView(false);
      return;
    }
    const bookEl = document.getElementById('book');
    if (!bookEl || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setBookInView(entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(bookEl);
    return () => observer.disconnect();
  }, [route]);

  const goHome = useCallback(() => {
    if (typeof window !== 'undefined') {
      if (window.location.hash) {
        window.history.pushState(null, '', window.location.pathname + window.location.search);
      }
      setRoute('home');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const agree = () => {
    setAgreed(true);
    try {
      sessionStorage.setItem('bci_agreed', 'true');
    } catch {
      /* ignore */
    }
  };

  const goBook = () =>
    document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const selectMode = (m) => {
    setMode(m);
    setBookTrigger((n) => n + 1);
    goBook();
  };

  const selectArea = (id) => {
    setCategory(id);
    setBookTrigger((n) => n + 1);
    goBook();
  };

  if (route === 'portal') {
    return <ClientPortal onBack={goHome} />;
  }

  if (route === 'admin') {
    return <LawyerDashboard onBack={goHome} />;
  }

  return (
    <>
      <BCIDisclaimerModal isOpen={!agreed} onAgree={agree} />
      <Header />
      <main>
        <HeroSection onSelectMode={selectMode} />
        <ConsultOptions onSelectMode={selectMode} />
        <PracticeAreas selectedCategory={category} onSelectPracticeArea={selectArea} />
        <BookingSection
          consultationMode={mode}
          setConsultationMode={setMode}
          selectedCategory={category}
          setSelectedCategory={setCategory}
          bookTrigger={bookTrigger}
        />
        <AboutSection />
        <ChamberLocation />
        <FAQSection />
      </main>
      <Footer onQuickBook={selectMode} showMobileBar={agreed && !bookInView} />
    </>
  );
}

export default function App() {
  return (
    <LangProvider>
      <AppContent />
    </LangProvider>
  );
}
