import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const CITY_COORDS = {
  'Toshkent': [41.2995, 69.2401],
  'Samarqand': [39.6542, 66.9597],
  'Buxoro': [39.7747, 64.4286],
  'Farg\'ona': [40.3842, 71.7843],
  'Andijon': [40.7821, 72.3442],
  'Namangan': [40.9983, 71.6726],
  'Navoiy': [40.1039, 65.3688],
  'Qarshi': [38.8606, 65.7891],
  'Urganch': [41.5500, 60.6333],
  'Nukus': [42.4619, 59.6166],
  'Olmaota': [43.2220, 76.8512],
  'Moskva': [55.7558, 37.6173],
  'Istanbul': [41.0082, 28.9784],
  'Dubay': [25.2048, 55.2708]
};

function parseRouteWaypoints(routeString = '') {
  const matched = [];
  Object.keys(CITY_COORDS).forEach((city) => {
    const idx = routeString.toLowerCase().indexOf(city.toLowerCase());
    if (idx !== -1) matched.push({ city, idx, coords: CITY_COORDS[city] });
  });
  matched.sort((a, b) => a.idx - b.idx);
  if (matched.length >= 2) return matched;
  if (matched.length === 1) {
    return [matched[0], { city: 'Nukus', coords: CITY_COORDS['Nukus'] }];
  }
  return [
    { city: 'Toshkent', coords: CITY_COORDS['Toshkent'] },
    { city: 'Samarqand', coords: CITY_COORDS['Samarqand'] },
    { city: 'Buxoro', coords: CITY_COORDS['Buxoro'] },
    { city: 'Nukus', coords: CITY_COORDS['Nukus'] }
  ];
}

