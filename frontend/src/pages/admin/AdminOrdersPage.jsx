import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AdminHeader from '../../components/AdminHeader';
import api from '../../utils/api';
import { formatPrice, getErrorMessage } from '../../utils/helpers';

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'proceeded'
  const [proceedingId, setProceedingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchOrders = async () => {
    try {
      setError('');
      const { data } = await api.get('/orders');
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleMarkProceeded = async (orderId) => {
    setProceedingId(orderId);
    setError('');
    setSuccessMsg('');
    try {
      const { data: updatedOrder } = await api.put(`/orders/${orderId}/proceed`);
      setOrders((prev) =>
        prev.map((order) => (order._id === orderId ? updatedOrder : order))
      );
      setSelectedOrder((prev) => (prev && prev._id === orderId ? updatedOrder : prev));
      setSuccessMsg(`Order #${orderId.slice(-6).toUpperCase()} marked as Proceeded.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProceedingId(null);
    }
  };

  const stats = useMemo(() => {
    const total = orders.length;
    const proceeded = orders.filter((o) => o.isProceeded).length;
    const pending = total - proceeded;
    const totalAmount = orders.reduce((acc, o) => acc + (Number(o.totalPrice) || 0), 0);
    return { total, pending, proceeded, totalAmount };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (filter === 'pending' && order.isProceeded) return false;
      if (filter === 'proceeded' && !order.isProceeded) return false;
      if (!q) return true;

      const orderCode = order._id?.slice(-6).toLowerCase() || '';
      const name = (order.shippingAddress?.fullName || order.user?.name || '').toLowerCase();
      const email = (order.shippingAddress?.email || order.user?.email || '').toLowerCase();
      const phone = (order.shippingAddress?.phone || '').toLowerCase();
      const city = (order.shippingAddress?.city || '').toLowerCase();
      const itemNames = (order.orderItems || []).map((i) => i.name?.toLowerCase() || '').join(' ');

      return (
        orderCode.includes(q) ||
        order._id?.toLowerCase().includes(q) ||
        name.includes(q) ||
        email.includes(q) ||
        phone.includes(q) ||
        city.includes(q) ||
        itemNames.includes(q)
      );
    });
  }, [orders, filter, search]);

  return (
    <>
      <AdminHeader title="Orders Received" />
      <div className="admin-content">
        {/* Summary Stats */}
        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="admin-stat-icon purchase">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
                <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                <rect x="9" y="3" width="6" height="4" rx="1" />
                <path d="M9 12h6M9 16h6" />
              </svg>
            </div>
            <div>
              <div className="admin-stat-label">Total Orders</div>
              <div className="admin-stat-value">{stats.total}</div>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon invoice">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div>
              <div className="admin-stat-label">Pending Orders</div>
              <div className="admin-stat-value">{stats.pending}</div>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon sales">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div>
              <div className="admin-stat-label">Orders Proceeded</div>
              <div className="admin-stat-value">{stats.proceeded}</div>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon sales">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <div>
              <div className="admin-stat-label">Total Value</div>
              <div className="admin-stat-value">{formatPrice(stats.totalAmount)}</div>
            </div>
          </div>
        </div>

        {error && <div className="admin-login-error" style={{ marginBottom: '1rem' }}>{error}</div>}
        {successMsg && (
          <div className="admin-order-success-toast" role="status">
            <span>{successMsg}</span>
            <button type="button" onClick={() => setSuccessMsg('')} aria-label="Dismiss">&times;</button>
          </div>
        )}

        {/* Filters & Search */}
        <div className="admin-table-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div className="admin-report-tabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`admin-report-tab ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All ({stats.total})
            </button>
            <button
              type="button"
              className={`admin-report-tab ${filter === 'pending' ? 'active' : ''}`}
              onClick={() => setFilter('pending')}
            >
              Pending ({stats.pending})
            </button>
            <button
              type="button"
              className={`admin-report-tab ${filter === 'proceeded' ? 'active' : ''}`}
              onClick={() => setFilter('proceeded')}
            >
              Proceeded ({stats.proceeded})
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div className="admin-search-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                type="text"
                placeholder="Search order #, customer, phone, item..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button type="button" className="admin-report-tab" onClick={fetchOrders}>
              Refresh
            </button>
          </div>
        </div>

        {/* Orders Table */}
        <div className="admin-table-wrap">
          {loading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>
              Loading orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>
              No orders found.
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Payment & Total</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const orderCode = order._id.slice(-6).toUpperCase();
                  const isBusy = proceedingId === order._id;
                  return (
                    <tr key={order._id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>#{orderCode}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--admin-text-muted)' }}>
                          {new Date(order.createdAt).toLocaleString()}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {order.shippingAddress?.fullName || order.user?.name || 'Guest'}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>
                          {order.shippingAddress?.phone || 'No phone'}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--admin-text-muted)' }}>
                          {order.shippingAddress?.city}, {order.shippingAddress?.country}
                        </div>
                      </td>
                      <td>
                        <div className="admin-order-items-preview">
                          {(order.orderItems || []).slice(0, 2).map((item, idx) => (
                            <div key={item._id || idx} className="admin-order-item-line">
                              {item.name} <strong>&times; {item.qty}</strong>
                            </div>
                          ))}
                          {(order.orderItems?.length || 0) > 2 && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--admin-text-muted)' }}>
                              +{order.orderItems.length - 2} more item(s)
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{formatPrice(order.totalPrice)}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--admin-text-muted)' }}>
                          {order.paymentMethod}
                        </div>
                        <span
                          className={`admin-pill ${order.isPaid ? 'good' : 'in-stock'}`}
                          style={{ marginTop: '0.25rem' }}
                        >
                          {order.isPaid ? 'Paid' : 'Unpaid'}
                        </span>
                      </td>
                      <td>
                        {order.isProceeded ? (
                          <div>
                            <span className="admin-pill good">Order Proceeded</span>
                            {order.proceededAt && (
                              <div style={{ fontSize: '0.74rem', color: 'var(--admin-text-muted)', marginTop: '0.25rem' }}>
                                {new Date(order.proceededAt).toLocaleString()}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="admin-pill low-stock">Pending</span>
                        )}
                      </td>
                      <td>
                        <div className="admin-order-actions">
                          {!order.isProceeded ? (
                            <button
                              type="button"
                              className="admin-btn-proceed"
                              disabled={isBusy}
                              onClick={() => handleMarkProceeded(order._id)}
                            >
                              {isBusy ? 'Processing...' : 'Order Proceeded'}
                            </button>
                          ) : (
                            <span className="admin-proceeded-done">Proceeded &#10003;</span>
                          )}
                          <button
                            type="button"
                            className="admin-btn-view"
                            onClick={() => setSelectedOrder(order)}
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Order Details Modal */}
        <AnimatePresence>
          {selectedOrder && (
            <motion.div
              className="admin-modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrder(null)}
            >
              <motion.div
                className="admin-modal"
                style={{ maxWidth: '600px' }}
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2 style={{ margin: 0 }}>Order #{selectedOrder._id.slice(-6).toUpperCase()}</h2>
                  <span className={`admin-pill ${selectedOrder.isProceeded ? 'good' : 'low-stock'}`}>
                    {selectedOrder.isProceeded ? 'Order Proceeded' : 'Pending'}
                  </span>
                </div>

                <div className="admin-order-modal-section">
                  <h3>Customer & Shipping</h3>
                  <p><strong>Name:</strong> {selectedOrder.shippingAddress?.fullName || selectedOrder.user?.name || 'Guest'}</p>
                  <p><strong>Email:</strong> {selectedOrder.shippingAddress?.email || selectedOrder.user?.email || '—'}</p>
                  <p><strong>WhatsApp / Phone:</strong> {selectedOrder.shippingAddress?.phone || '—'}</p>
                  <p>
                    <strong>Address:</strong>{' '}
                    {[
                      selectedOrder.shippingAddress?.address,
                      selectedOrder.shippingAddress?.city,
                      selectedOrder.shippingAddress?.postalCode,
                      selectedOrder.shippingAddress?.country,
                    ].filter(Boolean).join(', ')}
                  </p>
                </div>

                <div className="admin-order-modal-section">
                  <h3>Order Items</h3>
                  <div className="admin-order-modal-items">
                    {(selectedOrder.orderItems || []).map((item, idx) => (
                      <div key={item._id || idx} className="admin-order-modal-item">
                        {item.image && <img src={item.image} alt={item.name} className="admin-table-img" />}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600 }}>{item.name}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>
                            {item.qty} &times; {formatPrice(item.price)}
                          </div>
                        </div>
                        <div style={{ fontWeight: 700 }}>{formatPrice(item.qty * item.price)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="admin-order-modal-section">
                  <h3>Payment & Totals</h3>
                  <p><strong>Method:</strong> {selectedOrder.paymentMethod}</p>
                  <p><strong>Payment Status:</strong> {selectedOrder.isPaid ? `Paid (${new Date(selectedOrder.paidAt).toLocaleString()})` : 'Unpaid'}</p>
                  <p><strong>Shipping:</strong> {selectedOrder.shippingPrice === 0 ? 'FREE' : formatPrice(selectedOrder.shippingPrice)}</p>
                  <p><strong>Total:</strong> {formatPrice(selectedOrder.totalPrice)}</p>
                  <p><strong>Placed At:</strong> {new Date(selectedOrder.createdAt).toLocaleString()}</p>
                  {selectedOrder.isProceeded && selectedOrder.proceededAt && (
                    <p><strong>Proceeded At:</strong> {new Date(selectedOrder.proceededAt).toLocaleString()}</p>
                  )}
                </div>

                <div className="admin-modal-actions">
                  {!selectedOrder.isProceeded && (
                    <button
                      type="button"
                      className="admin-btn-proceed"
                      disabled={proceedingId === selectedOrder._id}
                      onClick={() => handleMarkProceeded(selectedOrder._id)}
                    >
                      {proceedingId === selectedOrder._id ? 'Processing...' : 'Order Proceeded'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={() => setSelectedOrder(null)}
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};

export default AdminOrdersPage;
