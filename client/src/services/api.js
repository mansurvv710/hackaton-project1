import axios from 'axios';

// Render jonli backend manzili fallback bilan
const API_BASE = import.meta.env.VITE_API_URL || 'https://hackaton-project1.onrender.com/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 12000
});

// Request interceptor: JWT Bearer tokenni avtomatik biriktirish
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('logiflow_jwt');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth Endpoints (JWT + Bcrypt + Google OAuth)
export const registerUser = async (data) => {
  const res = await api.post('/auth/register', data);
  return res.data;
};

export const loginUser = async (data) => {
  const res = await api.post('/auth/login', data);
  return res.data;
};

export const googleLoginApi = async (credential) => {
  const res = await api.post('/auth/google', { credential });
  return res.data;
};

export const getMeApi = async () => {
  const res = await api.get('/auth/me');
  return res.data;
};

// Response interceptor: serverning { error: "..." } xabarini aniq yetkazish
api.interceptors.response.use(
  (response) => response,
  (err) => {
    const message = err.response?.data?.error || err.response?.data?.message || err.message || 'Noma\'lum xatolik yuz berdi';
    return Promise.reject(new Error(message));
  }
);

// Health check
export const checkHealth = async () => {
  const res = await api.get('/health');
  return res.data;
};

// Logistika statistikasi
export const getLogisticsStats = async () => {
  const res = await api.get('/stats/summary');
  return res.data;
};

// Yuklar (Shipments CRUD + Search & Filter)
export const getShipments = async (params = {}) => {
  const res = await api.get('/shipments', { params });
  return res.data;
};

export const getShipmentById = async (id) => {
  const res = await api.get(`/shipments/${id}`);
  return res.data;
};

export const createShipment = async (shipmentData) => {
  const res = await api.post('/shipments', shipmentData);
  return res.data;
};

export const updateShipment = async (id, shipmentData) => {
  const res = await api.put(`/shipments/${id}`, shipmentData);
  return res.data;
};

export const deleteShipment = async (id) => {
  const res = await api.delete(`/shipments/${id}`);
  return res.data;
};

// Transport vositalari (Vehicles)
export const getVehicles = async (params = {}) => {
  const res = await api.get('/vehicles', { params });
  return res.data;
};

export const createVehicle = async (vehicleData) => {
  const res = await api.post('/vehicles', vehicleData);
  return res.data;
};

export const updateVehicle = async (id, vehicleData) => {
  const res = await api.put(`/vehicles/${id}`, vehicleData);
  return res.data;
};

export const deleteVehicle = async (id) => {
  const res = await api.delete(`/vehicles/${id}`);
  return res.data;
};

export const getVehicleShipments = async (vehicleId) => {
  const res = await api.get(`/vehicles/${vehicleId}/shipments`);
  return res.data;
};

export default api;
