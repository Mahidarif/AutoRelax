import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AdminHeader from '../../components/AdminHeader';
import api from '../../utils/api';
import { formatPrice } from '../../utils/helpers';

const defaultForm = {
  productId: '',
  type: 'Returned',
  condition: 'Restocked',
  qty: 1,
  deliveryFeePaidBySeller: 0,
  orderIdDisplay: '',
  reason: '',
};

const AdminReturnsDamagesPage = () => {
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    totalReturns: 0,
    totalDamaged: 0,
    totalDeliveryLoss: 0,
    totalNetLoss: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  // Fetch Return/Damage records
  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.keyword = search.trim();
      if (filterType !== 'All') params.type = filterType;

      const { data } = await api.get('/admin/returns-damages', { params });
      setRecords(data.records || []);
      if (data.summary) {
        setSummary(data.summary);
      }
    } catch (err) {
      console.error('Failed to fetch returns & damages:', err);
    } finally {
      setLoading(false);
    }
  }, [search, filterType]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  // Fetch product list for modal dropdown
  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const { data } = await api.get('/admin/inventory');
      const items = data.items || data || [];
      setProducts(items);
      if (items.length > 0 && !form.productId) {
        setForm(prev => ({ ...prev, productId: items[0]._id }));
      }
    } catch (err) {
      console.warn('Failed to fetch from /admin/inventory, attempting fallback...', err);
      try {
        const { data } = await api.get('/products');
        const items = data.products || data || [];
        setProducts(items);
        if (items.length > 0 && !form.productId) {
          setForm(prev => ({ ...prev, productId: items[0]._id }));
        }
      } catch (e) {
        console.error('Failed to fetch products', e);
      }
    } finally {
      setLoadingProducts(false);
    }
  };

  const openModal = () => {
    setForm(defaultForm);
    setModalError('');
    setShowModal(true);
    fetchProducts();
  };

  // Selected product & live calculations in modal
  const selectedProduct = products.find(p => p._id === form.productId);
  const costPrice = selectedProduct?.purchasePrice || 0;
  const currentStock = selectedProduct?.countInStock ?? 0;
  const qty = Math.max(1, Number(form.qty) || 1);
  const deliveryLoss = Math.max(0, Number(form.deliveryFeePaidBySeller) || 0);

  let stockImpactText = '';
  let stockImpactType = 'neutral'; // 'positive' | 'negative' | 'neutral'
  let itemLoss = 0;

  if (form.type === 'Returned') {
    if (form.condition === 'Restocked') {
      stockImpactText = `+${qty} to stock (Restocked)`;
      stockImpactType = 'positive';
      itemLoss = 0;
    } else {
      stockImpactText = 'No stock change (Write-off / Scrapped)';
      stockImpactType = 'neutral';
      itemLoss = costPrice * qty;
    }
  } else {
    // Damaged
    stockImpactText = `-${qty} from stock (Damaged deduction)`;
    stockImpactType = 'negative';
    itemLoss = costPrice * qty;
  }

  const calculatedTotalLoss = itemLoss + deliveryLoss;

  // Save log entry
  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.productId) {
      setModalError('Please select a product.');
      return;
    }

    if (qty <= 0) {
      setModalError('Quantity must be at least 1.');
      return;
    }

    setSaving(true);
    setModalError('');

    try {
      await api.post('/admin/returns-damages', {
        type: form.type,
        productId: form.productId,
        qty,
        condition: form.type === 'Damaged' ? 'Scrapped/Damaged' : form.condition,
        deliveryFeePaidBySeller: deliveryLoss,
        reason: form.reason.trim(),
        orderIdDisplay: form.orderIdDisplay.trim(),
      });
      setShowModal(false);
      fetchRecords();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to save return/damage record.');
    } finally {
      setSaving(false);
    }
  };

  // Delete record & rollback stock
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this log? This will also restore product inventory.')) {
      return;
    }
    try {
      await api.delete(`/admin/returns-damages/${id}`);
      fetchRecords();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete record.');
    }
  };

  // Stat cards configuration
  const statCards = [
    {
      label: 'Total Returned',
      value: `${summary.totalReturns || 0} items`,
      cls: 'purchase',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 7v6h6" />
          <path d="M21 17a9 9 0 00-9-9 9 9 0 00-6 2.3L3 13" />
        </svg>
      ),
    },
    {
      label: 'Total Damaged / Scrapped',
      value: `${summary.totalDamaged || 0} items`,
      cls: 'expenses',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
    },
    {
      label: 'Delivery Losses',
      value: formatPrice(summary.totalDeliveryLoss || 0),
      cls: 'invoice',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="1" y="3" width="15" height="13" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
      ),
    },
    {
      label: 'Net Financial Loss',
      value: formatPrice(summary.totalNetLoss || 0),
      cls: 'expenses',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="1" x2="12" y2="23" />
          <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
        </svg>
      ),
    },
  ];

  return (
    <>
      <AdminHeader title="Returns & Damages" />
      <div className="admin-content">
        {/* Metric Summary Cards */}
        <div className="admin-stats-grid">
          {statCards.map((c, i) => (
            <motion.div
              key={c.label}
              className="admin-stat-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08, type: 'spring', stiffness: 100 }}
            >
              <div className={`admin-stat-icon ${c.cls}`}>
                {c.icon}
              </div>
              <div>
                <div className="admin-stat-label">{c.label}</div>
                <div className="admin-stat-value">{c.value}</div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Action Bar */}
        <div className="admin-table-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', flex: 1, maxWidth: '640px' }}>
            {/* Search Input */}
            <div className="admin-search-box" style={{ flex: 1, minWidth: '220px' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                placeholder="Search by product name..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#94a3b8',
                    fontSize: '1.2rem',
                    padding: '0 4px',
                    lineHeight: 1,
                  }}
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            {/* Filter Dropdown */}
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              style={{
                padding: '0.65rem 0.95rem',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
                background: '#ffffff',
                color: '#1E293B',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
                outline: 'none',
                height: '42px',
              }}
            >
              <option value="All">All Types</option>
              <option value="Returned">Returned</option>
              <option value="Damaged">Damaged</option>
            </select>
          </div>

          {/* Log Return / Damage button */}
          <button className="admin-btn-add" onClick={openModal}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: '6px' }}>
              <path d="M12 5v14M5 12h14" />
            </svg>
            + Log Return / Damage
          </button>
        </div>

        {/* History Table */}
        <motion.div
          className="admin-table-wrap"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <table className="admin-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Product</th>
                <th>Type</th>
                <th>Condition</th>
                <th>Qty</th>
                <th>Delivery Fee Paid</th>
                <th>Total Loss</th>
                <th>Reason / Order</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {records.map(record => (
                <tr key={record._id}>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                    {new Date(record.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                  <td style={{ fontWeight: 600, color: '#1E293B' }}>
                    {record.productName}
                  </td>
                  <td>
                    {record.type === 'Returned' ? (
                      <span
                        className="admin-pill"
                        style={{ background: 'rgba(59, 130, 246, 0.12)', color: '#2563EB', fontWeight: 600 }}
                      >
                        Returned
                      </span>
                    ) : (
                      <span
                        className="admin-pill"
                        style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#DC2626', fontWeight: 600 }}
                      >
                        Damaged
                      </span>
                    )}
                  </td>
                  <td>
                    {record.condition === 'Restocked' ? (
                      <span
                        className="admin-pill"
                        style={{ background: 'rgba(16, 185, 129, 0.12)', color: '#059669', fontWeight: 600 }}
                      >
                        Restocked
                      </span>
                    ) : (
                      <span
                        className="admin-pill"
                        style={{ background: 'rgba(232, 114, 27, 0.12)', color: '#D97706', fontWeight: 600 }}
                      >
                        Scrapped/Damaged
                      </span>
                    )}
                  </td>
                  <td style={{ fontWeight: 600 }}>{record.qty}</td>
                  <td>{formatPrice(record.deliveryFeePaidBySeller || 0)}</td>
                  <td style={{ fontWeight: 700, color: (record.totalLoss || 0) > 0 ? '#EF4444' : '#10B981' }}>
                    {formatPrice(record.totalLoss || 0)}
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', maxWidth: '240px' }}>
                      {record.orderIdDisplay && (
                        <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>
                          Ref: {record.orderIdDisplay}
                        </span>
                      )}
                      <span style={{ fontSize: '0.85rem', color: '#334155', wordBreak: 'break-word' }}>
                        {record.reason || '—'}
                      </span>
                    </div>
                  </td>
                  <td>
                    <button
                      className="admin-action-btn delete"
                      title="Delete log & restore stock"
                      onClick={() => handleDelete(record._id)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}

              {/* Loading state */}
              {loading && (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748B' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <svg
                        style={{ animation: 'spin 1s linear infinite' }}
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      >
                        <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                      </svg>
                      Loading records...
                    </div>
                  </td>
                </tr>
              )}

              {/* Empty state */}
              {!loading && records.length === 0 && (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#64748B' }}>
                    <div style={{ fontSize: '1rem', fontWeight: 600, color: '#1E293B', marginBottom: '0.35rem' }}>
                      No return or damage logs found
                    </div>
                    <div style={{ fontSize: '0.85rem' }}>
                      {search || filterType !== 'All'
                        ? 'Try clearing the search query or adjusting your filters.'
                        : 'Click "+ Log Return / Damage" above to register a return or written-off item.'}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </motion.div>

        {/* Modal: Log Return / Damage */}
        <AnimatePresence>
          {showModal && (
            <motion.div
              className="admin-modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
            >
              <motion.div
                className="admin-modal"
                style={{ maxWidth: '560px' }}
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                onClick={e => e.stopPropagation()}
              >
                <h2>Log Return / Damaged Item</h2>

                {modalError && (
                  <div
                    style={{
                      color: '#DC2626',
                      background: '#FEE2E2',
                      padding: '0.65rem 0.9rem',
                      borderRadius: '8px',
                      marginBottom: '1rem',
                      fontSize: '0.88rem',
                      fontWeight: 500,
                    }}
                  >
                    {modalError}
                  </div>
                )}

                <form onSubmit={handleSave}>
                  {/* Select Product */}
                  <div className="admin-modal-field">
                    <label>Select Product *</label>
                    {loadingProducts ? (
                      <div style={{ fontSize: '0.85rem', color: '#64748B', padding: '0.5rem 0' }}>
                        Loading products...
                      </div>
                    ) : (
                      <select
                        value={form.productId}
                        onChange={e => setForm({ ...form, productId: e.target.value })}
                        required
                      >
                        <option value="" disabled>-- Select a product --</option>
                        {products.map(p => (
                          <option key={p._id} value={p._id}>
                            {p.name} (Stock: {p.countInStock})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Selected Product Specs info pill */}
                  {selectedProduct && (
                    <div
                      style={{
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        padding: '0.65rem 0.85rem',
                        marginBottom: '1rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.82rem',
                        color: '#475569',
                      }}
                    >
                      <div>
                        <strong>Purchase Cost:</strong> {formatPrice(costPrice)}
                      </div>
                      <div>
                        <strong>Current Stock:</strong>{' '}
                        <span
                          style={{
                            fontWeight: 700,
                            color: currentStock <= 5 ? '#e8721b' : '#10B981',
                          }}
                        >
                          {currentStock} units
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Type Selector */}
                  <div className="admin-modal-field">
                    <label>Type *</label>
                    <select
                      value={form.type}
                      onChange={e => {
                        const newType = e.target.value;
                        setForm(prev => ({
                          ...prev,
                          type: newType,
                          condition: newType === 'Damaged' ? 'Scrapped/Damaged' : prev.condition,
                        }));
                      }}
                    >
                      <option value="Returned">Returned (Customer Return / RTO)</option>
                      <option value="Damaged">Damaged (Warehouse / Direct Breakage)</option>
                    </select>
                  </div>

                  {/* Condition Selector (if Returned) */}
                  {form.type === 'Returned' ? (
                    <div className="admin-modal-field">
                      <label>Condition *</label>
                      <select
                        value={form.condition}
                        onChange={e => setForm({ ...form, condition: e.target.value })}
                      >
                        <option value="Restocked">Restocked (Adds items back to inventory)</option>
                        <option value="Scrapped/Damaged">Scrapped/Damaged (Write-off, inventory not restocked)</option>
                      </select>
                    </div>
                  ) : (
                    <div className="admin-modal-field">
                      <label>Condition</label>
                      <input
                        type="text"
                        value="Scrapped/Damaged (Inventory will be deducted)"
                        disabled
                        style={{ background: '#F1F5F9', color: '#64748B', cursor: 'not-allowed' }}
                      />
                    </div>
                  )}

                  {/* Quantity */}
                  <div className="admin-modal-field">
                    <label>Quantity *</label>
                    <input
                      type="number"
                      min="1"
                      value={form.qty}
                      onChange={e => setForm({ ...form, qty: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                      required
                    />
                  </div>

                  {/* Delivery Charges Paid by Seller */}
                  <div className="admin-modal-field">
                    <label>Delivery Charges Paid by Seller (Rs.)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0"
                      value={form.deliveryFeePaidBySeller}
                      onChange={e =>
                        setForm({
                          ...form,
                          deliveryFeePaidBySeller: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                    />
                    <small style={{ color: '#64748B', fontSize: '0.75rem', marginTop: '2px' }}>
                      Courier/return charges incurred by seller for this shipment.
                    </small>
                  </div>

                  {/* Order Reference / Customer Note */}
                  <div className="admin-modal-field">
                    <label>Order Reference / Customer Note (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Order #65d4fa or Customer John"
                      value={form.orderIdDisplay}
                      onChange={e => setForm({ ...form, orderIdDisplay: e.target.value })}
                    />
                  </div>

                  {/* Reason */}
                  <div className="admin-modal-field">
                    <label>Reason for Return / Damage</label>
                    <textarea
                      rows="2"
                      placeholder="e.g. Broken seal upon customer delivery, bottle dented, customer refused parcel..."
                      value={form.reason}
                      onChange={e => setForm({ ...form, reason: e.target.value })}
                    />
                  </div>

                  {/* Live Summary Alert */}
                  <div
                    style={{
                      background: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      borderRadius: '10px',
                      padding: '0.85rem 1rem',
                      marginTop: '1.25rem',
                      marginBottom: '1.25rem',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        color: '#1E40AF',
                        marginBottom: '0.4rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                      </svg>
                      Live Impact Summary
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#1E293B', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <div>
                        <strong>Stock Impact: </strong>
                        <span
                          style={{
                            color:
                              stockImpactType === 'positive'
                                ? '#10B981'
                                : stockImpactType === 'negative'
                                ? '#EF4444'
                                : '#64748B',
                            fontWeight: 700,
                          }}
                        >
                          {stockImpactText}
                        </span>
                      </div>
                      <div>
                        <strong>Calculated Loss: </strong>
                        <span style={{ color: calculatedTotalLoss > 0 ? '#EF4444' : '#10B981', fontWeight: 700 }}>
                          {formatPrice(calculatedTotalLoss)}
                        </span>
                        <span style={{ color: '#64748B', fontSize: '0.8rem', marginLeft: '6px' }}>
                          (Item Loss: {formatPrice(itemLoss)} + Delivery Fee: {formatPrice(deliveryLoss)})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="admin-modal-actions">
                    <button
                      type="button"
                      className="btn-cancel"
                      onClick={() => setShowModal(false)}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="admin-btn-add"
                      style={{ margin: 0, opacity: saving ? 0.8 : 1 }}
                      disabled={saving}
                    >
                      {saving ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <svg
                            style={{ animation: 'spin 1s linear infinite' }}
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                          >
                            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                          </svg>
                          Saving...
                        </span>
                      ) : (
                        'Save Record'
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};

export default AdminReturnsDamagesPage;
