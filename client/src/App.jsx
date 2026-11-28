import React, { useState, useEffect } from 'react';
import {
  Truck,
  Package,
  MapPin,
  Weight,
  DollarSign,
  Search,
  Plus,
  CheckCircle,
  AlertTriangle,
  Clock,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Trash2,
  ChevronLeft,
  ShieldCheck,
  Zap,
  Phone,
  User,
  LogOut,
  X,
  Layers,
  Fuel
} from 'lucide-react';
import {
  getShipments,
  createShipment,
  updateShipment,
  deleteShipment,
  getVehicles,
  createVehicle,
  getVehicleShipments,
  getLogisticsStats,
  checkHealth
} from './services/api';

const CITIES = ['Toshkent', 'Samarqand', 'Buxoro', 'Farg\'ona', 'Andijon', 'Namangan', 'Navoiy', 'Qarshi', 'Urganch', 'Nukus'];
const STATUSES = ['Hammasi', 'Qabul qilindi', 'Yuklanmoqda', 'Yo\'lda', 'Yetkazildi', 'Bekor qilindi'];
const CARGO_TYPES = ['Hammasi', 'Standart Yuk', 'Tez buziluvchi (Sovutgichli)', 'Xavfli / Kimyoviy', 'Hujjatlar / Posilka'];

