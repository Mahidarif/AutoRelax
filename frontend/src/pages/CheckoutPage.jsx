import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../utils/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Message from '../components/Message';
import { formatPrice, getErrorMessage } from '../utils/helpers';
import AskMeBanner from '../components/AskMeBanner';

const CheckoutPage = () => {
  const { cartItems, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [shippingAddress, setShippingAddress] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: '',
  });

  useEffect(() => {
    if (user) {
      setShippingAddress((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [user]);

  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [jazzcashNumber, setJazzcashNumber] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const orderPlacedRef = useRef(false);

  const queryParams = new URLSearchParams(location.search);
  const paymentStatus = queryParams.get('payment');
  const paymentMessage = queryParams.get('message');

  const shipping = (option) => (option === 'pickup' ? 0 : 250);
  const [shippingOption, setShippingOption] = useState('delivery');

  const total = cartTotal + shipping(shippingOption);

  useEffect(() => {
    localStorage.setItem('shippingOption', shippingOption);
  }, [shippingOption]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const orderItems = cartItems.map((item) => ({
        product: item._id,
        qty: item.qty,
      }));

      const orderData = {
        orderItems,
        shippingAddress,
        paymentMethod,
        shippingOption,
      };

      if (paymentMethod === 'Jazzcash payment') {
        const { data: initData } = await api.post('/payments/jazzcash/initiate', {
          orderData,
        });

        const form = document.createElement('form');
        form.method = 'POST';
        form.action = initData.postUrl;

        Object.keys(initData.fields).forEach((key) => {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = initData.fields[key];
          form.appendChild(input);
        });

        // Do NOT clear cart before redirect — cart clears on confirmed OrderPage (?payment=success)
        document.body.appendChild(form);
        form.submit();
        return;
      }

      // Cash on Delivery
      const { data: order } = await api.post('/orders', orderData);
      orderPlacedRef.current = true;
      clearCart();
      const tokenQuery = order.guestAccessToken
        ? `?token=${encodeURIComponent(order.guestAccessToken)}`
        : '';
      navigate(`/order/${order._id}${tokenQuery}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!orderPlacedRef.current && cartItems.length === 0 && paymentStatus !== 'failed') {
      navigate('/cart');
    }
  }, [cartItems, navigate, paymentStatus]);

  if (!orderPlacedRef.current && cartItems.length === 0 && paymentStatus !== 'failed') {
    return null;
  }

  return (
    <div className="page container checkout-page">
      <h1>Checkout</h1>
      {error && <Message variant="error">{error}</Message>}
      {paymentStatus === 'failed' && (
        <Message variant="error">
          Payment failed: {paymentMessage || 'Transaction was cancelled or declined.'}
        </Message>
      )}

      <form className="checkout-form" onSubmit={handleSubmit}>
        <section className="checkout-section">
          <h2>Shipping Address</h2>
          <label>
            Full Name
            <input
              required
              type="text"
              value={shippingAddress.fullName}
              onChange={(e) => setShippingAddress({ ...shippingAddress, fullName: e.target.value })}
            />
          </label>
          <label>
            Email Address
            <input
              required
              type="email"
              value={shippingAddress.email}
              onChange={(e) => setShippingAddress({ ...shippingAddress, email: e.target.value })}
            />
          </label>
          <label>
            WhatsApp / Phone Number
            <input
              required
              type="tel"
              placeholder="e.g. 03001234567 or +923001234567"
              value={shippingAddress.phone}
              onChange={(e) => setShippingAddress({ ...shippingAddress, phone: e.target.value })}
            />
          </label>
          <label>
            Address
            <input
              required
              value={shippingAddress.address}
              onChange={(e) => setShippingAddress({ ...shippingAddress, address: e.target.value })}
            />
          </label>
          <label>
            City
            <input
              required
              value={shippingAddress.city}
              onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
            />
          </label>
          <label>
            Postal Code
            <input
              required
              value={shippingAddress.postalCode}
              onChange={(e) =>
                setShippingAddress({ ...shippingAddress, postalCode: e.target.value })
              }
            />
          </label>
          <label>
            Country
            <input
              required
              value={shippingAddress.country}
              onChange={(e) => setShippingAddress({ ...shippingAddress, country: e.target.value })}
            />
          </label>
        </section>

        <section className="checkout-section">
          <h2>Payment Method</h2>
          <div
            className="payment-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '1rem',
              marginTop: '0.5rem',
              width: '100%',
              boxSizing: 'border-box',
            }}
          >
            <button
              type="button"
              className={`payment-card ${paymentMethod === 'Cash on Delivery' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('Cash on Delivery')}
              style={{
                border: paymentMethod === 'Cash on Delivery' ? '2px solid #e8721b' : '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '1.25rem',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: '0.75rem',
                backgroundColor: paymentMethod === 'Cash on Delivery' ? 'rgba(232, 114, 27, 0.04)' : '#ffffff',
                transition: 'all 0.2s ease-in-out',
                boxShadow: paymentMethod === 'Cash on Delivery' ? '0 4px 12px rgba(232, 114, 27, 0.1)' : 'none',
                width: '100%',
                minHeight: '110px',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={paymentMethod === 'Cash on Delivery' ? '#e8721b' : '#64748b'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="3" width="15" height="13" rx="2" ry="2"></rect>
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
                <circle cx="5.5" cy="18.5" r="2.5"></circle>
                <circle cx="18.5" cy="18.5" r="2.5"></circle>
              </svg>
              <span style={{ fontWeight: '600', color: paymentMethod === 'Cash on Delivery' ? '#e8721b' : '#334155', fontSize: '0.95rem' }}>
                Cash on Delivery
              </span>
            </button>

            <button
              type="button"
              className={`payment-card ${paymentMethod === 'Jazzcash payment' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('Jazzcash payment')}
              style={{
                border: paymentMethod === 'Jazzcash payment' ? '2px solid #e8721b' : '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '1.25rem',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: '0.75rem',
                backgroundColor: paymentMethod === 'Jazzcash payment' ? 'rgba(232, 114, 27, 0.04)' : '#ffffff',
                transition: 'all 0.2s ease-in-out',
                boxShadow: paymentMethod === 'Jazzcash payment' ? '0 4px 12px rgba(232, 114, 27, 0.1)' : 'none',
                width: '100%',
                minHeight: '110px',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={paymentMethod === 'Jazzcash payment' ? '#e8721b' : '#64748b'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
                <line x1="12" y1="18" x2="12.01" y2="18"></line>
              </svg>
              <span style={{ fontWeight: '600', color: paymentMethod === 'Jazzcash payment' ? '#e8721b' : '#334155', fontSize: '0.95rem' }}>
                JazzCash
              </span>
            </button>
          </div>

          {paymentMethod === 'Jazzcash payment' && (
            <div
              className="payment-fields-jazzcash"
              style={{
                marginTop: '1.5rem',
                display: 'grid',
                gap: '1rem',
                background: '#f8fafc',
                padding: '1.25rem',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              <h3 style={{ fontSize: '1rem', margin: 0, color: '#0e3d5b' }}>JazzCash Hosted Checkout</h3>
              <label style={{ display: 'grid', gap: '0.4rem', fontSize: '0.9rem', color: '#64748b', width: '100%' }}>
                JazzCash Mobile Number (optional reference)
                <input
                  maxLength="11"
                  placeholder="03001234567"
                  value={jazzcashNumber}
                  onChange={(e) => setJazzcashNumber(e.target.value.replace(/\D/g, ''))}
                  style={{
                    padding: '0.65rem 0.85rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    width: '100%',
                    maxWidth: '100%',
                    boxSizing: 'border-box',
                  }}
                />
              </label>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
                You will be securely redirected to JazzCash to complete your payment.
              </p>
            </div>
          )}

          {paymentMethod === 'Cash on Delivery' && (
            <div
              className="payment-fields-cod"
              style={{
                marginTop: '1.5rem',
                background: 'rgba(14, 61, 91, 0.04)',
                padding: '1.25rem',
                borderRadius: '8px',
                border: '1px dashed #0e3d5b',
              }}
            >
              <p style={{ margin: 0, fontSize: '0.95rem', color: '#0e3d5b', fontWeight: '500' }}>
                Pay with cash upon delivery of your products. No online pre-payment required.
              </p>
            </div>
          )}
        </section>

        <aside className="cart-summary">
          <h2>Order Summary</h2>
          {cartItems.map((item) => (
            <div key={item._id} className="summary-row">
              <span>
                {item.name} x {item.qty}
              </span>
              <span>{formatPrice(item.price * item.qty)}</span>
            </div>
          ))}
          <div
            className="shipping-options"
            style={{
              margin: '1.25rem 0',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              borderTop: '1px solid #f1f5f9',
              borderBottom: '1px solid #f1f5f9',
              padding: '1rem 0',
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', color: '#0e3d5b', cursor: 'pointer', fontWeight: '500' }}>
              <input
                type="radio"
                name="shippingOption"
                value="delivery"
                checked={shippingOption === 'delivery'}
                onChange={() => setShippingOption('delivery')}
                style={{ accentColor: '#e8721b' }}
              />
              Delivery (with Charges)
            </label>
            {/* <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', color: '#0e3d5b', cursor: 'pointer', fontWeight: '500' }}>
              <input
                type="radio"
                name="shippingOption"
                value="pickup"
                checked={shippingOption === 'pickup'}
                onChange={() => setShippingOption('pickup')}
                style={{ accentColor: '#e8721b' }}
              />
              Self Pick-up (from Warehouse)
            </label> */}
          </div>

          <div className="summary-row">
            <span>Shipping</span>
            <span>{shipping(shippingOption) === 0 ? 'FREE' : formatPrice(shipping(shippingOption))}</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading || cartItems.length === 0}>
            {loading
              ? paymentMethod === 'Jazzcash payment'
                ? 'Redirecting to JazzCash...'
                : 'Placing Order...'
              : paymentMethod === 'Jazzcash payment'
                ? 'Pay with JazzCash'
                : 'Place Order'}
          </button>
        </aside>
      </form>
      <AskMeBanner className="ask-me-banner" onClick={() => navigate('/contact')} />
    </div>
  );
};

export default CheckoutPage;
