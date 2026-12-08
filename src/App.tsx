import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import ExperienceSection from "./components/ExperienceSection";
import Portfolio from "./components/Portfolio";
import Footer from "./components/Footer";
import Loader from "./components/Loader";
import { useTheme } from "./hooks/useTheme";

export default function App() {
  const { theme, toggle } = useTheme();
  const [loaded, setLoaded] = useState(false);
  // The page mounts as the loader lifts, so the hero animates in on screen, not behind the curtain
  const [revealed, setRevealed] = useState(false);
  // The page stays still until the hero badge has landed
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    if (introDone) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Safety net: never leave the page locked
    const failsafe = window.setTimeout(() => setIntroDone(true), 12000);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(failsafe);
    };
  }, [introDone]);

  return (
    // reducedMotion="user" turns off transform animations for people who ask for less motion
    <MotionConfig reducedMotion="user">
      {!loaded && <Loader onLeave={() => {
            window.scrollTo(0, 0);
            setRevealed(true);
          }} onDone={() => setLoaded(true)} />}
      {revealed && (
        <div className="min-h-screen bg-bg">
          <Navbar theme={theme} onToggleTheme={toggle} />
          <main>
            <Hero onIntroDone={() => setIntroDone(true)} />
            <About />
            <ExperienceSection />
            <Portfolio />
          </main>
          <Footer />
        </div>
      )}
    </MotionConfig>
  );
}