// Haversine formula for real km distance
function haversineKm(c1, c2) {
  const R = 6371;
  const dLat = ((c2[0] - c1[0]) * Math.PI) / 180;
  const dLon = ((c2[1] - c1[1]) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((c1[0] * Math.PI) / 180) *
      Math.cos((c2[0] * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function interpolateAlongPath(path, t) {
  if (!path || path.length < 2) return path?.[0] || [41.2995, 69.2401];
  const totalSegs = path.length - 1;
  const scaled = t * totalSegs;
  const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
  const localT = scaled - segIdx;
  const p1 = path[segIdx];
  const p2 = path[segIdx + 1];
  return [
    p1[0] + (p2[0] - p1[0]) * localT,
    p1[1] + (p2[1] - p1[1]) * localT
  ];
}

export default function LiveRouteMap({ routeString, plateNumber, driverName, height = '210px', interactive = false }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [liveSpeed, setLiveSpeed] = useState(82);
  const [totalKm, setTotalKm] = useState(1240);
  const [traveledKm, setTraveledKm] = useState(410);
  const [liveCoords, setLiveCoords] = useState([40.45, 68.12]);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    let isMounted = true;
    let animTimer = null;

    const waypoints = parseRouteWaypoints(routeString);
    const waypointCoords = waypoints.map(w => w.coords);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      zoomControl: interactive,
      attributionControl: false,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive
    });
    mapInstanceRef.current = map;

    // Real colorful European/US Voyager Maps with highways, rivers & cities
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 18
    }).addTo(map);

    // City markers
    waypoints.forEach((wp, i) => {
      const isEnd = i === waypoints.length - 1;
      const dotIcon = L.divIcon({
        className: 'custom-city-pin',
        html: `<div style="width:14px;height:14px;border-radius:50%;background:${isEnd ? '#10b981' : '#2563eb'};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });
      L.marker(wp.coords, { icon: dotIcon })
        .bindTooltip(wp.city, { permanent: interactive, direction: 'top', offset: [0, -6] })
        .addTo(map);
    });

    const truckIcon = L.divIcon({
      className: 'live-truck-marker',
      html: `
        <div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
          <div style="position:absolute;inset:0;border-radius:50%;background:rgba(37,99,235,0.35);animation:pulseRing 1.5s infinite;"></div>
          <div style="width:24px;height:24px;border-radius:50%;background:#2563eb;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(37,99,235,0.65);display:flex;align-items:center;justify-content:center;font-size:12px;">🚛</div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    const truckMarker = L.marker(waypointCoords[0], { icon: truckIcon, zIndexOffset: 1000 }).addTo(map);
    if (interactive) {
      truckMarker.bindPopup(`<b>${plateNumber || 'MAN TGX'}</b><br/>Haydovchi: ${driverName || 'Rustam'}<br/>Trassa: ${routeString}`);
    }

    const startRouteAnimation = (roadPath, computedKm) => {
      if (!isMounted) return;
      setTotalKm(computedKm);

      L.polyline(roadPath, { color: '#93c5fd', weight: 7, opacity: 0.55 }).addTo(map);
      const routeLine = L.polyline(roadPath, {
        color: '#2563eb',
        weight: 3.5,
        opacity: 0.95
      }).addTo(map);

      map.fitBounds(routeLine.getBounds(), { padding: [24, 24] });

      let progress = 0.28;
      animTimer = setInterval(() => {
        // Real speed simulation along highway (slower near start/end, 78-88 km/h on open highway)
        const nearCity = progress < 0.08 || progress > 0.92;
        const targetSpeed = nearCity ? 48 + Math.floor(Math.random() * 10) : 78 + Math.floor(Math.random() * 11);

        progress += 0.0018;
        if (progress > 1) progress = 0;

        const pos = interpolateAlongPath(roadPath, progress);
        truckMarker.setLatLng(pos);
        setLiveCoords([Number(pos[0].toFixed(4)), Number(pos[1].toFixed(4))]);
        setTraveledKm(Math.round(computedKm * progress));
        if (Math.random() > 0.82) setLiveSpeed(targetSpeed);
      }, 120);
    };

    // Fetch REAL highway geometry from OSRM
    const osrmCoords = waypointCoords.map(c => `${c[1]},${c[0]}`).join(';');
    fetch(`https://router.project-osrm.org/route/v1/driving/${osrmCoords}?overview=full&geometries=geojson`)
      .then(res => res.json())
      .then(data => {
        if (data?.routes?.[0]?.geometry?.coordinates) {
          const roadLatLngs = data.routes[0].geometry.coordinates.map(([lon, lat]) => [lat, lon]);
          const realKm = Math.round(data.routes[0].distance / 1000);
          startRouteAnimation(roadLatLngs, realKm);
        } else {
          throw new Error('OSRM empty');
        }
      })
      .catch(() => {
        // Fallback: compute curved road km
        let straightKm = 0;
        for (let i = 0; i < waypointCoords.length - 1; i++) {
          straightKm += haversineKm(waypointCoords[i], waypointCoords[i + 1]);
        }
        startRouteAnimation(waypointCoords, Math.round(straightKm * 1.22));
      });

    return () => {
      isMounted = false;
      if (animTimer) clearInterval(animTimer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [routeString, interactive, plateNumber, driverName]);

  const remainingKm = Math.max(0, totalKm - traveledKm);

  return (
    <div style={{ position: 'relative', width: '100%', height, borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(15,23,42,0.08)' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      {/* Top Distance Overlay */}
      <div style={{
        position: 'absolute',
        top: '10px',
        left: '10px',
        zIndex: 500,
        background: 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(8px)',
        padding: '4px 10px',
        borderRadius: '9999px',
        fontSize: '0.7rem',
        fontWeight: '800',
        color: '#1d4ed8',
        boxShadow: '0 4px 12px rgba(15,23,42,0.1)',
        pointerEvents: 'none'
      }} className="tabular-nums">
        🛣️ {traveledKm.toLocaleString()} / {totalKm.toLocaleString()} km (Qoldi: {remainingKm.toLocaleString()} km)
      </div>

      {/* Bottom Speed & GPS Overlay */}
      <div style={{
        position: 'absolute',
        bottom: '10px',
        left: '10px',
        right: '10px',
        zIndex: 500,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        pointerEvents: 'none',
        gap: '0.5rem'
      }}>
        <div style={{
          background: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(8px)',
          padding: '4px 10px',
          borderRadius: '9999px',
          fontSize: '0.68rem',
          fontWeight: '700',
          color: '#0f172a',
          boxShadow: '0 4px 12px rgba(15,23,42,0.08)'
        }}>
          📍 {routeString || 'Toshkent - Samarqand - Buxoro - Nukus'}
        </div>
        <div className="tabular-nums" style={{
          background: 'rgba(15,23,42,0.9)',
          backdropFilter: 'blur(8px)',
          padding: '4px 10px',
          borderRadius: '9999px',
          fontSize: '0.68rem',
          fontWeight: '700',
          color: '#34d399',
          boxShadow: '0 4px 12px rgba(15,23,42,0.2)'
        }}>
          {liveSpeed} km/h &bull; {liveCoords[0]}, {liveCoords[1]}
        </div>
      </div>
    </div>
  );
}
