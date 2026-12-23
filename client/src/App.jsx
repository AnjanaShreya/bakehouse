import { RouterProvider, useRouter } from './context/RouterContext';
import { SiteProvider } from './context/SiteContext';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import FloatingSocial from './components/layout/FloatingSocial';
import Home from './pages/Home.jsx';
import GrainsPage from './pages/GrainsPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import FaqPage from './pages/FaqPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function RouteView() {
  const { path } = useRouter();
  if (path === '/grains') return <GrainsPage />;
  if (path === '/about') return <AboutPage />;
  if (path === '/faq') return <FaqPage />;
  if (path === '/login') return <LoginPage />;
  if (path === '/admin') return <AdminPage />;
  return <Home />;
}

function Layout() {
  const { path } = useRouter();
  const isAdminRoute = path === '/admin' || path === '/login';

  return (
    <>
      {!isAdminRoute && <Header />}
      <RouteView />
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <FloatingSocial />}
    </>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <SiteProvider>
        <Layout />
      </SiteProvider>
    </RouterProvider>
  );
}
