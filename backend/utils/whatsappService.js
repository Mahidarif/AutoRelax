const DEFAULT_API_VERSION = 'v21.0';
const DEFAULT_COUNTRY_CODE = '92';

const formatPrice = (amount) =>
  `Rs. ${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0)}`;

/**
 * Normalizes a phone number into E.164 digits without a leading "+" (as required by Meta WhatsApp Cloud API).
 * Examples (with default country code "92"):
 *   "0300-1234567"    -> "923001234567"
 *   "+92 300 1234567" -> "923001234567"
 *   "00923001234567"  -> "923001234567"
 */
export const formatWhatsAppNumber = (rawPhone) => {
  if (typeof rawPhone !== 'string') return '';

  let digits = rawPhone.replace(/[^\d+]/g, '');
  if (!digits) return '';

  if (digits.startsWith('+')) {
    digits = digits.slice(1);
  } else if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    const countryCode = (process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || DEFAULT_COUNTRY_CODE).replace(/\D/g, '');
    digits = `${countryCode}${digits.slice(1)}`;
  }

  digits = digits.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15 ? digits : '';
};

const buildOrderConfirmationText = (order) => {
  const orderCode = String(order._id || '').slice(-6).toUpperCase();
  const customerName = order.shippingAddress?.fullName || 'Customer';
  const itemsList = (order.orderItems || [])
    .map((item) => `- ${item.name} x ${item.qty} (${formatPrice(item.price * item.qty)})`)
    .join('\n');

  const addressParts = [
    order.shippingAddress?.address,
    order.shippingAddress?.city,
    order.shippingAddress?.postalCode,
    order.shippingAddress?.country,
  ].filter(Boolean);

  return [
    `Hello ${customerName},`,
    '',
    `Your order #${orderCode} has been placed successfully!`,
    '',
    'Order Summary:',
    itemsList,
    '',
    `Shipping: ${order.shippingPrice === 0 ? 'FREE' : formatPrice(order.shippingPrice)}`,
    `Total: ${formatPrice(order.totalPrice)}`,
    `Payment Method: ${order.paymentMethod}`,
    `Delivery Address: ${addressParts.join(', ')}`,
    '',
    'Thank you for shopping with AutoRelax!',
  ].join('\n');
};

/**
 * Sends an order confirmation text message via the Meta WhatsApp Cloud API.
 * Never throws so order placement is never blocked by notification failures.
 */
export const sendOrderConfirmationWhatsApp = async (order) => {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const apiVersion = process.env.WHATSAPP_API_VERSION || DEFAULT_API_VERSION;

  if (!accessToken || !phoneNumberId) {
    console.warn('[WhatsApp] Skipping order confirmation: WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not configured.');
    return { sent: false, reason: 'not_configured' };
  }

  const recipient = formatWhatsAppNumber(order?.shippingAddress?.phone);
  if (!recipient) {
    console.warn('[WhatsApp] Skipping order confirmation: invalid or missing customer phone number.');
    return { sent: false, reason: 'invalid_phone' };
  }

  const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: recipient,
    type: 'text',
    text: {
      preview_url: false,
      body: buildOrderConfirmationText(order),
    },
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`[WhatsApp] Meta API error (${response.status}):`, errorBody);
      return { sent: false, reason: 'api_error' };
    }

    return { sent: true };
  } catch (err) {
    console.error('[WhatsApp] Failed to send order confirmation:', err.message);
    return { sent: false, reason: 'network_error' };
  }
};
