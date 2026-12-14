import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { LanguageProvider } from './context/LanguageContext';
import { AnnouncementBanner } from './components/AnnouncementBanner';
import { AuthModal, type CitizenUser } from './components/AuthModal';
import { Navbar, type AppRoute } from './components/Navbar';
import { Hero } from './components/Hero';
import { TrailerSection } from './components/TrailerSection';
import { ServerPillars } from './components/ServerPillars';
import { DevBlogSection } from './components/DevBlogSection';
import { BetaSection } from './components/BetaSection';
import { SocialChannels } from './components/SocialChannels';
import { Footer } from './components/Footer';
import { ShopPage } from './components/shop/ShopPage';
import { CheckoutPage } from './components/shop/CheckoutPage';
import { OrderConfirmationPage } from './components/shop/OrderConfirmationPage';
import { PurchaseHistoryPage } from './components/shop/PurchaseHistoryPage';

const AdminDashboardPage = lazy(() =>
  import('./components/admin/AdminDashboardPage').then((mod) => ({
    default: mod.AdminDashboardPage,
  }))
);
import { fetchShopCatalog, type CartItem, type ShopProduct } from './config/shop';
import {
  apiFetchMe,
  apiFetchPublicSiteContent,
  apiLogout,
  type ApiPaymentRuntime,
  type ApiPlayerProfile,
  type PublicSiteContent,
} from './lib/api';

const LEGACY_SESSION_KEY = 'ge_rp_session';
const LEGACY_CART_KEY = 'ge_rp_shop_cart';

interface ParsedLocationState {
  route: AppRoute;
  orderId: string | null;
}

function getUserCartKey(userId: string): string {
  return `ge_rp_shop_cart:${userId}`;
}

