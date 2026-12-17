import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../utils/api';

const MobileMenu = ({ isOpen, onClose }) => {
  const style = `
    .sidebar-overlay {
      position: fixed;
      inset: 0;
      background: rgba(14, 61, 91, 0.45);
      backdrop-filter: blur(4px);
      z-index: 1000;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .sidebar-overlay.active {
      opacity: 1;
      pointer-events: auto;
    }
    .sidebar {
      position: fixed;
      top: 0;
      left: 0;
      width: min(300px, 85vw);
      height: 100dvh;
      background: #ffffff;
      box-shadow: 4px 0 24px rgba(15, 23, 42, 0.18);
      z-index: 1001;
      padding: 1.25rem 1.25rem 2rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      transform: translateX(-105%);
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      will-change: transform;
    }
    .sidebar.active {
      transform: translateX(0);
    }
    .close-sidebar {
      align-self: flex-end;
      width: 44px;
      height: 44px;
      min-width: 44px;
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      color: #0e3d5b;
      cursor: pointer;
      transition: background 0.2s, color 0.2s;
    }
    .close-sidebar:hover {
      background: rgba(232, 114, 27, 0.1);
      color: #e8721b;
    }
    .sidebar a {
      display: flex;
      align-items: center;
      min-height: 48px;
      font-size: 1.05rem;
      font-weight: 600;
      color: #0e3d5b;
      padding: 0.65rem 1rem;
      border-radius: 10px;
      transition: background 0.2s ease, color 0.2s ease;
    }
    .sidebar a:hover, .sidebar a.active {
      color: #e8721b;
      background: rgba(232, 114, 27, 0.08);
    }
    .sidebar-dropdown {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      padding-left: 0.85rem;
      border-left: 2px solid #e2e8f0;
      margin: 0.25rem 0 0.5rem 0.5rem;
    }
    .sidebar-dropdown a {
      min-height: 44px;
      font-size: 0.96rem;
      font-weight: 500;
      color: #475569;
    }
    @media (min-width: 1025px) {
      .sidebar, .sidebar-overlay {
        display: none !important;
      }
    }
  `;
  const location = useLocation();
  const defaultCategories = [
    'Oil & Additives',
    'Brake Oil',
    'Coolants',
    'Transmission Oil',
    'Car Shampoo and Cleaning items',
    'Car Maintenance Items',
  ];
  const [categories, setCategories] = useState(defaultCategories);

  useEffect(() => {
    api.get('/products/categories').then((res) => {
      if (Array.isArray(res.data) && res.data.length > 0) {
        setCategories(res.data.filter(Boolean));
      }
    }).catch(console.error);
  }, []);

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  const getCategoryPath = (cat) => `/products?category=${encodeURIComponent(cat)}`;

  return (
    <>
      <style>{style}</style>
      <div className={`sidebar-overlay ${isOpen ? 'active' : ''}`} onClick={onClose} />

      <nav className={`sidebar ${isOpen ? 'active' : ''}`} aria-label="Mobile navigation">
        <button
          type="button"
          className="close-sidebar"
          onClick={onClose}
          aria-label="Close navigation menu"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <Link to="/" className={isActive('/') ? 'active' : ''} onClick={onClose}>Home</Link>

        <div className="sidebar-dropdown">
          <span style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b', padding: '0.35rem 0.75rem' }}>
            Categories
          </span>
          {categories.map((cat) => (
            <Link
              key={cat}
              to={getCategoryPath(cat)}
              className={location.search.toLowerCase() === `?category=${encodeURIComponent(cat).toLowerCase()}` ? 'active' : ''}
              onClick={onClose}
            >
              {cat}
            </Link>
          ))}
        </div>

        <Link to="/products" className={location.pathname === '/products' && !location.search ? 'active' : ''} onClick={onClose}>Products</Link>
        <Link to="/contact" className={isActive('/contact') ? 'active' : ''} onClick={onClose}>Contact Us</Link>
      </nav>
    </>
  );
};

export default MobileMenu;
