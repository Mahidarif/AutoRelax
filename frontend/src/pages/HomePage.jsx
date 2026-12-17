import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import heroSd from '../assests/images/hero-sd.png';
import heroSd1 from '../assests/images/hero-sd2.png';
import backgroundImage from '../assests/images/hero-bg.jpg';
import aboutUs1 from '../assests/images/aboutUs1.jpg';
import aboutUs2 from '../assests/images/AboutUs2.jpg';
import AskMeBanner from '../components/AskMeBanner';
import HomeVideoShowcase from '../components/HomeVideoShowcase';

const heroSlides = [
  {
    heading: 'Precision Care For Every Car Fast Fixes Lasting Results...',
    image: heroSd,
    alt: 'Car Care',
  },
  {
    heading: 'Premium Quality Oils & Lubricants For Peak Performance...',
    image: heroSd1,
    alt: 'Premium Oils',
  },
];

const HomePage = () => {
  const navigate = useNavigate();

  // Slideshow state
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const timerRef = useRef(null);

  const goToSlide = useCallback((index) => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setCurrentSlide(index);
    setTimeout(() => setIsTransitioning(false), 700);
  }, [isTransitioning]);

  // Auto-play
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timerRef.current);
  }, []);

  // Reset timer on manual navigation
  const resetTimer = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
  }, []);

  return (
    <div className="page">
      <style>
        {`
          /* ---- Hero Slideshow: Break out of main padding ---- */
          .hero-slideshow {
            position: relative;
            overflow: hidden;
            min-height: 720px;
            height: 720px;
            background-color: #dce2e6;
            background-image: url('${backgroundImage}');
            background-size: cover;
            background-position: top;
            background-repeat: no-repeat;
            /* Break out of .main padding to be flush with header */
            margin: -10.3rem -2rem 0 -2rem;
          }

          .hero-slides-track {
            display: flex;
            transition: transform 0.7s cubic-bezier(0.65, 0, 0.35, 1);
            height: 100%;
            min-height: 520px;
          }

          .hero-slide {
            min-width: 100%;
            display: flex;
            align-items: stretch;
            height: 520px;
          }

          .hero-slide .hero-container {
            display: flex;
            align-items: stretch;
            justify-content: space-between;
            gap: 0;
            width: min(1200px, 92%);
            margin: 0 auto;
            height: 100%;
            padding: 0;
            position: relative;
          }

          /* ---- Left: Text + Button ---- */
          .hero-slide .hero-content {
            flex: 0 0 45%;
            max-width: 70%;
            height: 100%;
            display: flex;
            flex-direction: column;
            justify-content: flex-start;
            align-items: flex-start;
            padding-left: 0;
            padding-top: 19rem;
            padding-bottom: 4.5rem;
          }

          .hero-slide .hero-content h1 {
            font-size: clamp(1.75rem, 3.4vw, 2.75rem);
            color: #0e3d5b;
            font-weight: 900;
            font-family: 'DM Sans', system-ui, sans-serif;
            line-height: 1.25;
            text-align: left;
            max-width: 480px;
            opacity: 0;
            transform: translateY(24px);
            animation: heroSlideUpFadeIn 0.65s ease forwards;
            animation-delay: 0.15s;
          }

          /* Shop Now — anchored to bottom-left */
          .hero-shop-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-height: 48px;
            background: #e8721b;
            color: #fff;
            font-size: 1.05rem;
            font-weight: 700;
            font-family: 'DM Sans', system-ui, sans-serif;
            padding: 0.9rem 2.8rem;
            border-radius: 10px;
            border: none;
            cursor: pointer;
            transition: background 0.2s ease, transform 0.2s ease;
            opacity: 0;
            transform: translateY(16px);
            animation: heroSlideUpFadeIn 0.65s ease forwards;
            animation-delay: 0.3s;
            margin-top: 7rem;
          }

          .hero-shop-btn:hover {
            background: #2d2886ff;
            transform: translateY(-2px);
          }

          /* ---- Right: Product Image ---- */
          .hero-slide .hero-image {
            flex: 0 0 88%;
            max-width: 58%;
            display: flex;
            justify-content: center;
            align-items: flex-start;
            height: 100%;
            padding-top: 5rem;
            overflow: visible;
          }

          .hero-slide .hero-image.slide-0 img {
            max-width: 130%;
            width: 130%;
            height: 120%;
            transform: translateX(-4rem) scale(1.1);
            animation: heroZoomFadeIn0 0.75s ease forwards;
          }

          .hero-slide .hero-image.slide-1 img {
            max-width: 110%;
            width: 110%;
            height: 110%;
            transform: scale(0.95);
            animation: heroZoomFadeIn1 0.75s ease forwards;
          }

          .hero-slide .hero-image img {
            object-fit: contain;
            object-position: center bottom;
            opacity: 0;
            animation-delay: 0.2s;
          }

          @keyframes heroSlideUpFadeIn {
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes heroZoomFadeIn0 {
            to {
              opacity: 1;
              transform: translateX(-4rem) scale(1.35);
            }
          }

          @keyframes heroZoomFadeIn1 {
            to {
              opacity: 1;
              transform: scale(1.0);
            }
          }

          /* Dot Indicators — 44x44px tap targets */
          .hero-dots {
            position: absolute;
            bottom: 12px;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            gap: 4px;
            z-index: 10;
          }

          .hero-dot {
            width: 44px;
            height: 44px;
            border: none;
            background: transparent;
            cursor: pointer;
            padding: 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
          }

          .hero-dot::after {
            content: '';
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #aab4be;
            transition: background 0.3s ease, transform 0.2s ease;
          }

          .hero-dot.active::after {
            background: #2c4e61;
            transform: scale(1.15);
          }

          .hero-dot:hover:not(.active)::after {
            background: #7a9aaa;
          }

          /* ---- About Us Section ---- */
          .home-about-section {
            padding: 5.5rem 0 3.5rem 0;
            background: #f4f4f4;
          }

          .home-section-heading {
            font-size: clamp(1.85rem, 3.6vw, 2.75rem);
            font-weight: 900;
            color: #0e3d5b;
            line-height: 1.2;
            text-align: center;
          }

          .home-about-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 2rem;
            align-items: center;
            margin-top: 2rem;
          }

          .home-about-img {
            width: 100%;
            aspect-ratio: 4 / 3;
            object-fit: cover;
            border-radius: 16px;
          }

          .home-about-copy {
            text-align: center;
            padding: 0.5rem;
          }

          .home-about-kicker {
            font-size: clamp(1.45rem, 2.5vw, 2rem);
            font-weight: 900;
            color: #e8721b;
            margin-bottom: 1rem;
          }

          .home-about-divider {
            width: 60px;
            height: 2px;
            background: #0e3d5b;
            margin: 1rem auto;
            border-style: dotted;
            border-width: 2px;
          }

          .home-about-tagline {
            font-size: clamp(1.3rem, 2.2vw, 1.8rem);
            font-weight: 700;
            color: #0e3d5b;
            line-height: 1.4;
          }

          /* ---- Our Products Section ---- */
          .home-products-section {
            padding: 4rem 0;
            background: #fff;
            position: relative;
          }

          .home-products-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 1rem;
            margin-bottom: 2.5rem;
          }

          .home-products-header .home-section-heading {
            margin: 0 auto;
          }

          .home-products-arrow-btn {
            width: 48px;
            height: 48px;
            min-width: 48px;
            min-height: 48px;
            border-radius: 50%;
            border: none;
            background: #0e3d5b;
            color: #ffffff;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: background 0.2s ease, transform 0.2s ease;
          }

          .home-products-arrow-btn:hover {
            background: #e8721b;
            transform: translateX(2px);
          }

          .home-products-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 2rem;
            position: relative;
            padding: 1rem 0;
          }

          .home-category-card {
            background: #fff;
            border-radius: 16px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
            overflow: hidden;
            position: relative;
            transition: transform 0.3s ease, box-shadow 0.3s ease;
            cursor: pointer;
          }

          .home-category-card:hover {
            transform: translateY(-6px);
            box-shadow: 0 10px 25px rgba(14, 61, 91, 0.18);
          }

          .home-category-media {
            position: relative;
            height: 210px;
          }

          .home-category-media img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }

          .home-category-badge {
            position: absolute;
            bottom: 10px;
            left: 50%;
            transform: translateX(-50%);
            width: 50px;
            height: 50px;
            background: #0e3d5b;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .home-category-body {
            padding: 1.5rem 1.25rem;
            text-align: center;
          }

          .home-category-body h3 {
            font-size: 1.15rem;
            font-weight: 700;
            color: #0e3d5b;
            line-height: 1.35;
            margin: 0;
          }

          /* Responsive — Tablet */
          @media (max-width: 1024px) {
            .hero-slideshow {
              margin: -1.8rem -1.5rem 0 -1.5rem;
            }
            .hero-slide .hero-container {
              width: 96%;
              padding: 0 1rem;
            }
            .home-products-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 1.5rem;
            }
          }

          /* Responsive — Mobile */
          @media (max-width: 768px) {
            .hero-slideshow {
              min-height: auto;
              height: auto;
              margin: -1rem -1rem 0 -1rem;
              padding-bottom: 3rem;
            }
            .hero-slides-track {
              min-height: auto;
            }
            .hero-slide {
              height: auto;
              padding: 2rem 0 1rem;
            }
            .hero-slide .hero-container {
              flex-direction: column-reverse;
              padding: 0 1.25rem;
              gap: 1.25rem;
              width: 100%;
            }
            .hero-slide .hero-content {
              flex: unset;
              max-width: 100%;
              text-align: center;
              padding: 0 0.25rem 0.5rem;
              height: auto;
              align-items: center;
            }
            .hero-slide .hero-content h1 {
              font-size: clamp(1.55rem, 6vw, 1.95rem);
              text-align: center;
              max-width: 100%;
            }
            .hero-shop-btn {
              margin: 1.25rem auto 0;
              padding: 0.85rem 2.25rem;
              width: min(260px, 100%);
            }
            .hero-slide .hero-image {
              flex: unset;
              max-width: 100%;
              width: 100%;
              height: 240px;
              padding-top: 0;
              justify-content: center;
              align-items: center;
              overflow: hidden;
            }
            .hero-slide .hero-image.slide-0 img,
            .hero-slide .hero-image.slide-1 img {
              max-width: 100%;
              width: 100%;
              height: 100%;
              transform: none;
              animation: heroMobileFadeIn 0.5s ease forwards;
            }
            @keyframes heroMobileFadeIn {
              to {
                opacity: 1;
                transform: none;
              }
            }
            .hero-dots {
              bottom: 6px;
            }
            .home-about-section {
              padding: 3.25rem 0 2.5rem;
            }
            .home-about-grid {
              grid-template-columns: 1fr;
              gap: 1.5rem;
            }
            .home-products-section {
              padding: 3rem 0;
            }
            .home-products-header {
              margin-bottom: 1.5rem;
            }
            .home-products-grid {
              grid-template-columns: 1fr;
              gap: 1.25rem;
              padding: 0;
            }
          }
        `}
      </style>

      {/* Hero Slideshow Section */}
      <section className="hero-slideshow">
        <div
          className="hero-slides-track"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {heroSlides.map((slide, index) => (
            <div className="hero-slide" key={index}>
              <div className="hero-container">
                <div className="hero-content">
                  {index === currentSlide && (
                    <>
                      <h1 key={`h-${currentSlide}`}>{slide.heading}</h1>
                      <button
                        type="button"
                        className="hero-shop-btn"
                        onClick={() => navigate('/products')}
                      >
                        Shop Now
                      </button>
                    </>
                  )}
                </div>
                <div className={`hero-image slide-${index}`}>
                  <img
                    src={slide.image}
                    alt={slide.alt}
                    fetchPriority={index === 0 ? 'high' : 'low'}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Dot Indicators */}
        <div className="hero-dots">
          {heroSlides.map((_, index) => (
            <button
              key={index}
              type="button"
              className={`hero-dot ${index === currentSlide ? 'active' : ''}`}
              onClick={() => { goToSlide(index); resetTimer(); }}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </section>

      {/* About Us Section */}
      <section className="home-about-section">
        <div className="container">
          <h2 className="home-section-heading">About Us</h2>
          <div className="home-about-grid">
            <div>
              <img
                src={aboutUs1}
                alt="Car Cleaning Spray Bottle"
                className="home-about-img"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="home-about-copy">
              <h3 className="home-about-kicker">What We Are?</h3>
              <div className="home-about-divider" />
              <h2 className="home-about-tagline">
                Precision Lubrication<br />for Every Mile
              </h2>
            </div>
            <div>
              <img
                src={aboutUs2}
                alt="Automotive Engine Parts"
                className="home-about-img"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Video Showcase Section */}
      <HomeVideoShowcase />

      {/* Products Section */}
      <section className="home-products-section">
        <div className="container">
          <div className="home-products-header">
            <h2 className="home-section-heading">Our Products</h2>
            <button
              type="button"
              className="home-products-arrow-btn"
              onClick={() => navigate('/products')}
              aria-label="Browse all products"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div className="home-products-grid">
            {/* Product Card 1 - Engine Oil */}
            <div
              className="home-category-card"
              onClick={() => navigate(`/products?category=${encodeURIComponent('Oil & Additives')}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate(`/products?category=${encodeURIComponent('Oil & Additives')}`); }}
            >
              <div className="home-category-media">
                <img src={aboutUs2} alt="Engine Oil" loading="lazy" decoding="async" />
                <div className="home-category-badge">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                  </svg>
                </div>
              </div>
              <div className="home-category-body">
                <h3>Engine oil of various grades</h3>
              </div>
            </div>

            {/* Product Card 2 - Car Shampoo */}
            <div
              className="home-category-card"
              onClick={() => navigate(`/products?category=${encodeURIComponent('Car Shampoo and Cleaning items')}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate(`/products?category=${encodeURIComponent('Car Shampoo and Cleaning items')}`); }}
            >
              <div className="home-category-media">
                <img src={aboutUs1} alt="Car Shampoo" loading="lazy" decoding="async" />
                <div className="home-category-badge">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                    <circle cx="12" cy="12" r="8" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </div>
              </div>
              <div className="home-category-body">
                <h3>Car Shampoo and Cleaning items</h3>
              </div>
            </div>

            {/* Product Card 3 - Car Maintenance */}
            <div
              className="home-category-card"
              onClick={() => navigate(`/products?category=${encodeURIComponent('Car Maintenance Items')}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate(`/products?category=${encodeURIComponent('Car Maintenance Items')}`); }}
            >
              <div className="home-category-media">
                <img src={heroSd} alt="Car Maintenance" loading="lazy" decoding="async" />
                <div className="home-category-badge">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                    <circle cx="12" cy="12" r="8" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                </div>
              </div>
              <div className="home-category-body">
                <h3>Car Maintenance Items</h3>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ask Me Section */}
      <AskMeBanner className="ask-me-banner" onClick={() => navigate('/contact')} />
    </div>
  );
};

export default HomePage;
