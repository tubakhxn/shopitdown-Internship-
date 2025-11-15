
import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const COMPANY_LOCATION = { lat: 23.1925, lng: 72.6282 };
const ORS_API_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjQzYWFhNTI1YzM3MTRkNmVhNTNjOTE5MTcwOWE0OTNjIiwiaCI6Im11cm11cjY0In0=';

// Fix default marker icon issue in Leaflet
if (L && L.Icon && L.Icon.Default) {
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });
}

const TIMELINE_STEPS = [
  { key: 'Ordered', label: 'Ordered', icon: '🛒', color: '#dc2626' },
  { key: 'Processing', label: 'Processing', icon: '⚙️', color: '#dc2626' },
  { key: 'Shipped', label: 'Shipped', icon: '🚚', color: '#dc2626' },
  { key: 'Delivered', label: 'Delivered', icon: '✅', color: '#dc2626' },
];

// Helper to fit map to markers
function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 1) {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [40, 40] });
    } else if (positions.length === 1) {
      map.setView(positions[0], 13);
    }
  }, [positions, map]);
  return null;
}

export default function OrderTracking() {
  const { state } = useLocation();
  const order = state?.order;
  // Always use the latest etaDate and timestamp from order, recalculate if missing
  const [etaDate, setEtaDate] = useState(null);
  const [userLatLng, setUserLatLng] = useState(order?.userLatLng || null);
  const [routeGeo, setRouteGeo] = useState(null);
  const [distance, setDistance] = useState(null);
  const [duration, setDuration] = useState(null);
  // Status index based on real order.status
  const statusMap = {
    'Ordered': 0,
    'Processing': 1,
    'Shipped': 2,
    'Delivered': 3
  };
  const statusIdx = statusMap[order?.status] ?? 0;

  // Always recalculate etaDate and timeline when order changes
  useEffect(() => {
    if (!order || !order.deliveryAddress) return;
    // Always use etaDate from order if present
    if (order.etaDate) {
      setEtaDate(new Date(order.etaDate));
    } else {
      setEtaDate(null);
    }
    // Only fetch route/distance for map, never recalculate ETA
    if (order.userLatLng) {
      setUserLatLng(order.userLatLng);
      fetch('https://api.openrouteservice.org/v2/directions/driving-car/geojson', {
        method: 'POST',
        headers: {
          'Authorization': ORS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          coordinates: [
            [COMPANY_LOCATION.lng, COMPANY_LOCATION.lat],
            [order.userLatLng.lng, order.userLatLng.lat],
          ],
        }),
      })
        .then(res => res.json())
        .then(routeData => {
          if (routeData && routeData.features && routeData.features[0]) {
            setRouteGeo(routeData.features[0].geometry);
            const props = routeData.features[0].properties.summary;
            setDistance((props.distance / 1000).toFixed(1) + ' km');
            setDuration(Math.round(props.duration / 60) + ' min');
          }
        });
      return;
    }
    // Otherwise, geocode as fallback (for map only)
    const address = `${order.deliveryAddress.street}, ${order.deliveryAddress.city}, ${order.deliveryAddress.state}, ${order.deliveryAddress.zip}, ${order.deliveryAddress.country}`;
    fetch(`https://us1.locationiq.com/v1/search?key=pk.f86524c987bdc4def1bcf0abe18c7b43&q=${encodeURIComponent(address)}&format=json`)
      .then(res => res.json())
      .then(data => {
        if (data && data.length > 0) {
          const userLoc = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
          setUserLatLng(userLoc);
          fetch('https://api.openrouteservice.org/v2/directions/driving-car/geojson', {
            method: 'POST',
            headers: {
              'Authorization': ORS_API_KEY,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              coordinates: [
                [COMPANY_LOCATION.lng, COMPANY_LOCATION.lat],
                [userLoc.lng, userLoc.lat],
              ],
            }),
          })
            .then(res => res.json())
            .then(routeData => {
              if (routeData && routeData.features && routeData.features[0]) {
                setRouteGeo(routeData.features[0].geometry);
                const props = routeData.features[0].properties.summary;
                setDistance((props.distance / 1000).toFixed(1) + ' km');
                setDuration(Math.round(props.duration / 60) + ' min');
              }
            });
        }
      });
  }, [order]);

  // Calculate dynamic timeline dates based on etaDate from order only
  const baseDate = order?.timestamp ? new Date(order.timestamp) : new Date();
  let dateStrings = [baseDate, baseDate, baseDate, baseDate];
  if (order.etaDate) {
    const eta = new Date(order.etaDate);
    if (eta > baseDate) {
      const totalMs = eta.getTime() - baseDate.getTime();
      dateStrings = [
        baseDate,
        new Date(baseDate.getTime() + totalMs / 3),
        new Date(baseDate.getTime() + (2 * totalMs) / 3),
        eta,
      ];
    }
  }

  // Map positions
  const positions = [COMPANY_LOCATION];
  if (userLatLng) positions.push(userLatLng);

  return (
    <div style={{ padding: '2rem', background: '#fff', borderRadius: 12, maxWidth: 900, margin: '2rem auto', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
      <h2>Track Your Order</h2>
      <div style={{ width: '100%', height: 400, borderRadius: 8, marginBottom: 24 }}>
        <MapContainer style={{ width: '100%', height: 400, borderRadius: 8 }} center={COMPANY_LOCATION} zoom={10} scrollWheelZoom={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={COMPANY_LOCATION}>
            <Popup>Store (Infocity, Gandhinagar)</Popup>
          </Marker>
          {userLatLng && (
            <Marker position={userLatLng}>
              <Popup>Your Address</Popup>
            </Marker>
          )}
          {/* Draw route polyline if available */}
          {routeGeo && (
            <Polyline positions={routeGeo.coordinates.map(([lng, lat]) => [lat, lng])} color="#1976d2" weight={5} />
          )}
          <FitBounds positions={positions} />
        </MapContainer>
      </div>
      <div style={{ fontSize: '1.1rem', marginBottom: 12 }}>
        <strong>From:</strong> Infocity, Gandhinagar, Gujarat, India<br />
        <strong>To:</strong> {order?.deliveryAddress && `${order.deliveryAddress.street}, ${order.deliveryAddress.city}, ${order.deliveryAddress.state}, ${order.deliveryAddress.zip}, ${order.deliveryAddress.country}`}
      </div>
      <div style={{ fontSize: '1.1rem', marginBottom: 12 }}>
        <strong>Distance:</strong> {distance || 'Calculating...'}<br />
        <strong>Estimated Delivery Time:</strong> {duration || 'Calculating...'}<br />
        <strong>Estimated Delivery Date:</strong> {order.etaDate ? new Date(order.etaDate).toLocaleString() : 'Calculating...'}<br />
        <strong>Delivery Type:</strong> {order?.deliveryType || 'Standard'}
      </div>
      {/* Dynamic Timeline - all steps in a single horizontal line */}
      <div style={{ margin: '2rem 0', padding: '1rem', background: '#f8f9fa', borderRadius: 12, overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0 }}>
          {TIMELINE_STEPS.map((step, idx) => (
            <React.Fragment key={step.key}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 120, color: idx <= statusIdx ? step.color : '#bbb' }}>
                <span style={{ fontSize: 28, marginBottom: 2 }}>{step.icon}</span>
                <span style={{ fontWeight: 'bold', fontSize: 15 }}>{step.label}</span>
                <span style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{dateStrings[idx].toLocaleString()}</span>
              </div>
              {idx < TIMELINE_STEPS.length - 1 && (
                <div style={{ flex: 1, height: 3, background: idx < statusIdx ? step.color : '#eee', margin: '0 0.5rem', borderRadius: 2 }}></div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
