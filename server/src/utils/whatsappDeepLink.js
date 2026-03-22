/**
 * Builds a WhatsApp wa.me deep link with pre-filled message text.
 * No whatsapp-web.js, no QR scan, no ban risk.
 *
 * @param {string} phone - international format without '+', e.g. "919876543210"
 * @param {string} message - plain text message
 * @returns {string} wa.me URL
 */
function buildWhatsAppLink(phone, message) {
  // Strip non-digit chars (handles +91... format too)
  const cleanPhone = phone.replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

module.exports = { buildWhatsAppLink };
