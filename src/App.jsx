import React, { useState, useEffect } from 'react';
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

export default function App() {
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
    const bookEl = document.getElementById('book');
    if (!bookEl || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setBookInView(entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(bookEl);
    return () => observer.disconnect();
  }, []);

  const agree = () => {
    setAgreed(true);
    try {
      sessionStorage.setItem('bci_agreed', 'true');
    } catch {
      /* ignore */
    }
  };

  const goBook = () => document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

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
