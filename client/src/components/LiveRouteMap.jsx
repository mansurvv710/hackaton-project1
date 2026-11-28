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
  'Nukus': [42.4619, 59.6166]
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
    return [matched[0], { city: 'Samarqand', coords: CITY_COORDS['Samarqand'] }];
  }
  return [
    { city: 'Toshkent', coords: CITY_COORDS['Toshkent'] },
    { city: 'Samarqand', coords: CITY_COORDS['Samarqand'] },
    { city: 'Buxoro', coords: CITY_COORDS['Buxoro'] }
  ];
}

function interpolatePoints(points, t) {
  if (points.length < 2) return points[0];
  const totalSegs = points.length - 1;
  const scaled = t * totalSegs;
  const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
  const localT = scaled - segIdx;
  const p1 = points[segIdx];
  const p2 = points[segIdx + 1];
  return [
    p1[0] + (p2[0] - p1[0]) * localT,
    p1[1] + (p2[1] - p1[1]) * localT
  ];
}

export default function LiveRouteMap({ routeString, plateNumber, driverName, height = '195px', interactive = false }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const truckMarkerRef = useRef(null);
  const [liveSpeed, setLiveSpeed] = useState(74);
  const [liveCoords, setLiveCoords] = useState([40.45, 68.12]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const waypoints = parseRouteWaypoints(routeString);
    const latLngs = waypoints.map(w => w.coords);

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

    // Luxury Apple/European Positron light tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 18
    }).addTo(map);

    // Outer soft glow route + inner crisp cobalt route
    L.polyline(latLngs, { color: '#93c5fd', weight: 8, opacity: 0.55 }).addTo(map);
    const routeLine = L.polyline(latLngs, {
      color: '#2563eb',
      weight: 3.5,
      dashArray: '8 6',
      opacity: 0.95
    }).addTo(map);

    // City waypoint markers
    waypoints.forEach((wp, i) => {
      const isStart = i === 0;
      const isEnd = i === waypoints.length - 1;
      const dotIcon = L.divIcon({
        className: 'custom-city-pin',
        html: `<div style="width:14px;height:14px;border-radius:50%;background:${isEnd ? '#10b981' : '#2563eb'};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });
      L.marker(wp.coords, { icon: dotIcon })
        .bindTooltip(wp.city, { permanent: interactive, direction: 'top', offset: [0, -6] })
        .addTo(map);
    });

    // Live Moving Pulsing Truck Marker
    const truckIcon = L.divIcon({
      className: 'live-truck-marker',
      html: `
        <div style="position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center;">
          <div style="position:absolute;inset:0;border-radius:50%;background:rgba(37,99,235,0.35);animation:pulseRing 1.6s infinite;"></div>
          <div style="width:22px;height:22px;border-radius:50%;background:#2563eb;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(37,99,235,0.6);display:flex;align-items:center;justify-content:center;font-size:11px;">🚛</div>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });

    const truckMarker = L.marker(latLngs[0], { icon: truckIcon, zIndexOffset: 1000 }).addTo(map);
    if (interactive) {
      truckMarker.bindPopup(`<b>${plateNumber || 'MAN TGX'}</b><br/>Haydovchi: ${driverName || 'Rustam'}<br/>Holat: Jonli harakatda`);
    }
    truckMarkerRef.current = truckMarker;

    map.fitBounds(routeLine.getBounds(), { padding: [26, 26] });

    // Smooth real-time GPS movement animation
    let progress = 0.25;
    const animTimer = setInterval(() => {
      progress += 0.004;
      if (progress > 1) progress = 0;
      const pos = interpolatePoints(latLngs, progress);
      truckMarker.setLatLng(pos);
      setLiveCoords([Number(pos[0].toFixed(4)), Number(pos[1].toFixed(4))]);
      if (Math.random() > 0.85) {
        setLiveSpeed(Math.floor(66 + Math.random() * 14));
      }
    }, 100);

    return () => {
      clearInterval(animTimer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [routeString, interactive, plateNumber, driverName]);

  return (
    <div style={{ position: 'relative', width: '100%', height, borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(15,23,42,0.08)' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      {/* Live GPS Telemetry Overlay Badge */}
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
          fontSize: '0.7rem',
          fontWeight: '700',
          color: '#0f172a',
          boxShadow: '0 4px 12px rgba(15,23,42,0.08)'
        }}>
          📍 {routeString || 'Toshkent - Samarqand'}
        </div>
        <div className="tabular-nums" style={{
          background: 'rgba(15,23,42,0.88)',
          backdropFilter: 'blur(8px)',
          padding: '4px 10px',
          borderRadius: '9999px',
          fontSize: '0.68rem',
          fontWeight: '700',
          color: '#34d399',
          boxShadow: '0 4px 12px rgba(15,23,42,0.18)'
        }}>
          {liveSpeed} km/h &bull; {liveCoords[0]}, {liveCoords[1]}
        </div>
      </div>
    </div>
  );
}
