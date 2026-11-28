import React, { useState, useEffect, useRef } from 'react';
import {
  Truck,
  Package,
  Search,
  Plus,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Trash2,
  Phone,
  LogOut,
  X,
  Layers,
  Fuel,
  Eye,
  Thermometer,
  Map as MapIcon,
  Bell,
  Maximize2,
  FileText,
  Edit3,
  Download,
  Printer,
  ShieldCheck,
  Lock
} from 'lucide-react';
import {
  getShipments,
  createShipment,
  updateShipment,
  deleteShipment,
  getVehicles,
  createVehicle,
  deleteVehicle,
  getVehicleShipments,
  checkHealth,
  registerUser,
  loginUser,
  googleLoginApi
} from './services/api';

const CITIES = ['Toshkent', 'Samarqand', 'Buxoro', 'Farg\'ona', 'Andijon', 'Namangan', 'Navoiy', 'Qarshi', 'Urganch', 'Nukus'];
const STATUSES = ['Hammasi', 'Qabul qilindi', 'Yuklanmoqda', 'Yo\'lda', 'Yetkazildi', 'Bekor qilindi'];
const CARGO_TYPES = ['Hammasi', 'Standart Yuk', 'Tez buziluvchi (Sovutgichli)', 'Xavfli / Kimyoviy', 'Hujjatlar / Posilka'];
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '404453249513-m92q8jk1smlqs5mvge4r1lrl31csnits.apps.googleusercontent.com';

// Real Uzbekistan inter-city coordinates (approx km from Tashkent) for realistic AI Route Engine
const CITY_KM_FROM_TASHKENT = {
  'Toshkent': 0,
  'Samarqand': 310,
  'Buxoro': 580,
  'Farg\'ona': 320,
  'Andijon': 365,
  'Namangan': 295,
  'Navoiy': 475,
  'Qarshi': 450,
  'Urganch': 980,
  'Nukus': 1120
};

function calculateRealDistance(origin, destination) {
  if (origin === destination) return 35; // Shahar ichida
  const d1 = CITY_KM_FROM_TASHKENT[origin] ?? 300;
  const d2 = CITY_KM_FROM_TASHKENT[destination] ?? 300;
  // Valley vs West routing adjustment
  const isValley = (c) => ['Farg\'ona', 'Andijon', 'Namangan'].includes(c);
  if (isValley(origin) && isValley(destination)) return Math.max(45, Math.abs(d1 - d2) + 40);
  if (isValley(origin) !== isValley(destination)) return d1 + d2;
  return Math.max(120, Math.abs(d1 - d2));
}

function decodeJwtPayload(token) {
  const base64Url = token.split('.')[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
  return JSON.parse(jsonPayload);
}

// Luxury Scroll Reveal Component
function Reveal({ children, delay = 0, className = '', style = {} }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -20px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ '--delay': `${delay}ms`, ...style }}
    >
      {children}
    </div>
  );
}

