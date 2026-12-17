import React, { useState, useEffect } from 'react';

// This component wraps your unmodified Footer and injects the scroll button
export default function ScrollUpWrapper({ children }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <>
      <style>
        {`
          .scroll-up-btn {
            position: fixed;
            bottom: 5.5rem;
            right: 1.5rem;
            z-index: 999;
            background-color: #0e3d5b;
            color: #ffffff;
            border: none;
            border-radius: 50%;
            width: 48px;
            height: 48px;
            font-size: 22px;
            cursor: pointer;
            box-shadow: 0 6px 18px rgba(14, 61, 91, 0.28);
            display: flex;
            align-items: center;
            justify-content: center;
            transition: background-color 0.2s ease, transform 0.2s ease;
          }

          .scroll-up-btn:hover {
            background-color: #e8721b;
            transform: translateY(-2px);
          }

          @media (max-width: 480px) {
            .scroll-up-btn {
              bottom: 5.1rem;
              right: 1.1rem;
              width: 48px;
              height: 48px;
            }
          }
        `}
      </style>

      {/* Renders your original, untouched Footer component */}
      {children}

      {/* Floating Scroll Button stacked cleanly above the Chatbot launcher */}
      {isVisible && (
        <button
          type="button"
          className="scroll-up-btn"
          onClick={scrollToTop}
          aria-label="Scroll to top"
        >
          &#8593;
        </button>
      )}
    </>
  );
}
