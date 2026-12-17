import { useState } from 'react';
import { motion } from 'framer-motion';
import AdminHeader from '../../components/AdminHeader';
import { useAuth } from '../../context/AuthContext';

const EyeIcon = ({ open }) =>
  open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );

const AdminChangePasswordPage = () => {
  const { user, changeAdminPassword } = useAuth();
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [show, setShow] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      setError('Please fill in all password fields.');
      return;
    }

    if (form.newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    if (form.currentPassword === form.newPassword) {
      setError('New password must be different from your current password.');
      return;
    }

    setSaving(true);
    try {
      const data = await changeAdminPassword(form);
      setSuccess(data?.message || 'Password updated successfully.');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const inputWrapStyle = {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  };

  const toggleBtnStyle = {
    position: 'absolute',
    right: '8px',
    width: '36px',
    height: '36px',
    border: 'none',
    background: 'transparent',
    color: '#64748b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    borderRadius: '6px',
  };

  return (
    <>
      <AdminHeader title="Change Password" />
      <div className="admin-content">
        <motion.div
          className="admin-chart-card"
          style={{ maxWidth: 560 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 100 }}
        >
          <div className="admin-chart-title">Admin Account Security</div>
          <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            Signed in as <strong style={{ color: '#0e3d5b' }}>{user?.email || 'Admin'}</strong>. Enter your current password to set a new one.
          </p>

          {error && (
            <div className="admin-login-error" style={{ marginBottom: '1rem' }} role="alert">
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              style={{
                marginBottom: '1rem',
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                background: 'rgba(22, 163, 74, 0.12)',
                border: '1px solid rgba(22, 163, 74, 0.35)',
                color: '#15803d',
                fontSize: '0.9rem',
                fontWeight: 600,
              }}
            >
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="admin-modal-field">
              <label htmlFor="admin-current-password">Current Password</label>
              <div style={inputWrapStyle}>
                <input
                  id="admin-current-password"
                  type={show.current ? 'text' : 'password'}
                  value={form.currentPassword}
                  onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                  autoComplete="current-password"
                  placeholder="Enter current password"
                  style={{ width: '100%', paddingRight: '46px' }}
                  required
                />
                <button
                  type="button"
                  style={toggleBtnStyle}
                  onClick={() => setShow((prev) => ({ ...prev, current: !prev.current }))}
                  aria-label={show.current ? 'Hide current password' : 'Show current password'}
                >
                  <EyeIcon open={show.current} />
                </button>
              </div>
            </div>

            <div className="admin-modal-field">
              <label htmlFor="admin-new-password">New Password</label>
              <div style={inputWrapStyle}>
                <input
                  id="admin-new-password"
                  type={show.next ? 'text' : 'password'}
                  value={form.newPassword}
                  onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  style={{ width: '100%', paddingRight: '46px' }}
                  required
                />
                <button
                  type="button"
                  style={toggleBtnStyle}
                  onClick={() => setShow((prev) => ({ ...prev, next: !prev.next }))}
                  aria-label={show.next ? 'Hide new password' : 'Show new password'}
                >
                  <EyeIcon open={show.next} />
                </button>
              </div>
            </div>

            <div className="admin-modal-field">
              <label htmlFor="admin-confirm-password">Confirm New Password</label>
              <div style={inputWrapStyle}>
                <input
                  id="admin-confirm-password"
                  type={show.confirm ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  minLength={6}
                  style={{ width: '100%', paddingRight: '46px' }}
                  required
                />
                <button
                  type="button"
                  style={toggleBtnStyle}
                  onClick={() => setShow((prev) => ({ ...prev, confirm: !prev.confirm }))}
                  aria-label={show.confirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  <EyeIcon open={show.confirm} />
                </button>
              </div>
            </div>

            {form.confirmPassword && form.newPassword !== form.confirmPassword && (
              <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '-0.3rem', marginBottom: '0.85rem', fontWeight: 500 }}>
                Passwords do not match.
              </div>
            )}

            <button
              type="submit"
              className="admin-btn-primary"
              disabled={saving}
              style={{ width: '100%', minHeight: '44px', marginTop: '0.5rem' }}
            >
              {saving ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </motion.div>
      </div>
    </>
  );
};

export default AdminChangePasswordPage;
