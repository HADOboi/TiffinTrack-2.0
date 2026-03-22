import api from './axios';

// ── Auth ─────────────────────────────────────────────────────────────────────
export const sendOtp = (phone) => api.post('/auth/send-otp', { phone });
export const verifyOtp = (phone, otp) => api.post('/auth/verify-otp', { phone, otp });
export const completeProfile = (data) => api.post('/auth/complete-profile', data);

// ── Provider ─────────────────────────────────────────────────────────────────
export const getProviders = () => api.get('/providers');
export const getProviderPublic = (id) => api.get(`/providers/${id}`);
export const getMyProvider = () => api.get('/providers/me');
export const updateMyProvider = (data) => api.put('/providers/me', data);
export const getMyCustomers = () => api.get('/providers/me/customers');
export const getProviderMenu = (date) => api.get(`/providers/me/daily-menu${date ? `?date=${date}` : ''}`);
export const upsertProviderMenu = (data) => api.post('/providers/me/daily-menu', data);
export const getProviderOrders = (date) => api.get(`/providers/me/orders?date=${date}`);
export const getKitchenSummary = (date) => api.get(`/providers/me/kitchen-summary?date=${date}`);
export const updateOrderStatus = (id, status) => api.put(`/providers/me/orders/${id}/status`, { status });
export const getDeliveryRoute = (date) => api.get(`/providers/me/delivery-route?date=${date}`);
export const getProviderBilling = (month) => api.get(`/providers/me/billing?month=${month}`);
export const getProviderJoinRequests = (providerId) => api.get(`/providers/${providerId}/join-requests`);

// ── Customer ─────────────────────────────────────────────────────────────────
export const getMyCustomer = () => api.get('/customers/me');
export const updateMyCustomer = (data) => api.put('/customers/me', data);
export const getMyProvidersForCustomer = () => api.get('/customers/me/providers');
export const getCustomerMenu = (date, providerId) => api.get(`/customers/me/daily-menu?providerId=${providerId}${date ? `&date=${date}` : ''}`);
export const placeOrder = (data) => api.post('/customers/me/orders', data);
export const cancelOrder = (id) => api.delete(`/customers/me/orders/${id}`);
export const getMyOrders = () => api.get('/customers/me/orders');
export const getMyBill = (month, providerId) => api.get(`/customers/me/bill?month=${month}${providerId ? `&providerId=${providerId}` : ''}`);
export const addAddress = (data) => api.post('/customers/me/addresses', data);
export const updateAddress = (id, data) => api.put(`/customers/me/addresses/${id}`, data);
export const deleteAddress = (id) => api.delete(`/customers/me/addresses/${id}`);

// ── Join Requests ─────────────────────────────────────────────────────────────
export const applyToProvider = (data) => api.post('/join-requests', data);
export const respondToJoinRequest = (id, status) => api.put(`/join-requests/${id}`, { status });

// ── Payments ──────────────────────────────────────────────────────────────────
export const getProviderPayments = (month) => api.get(`/payments/provider${month ? `?month=${month}` : ''}`);
export const getCustomerPayments = (month) => api.get(`/payments/customer${month ? `?month=${month}` : ''}`);
export const recordPayment = (data) => api.post('/payments', data);

// ── Geocoding ─────────────────────────────────────────────────────────────────
export const reverseGeocode = async (lat, lng) => {
  try {
    const res = await window.fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
    const data = await res.json();
    return data.display_name;
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
};
