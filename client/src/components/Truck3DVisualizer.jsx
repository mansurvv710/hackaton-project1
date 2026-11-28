import React from 'react';
import { Plus, Eye, AlertTriangle } from 'lucide-react';

export default function Truck3DVisualizer({
  activeVehicle,
  shipments,
  selectedCargoSlot,
  onSelectSlot,
  onAddCargo,
  usedCapacityPct
}) {
  // Build up to 8 dynamic containers; heavy shipments (>= 7000 kg) span 2 columns for realistic 3D scale
  const slots = Array.from({ length: 8 }, (_, idx) => {
    const shipment = shipments[idx] || null;
    const isWide = shipment && shipment.weightKg >= 7000;
    return {
      code: `BX-0${idx + 1}`,
      shipment,
      isWide
    };
  });

  return (
    <div style={{ perspective: '1400px', padding: '0.25rem 0' }}>
      <div
        style={{
          transform: 'rotateY(-1.8deg) rotateX(1deg)',
          transformStyle: 'preserve-3d',
          transition: 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Semi-Truck Assembly: Cab + 3D Cutaway Trailer */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
          {/* Sleek European Aero Truck Cab (Left) */}
          <div className="truck-cab-3d" style={{
            width: '74px',
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            position: 'relative'
          }}>
            {/* Cab Body */}
            <div style={{
              width: '70px',
              height: '155px',
              background: 'linear-gradient(165deg, #ffffff 0%, #e2e8f0 65%, #cbd5e1 100%)',
              borderRadius: '26px 8px 6px 8px',
              border: '1.5px solid #cbd5e1',
              boxShadow: 'inset 3px 3px 8px rgba(255,255,255,0.9), -6px 10px 20px rgba(15,23,42,0.08)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Windshield */}
              <div style={{
                position: 'absolute',
                top: '18px',
                left: '4px',
                width: '36px',
                height: '52px',
                background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                borderRadius: '16px 4px 4px 6px',
                border: '1.5px solid #0f172a'
              }}>
                <div style={{ position: 'absolute', top: '6px', left: '6px', width: '10px', height: '24px', background: 'rgba(255,255,255,0.18)', borderRadius: '4px', transform: 'rotate(-8deg)' }} />
              </div>
              {/* Side Window */}
              <div style={{
                position: 'absolute',
                top: '26px',
                right: '6px',
                width: '18px',
                height: '38px',
                background: '#334155',
                borderRadius: '4px'
              }} />
              {/* Aero Grille & Headlight */}
              <div style={{
                position: 'absolute',
                bottom: '22px',
                left: '6px',
                width: '34px',
                height: '28px',
                background: '#1e293b',
                borderRadius: '4px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-evenly',
                padding: '3px'
              }}>
                <div style={{ height: '2px', background: '#475569' }} />
                <div style={{ height: '2px', background: '#475569' }} />
                <div style={{ height: '2px', background: '#475569' }} />
              </div>
              <div style={{
                position: 'absolute',
                bottom: '10px',
                left: '6px',
                width: '16px',
                height: '6px',
                borderRadius: '4px',
                background: '#38bdf8',
                boxShadow: '0 0 10px #38bdf8'
              }} />
            </div>

            {/* Front Steer Wheel */}
            <div style={{
              marginTop: '-14px',
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, #334155 30%, #0f172a 70%)',
              border: '4px solid #020617',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 16px rgba(15,23,42,0.3)',
              zIndex: 3
            }}>
              <div style={{ width: '18px', height: '18px', borderRadius: '50%', background: 'linear-gradient(135deg, #f8fafc, #94a3b8)', border: '2px solid #475569' }} />
            </div>
          </div>

          {/* 3D Ribbed Aluminum Semi-Trailer (Right) */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Trailer Box */}
            <div style={{
              background: 'linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%)',
              borderRadius: '14px 16px 10px 10px',
              padding: '10px',
              border: '2px solid #cbd5e1',
              boxShadow: '0 18px 36px -12px rgba(15,23,42,0.16), inset 0 2px 6px rgba(255,255,255,0.9)',
              position: 'relative'
            }}>
              {/* Top Metallic Roof Rail */}
              <div style={{
                height: '6px',
                background: 'linear-gradient(90deg, #cbd5e1, #f8fafc, #cbd5e1)',
                borderRadius: '6px',
                marginBottom: '8px'
              }} />

              {/* Recessed Interior Cargo Bay */}
              <div style={{
                background: 'linear-gradient(180deg, #e8edf5 0%, #f8fafc 100%)',
                borderRadius: '10px',
                padding: '0.85rem',
                boxShadow: 'inset 0 4px 14px rgba(15, 23, 42, 0.08)',
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.65rem',
                minHeight: '215px'
              }}>
                {slots.map((slot) => {
                  const filled = Boolean(slot.shipment);
                  const isSelected = filled && selectedCargoSlot?._id === slot.shipment._id;

                  return (
                    <div
                      key={slot.code}
                      onClick={() => filled ? onSelectSlot(slot.shipment) : onAddCargo()}
                      className={`cargo-slot ${filled ? 'cargo-slot-filled' : 'cargo-slot-empty'} ${isSelected ? 'cargo-slot-selected' : ''}`}
                      style={{
                        gridColumn: slot.isWide ? 'span 2' : 'span 1',
                        minHeight: '96px',
                        clipPath: 'polygon(10px 0%, calc(100% - 10px) 0%, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0% calc(100% - 10px), 0% 10px)',
                        borderRadius: '0'
                      }}
                    >
                      <div style={{ fontSize: '0.68rem', fontWeight: '700', opacity: filled ? 0.9 : 0.7 }}>
                        {filled ? slot.shipment.trackingNumber : slot.code}
                      </div>

                      <div style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '50%',
                        background: filled ? 'rgba(255,255,255,0.22)' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: filled ? 'none' : '0 2px 6px rgba(15,23,42,0.06)'
                      }}>
                        {filled ? <Eye size={15} color="#fff" /> : <Plus size={15} />}
                      </div>

                      <div className="tabular-nums" style={{ fontSize: '0.76rem', fontWeight: '800' }}>
                        {filled ? `${slot.shipment.weightKg?.toLocaleString()} kg` : 'Bo\'sh o\'rin'}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* DOT Red-White Reflective Safety Strip */}
              <div style={{
                marginTop: '8px',
                height: '6px',
                borderRadius: '4px',
                background: 'repeating-linear-gradient(90deg, #ef4444 0px, #ef4444 18px, #ffffff 18px, #ffffff 34px)',
                opacity: 0.85
              }} />
            </div>

            {/* Chassis Underframe, Warning Sensors & Dual Tandem Axles */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 1.5rem', marginTop: '-6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', paddingTop: '10px' }}>
                <div style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: usedCapacityPct >= 100 ? '#ef4444' : '#f59e0b',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 10px rgba(245,158,11,0.4)'
                }}>
                  <AlertTriangle size={13} />
                </div>
                <span className="tabular-nums" style={{ fontSize: '0.74rem', color: '#475569', fontWeight: '700' }}>
                  Maksimal me'yor: {activeVehicle.maxCapacityKg?.toLocaleString()} kg
                </span>
              </div>

              {/* Dual Tandem Rear Wheels */}
              <div style={{ display: 'flex', gap: '0.5rem', zIndex: 3 }}>
                {[1, 2].map(w => (
                  <div key={w} style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, #334155 30%, #0f172a 70%)',
                    border: '4px solid #020617',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 16px rgba(15,23,42,0.35)'
                  }}>
                    <div style={{ width: '18px', height: '18px', borderRadius: '50%', background: 'linear-gradient(135deg, #f8fafc, #94a3b8)', border: '2px solid #475569' }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Soft Ambient Ground Shadow */}
        <div style={{
          height: '12px',
          margin: '4px 18px 0 18px',
          borderRadius: '50%',
          background: 'radial-gradient(ellipse at center, rgba(15, 23, 42, 0.16) 0%, transparent 72%)',
          filter: 'blur(3px)'
        }} />
      </div>
    </div>
  );
}
