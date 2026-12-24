import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Header from './components/Header';
import Footer from './components/Footer';
import ScrollUpWrapper from './components/ScrollUpWrapper';
import ProtectedRoute from './components/ProtectedRoute';
import Loader from './components/Loader';
import HomePage from './pages/HomePage';

// Lazy-load secondary customer routes & floating chatbot for faster initial load (LCP / TBT)
const CarOilChatbot = lazy(() => import('./components/CarOilChatbot'));
const ProductPage = lazy(() => import('./pages/ProductPage'));
const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const OrderPage = lazy(() => import('./pages/OrderPage'));

// Lazy-load Admin Dashboard routes (isolates Recharts & admin bundle from storefront visitors)
const AdminLayout = lazy(() => import('./components/AdminLayout'));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminInventoryPage = lazy(() => import('./pages/admin/AdminInventoryPage'));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'));
const AdminAddProductPage = lazy(() => import('./pages/admin/AdminAddProductPage'));
const AdminReturnsDamagesPage = lazy(() => import('./pages/admin/AdminReturnsDamagesPage'));
const AdminChangePasswordPage = lazy(() => import('./pages/admin/AdminChangePasswordPage'));

function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);

  return null;
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Suspense fallback={<Loader />}>
            <Routes>
              {/* Admin Routes — separate layout, no Header/Footer */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="inventory" element={<AdminInventoryPage />} />
                <Route path="returns-damages" element={<AdminReturnsDamagesPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="add-product" element={<AdminAddProductPage />} />
                <Route path="change-password" element={<AdminChangePasswordPage />} />
              </Route>

              {/* Public / Customer Routes — with Header/Footer */}
              <Route
                path="*"
                element={
                  <div className="app">
                    <Header />
                    <main className="main">
                      <Suspense fallback={<Loader />}>
                        <Routes>
                          <Route path="/" element={<HomePage />} />
                          <Route path="/products" element={<ProductsPage />} />
                          <Route path="/oil-additives" element={<Navigate to={`/products?category=${encodeURIComponent('Oil & Additives')}`} replace />} />
                          <Route path="/oil-additives/brake-oil" element={<Navigate to={`/products?category=${encodeURIComponent('Brake Oil')}`} replace />} />
                          <Route path="/oil-additives/coolants" element={<Navigate to={`/products?category=${encodeURIComponent('Coolants')}`} replace />} />
                          <Route path="/oil-additives/transmission-oil" element={<Navigate to={`/products?category=${encodeURIComponent('Transmission Oil')}`} replace />} />
                          <Route path="/oil-additives/:category" element={<Navigate to="/products" replace />} />
                          <Route path="/contact" element={<ContactPage />} />
                          <Route path="/product/:id" element={<ProductPage />} />
                          <Route path="/cart" element={<CartPage />} />
                          <Route path="/login" element={<LoginPage />} />
                          <Route path="/register" element={<RegisterPage />} />
                          <Route path="/checkout" element={<CheckoutPage />} />
                          <Route
                            path="/profile"
                            element={
                              <ProtectedRoute>
                                <ProfilePage />
                              </ProtectedRoute>
                            }
                          />
                          <Route path="/order/:id" element={<OrderPage />} />
                        </Routes>
                      </Suspense>
                    </main>
                    <ScrollUpWrapper>
                      <Footer />
                    </ScrollUpWrapper>
                    <Suspense fallback={null}>
                      <CarOilChatbot />
                    </Suspense>
                  </div>
                }
              />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
