import React from 'react';
import { RouterProvider, useRouter } from './context/RouterContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { isProfileComplete } from './utils/profile';
import { ProfileSetup } from './pages/ProfileSetup';
import { LanguageProvider } from './context/LanguageContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { MobileNav } from './components/MobileNav';
import { Home } from './pages/Home';
import { Browse } from './pages/Browse';
import { ListingDetail } from './pages/ListingDetail';
import { SignIn } from './pages/SignIn';
import { SellerProfile } from './pages/SellerProfile';

import { PostListing } from './pages/PostListing';
import { MyListings } from './pages/MyListings';
import { Favorites } from './pages/Favorites';
import { Account } from './pages/Account';
import { Admin } from './pages/Admin';

function AppContent() {
  const { path, navigate } = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  // New customers must give a name and area before using the site.
  React.useEffect(() => {
    if (authLoading || !isAuthenticated || !user) return;
    if (user.role !== 'user' || isProfileComplete(user)) return;
    if (path === '/welcome' || path === '/signin' || path === '/admin/login') return;
    navigate('/welcome?redirect=' + encodeURIComponent(path));
  }, [authLoading, isAuthenticated, user, path]);

  // Match routes
  const listingMatch = path.match(/^\/listing\/([^/?#]+)/);
  const sellerMatch = path.match(/^\/seller\/([^/?#]+)/);

  let pageContent: React.ReactNode = null;

  if (listingMatch) {
    pageContent = <ListingDetail id={listingMatch[1]} />;
  } else if (sellerMatch) {
    pageContent = <SellerProfile id={sellerMatch[1]} />;
  } else if (path === '/admin/login') {
    pageContent = <SignIn mode="admin" />;
  } else if (path === '/admin' || path.startsWith('/admin/')) {
    pageContent = <Admin />;
  } else if (path === '/welcome') {
    pageContent = <ProfileSetup />;
  } else if (path === '/post') {
    pageContent = <PostListing />;
  } else if (path === '/my/listings') {
    pageContent = <MyListings />;
  } else if (path === '/my/favorites') {
    pageContent = <Favorites />;
  } else if (path === '/account') {
    pageContent = <Account />;
  } else if (path === '/browse') {
    pageContent = <Browse />;
  } else if (path === '/signin') {
    pageContent = <SignIn />;
  } else if (path === '/' || path === '') {
    pageContent = <Home />;
  } else {
    // Fallback 404 or redirect
    pageContent = <Browse />;
  }

  // Hide header & footer on dedicated sign in screen for minimal distraction
  const isSignInScreen = path === '/signin' || path === '/admin/login' || path === '/welcome';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans antialiased selection:bg-emerald-500 selection:text-white">
      {!isSignInScreen && <Header />}
      {!isSignInScreen && (
        <div className="h-[132px] md:h-[88px] flex-shrink-0" aria-hidden="true" />
      )}
      <main className="flex-1">{pageContent}</main>
      {!isSignInScreen && <Footer />}
      <MobileNav />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <RouterProvider>
          <AppContent />
        </RouterProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
