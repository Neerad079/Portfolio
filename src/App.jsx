import { useEffect } from 'react';
import ParticleField from './components/ParticleField';
import { initSmoothScroll, destroySmoothScroll } from './lib/scroll';
import { initReveal } from './lib/reveal';
import Loader from './components/site/Loader';
import Nav from './components/site/Nav';
import Hero from './components/site/Hero';
import About from './components/site/About';
import Experience from './components/site/Experience';
import Architecture from './components/site/Architecture';
import Work from './components/site/Work';
import Toolkit from './components/site/Toolkit';
import Education from './components/site/Education';
import Contact from './components/site/Contact';
import Footer from './components/site/Footer';

export default function App() {
  useEffect(() => {
    initSmoothScroll();
    const stopReveal = initReveal();
    return () => {
      stopReveal();
      destroySmoothScroll();
    };
  }, []);

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <ParticleField />
      <Loader />
      <Nav />
      <main id="main-content">
        <Hero />
        <About />
        <Experience />
        <Architecture />
        <Work />
        <Toolkit />
        <Education />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
