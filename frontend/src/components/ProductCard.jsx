import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatPrice } from '../utils/helpers';
import { useCart } from '../context/CartContext';

const ProductCard = ({ product }) => {
  const { addToCart, cartItems, updateQty, removeFromCart } = useCart();
  const navigate = useNavigate();
  const [showQuantitySelector, setShowQuantitySelector] = useState(false);
  const cartIconRef = useRef(null);

  const inStock = product.countInStock === undefined || product.countInStock > 0;

  const handleBuyNow = () => {
    addToCart(product, 1);
    navigate('/checkout');
  };

  const handleIncrement = () => {
    const cartItem = cartItems.find((item) => item._id === product._id);
    if (cartItem) {
      updateQty(product._id, cartItem.qty + 1);
    } else {
      addToCart(product, 1);
    }
  };

  const handleDecrement = () => {
    const cartItem = cartItems.find((item) => item._id === product._id);
    if (cartItem) {
      if (cartItem.qty > 1) {
        updateQty(product._id, cartItem.qty - 1);
      } else {
        removeFromCart(product._id);
      }
    }
  };

  const cartItem = cartItems.find((item) => item._id === product._id);
  const cartQuantity = cartItem ? cartItem.qty : 0;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (cartIconRef.current && !cartIconRef.current.contains(event.target)) {
        setShowQuantitySelector(false);
      }
    };

    if (showQuantitySelector) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showQuantitySelector]);

  return (
    <article
      className="store-product-card"
      style={{
        background: '#fff',
        borderRadius: '14px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        position: 'relative',
        width: '100%',
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          position: 'relative',
          aspectRatio: '4 / 3',
          background: '#f4f4f4',
          flexShrink: 0,
        }}
      >
        <Link
          to={`/product/${product._id}`}
          style={{ display: 'block', width: '100%', height: '100%' }}
        >
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ccc',
              }}
            >
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </div>
          )}
        </Link>

        <div ref={cartIconRef}>
          <button
            type="button"
            onClick={() => setShowQuantitySelector(!showQuantitySelector)}
            aria-label={`Adjust cart quantity for ${product.name}`}
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              width: '44px',
              height: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#fff',
              color: '#0e3d5b',
              border: '1px solid rgba(14, 61, 91, 0.08)',
              borderRadius: '50%',
              cursor: 'pointer',
              boxShadow: '0 2px 10px rgba(0,0,0,0.15)',
              transition: 'background 0.2s ease',
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {cartQuantity > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-3px',
                  right: '-3px',
                  background: '#e8721b',
                  color: '#fff',
                  fontSize: '0.7rem',
                  fontWeight: '700',
                  minWidth: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px',
                }}
              >
                {cartQuantity}
              </span>
            )}
          </button>

          {showQuantitySelector && (
            <div
              style={{
                position: 'absolute',
                top: '58px',
                right: '10px',
                background: '#fff',
                border: '1px solid #e0e0e0',
                borderRadius: '10px',
                padding: '8px',
                boxShadow: '0 6px 18px rgba(0,0,0,0.16)',
                zIndex: 100,
                minWidth: '140px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleDecrement}
                  aria-label="Decrease quantity"
                  style={{
                    width: '40px',
                    height: '40px',
                    background: '#f1f5f9',
                    color: '#0e3d5b',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '1.15rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  −
                </button>
                <span style={{ fontSize: '0.95rem', fontWeight: '700', minWidth: '24px', textAlign: 'center', color: '#0e3d5b' }}>
                  {cartQuantity}
                </span>
                <button
                  type="button"
                  onClick={handleIncrement}
                  aria-label="Increase quantity"
                  style={{
                    width: '40px',
                    height: '40px',
                    background: '#f1f5f9',
                    color: '#0e3d5b',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '1.15rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  +
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          padding: '1rem',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <h3
          style={{
            fontSize: '1rem',
            fontWeight: '700',
            color: '#0e3d5b',
            margin: 0,
            lineHeight: '1.35',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          <Link to={`/product/${product._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            {product.name}
          </Link>
        </h3>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <p style={{ fontSize: '1.05rem', fontWeight: '800', color: '#e8721b', margin: 0 }}>
              {formatPrice(product.price)}
            </p>
            <p
              style={{
                fontSize: '0.85rem',
                color: inStock ? '#16a34a' : '#dc2626',
                fontWeight: '600',
                margin: '0.15rem 0 0',
              }}
            >
              {inStock ? 'In Stock' : 'Out of Stock'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={!inStock}
            style={{
              minHeight: '44px',
              padding: '0.65rem 1.25rem',
              background: inStock ? '#e8721b' : '#cbd5e1',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.9rem',
              fontWeight: '700',
              cursor: inStock ? 'pointer' : 'not-allowed',
              transition: 'background 0.2s ease',
            }}
          >
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
