import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import logo from '../assests/icons/logo.png';
import MobileMenu from './MobileMenu';
import api from '../utils/api';


const Header = () => {
  const { cartCount } = useCart();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const defaultCategories = [
    'Oil & Additives',
    'Brake Oil',
    'Coolants',
    'Transmission Oil',
    'Car Shampoo and Cleaning items',
    'Car Maintenance Items',
  ];
  const [categories, setCategories] = useState(defaultCategories);
  const location = useLocation();
  const navigate = useNavigate();
  const hoverTimeoutRef = useRef(null);
  const searchContainerRef = useRef(null);

  const [isVisible, setIsVisible] = useState(true);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    setIsVisible(true);
    lastScrollYRef.current = 0;
    setSearchOpen(false);
    setDropdownOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };

    if (searchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [searchOpen]);

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Hide if scrolling down and past 100px, show if scrolling up
      if (currentScrollY > lastScrollYRef.current && currentScrollY > 100) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }
      
      lastScrollYRef.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    api.get('/products/categories').then(res => {
      if (Array.isArray(res.data) && res.data.length > 0) {
        setCategories(res.data.filter(Boolean));
      }
    }).catch(console.error);
  }, []);

  const getCategoryPath = (cat) => {
    return `/products?category=${encodeURIComponent(cat)}`;
  };


  const supportsHover = () =>
    typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;

  const handleMouseEnter = () => {
    if (!supportsHover()) return;
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setSearchOpen(true);
  };

  const handleMouseLeave = () => {
    if (!supportsHover()) return;
    hoverTimeoutRef.current = setTimeout(() => {
      setSearchOpen(false);
    }, 300);
  };

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  const isProductsPage = location.pathname.startsWith('/products');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setSearchOpen(false);
    }
  };

  return (
    <>
      <style>
        {`
          .header {
            transition: transform 0.3s ease-in-out !important;
            position: sticky;
            top: 0;
            z-index: 1000;
          }
          .header.header-hidden {
            transform: translateY(-100%) !important;
          }
          .nav-dropdown {
            position: relative;
            display: inline-block;
          }
          .dropdown-menu {
            position: absolute;
            top: 100%;
            left: 0;
            background: #fff;
            min-width: 180px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            border-radius: 8px;
            padding: 0.5rem 0;
            z-index: 1000;
          }
          .dropdown-menu a {
            display: block;
            padding: 0.75rem 1rem;
            color: #0e3d5b;
            text-decoration: none;
            font-size: 0.95rem;
            transition: background 0.2s ease;
          }
          .dropdown-menu a:hover,
          .dropdown-menu a.active {
            background: #f0f8ff;
            color: #e8721b;
          }
          .nav a.active {
            color: #e8721b;
            border-bottom: 2px solid #e8721b;
          }
          
          /* Header Search Container */
          .header-search-container {
            position: relative;
            display: flex;
            align-items: center;
            margin-left: auto;
            margin-right: 16px;
          }

          .search-popup {
            position: absolute;
            top: 100%;
            right: 0;
            background: #fff;
            border: 1px solid #cbd5e1;
            border-radius: 12px;
            padding: 0.5rem;
            box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05);
            z-index: 2000;
            min-width: 250px;
            display: flex;
            gap: 0.5rem;
            margin-top: 0.5rem;
          }

          .search-popup::before {
            content: '';
            position: absolute;
            top: -12px;
            left: 0;
            right: 0;
            height: 12px;
          }

          .search-popup input {
            flex: 1;
            padding: 0.5rem 0.75rem;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            font-size: 0.875rem;
            outline: none;
            font-family: 'DM Sans', sans-serif;
            color: #0e3d5b;
          }

          .search-popup input:focus {
            border-color: #e8721b;
          }

          .search-popup-btn {
            background: #0e3d5b;
            color: #fff;
            border: none;
            padding: 0.5rem 1rem;
            border-radius: 8px;
            font-size: 0.875rem;
            font-weight: 700;
            cursor: pointer;
            transition: background 0.2s ease;
          }

          .search-popup-btn:hover {
            background: #e8721b;
          }
          
          /* Hide menu toggle button on larger screens */
          .header-inner .menu-toggle {
            display: none;
            background: none;
            border: none;
            cursor: pointer;
            padding: 0.5rem;
            align-items: center;
            justify-content: center;
            margin-left: 1rem;
            transition: transform 0.2s ease;
          }
          
          .header-inner .menu-toggle:hover {
            transform: scale(1.1);
          }
          
          /* Show menu toggle button only on mobile/tablet */
          @media (max-width: 1024px) {
            .header-inner .menu-toggle {
              display: flex;
            }
            .header-inner .nav {
              display: none !important;
            }
          }

          /* Mobile search popup positioning so it stays inside the viewport */
          @media (max-width: 768px) {
            .header-search-container {
              position: static;
              margin-right: 0;
            }
            .search-popup {
              left: 1rem;
              right: 1rem;
              top: calc(100% - 0.25rem);
              min-width: 0;
              width: auto;
              max-width: calc(100vw - 2rem);
              box-sizing: border-box;
            }
            .search-popup input {
              min-width: 0;
            }
          }
        `}
      </style>
      <header className={`header ${isVisible ? '' : 'header-hidden'}`}>
        <div className="container header-inner">
          <Link to="/" className="logo">
            <img src={logo} alt="AutoRelax Logo" style={{ height: '82px' }} />
          </Link>

          <nav className="nav">
            <Link to="/" className={isActive('/') ? 'active' : ''}>Home</Link>
            <div 
              className="nav-dropdown"
              onMouseEnter={() => setDropdownOpen(true)}
              onMouseLeave={() => setDropdownOpen(false)}
            >
              <Link 
                to="/products" 
                className={location.pathname === '/products' && location.search.includes('category') ? 'active' : ''} 
                style={{ position: 'relative' }}
              >
                Categories
              </Link>
              {dropdownOpen && (
                <div className="dropdown-menu">
                  {categories.map(cat => (
                    <Link 
                      key={cat} 
                      to={getCategoryPath(cat)} 
                      className={location.search.toLowerCase() === `?category=${encodeURIComponent(cat).toLowerCase()}` ? 'active' : ''}
                      onClick={() => setDropdownOpen(false)}
                    >
                      {cat}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Link to="/products" className={location.pathname === '/products' && !location.search ? 'active' : ''}>Products</Link>
            <Link to="/contact" className={isActive('/contact') ? 'active' : ''}>Contact Us</Link>
          </nav>

          {/* Search Popup - Only visible on non-products pages */}
          {!isProductsPage && (
            <div 
              ref={searchContainerRef}
              className="header-search-container"
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <button 
                className="search-btn" 
                onClick={() => setSearchOpen(!searchOpen)} 
                aria-label="Search" 
                style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="#0e3d5b"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
              </button>
              {searchOpen && (
                <form className="search-popup" onSubmit={handleSearchSubmit}>
                  <input 
                    type="text" 
                    placeholder="Search products..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="search-popup-btn">Go</button>
                </form>
              )}
            </div>
          )}

          <div className="header-actions" style={{ marginLeft: isProductsPage ? 'auto' : '0' }}>
            <Link to="/cart" className="cart-link" aria-label="Cart">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                fill="none"
                viewBox="0 0 24 24"
                stroke="#0e3d5b"
                strokeWidth="2"
              >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </Link>
          </div>

          {/* Menu toggle button - visible on mobile/tablet */}
          <button className="menu-toggle" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#0e3d5b" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </header>
      
      {/* Mobile Menu */}
      <MobileMenu isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </>
  );
};

export default Header;
