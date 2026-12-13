import { useState } from 'react';
import { LanguageProvider } from './context/LanguageContext';
import { AuthModal, type CitizenUser } from './components/AuthModal';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { TrailerSection } from './components/TrailerSection';
import { ServerPillars } from './components/ServerPillars';
import { DevBlogSection } from './components/DevBlogSection';
import { BetaSection } from './components/BetaSection';
import { RulesSection } from './components/RulesSection';
import { SocialChannels } from './components/SocialChannels';
import { Footer } from './components/Footer';

const SESSION_KEY = 'ge_rp_session';

function loadSession(): CitizenUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as CitizenUser) : null;
  } catch {
    return null;
  }
}

export function App() {
  const [user, setUser] = useState<CitizenUser | null>(loadSession);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');

  const openAuth = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const handleAuthenticated = (nextUser: CitizenUser) => {
    setUser(nextUser);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSignOut = () => {
    setUser(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <LanguageProvider>
      <div className="min-h-screen bg-[#07080b] text-slate-100 flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-[#f5c518] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#07080b]"
        >
          Skip to content
        </a>

        <Navbar user={user} onOpenAuth={openAuth} onSignOut={handleSignOut} />

        <main id="main-content" className="flex-1">
          <Hero onOpenAuth={openAuth} />
          <TrailerSection />
          <ServerPillars />
          <DevBlogSection />
          <BetaSection />
          <RulesSection />
          <SocialChannels />
        </main>

        <Footer />

        <AuthModal
          open={authOpen}
          initialMode={authMode}
          onClose={() => setAuthOpen(false)}
          onAuthenticated={handleAuthenticated}
        />
      </div>
    </LanguageProvider>
  );
}

export default App;