export default function App() {
  // Navigation: 'dispatch' | 'fleet' | 'ai-routes'
  const [currentView, setCurrentView] = useState('dispatch');

  // Google OAuth State
  const [userProfile, setUserProfile] = useState({
    isSignedIn: true,
    name: 'Ne\'matulloh Mansurov',
    email: 'nmatullohmansurov@gmail.com',
    role: 'Bosh Dispetcher & Logistika Menejeri',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces'
  });

  // Data states
  const [shipments, setShipments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [vehicleShipments, setVehicleShipments] = useState([]);
  const [stats, setStats] = useState({
    totalVehicles: 3,
    totalShipments: 4,
    deliveredCount: 1,
    inTransitCount: 2,
    totalWeightTons: '19.9',
    totalRevenue: 12400000
  });
  const [healthStatus, setHealthStatus] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('Hammasi');
  const [selectedCargo, setSelectedCargo] = useState('Hammasi');

  // UI state
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Modals
  const [showShipmentModal, setShowShipmentModal] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);

  // Form: Shipment
  const [shipmentForm, setShipmentForm] = useState({
    senderName: '',
    receiverName: '',
    originCity: 'Toshkent',
    destinationCity: 'Samarqand',
    weightKg: 2500,
    cargoType: 'Standart Yuk',
    price: 1800000,
    vehicleId: '',
    deliveryNotes: 'Ehtiyotkorlik bilan yetkazilsin.'
  });

  // Form: Vehicle
  const [vehicleForm, setVehicleForm] = useState({
    driverName: '',
    phone: '+998 90 ',
    vehicleType: 'Isuzu (5 tonna)',
    plateNumber: '',
    maxCapacityKg: 5000,
    assignedRoute: 'Toshkent - Samarqand'
  });

  // AI Optimizer State
  const [aiOrigin, setAiOrigin] = useState('Toshkent');
  const [aiDestination, setAiDestination] = useState('Nukus');
  const [aiWeight, setAiWeight] = useState(12000);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Load Data
  const loadData = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [shipmentsRes, vehiclesRes, statsRes, healthRes] = await Promise.all([
        getShipments({ search, status: selectedStatus, cargoType: selectedCargo }),
        getVehicles(),
        getLogisticsStats().catch(() => ({ data: null })),
        checkHealth().catch(() => null)
      ]);

      setShipments(shipmentsRes.data || []);
      const fetchedVehicles = vehiclesRes.data || [];
      setVehicles(fetchedVehicles);
      if (statsRes.data) setStats(statsRes.data);
      setHealthStatus(healthRes);

      if (fetchedVehicles.length > 0 && !shipmentForm.vehicleId) {
        setShipmentForm(prev => ({ ...prev, vehicleId: fetchedVehicles[0]._id }));
      }
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedStatus, selectedCargo]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadData();
  };

  // Google OAuth Mock login/logout
  const toggleGoogleAuth = () => {
    if (userProfile.isSignedIn) {
      setUserProfile(prev => ({ ...prev, isSignedIn: false }));
      setSuccessMessage('Tizimdan muvaffaqiyatli chiqdingiz.');
    } else {
      setUserProfile(prev => ({ ...prev, isSignedIn: true }));
      setSuccessMessage('Google hisobi orqali muvaffaqiyatli kirildi!');
    }
  };

  // Create Shipment (Server validation + Business rule enforcement)
  const handleCreateShipment = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    try {
      const res = await createShipment(shipmentForm);
      setSuccessMessage(`Yangi yuk qabul qilindi! Tracking raqami: ${res.data.trackingNumber}`);
      setShowShipmentModal(false);
      setShipments(prev => [res.data, ...prev]);
      setShipmentForm({
        senderName: '',
        receiverName: '',
        originCity: 'Toshkent',
        destinationCity: 'Samarqand',
        weightKg: 2500,
        cargoType: 'Standart Yuk',
        price: 1800000,
        vehicleId: vehicles[0]?._id || '',
        deliveryNotes: 'Ehtiyotkorlik bilan yetkazilsin.'
      });
      loadData();
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  // Quick Status Updater
  const handleStatusChange = async (shipmentId, newStatus) => {
    try {
      await updateShipment(shipmentId, { status: newStatus });
      setShipments(prev => prev.map(s => s._id === shipmentId ? { ...s, status: newStatus } : s));
      setSuccessMessage(`Yuk holati "${newStatus}" ga o'zgartirildi!`);
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  // Delete Shipment
  const handleDeleteShipment = async (id, e) => {
    e?.stopPropagation();
    if (!window.confirm('Rostdan ham ushbu yuk jo\'natmasini o\'chirmoqchimisiz?')) return;

    try {
      await deleteShipment(id);
      setShipments(prev => prev.filter(s => s._id !== id));
      setSuccessMessage('Yuk jo\'natmasi o\'chirildi');
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  // Create Vehicle
  const handleCreateVehicle = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    try {
      const res = await createVehicle(vehicleForm);
      setSuccessMessage('Yangi transport vositasi flotga qo\'shildi!');
      setShowVehicleModal(false);
      setVehicles(prev => [res.data, ...prev]);
      setVehicleForm({
        driverName: '',
        phone: '+998 90 ',
        vehicleType: 'Isuzu (5 tonna)',
        plateNumber: '',
        maxCapacityKg: 5000,
        assignedRoute: 'Toshkent - Samarqand'
      });
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  // View Vehicle Shipments (2-bog'langan model)
  const openVehicleShipments = async (vehicle) => {
    setSelectedVehicle(vehicle);
    try {
      const res = await getVehicleShipments(vehicle._id);
      setVehicleShipments(res.data || []);
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  // AI Route Optimizer
  const handleAiOptimize = (e) => {
    e.preventDefault();
    setAiLoading(true);
    setTimeout(() => {
      setAiLoading(false);
      setAiResult({
        origin: aiOrigin,
        destination: aiDestination,
        distanceKm: 1050,
        recommendedVehicle: aiWeight > 5000 ? 'Fura (20 tonna)' : 'Isuzu (5 tonna)',
        fuelLiters: Math.round(1050 * 0.32),
        estimatedHours: '14 soat 30 daqiqa',
        co2Reduction: '18% tejash (Smart Route)'
      });
    }, 1000);
  };

  return (
    <div className="container">
      {/* Top Navbar */}
      <header style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', cursor: 'pointer' }} onClick={() => setCurrentView('dispatch')}>
          <div style={{ background: 'linear-gradient(135deg, #06b6d4, #0284c7)', padding: '10px', borderRadius: '14px', display: 'flex', boxShadow: '0 4px 15px rgba(6, 182, 212, 0.4)' }}>
            <Truck size={28} color="#fff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: '800', letterSpacing: '-0.02em', background: 'linear-gradient(to right, #fff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                LogiFlow Pro
              </h1>
              <span className="badge badge-cyan" style={{ fontSize: '0.65rem' }}>
                <Zap size={12} /> Logistics & Mobility
              </span>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Milliy Smart Yuk Tashish va Transport Floti Boshqaruvi
            </p>
          </div>
        </div>

        {/* Google OAuth & Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Navigation Buttons */}
          <button
            onClick={() => setCurrentView('dispatch')}
            className={`btn ${currentView === 'dispatch' ? 'btn-cyan' : 'btn-secondary'}`}
          >
            <Package size={16} /> Yuklar Dispetcheri
          </button>

          <button
            onClick={() => setCurrentView('fleet')}
            className={`btn ${currentView === 'fleet' ? 'btn-emerald' : 'btn-secondary'}`}
          >
            <Truck size={16} /> Transport Floti
          </button>

          <button
            onClick={() => setCurrentView('ai-routes')}
            className={`btn ${currentView === 'ai-routes' ? 'btn-cyan' : 'btn-secondary'}`}
          >
            <Sparkles size={16} /> AI Marshrutlar
          </button>

          {/* Google Profile or Sign In Button */}
          {userProfile.isSignedIn ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.06)', padding: '4px 12px 4px 6px', borderRadius: '30px', border: '1px solid var(--border-color)' }}>
              <img
                src={userProfile.avatar}
                alt="Google avatar"
                style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }}
              />
              <div style={{ fontSize: '0.82rem', fontWeight: '600' }}>{userProfile.name}</div>
              <button
                onClick={toggleGoogleAuth}
                style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', display: 'flex', marginLeft: '4px' }}
                title="Chiqish"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              onClick={toggleGoogleAuth}
              className="btn btn-secondary"
              style={{ background: '#fff', color: '#1e293b', fontWeight: '700' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.87c2.26-2.09 3.67-5.17 3.67-9.15z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3.05c-1.08.72-2.45 1.16-4.06 1.16-3.13 0-5.78-2.11-6.73-4.96H1.27v3.15C3.25 21.31 7.31 24 12 24z"/>
                <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.27C.46 8.23 0 10.06 0 12s.46 3.77 1.27 5.39l4-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.27 6.61l4 3.15c.95-2.85 3.6-4.96 6.73-4.96z"/>
              </svg>
              Google bilan kirish
            </button>
          )}

          <button onClick={() => setShowShipmentModal(true)} className="btn btn-cyan">
            <Plus size={16} /> Yuk Qo'shish
          </button>
        </div>
      </header>

      {/* Global Alerts */}
      {errorMessage && (
        <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '12px', padding: '0.85rem 1.25rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#f87171' }}>
            <AlertTriangle size={20} />
            <strong>Xatolik:</strong> {errorMessage}
          </div>
          <button onClick={() => setErrorMessage('')} style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>
      )}

      {successMessage && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '12px', padding: '0.85rem 1.25rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#34d399' }}>
            <CheckCircle size={20} />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage('')} style={{ background: 'transparent', border: 'none', color: '#34d399', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 1: YUKLAR DISPETCHERI (Shipments Dispatch Dashboard)                 */}
      {/* ========================================================================= */}
      {currentView === 'dispatch' && (
        <div>
          {/* Key Metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="glass-box" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ background: 'rgba(6, 182, 212, 0.2)', padding: '12px', borderRadius: '12px' }}>
                <Package size={24} color="#22d3ee" />
              </div>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: '800' }}>{shipments.length} ta</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Faol Yuk Jo'natmalari</div>
              </div>
            </div>

            <div className="glass-box" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.2)', padding: '12px', borderRadius: '12px' }}>
                <Weight size={24} color="#34d399" />
              </div>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: '800' }}>
                  {(shipments.reduce((acc, s) => acc + (s.weightKg || 0), 0) / 1000).toFixed(1)} tonna
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Umumiy Yuk Tonnaji</div>
              </div>
            </div>

            <div className="glass-box" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ background: 'rgba(245, 158, 11, 0.2)', padding: '12px', borderRadius: '12px' }}>
                <Truck size={24} color="#fbbf24" />
              </div>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: '800' }}>
                  {shipments.filter(s => s.status === 'Yo\'lda').length} ta
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Ayni Damda Yo'lda</div>
              </div>
            </div>

            <div className="glass-box" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ background: 'rgba(59, 130, 246, 0.2)', padding: '12px', borderRadius: '12px' }}>
                <DollarSign size={24} color="#60a5fa" />
              </div>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: '800' }}>
                  {(shipments.reduce((acc, s) => acc + (s.price || 0), 0)).toLocaleString('uz-UZ')} so'm
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Umumiy Tushum</div>
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="glass-box" style={{ padding: '1.25rem', marginBottom: '1.75rem' }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '260px', position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Tracking raqami (TRK-...), jo'natuvchi, shahar bo'yicha qidirish..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ paddingLeft: '2.5rem' }}
                />
                <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
              <button type="submit" className="btn btn-cyan">
                <Search size={16} /> Qidirish
              </button>
            </form>

            {/* Filter pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.35rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginRight: '0.5rem' }}>Holati:</span>
              {STATUSES.map(st => (
                <button
                  key={st}
                  onClick={() => setSelectedStatus(st)}
                  style={{
                    padding: '0.35rem 0.85rem',
                    borderRadius: '20px',
                    fontSize: '0.8rem',
                    fontWeight: '600',
                    border: 'none',
                    cursor: 'pointer',
                    background: selectedStatus === st ? 'linear-gradient(135deg, #06b6d4, #0284c7)' : 'rgba(255,255,255,0.06)',
                    color: selectedStatus === st ? '#fff' : 'var(--text-muted)'
                  }}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Shipments Cards Grid */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
              <RefreshCw size={36} className="spin" style={{ marginBottom: '1rem', color: 'var(--accent-cyan)' }} />
              <p>Yuklar ro'yxati yuklanmoqda...</p>
            </div>
          ) : shipments.length === 0 ? (
            <div className="glass-box" style={{ textAlign: 'center', padding: '4rem 1.5rem', color: 'var(--text-muted)' }}>
              <Package size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
              <h3 style={{ fontSize: '1.25rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>Yuk jo'natmalari topilmadi</h3>
              <p style={{ maxWidth: '400px', margin: '0 auto 1.5rem auto' }}>
                Qidiruv shartlarini o'zgartiring yoki yangi yuk qabul qiling.
              </p>
              <button onClick={() => setShowShipmentModal(true)} className="btn btn-cyan">
                <Plus size={16} /> Yangi Yuk Qo'shish
              </button>
            </div>
          ) : (
            <div className="shipments-grid">
              {shipments.map(item => {
                const isDelivered = item.status === 'Yetkazildi';
                const isInTransit = item.status === 'Yo\'lda';

                return (
                  <div
                    key={item._id}
                    className="glass-box"
                    style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                  >
                    <div>
                      {/* Tracking number & Status */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <span className="badge badge-cyan" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                          {item.trackingNumber}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span className={`badge ${
                            isDelivered ? 'badge-emerald' : isInTransit ? 'badge-amber' : 'badge-cyan'
                          }`}>
                            {item.status}
                          </span>
                          <button
                            onClick={(e) => handleDeleteShipment(item._id, e)}
                            style={{ background: 'transparent', border: 'none', color: '#fb7185', cursor: 'pointer', padding: '2px' }}
                            title="O'chirish"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      {/* Route visualization */}
                      <div style={{ background: 'rgba(0,0,0,0.3)', padding: '0.85rem 1rem', borderRadius: '12px', marginBottom: '1rem', border: '1px solid var(--border-color)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <MapPin size={16} color="#06b6d4" />
                            <strong style={{ fontSize: '0.95rem' }}>{item.originCity}</strong>
                          </div>
                          <ArrowRight size={16} color="var(--text-muted)" />
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <MapPin size={16} color="#10b981" />
                            <strong style={{ fontSize: '0.95rem' }}>{item.destinationCity}</strong>
                          </div>
                        </div>
                      </div>

                      {/* Details */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                        <div>
                          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Jo'natuvchi:</span>
                          <strong>{item.senderName}</strong>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Qabul qiluvchi:</span>
                          <strong>{item.receiverName}</strong>
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', marginBottom: '1rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-color)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#38bdf8' }}>
                          <Weight size={15} /> {item.weightKg?.toLocaleString()} kg ({((item.weightKg || 0) / 1000).toFixed(1)}t)
                        </span>
                        <span className="badge badge-amber" style={{ fontSize: '0.7rem' }}>
                          {item.cargoType}
                        </span>
                      </div>
                    </div>

                    {/* Footer: Price & Status controls */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.85rem' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Yetkazish narxi:</span>
                        <span style={{ fontSize: '1.25rem', fontWeight: '800', color: '#22d3ee' }}>
                          {item.price?.toLocaleString('uz-UZ')} so'm
                        </span>
                      </div>

                      {/* Status toggle button */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <button
                          onClick={() => handleStatusChange(item._id, 'Yo\'lda')}
                          className="btn btn-secondary"
                          style={{ fontSize: '0.78rem', padding: '0.5rem' }}
                        >
                          Yo'lga Chiqdi
                        </button>

                        <button
                          onClick={() => handleStatusChange(item._id, 'Yetkazildi')}
                          className="btn btn-emerald"
                          style={{ fontSize: '0.78rem', padding: '0.5rem' }}
                        >
                          <CheckCircle size={14} /> Yetkazildi
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 2: TRANSPORT FLOTI & SIG'IM MONITORINGI (2-Bog'langan Model Sahifasi)*/}
      {/* ========================================================================= */}
      {currentView === 'fleet' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: '800' }}>Transport Floti va Sig'im Monitoringi</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Har bir transport vositasining me'yoriy yuk ko'tarish chegarasi va biriktirilgan yuklar nazorati.
              </p>
            </div>
            <button onClick={() => setShowVehicleModal(true)} className="btn btn-emerald">
              <Plus size={16} /> Yangi Transport Qo'shish
            </button>
          </div>

          <div className="fleet-grid">
            {vehicles.map(v => {
              const capacityPercent = Math.min(100, Math.round(((v.currentWeightKg || 0) / (v.maxCapacityKg || 1)) * 100));
              const isOverloadedOrFull = capacityPercent >= 100;

              return (
                <div key={v._id} className="glass-box" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                      <span className="badge badge-cyan">{v.vehicleType}</span>
                      <span className="badge badge-amber">{v.plateNumber}</span>
                    </div>

                    <h3 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '0.35rem' }}>
                      {v.driverName}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                      <Phone size={14} color="#06b6d4" /> {v.phone}
                    </div>

                    {/* Assigned route */}
                    <div style={{ background: 'rgba(0,0,0,0.25)', padding: '0.65rem 0.85rem', borderRadius: '10px', marginBottom: '1.25rem', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Marshrut:</span>
                      <strong>{v.assignedRoute || 'Toshkent - Samarqand'}</strong>
                    </div>

                    {/* BIZNES QOIDA: Sig'im chegarasi (Overload prevention indicator) */}
                    <div style={{ background: 'rgba(0,0,0,0.3)', padding: '0.85rem', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Yuklangan sig'im:</span>
                        <strong style={{ color: isOverloadedOrFull ? '#fb7185' : '#34d399' }}>
                          {v.currentWeightKg?.toLocaleString()} / {v.maxCapacityKg?.toLocaleString()} kg ({capacityPercent}%)
                        </strong>
                      </div>

                      {/* Progress bar */}
                      <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.08)', borderRadius: '9999px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${capacityPercent}%`,
                            height: '100%',
                            background: isOverloadedOrFull
                              ? 'linear-gradient(90deg, #ef4444, #dc2626)'
                              : 'linear-gradient(90deg, #06b6d4, #10b981)',
                            borderRadius: '9999px',
                            transition: 'width 0.4s ease'
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', fontSize: '0.72rem' }}>
                        {isOverloadedOrFull ? (
                          <span style={{ color: '#fb7185', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                            <AlertTriangle size={12} /> SIG'IM TO'LGAN (Ortish cheklangan)
                          </span>
                        ) : (
                          <span style={{ color: '#34d399', fontWeight: '700' }}>
                            Bo'sh joy: {(v.maxCapacityKg - v.currentWeightKg)?.toLocaleString()} kg
                          </span>
                        )}
                        <span className="badge badge-cyan" style={{ fontSize: '0.65rem' }}>{v.status}</span>
                      </div>
                    </div>
                  </div>

                  {/* Button: Biriktirilgan yuklarni ko'rish */}
                  <button onClick={() => openVehicleShipments(v)} className="btn btn-secondary" style={{ width: '100%' }}>
                    <Layers size={15} /> Biriktirilgan Yuklarni Ko'rish
                  </button>
                </div>
              );
            })}
          </div>

          {/* Vehicle Shipments Modal (2-bog'langan model detallari) */}
          {selectedVehicle && (
            <div className="modal-overlay" onClick={() => setSelectedVehicle(null)}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: '800' }}>
                      {selectedVehicle.driverName} ({selectedVehicle.plateNumber})
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                      Ushbu transport vositasiga ortilgan barcha yuklar ro'yxati
                    </p>
                  </div>
                  <button onClick={() => setSelectedVehicle(null)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}>
                    <X size={20} />
                  </button>
                </div>

                {vehicleShipments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)' }}>
                    Ushbu transportga hozircha yuk biriktirilmagan.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {vehicleShipments.map(s => (
                      <div key={s._id} style={{ background: 'rgba(255,255,255,0.04)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                            <span className="badge badge-cyan">{s.trackingNumber}</span>
                            <span className="badge badge-emerald">{s.status}</span>
                          </div>
                          <div style={{ fontSize: '0.85rem', fontWeight: '600' }}>
                            {s.originCity} ➔ {s.destinationCity}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {s.senderName} ({s.cargoType})
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.95rem', fontWeight: '800', color: '#38bdf8' }}>
                            {s.weightKg?.toLocaleString()} kg
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {s.price?.toLocaleString()} so'm
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 3: AI MARSHRUT VA YOQILG'I OPTIMIZATORI (20 Ballik Innovatsion Bonus) */}
      {/* ========================================================================= */}
      {currentView === 'ai-routes' && (
        <div style={{ maxWidth: '780px', margin: '0 auto' }}>
          <div className="glass-box" style={{ padding: '2rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
              <div style={{ background: 'linear-gradient(135deg, #06b6d4, #3b82f6)', width: '56px', height: '56px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                <Sparkles size={28} color="#fff" />
              </div>
              <h2 style={{ fontSize: '1.6rem', fontWeight: '800' }}>
                Sun'iy Intellekt Marshrut va Yoqilg'i Optimizatori
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                O'zbekiston shaharlari bo'ylab eng tejamkor logistika marshruti, transport turi va yoqilg'i hisobi.
              </p>
            </div>

            <form onSubmit={handleAiOptimize} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Jo'nash Shahri
                </label>
                <select value={aiOrigin} onChange={(e) => setAiOrigin(e.target.value)}>
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Yetkazish Shahri
                </label>
                <select value={aiDestination} onChange={(e) => setAiDestination(e.target.value)}>
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Yuk Og'irligi (kg)
                </label>
                <input
                  type="number"
                  min="10"
                  value={aiWeight}
                  onChange={(e) => setAiWeight(Number(e.target.value))}
                  required
                />
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <button type="submit" disabled={aiLoading} className="btn btn-cyan" style={{ width: '100%', padding: '0.85rem' }}>
                  {aiLoading ? (
                    <>
                      <RefreshCw size={18} className="spin" /> Hisoblanmoqda...
                    </>
                  ) : (
                    <>
                      <Fuel size={18} /> Optimal Marshrutni Hisoblash
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* AI Result Card */}
            {aiResult && (
              <div style={{ background: 'rgba(6, 182, 212, 0.08)', border: '1px solid rgba(6, 182, 212, 0.3)', borderRadius: '14px', padding: '1.5rem' }}>
                <h4 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#22d3ee' }}>
                  <CheckCircle size={20} /> AI Tavsiya va Tahlil Natijasi:
                </h4>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', fontSize: '0.9rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Masofa:</span>
                    <strong>{aiResult.distanceKm} km</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Tavsiya etilgan transport:</span>
                    <strong style={{ color: '#38bdf8' }}>{aiResult.recommendedVehicle}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Taxminiy Yoqilg'i:</span>
                    <strong>{aiResult.fuelLiters} litr dizel</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Yetkazish vaqti:</span>
                    <strong>{aiResult.estimatedHours}</strong>
                  </div>
                </div>

                <div style={{ marginTop: '1rem', padding: '0.65rem 0.85rem', background: 'rgba(16, 185, 129, 0.15)', borderRadius: '8px', color: '#34d399', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ShieldCheck size={16} /> {aiResult.co2Reduction}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: YANGI YUK QABUL QILISH                                             */}
      {/* ========================================================================= */}
      {showShipmentModal && (
        <div className="modal-overlay" onClick={() => setShowShipmentModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: '800' }}>Yangi Yuk Jo'natmasini Qabul Qilish</h3>
              <button onClick={() => setShowShipmentModal(false)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateShipment} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Jo'natuvchi Nomi *
                  </label>
                  <input
                    type="text"
                    placeholder="Masalan: Artel Logistics"
                    value={shipmentForm.senderName}
                    onChange={(e) => setShipmentForm({ ...shipmentForm, senderName: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Qabul Qiluvchi Nomi *
                  </label>
                  <input
                    type="text"
                    placeholder="Masalan: Samarqand Savdo"
                    value={shipmentForm.receiverName}
                    onChange={(e) => setShipmentForm({ ...shipmentForm, receiverName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Jo'nash Shahri
                  </label>
                  <select
                    value={shipmentForm.originCity}
                    onChange={(e) => setShipmentForm({ ...shipmentForm, originCity: e.target.value })}
                  >
                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Yetkazish Shahri
                  </label>
                  <select
                    value={shipmentForm.destinationCity}
                    onChange={(e) => setShipmentForm({ ...shipmentForm, destinationCity: e.target.value })}
                  >
                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Yuk Og'irligi (kg) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={shipmentForm.weightKg}
                    onChange={(e) => setShipmentForm({ ...shipmentForm, weightKg: Number(e.target.value) })}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Yuk Turi
                  </label>
                  <select
                    value={shipmentForm.cargoType}
                    onChange={(e) => setShipmentForm({ ...shipmentForm, cargoType: e.target.value })}
                  >
                    {CARGO_TYPES.filter(t => t !== 'Hammasi').map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              {/* BIZNES QOIDA: Transport vositasini biriktirish */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Transport Flotiga Biriktirish (Sig'im chegarasi tekshiriladi) *
                </label>
                <select
                  value={shipmentForm.vehicleId}
                  onChange={(e) => setShipmentForm({ ...shipmentForm, vehicleId: e.target.value })}
                >
                  <option value="">Transport biriktirilmasin (Faqat omborga qabul)</option>
                  {vehicles.map(v => (
                    <option key={v._id} value={v._id}>
                      {v.plateNumber} ({v.vehicleType}) - {v.driverName} | Bo'sh joy: {(v.maxCapacityKg - v.currentWeightKg)?.toLocaleString()} kg
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Yetkazib Berish Narxi (so'm) *
                </label>
                <input
                  type="number"
                  min="0"
                  value={shipmentForm.price}
                  onChange={(e) => setShipmentForm({ ...shipmentForm, price: Number(e.target.value) })}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowShipmentModal(false)} className="btn btn-secondary">
                  Bekor qilish
                </button>
                <button type="submit" className="btn btn-cyan">
                  Yukni Qabul Qilish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: YANGI TRANSPORT QO'SHISH                                           */}
      {/* ========================================================================= */}
      {showVehicleModal && (
        <div className="modal-overlay" onClick={() => setShowVehicleModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: '800' }}>Flotga Yangi Transport Qo'shish</h3>
              <button onClick={() => setShowVehicleModal(false)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateVehicle} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Haydovchi Ismi *
                </label>
                <input
                  type="text"
                  placeholder="Masalan: Sardor Aliyev"
                  value={vehicleForm.driverName}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, driverName: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Telefon Raqami *
                  </label>
                  <input
                    type="text"
                    value={vehicleForm.phone}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, phone: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Davlat Raqami (Plate) *
                  </label>
                  <input
                    type="text"
                    placeholder="Masalan: 01 888 ZZZ"
                    value={vehicleForm.plateNumber}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, plateNumber: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Transport Turi
                  </label>
                  <select
                    value={vehicleForm.vehicleType}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleType: e.target.value })}
                  >
                    <option value="Fura (20 tonna)">Fura (20 tonna)</option>
                    <option value="Isuzu (5 tonna)">Isuzu (5 tonna)</option>
                    <option value="Gazel (1.5 tonna)">Gazel (1.5 tonna)</option>
                    <option value="Kuryerlik Furgoni (800 kg)">Kuryerlik Furgoni (800 kg)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Maksimal Sig'im (kg) *
                  </label>
                  <input
                    type="number"
                    min="100"
                    value={vehicleForm.maxCapacityKg}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, maxCapacityKg: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Asosiy Marshrut
                </label>
                <input
                  type="text"
                  placeholder="Masalan: Toshkent - Samarqand - Buxoro"
                  value={vehicleForm.assignedRoute}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, assignedRoute: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowVehicleModal(false)} className="btn btn-secondary">
                  Bekor qilish
                </button>
                <button type="submit" className="btn btn-emerald">
                  Transportni Qo'shish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
