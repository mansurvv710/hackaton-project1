import React, { useState, useEffect } from 'react';
import { 
  Rocket, 
  Server, 
  Database, 
  Globe, 
  PlusCircle, 
  Trash2, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw,
  ExternalLink,
  Code
} from 'lucide-react';
import { checkHealth, getItems, createItem, deleteItem } from './services/api';

export default function App() {
  const [items, setItems] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('MVP');
  const [status, setStatus] = useState('pending');

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthData, itemsData] = await Promise.all([
        checkHealth().catch(() => null),
        getItems().catch(() => ({ data: [] }))
      ]);

      setHealth(healthData);
      setItems(itemsData?.data || []);
    } catch (err) {
      console.error(err);
      setError('Ma\'lumotlarni yuklashda xatolik yuz berdi. Backend server ishga tushganligini tekshiring.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      const res = await createItem({ title, description, category, status });
      if (res.success) {
        setItems((prev) => [res.data, ...prev]);
        setTitle('');
        setDescription('');
      }
    } catch (err) {
      alert('Xatolik: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Rostdan ham o\'chirmoqchimisiz?')) return;
    try {
      await deleteItem(id);
      setItems((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      alert('O\'chirishda xatolik: ' + err.message);
    }
  };

  return (
    <div className="container">
      {/* Header */}
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <div style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', padding: '8px', borderRadius: '12px', display: 'flex' }}>
              <Rocket size={28} color="#fff" />
            </div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: '800', letterSpacing: '-0.02em' }}>
              Hackathon Full-Stack Starter
            </h1>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
            React + Express + MongoDB &bull; Vercel & Render Ready Template
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={fetchData} className="btn btn-outline" title="Yangilash">
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            Yangilash
          </button>
        </div>
      </header>

      {/* System Status Banner */}
      <div className="glass-card" style={{ marginBottom: '2rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          {/* Backend Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Server size={18} color="var(--accent-blue)" />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Backend:</span>
            {health ? (
              <span className="badge badge-success">
                <CheckCircle size={12} /> Online
              </span>
            ) : (
              <span className="badge badge-danger" style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                <AlertCircle size={12} /> Offline (port 5000)
              </span>
            )}
          </div>

          {/* Database Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Database size={18} color="var(--accent-purple)" />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Database:</span>
            <span className={`badge ${health?.database?.includes('Connected') ? 'badge-success' : 'badge-warning'}`}>
              {health?.database || 'Tekshirilmoqda'}
            </span>
          </div>

          {/* Deployment Targets */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Globe size={18} color="var(--accent-emerald)" />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Deploy:</span>
            <span className="badge badge-info">Vercel + Render</span>
          </div>
        </div>

        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          API URL: <code style={{ color: '#38bdf8' }}>{import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}</code>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid-2">
        {/* Left Column: Form & Cheat sheet */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Quick Create Form */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <PlusCircle size={20} color="var(--accent-blue)" />
              Yangi Vazifa / Funksiya qo'shish
            </h2>

            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Sarlavha *
                </label>
                <input
                  type="text"
                  placeholder="Masalan: AI integratsiyasini ulash"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Tavsif (ixtiyoriy)
                </label>
                <textarea
                  rows="2"
                  placeholder="Vazifa haqida qisqacha ma'lumot..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Kategoriya
                  </label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="MVP">MVP</option>
                    <option value="Backend">Backend</option>
                    <option value="Frontend">Frontend</option>
                    <option value="Design">Design</option>
                    <option value="Pitch">Pitch</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    Holat
                  </label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="pending">Kutilmoqda</option>
                    <option value="in-progress">Jarayonda</option>
                    <option value="completed">Tugallangan</option>
                  </select>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
                {submitting ? 'Saqlanmoqda...' : 'Qo\'shish'}
              </button>
            </form>
          </div>

          {/* Hackathon Quick Deployment Hints */}
          <div className="glass-card" style={{ fontSize: '0.88rem' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Code size={18} color="var(--accent-purple)" />
              Hakaton Deploy Eslatmasi
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', color: 'var(--text-muted)' }}>
              <div>
                <strong style={{ color: '#fff' }}>1. Render (Backend):</strong>
                <p>Root Directory: <code>server</code> | Build: <code>npm install</code> | Start: <code>node src/index.js</code></p>
              </div>
              <div>
                <strong style={{ color: '#fff' }}>2. Vercel (Frontend):</strong>
                <p>Root Directory: <code>client</code> | Env: <code>VITE_API_URL=&lt;render-api-url&gt;/api</code></p>
              </div>
              <div>
                <strong style={{ color: '#fff' }}>3. MongoDB Atlas:</strong>
                <p>Network Access bo'limida <code>0.0.0.0/0</code> (Allow access from anywhere) ochiq ekanini tekshiring.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Items List */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              Loyihadagi Ma'lumotlar / Vazifalar
              <span className="badge badge-info" style={{ marginLeft: '0.5rem' }}>
                {items.length} ta
              </span>
            </h2>
            {items.length > 0 && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Manba: {items[0]?.source || 'Server'}
              </span>
            )}
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <RefreshCw size={24} className="spin" style={{ marginBottom: '0.5rem' }} />
              <p>Yuklanmoqda...</p>
            </div>
          ) : items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <AlertCircle size={32} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
              <p>Hozircha ma'lumotlar yo'q. Chap tomondagi forma orqali birinchi elementni qo'shing!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {items.map((item) => (
                <div
                  key={item._id}
                  style={{
                    background: 'rgba(15, 23, 42, 0.6)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '12px',
                    padding: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '1rem'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                      <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>
                        {item.category || 'General'}
                      </span>
                      <span
                        className={`badge ${
                          item.status === 'completed'
                            ? 'badge-success'
                            : item.status === 'in-progress'
                            ? 'badge-warning'
                            : 'badge-info'
                        }`}
                        style={{ fontSize: '0.7rem' }}
                      >
                        {item.status}
                      </span>
                    </div>

                    <h4 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.25rem' }}>
                      {item.title}
                    </h4>

                    {item.description && (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                        {item.description}
                      </p>
                    )}

                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      ID: {item._id} &bull; {new Date(item.createdAt).toLocaleTimeString()}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDelete(item._id)}
                    className="btn btn-danger"
                    style={{ padding: '0.4rem', borderRadius: '8px' }}
                    title="O'chirish"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