export default function App() {
  const [currentView, setCurrentView] = useState('dispatch');
  const [liveClock, setLiveClock] = useState(new Date().toLocaleTimeString('uz-UZ'));

  // Real Google OAuth Profile State
  const googleBtnRef = useRef(null);
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('logiflow_google_user');
      return saved ? JSON.parse(saved) : { isSignedIn: false };
    } catch {
      return { isSignedIn: false };
    }
  });

  // Data
  const [shipments, setShipments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [activeVehicleId, setActiveVehicleId] = useState('v-101');
  const [selectedCargoSlot, setSelectedCargoSlot] = useState(null);
  const [selectedVehicleModal, setSelectedVehicleModal] = useState(null);
  const [vehicleShipments, setVehicleShipments] = useState([]);
  const [healthStatus, setHealthStatus] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('Hammasi');
  const [selectedCargoType, setSelectedCargoType] = useState('Hammasi');

  // UI States
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Modals
  const [showShipmentModal, setShowShipmentModal] = useState(false);
  const [editingShipment, setEditingShipment] = useState(null);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showAlertsModal, setShowAlertsModal] = useState(false);
  const [waybillShipment, setWaybillShipment] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTab, setAuthTab] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', role: 'Dispatcher' });
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Forms
  const [shipmentForm, setShipmentForm] = useState({
    senderName: '',
    receiverName: '',
    originCity: 'Toshkent',
    destinationCity: 'Samarqand',
    weightKg: 1500,
    cargoType: 'Standart Yuk',
    price: 1800000,
    vehicleId: '',
    deliveryNotes: 'Ehtiyotkorlik bilan yetkazilsin.'
  });

  const [vehicleForm, setVehicleForm] = useState({
    driverName: '',
    phone: '+998 90 ',
    vehicleType: 'Fura (20 tonna)',
    plateNumber: '',
    maxCapacityKg: 20000,
    assignedRoute: 'Toshkent - Samarqand'
  });

  // AI Route Optimizer
  const [aiOrigin, setAiOrigin] = useState('Toshkent');
  const [aiDestination, setAiDestination] = useState('Nukus');
  const [aiWeight, setAiWeight] = useState(12000);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Live camera clock tick
  useEffect(() => {
    const t = setInterval(() => {
      setLiveClock(new Date().toLocaleTimeString('uz-UZ'));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const loadData = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [shipmentsRes, vehiclesRes, healthRes] = await Promise.all([
        getShipments({ search, status: selectedStatus, cargoType: selectedCargoType }),
        getVehicles(),
        checkHealth().catch(() => null)
      ]);

      const fetchedShipments = shipmentsRes.data || [];
      const fetchedVehicles = vehiclesRes.data || [];
      setShipments(fetchedShipments);
      setVehicles(fetchedVehicles);
      setHealthStatus(healthRes);

      if (fetchedVehicles.length > 0) {
        const exists = fetchedVehicles.some(v => v._id === activeVehicleId);
        if (!exists) setActiveVehicleId(fetchedVehicles[0]._id);
      }
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedStatus, selectedCargoType]);

  // Initialize Real Google Identity Services OAuth
  useEffect(() => {
    if (userProfile.isSignedIn) return;
    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          try {
            // Backend JWT bilan sinxronizatsiya (POST /api/auth/google)
            const authRes = await googleLoginApi(response.credential).catch(() => null);
            const payload = decodeJwtPayload(response.credential);
            const user = authRes?.user
              ? { isSignedIn: true, ...authRes.user }
              : { isSignedIn: true, name: payload.name, email: payload.email, avatar: payload.picture, role: 'Dispatcher' };

            if (authRes?.token) {
              localStorage.setItem('logiflow_jwt', authRes.token);
            }
            localStorage.setItem('logiflow_google_user', JSON.stringify(user));
            setUserProfile(user);
            setShowAuthModal(false);
            setSuccessMessage(`Xush kelibsiz, ${user.name}! Google + JWT sessiya faollashdi.`);
          } catch (err) {
            setErrorMessage('Google autentifikatsiya xatosi: ' + err.message);
          }
        }
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'medium',
        shape: 'pill',
        text: 'signin_with',
        locale: 'en'
      });
      return true;
    };

    if (!initGoogle()) {
      const timer = setInterval(() => {
        if (initGoogle()) clearInterval(timer);
      }, 300);
      return () => clearInterval(timer);
    }
  }, [userProfile.isSignedIn]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadData();
  };

  const handleGoogleSignOut = () => {
    window.google?.accounts?.id?.disableAutoSelect();
    localStorage.removeItem('logiflow_google_user');
    localStorage.removeItem('logiflow_jwt');
    setUserProfile({ isSignedIn: false });
    setSuccessMessage('Tizimdan xavfsiz chiqildi.');
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setErrorMessage('');
    try {
      const res = authTab === 'login'
        ? await loginUser({ email: authForm.email, password: authForm.password })
        : await registerUser(authForm);

      const user = { isSignedIn: true, ...res.user };
      localStorage.setItem('logiflow_jwt', res.token);
      localStorage.setItem('logiflow_google_user', JSON.stringify(user));
      setUserProfile(user);
      setShowAuthModal(false);
      setAuthForm({ name: '', email: '', password: '', role: 'Dispatcher' });
      setSuccessMessage(`Xush kelibsiz, ${user.name}! JWT token himoyalangan sessiya ochildi.`);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Create or Edit Shipment
  const handleSaveShipment = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    try {
      if (editingShipment) {
        await updateShipment(editingShipment._id, shipmentForm);
        setSuccessMessage(`${editingShipment.trackingNumber} ma'lumotlari yangilandi!`);
      } else {
        const res = await createShipment(shipmentForm);
        setSuccessMessage(`Yuk qabul qilindi! Tracking: ${res.data.trackingNumber}`);
      }
      setShowShipmentModal(false);
      setEditingShipment(null);
      await loadData();
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const openEditShipmentModal = (shipment, e) => {
    e?.stopPropagation();
    setEditingShipment(shipment);
    setShipmentForm({
      senderName: shipment.senderName,
      receiverName: shipment.receiverName,
      originCity: shipment.originCity,
      destinationCity: shipment.destinationCity,
      weightKg: shipment.weightKg,
      cargoType: shipment.cargoType,
      price: shipment.price,
      vehicleId: shipment.vehicleId?._id || shipment.vehicleId || '',
      deliveryNotes: shipment.deliveryNotes || ''
    });
    setShowShipmentModal(true);
  };

  const handleStatusChange = async (shipmentId, newStatus) => {
    try {
      await updateShipment(shipmentId, { status: newStatus });
      setSuccessMessage(`Holat "${newStatus}" ga yangilandi`);
      if (selectedCargoSlot?._id === shipmentId) {
        setSelectedCargoSlot(prev => ({ ...prev, status: newStatus }));
      }
      await loadData();
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const handleDeleteShipment = async (id, e) => {
    e?.stopPropagation();
    if (!window.confirm('Yuk jo\'natmasini o\'chirmoqchimisiz?')) return;
    try {
      await deleteShipment(id);
      if (selectedCargoSlot?._id === id) setSelectedCargoSlot(null);
      setSuccessMessage('Yuk o\'chirildi va transport sig\'imi yangilandi');
      await loadData();
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const handleCreateVehicle = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    try {
      const res = await createVehicle(vehicleForm);
      setSuccessMessage('Yangi transport flotga qo\'shildi!');
      setShowVehicleModal(false);
      setVehicles(prev => [res.data, ...prev]);
      setActiveVehicleId(res.data._id);
      setVehicleForm({
        driverName: '',
        phone: '+998 90 ',
        vehicleType: 'Fura (20 tonna)',
        plateNumber: '',
        maxCapacityKg: 20000,
        assignedRoute: 'Toshkent - Samarqand'
      });
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const handleDeleteVehicle = async (id, e) => {
    e?.stopPropagation();
    if (!window.confirm('Ushbu transport vositasini flotdan o\'chirmoqchimisiz?')) return;
    try {
      await deleteVehicle(id);
      setSuccessMessage('Transport flotdan o\'chirildi');
      await loadData();
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const openVehicleShipmentsModal = async (vehicle) => {
    setSelectedVehicleModal(vehicle);
    try {
      const res = await getVehicleShipments(vehicle._id);
      setVehicleShipments(res.data || []);
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  // Real City-to-City Distance & Fuel AI Optimizer
  const handleAiOptimize = (e) => {
    e.preventDefault();
    setAiLoading(true);
    setTimeout(() => {
      const distanceKm = calculateRealDistance(aiOrigin, aiDestination);
      const isHeavy = aiWeight > 5000;
      const fuelPerKm = isHeavy ? 0.34 : aiWeight > 1500 ? 0.21 : 0.12;
      const fuelLiters = Math.round(distanceKm * fuelPerKm);
      const totalMinutes = Math.round((distanceKm / 68) * 60);
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      const estimatedPrice = Math.round(distanceKm * (isHeavy ? 6200 : 3800) + aiWeight * 120);

      setAiLoading(false);
      setAiResult({
        origin: aiOrigin,
        destination: aiDestination,
        weight: aiWeight,
        distanceKm,
        recommendedVehicle: isHeavy ? 'MAN TGX (20 tonna)' : aiWeight > 1500 ? 'Isuzu (5 tonna)' : 'Gazel (1.5 tonna)',
        fuelLiters,
        estimatedHours: `${hours} soat ${mins} daqiqa`,
        estimatedPrice,
        co2Reduction: '18% yoqilg\'i tejamkorligi'
      });
    }, 650);
  };

  const applyAiToShipment = () => {
    if (!aiResult) return;
    setEditingShipment(null);
    setShipmentForm({
      senderName: userProfile.isSignedIn ? userProfile.name : '',
      receiverName: '',
      originCity: aiResult.origin,
      destinationCity: aiResult.destination,
      weightKg: aiResult.weight,
      cargoType: 'Standart Yuk',
      price: aiResult.estimatedPrice,
      vehicleId: vehicles[0]?._id || '',
      deliveryNotes: `AI Optimal Marshrut (${aiResult.distanceKm} km, ${aiResult.recommendedVehicle})`
    });
    setShowShipmentModal(true);
  };

  // Export CSV Report
  const handleExportCSV = () => {
    const headers = ['Tracking,Sender,Receiver,Origin,Destination,Weight_KG,CargoType,Status,Price_UZS'];
    const rows = shipments.map(s =>
      `"${s.trackingNumber}","${s.senderName}","${s.receiverName}","${s.originCity}","${s.destinationCity}",${s.weightKg},"${s.cargoType}","${s.status}",${s.price}`
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `logiflow-hisobot-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setSuccessMessage('Excel / CSV hisobot yuklab olindi!');
  };

  // Active vehicle for Hero Telemetry
  const activeVehicle = vehicles.find(v => v._id === activeVehicleId) || vehicles[0] || {
    _id: 'v-101',
    driverName: 'Rustam Rahimov',
    phone: '+998 90 123 45 67',
    vehicleType: 'MAN TGX (20 tonna)',
    plateNumber: '01 777 AAA',
    maxCapacityKg: 20000,
    currentWeightKg: 14500,
    status: 'Yo\'lda',
    assignedRoute: 'Toshkent - Samarqand - Buxoro'
  };

  const activeVehicleShipments = shipments.filter(
    s => (s.vehicleId?._id || s.vehicleId) === activeVehicle._id && s.status !== 'Yetkazildi' && s.status !== 'Bekor qilindi'
  );

  const usedCapacityPct = Math.min(100, Math.round(((activeVehicle.currentWeightKg || 0) / (activeVehicle.maxCapacityKg || 1)) * 100));
  const usedVolumeM3 = Math.round((usedCapacityPct / 100) * 45);

  // Real-time Fleet Alerts
  const fleetAlerts = [
    ...vehicles.filter(v => v.currentWeightKg >= v.maxCapacityKg).map(v => ({
      id: v._id,
      type: 'danger',
      title: `${v.plateNumber} (${v.vehicleType}) — 100% To'lgan`,
      desc: `Sig'im chegarasi (${v.maxCapacityKg.toLocaleString()} kg) to'lgan. Yangi yuk ortish bloklangan.`
    })),
    ...shipments.filter(s => s.cargoType?.includes('Sovutgichli') && s.status === 'Yo\'lda').map(s => ({
      id: s._id,
      type: 'info',
      title: `${s.trackingNumber} — Harorat Nazorati (-4°C)`,
      desc: `${s.originCity} ➔ ${s.destinationCity} yo'nalishida sovutish tizimi faol.`
    }))
  ];

  // Build 8 trailer cargo slots
  const trailerSlots = Array.from({ length: 8 }, (_, idx) => ({
    code: `BX-0${idx + 1}`,
    shipment: activeVehicleShipments[idx] || null
  }));

  const openAddShipmentForVehicle = () => {
    setEditingShipment(null);
    setShipmentForm({
      senderName: '',
      receiverName: '',
      originCity: 'Toshkent',
      destinationCity: 'Samarqand',
      weightKg: 1500,
      cargoType: 'Standart Yuk',
      price: 1800000,
      vehicleId: activeVehicle._id,
      deliveryNotes: 'Ehtiyotkorlik bilan yetkazilsin.'
    });
    setShowShipmentModal(true);
  };

  return (
    <div className="container">
      {/* ===================================================================== */}
      {/* LUXURY TOP NAVBAR                                                     */}
      {/* ===================================================================== */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', cursor: 'pointer' }} onClick={() => setCurrentView('dispatch')}>
          <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 20px -4px rgba(37, 99, 235, 0.45)' }}>
            <Truck size={22} color="#fff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.35rem', fontWeight: '800', letterSpacing: '-0.03em', color: '#0f172a' }}>
                LogiFlow Pro
              </span>
              <span className="pill pill-blue" style={{ fontSize: '0.68rem' }}>
                <span className="pill-dot" style={{ background: '#2563eb' }} />
                {healthStatus?.database === 'Connected (Atlas)' ? 'Atlas Live' : 'Live System'}
              </span>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Smart Fleet Telemetry & Logistics Command
            </p>
          </div>
        </div>

        {/* Center Navigation Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#ffffff', padding: '0.35rem', borderRadius: '9999px', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
          <button
            onClick={() => setCurrentView('dispatch')}
            className={`btn ${currentView === 'dispatch' ? 'btn-primary' : ''}`}
            style={{ padding: '0.5rem 1.1rem', background: currentView === 'dispatch' ? undefined : 'transparent', color: currentView === 'dispatch' ? '#fff' : 'var(--text-secondary)', boxShadow: currentView === 'dispatch' ? undefined : 'none' }}
          >
            Telemetry & Yuklar
          </button>
          <button
            onClick={() => setCurrentView('fleet')}
            className={`btn ${currentView === 'fleet' ? 'btn-primary' : ''}`}
            style={{ padding: '0.5rem 1.1rem', background: currentView === 'fleet' ? undefined : 'transparent', color: currentView === 'fleet' ? '#fff' : 'var(--text-secondary)', boxShadow: currentView === 'fleet' ? undefined : 'none' }}
          >
            Transport Floti ({vehicles.length})
          </button>
          <button
            onClick={() => setCurrentView('ai-routes')}
            className={`btn ${currentView === 'ai-routes' ? 'btn-primary' : ''}`}
            style={{ padding: '0.5rem 1.1rem', background: currentView === 'ai-routes' ? undefined : 'transparent', color: currentView === 'ai-routes' ? '#fff' : 'var(--text-secondary)', boxShadow: currentView === 'ai-routes' ? undefined : 'none' }}
          >
            <Sparkles size={14} /> AI Marshrut
          </button>
        </div>

        {/* Right Actions & Real Google OAuth */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button onClick={() => setShowVehicleModal(true)} className="btn btn-primary">
            <Plus size={16} /> Add vehicle
          </button>

          <button onClick={openAddShipmentForVehicle} className="icon-circle-btn" title="Yangi yuk qo'shish">
            <Package size={17} />
          </button>
          <button onClick={loadData} className="icon-circle-btn" title="Yangilash">
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
          </button>

          {userProfile.isSignedIn ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#ffffff', padding: '4px 12px 4px 5px', borderRadius: '9999px', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
              {userProfile.avatar ? (
                <img src={userProfile.avatar} alt={userProfile.name} referrerPolicy="no-referrer" style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.8rem' }}>
                  {userProfile.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              )}
              <div style={{ lineHeight: 1.15 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {userProfile.name}
                  <span className="pill pill-emerald" style={{ padding: '1px 6px', fontSize: '0.6rem' }}>{userProfile.role || 'Dispatcher'}</span>
                </div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{userProfile.email}</div>
              </div>
              <button onClick={handleGoogleSignOut} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', marginLeft: '2px' }} title="Chiqish">
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div ref={googleBtnRef} style={{ minHeight: '36px', display: 'flex', alignItems: 'center' }} />
              <button onClick={() => setShowAuthModal(true)} className="btn btn-white" style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}>
                <Lock size={13} /> Email Kirish
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Global Alerts */}
      {errorMessage && (
        <div className="lux-card" style={{ background: '#fef2f2', borderColor: '#fecaca', padding: '0.9rem 1.25rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#dc2626', fontSize: '0.9rem' }}>
            <AlertTriangle size={18} />
            <strong>Xatolik:</strong> {errorMessage}
          </div>
          <button onClick={() => setErrorMessage('')} style={{ background: 'transparent', border: 'none', color: '#dc2626', cursor: 'pointer' }}><X size={18} /></button>
        </div>
      )}

      {successMessage && (
        <div className="lux-card" style={{ background: '#ecfdf5', borderColor: '#a7f3d0', padding: '0.9rem 1.25rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#059669', fontSize: '0.9rem', fontWeight: '600' }}>
            <CheckCircle size={18} />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage('')} style={{ background: 'transparent', border: 'none', color: '#059669', cursor: 'pointer' }}><X size={18} /></button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 1: TELEMETRY COMMAND CENTER & YUKLAR DISPETCHERI                 */}
      {/* ===================================================================== */}
      {currentView === 'dispatch' && (
        <div>
          {/* Vehicle Selector Strip */}
          <Reveal delay={0} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.75rem', marginBottom: '0.75rem' }}>
            {vehicles.map(v => (
              <button
                key={v._id}
                onClick={() => { setActiveVehicleId(v._id); setSelectedCargoSlot(null); }}
                className={`btn ${activeVehicle._id === v._id ? 'btn-primary' : 'btn-white'}`}
                style={{ padding: '0.45rem 1rem', fontSize: '0.8rem' }}
              >
                <Truck size={14} /> {v.plateNumber} &bull; {v.vehicleType.split(' ')[0]}
              </button>
            ))}
          </Reveal>

          {/* HERO TELEMETRY BENTO GRID */}
          <div className="telemetry-hero">
            {/* LEFT TELEMETRY PANEL */}
            <Reveal delay={60} className="lux-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.25rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.55rem', fontWeight: '800', letterSpacing: '-0.03em', color: '#0f172a' }}>
                      {activeVehicle.vehicleType.split(' ')[0]} {activeVehicle.plateNumber}
                    </h2>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {activeVehicle.assignedRoute}
                    </span>
                  </div>
                  <span className={`pill ${usedCapacityPct >= 100 ? 'pill-rose' : 'pill-emerald'}`}>
                    <span className="pill-dot" style={{ background: usedCapacityPct >= 100 ? '#ef4444' : '#10b981' }} />
                    {activeVehicle.status}
                  </span>
                </div>

                {/* Burden & Volume */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px' }}>Burden</div>
                    <div className="tabular-nums" style={{ fontSize: '0.92rem', fontWeight: '700' }}>
                      {activeVehicle.currentWeightKg?.toLocaleString()} / {activeVehicle.maxCapacityKg?.toLocaleString()}kg
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px' }}>Used volume</div>
                    <div className="tabular-nums" style={{ fontSize: '0.92rem', fontWeight: '700' }}>
                      {usedVolumeM3} / 45 m³
                    </div>
                  </div>
                </div>

                {/* Used Capacity Bar */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.4rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Used capacity</span>
                    <strong className="tabular-nums" style={{ color: usedCapacityPct >= 100 ? '#ef4444' : '#0f172a' }}>
                      {usedCapacityPct}%
                    </strong>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${usedCapacityPct}%`,
                        height: '100%',
                        background: usedCapacityPct >= 100 ? '#ef4444' : '#2563eb',
                        borderRadius: '9999px',
                        transition: 'width 0.8s var(--ease-luxury)'
                      }}
                    />
                  </div>
                </div>

                {/* Driver Card */}
                <div className="lux-subcard" style={{ padding: '0.75rem 0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: '#dbeafe', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.9rem' }}>
                      {activeVehicle.driverName?.charAt(0) || 'R'}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Driver</div>
                      <div style={{ fontSize: '0.88rem', fontWeight: '700' }}>{activeVehicle.driverName}</div>
                    </div>
                  </div>
                  <a href={`tel:${activeVehicle.phone}`} className="icon-circle-btn" style={{ background: '#2563eb', color: '#fff', border: 'none' }} title={activeVehicle.phone}>
                    <Phone size={15} />
                  </a>
                </div>

                {/* Fuel & Temperature Mini Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="lux-subcard" style={{ padding: '0.9rem', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Fuel</div>
                    <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '0.5rem' }}>60%</div>
                    <div style={{ height: '36px', background: '#e2e8f0', borderRadius: '10px', display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
                      <div className="bar-striped" style={{ width: '100%', height: '60%' }} />
                    </div>
                  </div>

                  <div className="lux-subcard" style={{ padding: '0.9rem', textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: 'linear-gradient(180deg, #f8fafc 0%, #eff6ff 100%)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Temperature</div>
                    <div className="tabular-nums" style={{ fontSize: '1.45rem', fontWeight: '800', color: '#0f172a', margin: '0.5rem 0' }}>
                      {activeVehicleShipments.some(s => s.cargoType?.includes('Sovutgichli')) ? '-4°C' : '22°C'}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#2563eb', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                      <Thermometer size={12} /> Optimal
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Map & Alerts Pills */}
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <button onClick={() => setCurrentView('ai-routes')} className="btn btn-white" style={{ flex: 1, padding: '0.55rem' }}>
                  <MapIcon size={15} /> Map
                </button>
                <button onClick={() => setShowAlertsModal(true)} className="btn btn-white" style={{ flex: 1, padding: '0.55rem' }}>
                  <Bell size={15} /> Alerts
                  <span style={{ background: fleetAlerts.length > 0 ? '#f59e0b' : '#94a3b8', color: '#fff', fontSize: '0.7rem', fontWeight: '800', padding: '1px 6px', borderRadius: '9999px' }}>
                    {fleetAlerts.length}
                  </span>
                </button>
              </div>
            </Reveal>

            {/* RIGHT HERO: INTERACTIVE TRUCK TRAILER CARGO BAY */}
            <Reveal delay={140} className="lux-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <span className="pill pill-blue" style={{ marginBottom: '0.35rem' }}>3D Cargo Bay Visualizer</span>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a' }}>
                    Tirkama Yuk Bo'limi ({activeVehicleShipments.length} ta faol yuk)
                  </h3>
                </div>
                <button onClick={openAddShipmentForVehicle} className="btn btn-primary" style={{ padding: '0.55rem 1.1rem', fontSize: '0.82rem' }}>
                  <Plus size={15} /> Bo'limga Yuk Ortish
                </button>
              </div>

              {/* Truck Trailer Cutaway Container */}
              <div style={{ background: '#e2e8f0', padding: '10px', borderRadius: '20px', border: '2px solid #cbd5e1', position: 'relative' }}>
                <div style={{ background: '#f8fafc', borderRadius: '14px', padding: '1rem', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', minHeight: '240px' }}>
                  {trailerSlots.map((slot) => {
                    const filled = Boolean(slot.shipment);
                    const isSelected = filled && selectedCargoSlot?._id === slot.shipment._id;

                    return (
                      <div
                        key={slot.code}
                        onClick={() => filled ? setSelectedCargoSlot(slot.shipment) : openAddShipmentForVehicle()}
                        className={`cargo-slot ${filled ? 'cargo-slot-filled' : 'cargo-slot-empty'} ${isSelected ? 'cargo-slot-selected' : ''}`}
                        style={{ minHeight: '108px' }}
                      >
                        <div style={{ fontSize: '0.7rem', fontWeight: '700', opacity: filled ? 0.85 : 0.7 }}>
                          {filled ? slot.shipment.trackingNumber : slot.code}
                        </div>

                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: filled ? 'rgba(255,255,255,0.2)' : '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0.25rem 0' }}>
                          {filled ? <Eye size={16} color="#fff" /> : <Plus size={16} />}
                        </div>

                        <div className="tabular-nums" style={{ fontSize: '0.8rem', fontWeight: '700' }}>
                          {filled ? `${slot.shipment.weightKg?.toLocaleString()} kg` : 'Bo\'sh o\'rin'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Trailer Chassis & Wheels */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 2rem 0 2rem' }}>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: usedCapacityPct >= 100 ? '#ef4444' : '#f59e0b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: '800', boxShadow: '0 4px 10px rgba(245,158,11,0.4)' }}>
                      <AlertTriangle size={14} />
                    </div>
                    <span style={{ fontSize: '0.75rem', color: '#475569', fontWeight: '600' }}>
                      Maksimal me'yor: {activeVehicle.maxCapacityKg?.toLocaleString()} kg
                    </span>
                  </div>

                  {/* Dual Truck Wheels */}
                  <div style={{ display: 'flex', gap: '0.6rem' }}>
                    {[1, 2].map(w => (
                      <div key={w} style={{ width: '46px', height: '46px', borderRadius: '50%', background: '#1e293b', border: '5px solid #0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 12px rgba(0,0,0,0.25)' }}>
                        <div style={{ width: '18px', height: '18px', borderRadius: '50%', background: '#cbd5e1', border: '2px solid #64748b' }} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Selected Cargo Slot Inspector */}
              {selectedCargoSlot ? (
                <div style={{ marginTop: '1rem', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '14px', padding: '0.85rem 1.15rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#1d4ed8' }}>
                      {selectedCargoSlot.trackingNumber} &bull; {selectedCargoSlot.originCity} ➔ {selectedCargoSlot.destinationCity}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                      {selectedCargoSlot.senderName} → {selectedCargoSlot.receiverName} ({selectedCargoSlot.weightKg?.toLocaleString()} kg)
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button onClick={() => setWaybillShipment(selectedCargoSlot)} className="btn btn-white" style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem' }}>
                      <FileText size={13} /> Nakladnoy
                    </button>
                    <button onClick={(e) => openEditShipmentModal(selectedCargoSlot, e)} className="btn btn-white" style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem' }}>
                      <Edit3 size={13} /> Tahrirlash
                    </button>
                    <button onClick={() => handleStatusChange(selectedCargoSlot._id, 'Yetkazildi')} className="btn btn-emerald" style={{ padding: '0.4rem 0.85rem', fontSize: '0.75rem' }}>
                      <CheckCircle size={13} /> Yetkazildi
                    </button>
                    <button onClick={(e) => handleDeleteShipment(selectedCargoSlot._id, e)} className="btn btn-danger-soft" style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem' }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span>💡 Ko'k katakchani bosib yukni tahrirlang yoki bo'sh (+) katakchadan yuk orting.</span>
                  <span className="tabular-nums" style={{ fontWeight: '700', color: '#0f172a' }}>
                    Bo'sh joy: {Math.max(0, activeVehicle.maxCapacityKg - activeVehicle.currentWeightKg)?.toLocaleString()} kg
                  </span>
                </div>
              )}
            </Reveal>
          </div>

          {/* BOTTOM TELEMETRY ROW */}
          <div className="telemetry-bottom">
            <Reveal delay={200} className="lux-card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <h4 style={{ fontSize: '1rem', fontWeight: '700' }}>Route map</h4>
                  <span className="pill pill-emerald" style={{ fontSize: '0.7rem' }}>
                    <span className="pill-dot live-pulse" style={{ background: '#10b981' }} /> In route
                  </span>
                </div>
                <button onClick={() => setCurrentView('ai-routes')} className="icon-circle-btn" style={{ width: '32px', height: '32px' }}>
                  <Maximize2 size={13} />
                </button>
              </div>

              <div style={{ background: '#f1f5f9', borderRadius: '16px', height: '190px', position: 'relative', overflow: 'hidden', border: '1px solid var(--border-light)' }}>
                <svg viewBox="0 0 360 180" style={{ width: '100%', height: '100%' }}>
                  <path d="M0 40 H360 M0 90 H360 M0 140 H360 M60 0 V180 M140 0 V180 M220 0 V180 M300 0 V180" stroke="#e2e8f0" strokeWidth="1.5" />
                  <path d="M30 20 Q 120 60 180 120 T 330 150" fill="none" stroke="#cbd5e1" strokeWidth="6" strokeLinecap="round" />
                  <path d="M55 35 L95 45 L110 95 L165 110 L175 145" fill="none" stroke="#2563eb" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="route-flow-line" />
                  <circle cx="55" cy="35" r="7" fill="#2563eb" stroke="#fff" strokeWidth="2.5" />
                  <circle cx="175" cy="145" r="9" fill="#10b981" stroke="#fff" strokeWidth="3" />
                  <rect x="245" y="45" width="14" height="14" rx="4" fill="#fff" stroke="#2563eb" strokeWidth="2" />
                  <rect x="295" y="105" width="14" height="14" rx="4" fill="#fff" stroke="#2563eb" strokeWidth="2" />
                </svg>
                <div style={{ position: 'absolute', bottom: '10px', left: '10px', background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(6px)', padding: '4px 10px', borderRadius: '9999px', fontSize: '0.72rem', fontWeight: '700', boxShadow: 'var(--shadow-sm)' }}>
                  📍 {activeVehicle.assignedRoute}
                </div>
              </div>
            </Reveal>

            <Reveal delay={260} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="lux-card" style={{ padding: '1.15rem' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: '700', marginBottom: '0.2rem' }}>Daily active time</div>
                  <div className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.65rem' }}>8h 40min / 10h max</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
                    <div style={{ flex: 1, height: '10px', background: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                      <div style={{ width: '80%', height: '100%', background: '#2563eb', borderRadius: '9999px' }} />
                    </div>
                    <strong className="tabular-nums" style={{ fontSize: '0.85rem' }}>80%</strong>
                  </div>
                  <span className="pill pill-emerald" style={{ fontSize: '0.68rem' }}>
                    <span className="pill-dot" style={{ background: '#10b981' }} /> Normal day
                  </span>
                </div>

                <div className="lux-card" style={{ padding: '1.15rem' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: '700', marginBottom: '0.2rem' }}>Average speed</div>
                  <div className="tabular-nums" style={{ fontSize: '0.82rem', fontWeight: '700', color: '#0f172a', marginBottom: '0.65rem' }}>60-80 km/h</div>
                  <div style={{ display: 'flex', gap: '4px', marginBottom: '0.65rem', alignItems: 'center' }}>
                    <div style={{ height: '12px', flex: 1, borderRadius: '4px', background: '#fecaca' }} />
                    <div style={{ height: '16px', flex: 1, borderRadius: '4px', background: '#10b981', border: '2px solid #fff', boxShadow: '0 2px 6px rgba(16,185,129,0.4)' }} />
                    <div style={{ height: '12px', flex: 1, borderRadius: '4px', background: '#fef3c7' }} />
                    <div style={{ height: '12px', flex: 1, borderRadius: '4px', background: '#e2e8f0' }} />
                  </div>
                  <span className="pill pill-emerald" style={{ fontSize: '0.68rem' }}>
                    <span className="pill-dot" style={{ background: '#10b981' }} /> Optimal
                  </span>
                </div>
              </div>

              <div className="lux-card" style={{ padding: '1.15rem', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <span style={{ fontSize: '0.88rem', fontWeight: '700' }}>Mechanical condition</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <strong className="tabular-nums" style={{ fontSize: '1.1rem' }}>91%</strong>
                    <span className="pill pill-emerald" style={{ fontSize: '0.68rem' }}>Optimal</span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.5rem', textAlign: 'center' }}>
                  {[
                    { label: 'Engine', pct: 90 },
                    { label: 'Brakes', pct: 90 },
                    { label: 'Tires', pct: 80 },
                    { label: 'Oil', pct: 89 },
                    { label: 'Susp.', pct: 92 }
                  ].map(m => (
                    <div key={m.label}>
                      <div className="tabular-nums" style={{ fontSize: '0.72rem', fontWeight: '700', marginBottom: '4px' }}>{m.pct}%</div>
                      <div style={{ height: '42px', background: '#f1f5f9', borderRadius: '8px', display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
                        <div className="bar-striped" style={{ width: '100%', height: `${m.pct}%` }} />
                      </div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '4px' }}>{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

            <Reveal delay={320} className="lux-card" style={{ padding: '1.35rem', background: 'linear-gradient(160deg, #1e293b 0%, #0f172a 100%)', color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: '700' }}>Camera</div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>TR-001 &bull; Interior Bay</div>
                </div>
                <span className="tabular-nums" style={{ fontSize: '0.72rem', color: '#94a3b8', fontFamily: 'monospace' }}>{liveClock}</span>
              </div>

              <div style={{ margin: '1rem 0', height: '115px', borderRadius: '14px', background: 'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative', gap: '0.35rem' }}>
                <Package size={38} color="#60a5fa" style={{ opacity: 0.75 }} />
                <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{activeVehicleShipments.length} ta yuk nazoratda</span>
                <div style={{ position: 'absolute', top: '8px', right: '10px', fontSize: '0.65rem', color: '#94a3b8', fontFamily: 'monospace' }}>1080p HD</div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill" style={{ background: 'rgba(239,68,68,0.2)', color: '#fca5a5', fontSize: '0.72rem' }}>
                  <span className="pill-dot live-pulse" style={{ background: '#ef4444' }} /> Live
                </span>
                <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{activeVehicle.plateNumber}</span>
              </div>
            </Reveal>
          </div>

          {/* ================================================================= */}
          {/* SCROLL SECTION: YUKLAR DISPETCHERLIK RO'YXATI                     */}
          {/* ================================================================= */}
          <Reveal delay={100} style={{ marginTop: '2.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h2 style={{ fontSize: '1.45rem', fontWeight: '800', letterSpacing: '-0.02em' }}>
                  Barcha Yuk Jo'natmalari ({shipments.length})
                </h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Qidiruv, filtrlash, tahrirlash, nakladnoy chop etish va CSV eksport
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <button onClick={handleExportCSV} className="btn btn-white">
                  <Download size={15} /> CSV Eksport
                </button>
                <button onClick={openAddShipmentForVehicle} className="btn btn-primary">
                  <Plus size={16} /> Yangi Yuk Qo'shish
                </button>
              </div>
            </div>

            {/* Search & Status + CargoType Filters */}
            <div className="lux-card" style={{ padding: '1.15rem', marginBottom: '1.5rem' }}>
              <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.9rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
                  <input
                    type="text"
                    placeholder="Tracking raqami (TRK-...), jo'natuvchi yoki shahar bo'yicha qidirish..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ paddingLeft: '2.5rem' }}
                  />
                  <Search size={17} color="#94a3b8" style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)' }} />
                </div>
                <select value={selectedCargoType} onChange={(e) => setSelectedCargoType(e.target.value)} style={{ width: 'auto', minWidth: '180px' }}>
                  {CARGO_TYPES.map(t => <option key={t} value={t}>{t === 'Hammasi' ? 'Barcha yuk turlari' : t}</option>)}
                </select>
                <button type="submit" className="btn btn-primary">Qidirish</button>
              </form>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', overflowX: 'auto', paddingBottom: '0.2rem' }}>
                {STATUSES.map(st => (
                  <button
                    key={st}
                    onClick={() => setSelectedStatus(st)}
                    className={`btn ${selectedStatus === st ? 'btn-primary' : 'btn-white'}`}
                    style={{ padding: '0.35rem 0.9rem', fontSize: '0.78rem' }}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Shipments Grid */}
            {loading ? (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>
                <RefreshCw size={32} className="spin" color="#2563eb" />
                <p style={{ marginTop: '0.5rem' }}>Yuklanmoqda...</p>
              </div>
            ) : shipments.length === 0 ? (
              <div className="lux-card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem', color: 'var(--text-muted)' }}>
                <Package size={44} style={{ opacity: 0.3, marginBottom: '0.75rem' }} />
                <h3 style={{ color: '#0f172a', marginBottom: '0.35rem' }}>Yuk jo'natmalari topilmadi</h3>
                <p style={{ marginBottom: '1.25rem' }}>Qidiruvni o'zgartiring yoki yangi yuk qo'shing.</p>
                <button onClick={openAddShipmentForVehicle} className="btn btn-primary">
                  <Plus size={16} /> Yangi Yuk Qo'shish
                </button>
              </div>
            ) : (
              <div className="shipments-grid">
                {shipments.map((item, idx) => {
                  const isDelivered = item.status === 'Yetkazildi';
                  const isInTransit = item.status === 'Yo\'lda';

                  return (
                    <Reveal key={item._id} delay={(idx % 3) * 80} className="lux-card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                          <span className="pill pill-blue">{item.trackingNumber}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <span className={`pill ${isDelivered ? 'pill-emerald' : isInTransit ? 'pill-amber' : 'pill-blue'}`}>
                              {item.status}
                            </span>
                            <button onClick={() => setWaybillShipment(item)} style={{ background: 'transparent', border: 'none', color: '#475569', cursor: 'pointer', padding: '4px' }} title="Nakladnoy (Yuk xati)">
                              <FileText size={15} />
                            </button>
                            <button onClick={(e) => openEditShipmentModal(item, e)} style={{ background: 'transparent', border: 'none', color: '#2563eb', cursor: 'pointer', padding: '4px' }} title="Tahrirlash">
                              <Edit3 size={15} />
                            </button>
                            <button onClick={(e) => handleDeleteShipment(item._id, e)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }} title="O'chirish">
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        <div className="lux-subcard" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
                          <strong style={{ fontSize: '0.92rem' }}>{item.originCity}</strong>
                          <ArrowRight size={15} color="#2563eb" />
                          <strong style={{ fontSize: '0.92rem' }}>{item.destinationCity}</strong>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.82rem', marginBottom: '0.85rem' }}>
                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Jo'natuvchi</span>
                            <strong>{item.senderName}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Qabul qiluvchi</span>
                            <strong>{item.receiverName}</strong>
                          </div>
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.75rem', borderTop: '1px solid var(--border-light)', marginBottom: '0.85rem' }}>
                          <span className="tabular-nums" style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-secondary)' }}>
                            {item.weightKg?.toLocaleString()} kg &bull; {item.cargoType}
                          </span>
                          <span className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: '800', color: '#2563eb' }}>
                            {item.price?.toLocaleString('uz-UZ')} so'm
                          </span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                          <button onClick={() => handleStatusChange(item._id, 'Yo\'lda')} className="btn btn-white" style={{ padding: '0.45rem', fontSize: '0.78rem' }}>
                            Yo'lga Chiqdi
                          </button>
                          <button onClick={() => handleStatusChange(item._id, 'Yetkazildi')} className="btn btn-emerald" style={{ padding: '0.45rem', fontSize: '0.78rem' }}>
                            <CheckCircle size={13} /> Yetkazildi
                          </button>
                        </div>
                      </div>
                    </Reveal>
                  );
                })}
              </div>
            )}
          </Reveal>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2: TRANSPORT FLOTI & SIG'IM MONITORINGI                          */}
      {/* ===================================================================== */}
      {currentView === 'fleet' && (
        <div>
          <Reveal delay={0} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: '800' }}>Transport Floti va Sig'im Monitoringi</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                Me'yoriy yuk ko'tarish chegarasi va biriktirilgan yuklar nazorati
              </p>
            </div>
            <button onClick={() => setShowVehicleModal(true)} className="btn btn-primary">
              <Plus size={16} /> Yangi Transport Qo'shish
            </button>
          </Reveal>

          <div className="fleet-grid">
            {vehicles.map((v, idx) => {
              const pct = Math.min(100, Math.round(((v.currentWeightKg || 0) / (v.maxCapacityKg || 1)) * 100));
              const isFull = pct >= 100;

              return (
                <Reveal key={v._id} delay={idx * 80} className="lux-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                      <span className="pill pill-blue">{v.vehicleType}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <span className="pill pill-amber">{v.plateNumber}</span>
                        <button onClick={(e) => handleDeleteVehicle(v._id, e)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }} title="Flotdan o'chirish">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <h3 style={{ fontSize: '1.15rem', fontWeight: '800', marginBottom: '0.25rem' }}>{v.driverName}</h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>{v.phone} &bull; {v.assignedRoute}</div>

                    <div className="lux-subcard" style={{ padding: '0.9rem', marginBottom: '1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Yuklangan sig'im:</span>
                        <strong className="tabular-nums" style={{ color: isFull ? '#ef4444' : '#059669' }}>
                          {v.currentWeightKg?.toLocaleString()} / {v.maxCapacityKg?.toLocaleString()} kg ({pct}%)
                        </strong>
                      </div>
                      <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: isFull ? '#ef4444' : '#2563eb', borderRadius: '9999px' }} />
                      </div>
                      {isFull && (
                        <div style={{ color: '#dc2626', fontSize: '0.72rem', fontWeight: '700', marginTop: '0.4rem' }}>
                          ⚠️ SIG'IM TO'LGAN (Ortiqcha yuk ortish taqiqlangan)
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    <button onClick={() => { setActiveVehicleId(v._id); setCurrentView('dispatch'); }} className="btn btn-primary" style={{ padding: '0.55rem', fontSize: '0.8rem' }}>
                      Telemetry Ko'rish
                    </button>
                    <button onClick={() => openVehicleShipmentsModal(v)} className="btn btn-white" style={{ padding: '0.55rem', fontSize: '0.8rem' }}>
                      <Layers size={14} /> Yuklar
                    </button>
                  </div>
                </Reveal>
              );
            })}
          </div>

          {selectedVehicleModal && (
            <div className="modal-overlay" onClick={() => setSelectedVehicleModal(null)}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: '800' }}>{selectedVehicleModal.driverName} ({selectedVehicleModal.plateNumber})</h3>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Biriktirilgan yuklar ro'yxati</p>
                  </div>
                  <button onClick={() => setSelectedVehicleModal(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                </div>

                {vehicleShipments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Yuklar biriktirilmagan.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {vehicleShipments.map(s => (
                      <div key={s._id} className="lux-subcard" style={{ padding: '0.9rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <span className="pill pill-blue" style={{ marginBottom: '4px' }}>{s.trackingNumber}</span>
                          <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>{s.originCity} ➔ {s.destinationCity}</div>
                        </div>
                        <strong className="tabular-nums" style={{ color: '#2563eb' }}>{s.weightKg?.toLocaleString()} kg</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 3: AI MARSHRUT OPTIMIZATORI (Real City Distance Matrix)          */}
      {/* ===================================================================== */}
      {currentView === 'ai-routes' && (
        <Reveal delay={0} style={{ maxWidth: '760px', margin: '0 auto' }}>
          <div className="lux-card" style={{ padding: '2rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '18px', background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto', boxShadow: '0 10px 25px -5px rgba(37, 99, 235, 0.45)' }}>
                <Sparkles size={26} />
              </div>
              <h2 style={{ fontSize: '1.55rem', fontWeight: '800' }}>AI Marshrut va Yoqilg'i Optimizatori</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                O'zbekiston shaharlari bo'ylab real masofa, optimal transport va yoqilg'i sarfini hisoblash
              </p>
            </div>

            <form onSubmit={handleAiOptimize} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '0.35rem' }}>Jo'nash shahri</label>
                <select value={aiOrigin} onChange={(e) => setAiOrigin(e.target.value)}>
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '0.35rem' }}>Yetkazish shahri</label>
                <select value={aiDestination} onChange={(e) => setAiDestination(e.target.value)}>
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '0.35rem' }}>Yuk og'irligi (kg)</label>
                <input type="number" min="10" value={aiWeight} onChange={(e) => setAiWeight(Number(e.target.value))} required />
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <button type="submit" disabled={aiLoading} className="btn btn-primary" style={{ width: '100%', padding: '0.85rem' }}>
                  {aiLoading ? <><RefreshCw size={16} className="spin" /> Hisoblanmoqda...</> : <><Fuel size={16} /> Optimal Marshrutni Hisoblash</>}
                </button>
              </div>
            </form>

            {aiResult && (
              <div className="lux-subcard" style={{ padding: '1.35rem', background: '#eff6ff', borderColor: '#bfdbfe' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h4 style={{ fontSize: '1rem', fontWeight: '800', color: '#1d4ed8', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <CheckCircle size={18} /> AI Tahlil: {aiResult.origin} ➔ {aiResult.destination}
                  </h4>
                  <button onClick={applyAiToShipment} className="btn btn-primary" style={{ padding: '0.45rem 0.9rem', fontSize: '0.78rem' }}>
                    <Plus size={14} /> 1-Klik bilan Yuk Yaratish
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', fontSize: '0.88rem' }}>
                  <div><span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.75rem' }}>Real masofa</span><strong className="tabular-nums">{aiResult.distanceKm} km</strong></div>
                  <div><span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.75rem' }}>Optimal fura</span><strong style={{ color: '#2563eb' }}>{aiResult.recommendedVehicle}</strong></div>
                  <div><span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.75rem' }}>Yoqilg'i sarfi</span><strong className="tabular-nums">{aiResult.fuelLiters} litr dizel</strong></div>
                  <div><span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.75rem' }}>Yetkazish vaqti</span><strong>{aiResult.estimatedHours}</strong></div>
                  <div><span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.75rem' }}>Tavsiya etilgan narx</span><strong className="tabular-nums" style={{ color: '#059669' }}>{aiResult.estimatedPrice.toLocaleString()} so'm</strong></div>
                </div>
              </div>
            )}
          </div>
        </Reveal>
      )}

      {/* ===================================================================== */}
      {/* MODAL: YANGI YUK QO'SHISH YOKI TAHRIRLASH                             */}
      {/* ===================================================================== */}
      {showShipmentModal && (
        <div className="modal-overlay" onClick={() => { setShowShipmentModal(false); setEditingShipment(null); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800' }}>
                {editingShipment ? `Tahrirlash: ${editingShipment.trackingNumber}` : 'Yangi Yuk Jo\'natmasini Qabul Qilish'}
              </h3>
              <button onClick={() => { setShowShipmentModal(false); setEditingShipment(null); }} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleSaveShipment} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Jo'natuvchi *</label>
                  <input type="text" placeholder="Artel Logistics" value={shipmentForm.senderName} onChange={(e) => setShipmentForm({ ...shipmentForm, senderName: e.target.value })} required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Qabul qiluvchi *</label>
                  <input type="text" placeholder="Samarqand Savdo" value={shipmentForm.receiverName} onChange={(e) => setShipmentForm({ ...shipmentForm, receiverName: e.target.value })} required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Jo'nash shahri</label>
                  <select value={shipmentForm.originCity} onChange={(e) => setShipmentForm({ ...shipmentForm, originCity: e.target.value })}>
                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Yetkazish shahri</label>
                  <select value={shipmentForm.destinationCity} onChange={(e) => setShipmentForm({ ...shipmentForm, destinationCity: e.target.value })}>
                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Og'irligi (kg) *</label>
                  <input type="number" min="1" value={shipmentForm.weightKg} onChange={(e) => setShipmentForm({ ...shipmentForm, weightKg: Number(e.target.value) })} required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Yuk turi</label>
                  <select value={shipmentForm.cargoType} onChange={(e) => setShipmentForm({ ...shipmentForm, cargoType: e.target.value })}>
                    {CARGO_TYPES.filter(t => t !== 'Hammasi').map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              {!editingShipment && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Transport Flotiga Biriktirish (Sig'im tekshiruvi)</label>
                  <select value={shipmentForm.vehicleId} onChange={(e) => setShipmentForm({ ...shipmentForm, vehicleId: e.target.value })}>
                    <option value="">Transport biriktirilmasin</option>
                    {vehicles.map(v => (
                      <option key={v._id} value={v._id}>
                        {v.plateNumber} ({v.vehicleType}) — Bo'sh: {Math.max(0, v.maxCapacityKg - v.currentWeightKg)?.toLocaleString()} kg
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Narxi (so'm) *</label>
                <input type="number" min="0" value={shipmentForm.price} onChange={(e) => setShipmentForm({ ...shipmentForm, price: Number(e.target.value) })} required />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Izoh</label>
                <input type="text" value={shipmentForm.deliveryNotes} onChange={(e) => setShipmentForm({ ...shipmentForm, deliveryNotes: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => { setShowShipmentModal(false); setEditingShipment(null); }} className="btn btn-white">Bekor qilish</button>
                <button type="submit" className="btn btn-primary">{editingShipment ? 'Saqlash' : 'Yukni Qabul Qilish'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: YANGI TRANSPORT QO'SHISH                                       */}
      {/* ===================================================================== */}
      {showVehicleModal && (
        <div className="modal-overlay" onClick={() => setShowVehicleModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800' }}>Flotga Yangi Transport Qo'shish</h3>
              <button onClick={() => setShowVehicleModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleCreateVehicle} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Haydovchi Ismi *</label>
                <input type="text" placeholder="Luis Davidson / Sardor Aliyev" value={vehicleForm.driverName} onChange={(e) => setVehicleForm({ ...vehicleForm, driverName: e.target.value })} required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Telefon *</label>
                  <input type="text" value={vehicleForm.phone} onChange={(e) => setVehicleForm({ ...vehicleForm, phone: e.target.value })} required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Davlat Raqami *</label>
                  <input type="text" placeholder="01 888 ZZZ" value={vehicleForm.plateNumber} onChange={(e) => setVehicleForm({ ...vehicleForm, plateNumber: e.target.value })} required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Transport Turi</label>
                  <select value={vehicleForm.vehicleType} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleType: e.target.value })}>
                    <option value="Fura (20 tonna)">Fura (20 tonna)</option>
                    <option value="Isuzu (5 tonna)">Isuzu (5 tonna)</option>
                    <option value="Gazel (1.5 tonna)">Gazel (1.5 tonna)</option>
                    <option value="Kuryerlik Furgoni (800 kg)">Kuryerlik Furgoni (800 kg)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Maksimal Sig'im (kg) *</label>
                  <input type="number" min="100" value={vehicleForm.maxCapacityKg} onChange={(e) => setVehicleForm({ ...vehicleForm, maxCapacityKg: Number(e.target.value) })} required />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Marshrut</label>
                <input type="text" value={vehicleForm.assignedRoute} onChange={(e) => setVehicleForm({ ...vehicleForm, assignedRoute: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowVehicleModal(false)} className="btn btn-white">Bekor qilish</button>
                <button type="submit" className="btn btn-primary">Transportni Qo'shish</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: REAL-TIME FLEET ALERTS                                         */}
      {/* ===================================================================== */}
      {showAlertsModal && (
        <div className="modal-overlay" onClick={() => setShowAlertsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Bell size={18} color="#f59e0b" /> Flot Ogohlantirishlari ({fleetAlerts.length})
              </h3>
              <button onClick={() => setShowAlertsModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            {fleetAlerts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#059669' }}>
                <ShieldCheck size={36} style={{ marginBottom: '0.5rem' }} />
                <div>Barcha transportlar me'yoriy holatda!</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {fleetAlerts.map(a => (
                  <div key={a.id} className="lux-subcard" style={{ padding: '1rem', borderLeft: `4px solid ${a.type === 'danger' ? '#ef4444' : '#2563eb'}` }}>
                    <div style={{ fontWeight: '700', fontSize: '0.9rem', marginBottom: '0.2rem' }}>{a.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{a.desc}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: ELEKTRON NAKLADNOY / WAYBILL (CMR)                             */}
      {/* ===================================================================== */}
      {waybillShipment && (
        <div className="modal-overlay" onClick={() => setWaybillShipment(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.85rem' }}>
              <div>
                <span className="pill pill-blue" style={{ marginBottom: '4px' }}>ELEKTRON YUK XATI (CMR)</span>
                <h3 style={{ fontSize: '1.3rem', fontWeight: '800' }}>{waybillShipment.trackingNumber}</h3>
              </div>
              <button onClick={() => setWaybillShipment(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <div className="lux-subcard" style={{ padding: '1.25rem', marginBottom: '1.25rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.85rem' }}>
              <div><span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Jo'natuvchi</span><strong>{waybillShipment.senderName}</strong></div>
              <div><span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Qabul qiluvchi</span><strong>{waybillShipment.receiverName}</strong></div>
              <div><span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Yo'nalish</span><strong>{waybillShipment.originCity} ➔ {waybillShipment.destinationCity}</strong></div>
              <div><span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Yuk og'irligi & Turi</span><strong>{waybillShipment.weightKg?.toLocaleString()} kg ({waybillShipment.cargoType})</strong></div>
              <div><span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Holati</span><strong>{waybillShipment.status}</strong></div>
              <div><span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>Xizmat narxi</span><strong style={{ color: '#2563eb' }}>{waybillShipment.price?.toLocaleString('uz-UZ')} so'm</strong></div>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              <strong>Izoh:</strong> {waybillShipment.deliveryNotes}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button onClick={() => window.print()} className="btn btn-primary"><Printer size={15} /> Chop Etish (Print)</button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: JWT EMAIL KIRISH / RO'YXATDAN O'TISH                           */}
      {/* ===================================================================== */}
      {showAuthModal && (
        <div className="modal-overlay" onClick={() => setShowAuthModal(false)}>
          <div className="modal-content" style={{ maxWidth: '440px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={20} color="#2563eb" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: '800' }}>JWT Autentifikatsiya</h3>
              </div>
              <button onClick={() => setShowAuthModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', background: '#f1f5f9', padding: '0.3rem', borderRadius: '12px', marginBottom: '1.25rem' }}>
              <button type="button" onClick={() => setAuthTab('login')} className={`btn ${authTab === 'login' ? 'btn-primary' : ''}`} style={{ padding: '0.45rem', background: authTab === 'login' ? undefined : 'transparent', color: authTab === 'login' ? '#fff' : '#475569', boxShadow: 'none' }}>
                Kirish
              </button>
              <button type="button" onClick={() => setAuthTab('register')} className={`btn ${authTab === 'register' ? 'btn-primary' : ''}`} style={{ padding: '0.45rem', background: authTab === 'register' ? undefined : 'transparent', color: authTab === 'register' ? '#fff' : '#475569', boxShadow: 'none' }}>
                Ro'yxatdan o'tish
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {authTab === 'register' && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>To'liq Ism *</label>
                    <input type="text" placeholder="Ne'matulloh Mansurov" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Lavozim (Role)</label>
                    <select value={authForm.role} onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}>
                      <option value="Dispatcher">Dispatcher (Dispetcher)</option>
                      <option value="Admin">Admin (Menejer)</option>
                      <option value="Driver">Driver (Haydovchi)</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Email *</label>
                <input type="email" placeholder="example@gmail.com" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} required />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.3rem' }}>Parol (kamida 6 belgi) *</label>
                <input type="password" placeholder="••••••••" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} required />
              </div>

              <button type="submit" disabled={authSubmitting} className="btn btn-primary" style={{ marginTop: '0.4rem', padding: '0.8rem' }}>
                {authSubmitting ? 'Tekshirilmoqda...' : authTab === 'login' ? 'Kirish (JWT Token olish)' : 'Ro\'yxatdan o\'tish'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