function loadUserCart(userId: string): CartItem[] {
  try {
    const raw = localStorage.getItem(getUserCartKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        typeof item?.productId === 'string' &&
        typeof item?.quantity === 'number' &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

function saveUserCart(userId: string, items: CartItem[]): void {
  try {
    localStorage.setItem(getUserCartKey(userId), JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

function mergeCartItem(items: CartItem[], productId: string, qty = 1): CartItem[] {
  const cleanQty = Math.min(10, Math.max(1, qty));
  const existing = items.find((item) => item.productId === productId);
  if (existing) {
    return items.map((item) =>
      item.productId === productId
        ? { ...item, quantity: Math.min(10, item.quantity + cleanQty) }
        : item
    );
  }
  return [...items, { productId, quantity: cleanQty }];
}

function parseLocation(): ParsedLocationState {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const lower = path.toLowerCase();

  if (lower === '/admin' || lower.startsWith('/admin/')) {
    return { route: 'admin', orderId: null };
  }
  if (lower === '/shop/checkout') {
    return { route: 'checkout', orderId: null };
  }
  const orderDetailMatch = /^\/shop\/orders\/([a-z0-9_-]+)$/i.exec(path);
  if (orderDetailMatch) {
    return { route: 'order-detail', orderId: orderDetailMatch[1] };
  }
  if (lower === '/orders' || lower === '/shop/orders') {
    return { route: 'orders', orderId: null };
  }
  if (lower === '/shop') {
    return { route: 'shop', orderId: null };
  }
  return { route: 'home', orderId: null };
}

export function App() {
  const [user, setUser] = useState<CitizenUser | null>(null);
  const [profile, setProfile] = useState<ApiPlayerProfile | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');

  const initialLoc = parseLocation();
  const [route, setRoute] = useState<AppRoute>(initialLoc.route);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(initialLoc.orderId);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [pendingCartAdd, setPendingCartAdd] = useState<{
    productId: string;
    quantity: number;
  } | null>(null);
  const [catalogCache, setCatalogCache] = useState<ShopProduct[]>([]);
  const [paymentRuntime, setPaymentRuntime] = useState<ApiPaymentRuntime | null>(null);
  const [siteContent, setSiteContent] = useState<PublicSiteContent>({
    announcements: [],
    overrides: {},
  });

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiFetchMe();
      setUser(res.user);
      setProfile(res.profile);
      setCart(res.user ? loadUserCart(res.user.id) : []);
      if (!res.user) {
        setCartOpen(false);
      }
    } catch {
      setUser(null);
      setProfile(null);
      setCart([]);
      setCartOpen(false);
    }
  }, []);

  const refreshPublicSiteContent = useCallback(async () => {
    try {
      const content = await apiFetchPublicSiteContent();
      setSiteContent(content);
    } catch {
      // Preserve defaults gracefully if content endpoint unavailable
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_SESSION_KEY);
      localStorage.removeItem(LEGACY_CART_KEY);
    } catch {
      // Ignore storage access errors
    }

    void refreshSession();
    void refreshPublicSiteContent();
  }, [refreshSession, refreshPublicSiteContent]);

  useEffect(() => {
    if (
      (route === 'checkout' || (user !== null && cart.length > 0 && route !== 'home')) &&
      catalogCache.length === 0
    ) {
      void fetchShopCatalog('ready')
        .then((res) => {
          setCatalogCache(res.products);
          setPaymentRuntime(res.paymentRuntime);
        })
        .catch(() => {
          // Handled inside individual page states
        });
    }
  }, [route, user, cart.length, catalogCache.length]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseLocation();
      setRoute(next.route);
      setActiveOrderId(next.orderId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback(
    (nextRoute: AppRoute, sectionOrOrderId?: string) => {
      let targetUrl = '/';
      if (nextRoute === 'admin') {
        targetUrl = '/admin';
      } else if (nextRoute === 'shop') {
        targetUrl = '/shop';
      } else if (nextRoute === 'checkout') {
        targetUrl = '/shop/checkout';
      } else if (nextRoute === 'orders') {
        targetUrl = '/orders';
      } else if (nextRoute === 'order-detail' && sectionOrOrderId) {
        targetUrl = `/shop/orders/${encodeURIComponent(sectionOrOrderId)}`;
      } else if (nextRoute === 'home' && sectionOrOrderId) {
        targetUrl = `/#${sectionOrOrderId}`;
      }

      if (window.location.pathname + window.location.hash !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
      }

      setRoute(nextRoute);
      setActiveOrderId(nextRoute === 'order-detail' ? sectionOrOrderId ?? null : null);

      if (nextRoute !== 'admin') {
        void refreshPublicSiteContent();
      }

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (nextRoute === 'home' && sectionOrOrderId) {
            const el = document.getElementById(sectionOrOrderId);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth' });
              return;
            }
          }
          window.scrollTo({ top: 0, behavior: 'auto' });
        });
      });
    },
    [refreshPublicSiteContent]
  );

  const handleBannerRoute = useCallback(
    (href: string) => {
      if (href === '/shop') {
        navigate('shop');
      } else if (href.startsWith('#')) {
        navigate('home', href.slice(1));
      } else if (href === '/orders') {
        navigate('orders');
      } else {
        navigate('home');
      }
    },
    [navigate]
  );

  const handleCatalogLoaded = useCallback(
    (products: ShopProduct[], runtime: ApiPaymentRuntime) => {
      setCatalogCache(products);
      setPaymentRuntime(runtime);
    },
    []
  );

  const openAuth = useCallback((mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setAuthOpen(true);
  }, []);

  const addToCart = useCallback(
    (product: ShopProduct, qty = 1) => {
      if (!user) {
        setPendingCartAdd({ productId: product.id, quantity: qty });
        openAuth('login');
        return;
      }
      setCart((prev) => {
        const next = mergeCartItem(prev, product.id, qty);
        saveUserCart(user.id, next);
        return next;
      });
    },
    [user, openAuth]
  );

  const updateCartQty = useCallback(
    (productId: string, nextQty: number) => {
      if (!user) return;
      setCart((prev) => {
        const next =
          nextQty <= 0
            ? prev.filter((item) => item.productId !== productId)
            : prev.map((item) =>
                item.productId === productId
                  ? { ...item, quantity: Math.min(10, nextQty) }
                  : item
              );
        saveUserCart(user.id, next);
        return next;
      });
    },
    [user]
  );

  const removeCartItem = useCallback(
    (productId: string) => {
      if (!user) return;
      setCart((prev) => {
        const next = prev.filter((item) => item.productId !== productId);
        saveUserCart(user.id, next);
        return next;
      });
    },
    [user]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    if (user) {
      saveUserCart(user.id, []);
    }
  }, [user]);

  const cartCount = useMemo(
    () => (user ? cart.reduce((sum, item) => sum + item.quantity, 0) : 0),
    [user, cart]
  );

  const handleAuthenticated = (
    nextUser: CitizenUser,
    nextProfile?: ApiPlayerProfile | null
  ) => {
    setUser(nextUser);
    if (nextProfile !== undefined) {
      setProfile(nextProfile);
    }
    let nextCart = loadUserCart(nextUser.id);
    if (pendingCartAdd) {
      nextCart = mergeCartItem(nextCart, pendingCartAdd.productId, pendingCartAdd.quantity);
      saveUserCart(nextUser.id, nextCart);
      setPendingCartAdd(null);
      setCartOpen(true);
    }
    setCart(nextCart);
  };

  const handleSignOut = () => {
    setUser(null);
    setProfile(null);
    setCart([]);
    setCartOpen(false);
    setPendingCartAdd(null);
    void apiLogout().catch(() => {
      // Cookie cleared best-effort
    });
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

        <Navbar
          user={user}
          currentRoute={route}
          cartCount={cartCount}
          onNavigate={navigate}
          onOpenCart={() => {
            if (route !== 'shop') navigate('shop');
            setCartOpen(true);
          }}
          onOpenAuth={openAuth}
          onSignOut={handleSignOut}
        />

        {route !== 'admin' && siteContent.announcements.length > 0 && (
          <AnnouncementBanner
            announcements={siteContent.announcements}
            onNavigateRoute={handleBannerRoute}
          />
        )}

        <main id="main-content" className="flex-1">
          {route === 'admin' ? (
            <Suspense
              fallback={
                <div className="min-h-screen bg-[#07080b] pt-28 px-4 flex items-start justify-center">
                  <div className="h-40 w-full max-w-5xl rounded-2xl border border-white/10 bg-[#0d1017] animate-pulse" />
                </div>
              }
            >
              <AdminDashboardPage
                user={user}
                onNavigateHome={() => navigate('home')}
                onNavigateShop={() => navigate('shop')}
                onOpenAuth={openAuth}
                onRefreshSession={refreshSession}
              />
            </Suspense>
          ) : route === 'shop' ? (
            <ShopPage
              user={user}
              cart={cart}
              catalogCache={catalogCache}
              cartOpen={cartOpen}
              onSetCartOpen={setCartOpen}
              onAddToCart={addToCart}
              onUpdateCartQty={updateCartQty}
              onRemoveCartItem={removeCartItem}
              onClearCart={clearCart}
              onNavigateHome={() => navigate('home')}
              onOpenCheckout={() => navigate('checkout')}
              onOpenOrders={() => navigate('orders')}
              onCatalogLoaded={handleCatalogLoaded}
              onOpenAuth={openAuth}
              noticeHeadlineOverride={siteContent.overrides['shop.noticeHeadline']}
            />
          ) : route === 'checkout' ? (
            <CheckoutPage
              user={user}
              profile={profile}
              cart={cart}
              products={catalogCache}
              paymentRuntime={paymentRuntime}
              onBackToShop={() => navigate('shop')}
              onOrderCreated={(orderId) => {
                clearCart();
                navigate('order-detail', orderId);
              }}
              onOpenAuth={openAuth}
              onOpenOrders={() => navigate('orders')}
            />
          ) : route === 'orders' ? (
            <PurchaseHistoryPage
              user={user}
              profile={profile}
              onProfileUpdated={(nextProfile, nextUser) => {
                setProfile(nextProfile);
                if (nextUser) setUser(nextUser);
              }}
              onOpenOrder={(orderId) => navigate('order-detail', orderId)}
              onBackToShop={() => navigate('shop')}
              onOpenAuth={openAuth}
            />
          ) : route === 'order-detail' && activeOrderId ? (
            <OrderConfirmationPage
              orderId={activeOrderId}
              user={user}
              onBackToShop={() => navigate('shop')}
              onOpenHistory={() => navigate('orders')}
              onOpenAuth={openAuth}
            />
          ) : (
            <>
              <Hero
                onOpenAuth={openAuth}
                betaPillOverride={siteContent.overrides['hero.betaPill']}
              />
              <TrailerSection />
              <ServerPillars />
              <DevBlogSection devBlogOverrides={siteContent.devBlogOverrides} />
              <BetaSection
                entryTitleOverride={siteContent.overrides['beta.entryTitle']}
              />
              <SocialChannels />
            </>
          )}
        </main>

        <Footer currentRoute={route} onNavigate={navigate} />

        <AuthModal
          open={authOpen}
          initialMode={authMode}
          onClose={() => {
            setAuthOpen(false);
            setPendingCartAdd(null);
          }}
          onAuthenticated={handleAuthenticated}
        />
      </div>
    </LanguageProvider>
  );
}

export default App;
