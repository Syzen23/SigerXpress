"use client";

import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix default Leaflet icon issue in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface Location {
  name: string;
  lat: string | number;
  lng: string | number;
}

interface RouteStop {
  order: number;
  name: string;
  type: string;
  lat?: number;
  lng?: number;
}

interface TrafficSegment {
  start_idx: number;
  end_idx: number;
  start_name: string;
  end_name: string;
  status: "clear" | "warning" | "congested";
  distance_km: number;
}

interface RouteMapProps {
  origin: Location;
  destinations: Location[];
  optimalSequence?: RouteStop[];
  trafficSegments?: TrafficSegment[];
}

// Client-side helper to determine traffic status deterministically
const getClientTrafficStatus = (startName: string, endName: string): "clear" | "warning" | "congested" => {
  const s = startName.toLowerCase();
  const e = endName.toLowerCase();
  
  if ((s.includes("bandar lampung") && e.includes("bakauheni")) || (s.includes("bakauheni") && e.includes("bandar lampung"))) {
    return "congested";
  }
  if ((s.includes("kotabumi") && e.includes("kopi liwa")) || (s.includes("kopi liwa") && e.includes("kotabumi"))) {
    return "congested";
  }
  if ((s.includes("metro") && e.includes("bakauheni")) || (s.includes("bakauheni") && e.includes("metro"))) {
    return "warning";
  }
  return "clear";
};

// Client-side Haversine helper for popup details
const haversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Custom SVG Marker Creator
const createCustomIcon = (color: string, isOrigin: boolean) => {
  const pinSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="36" height="36">
      <ellipse cx="12" cy="22" rx="4" ry="1.5" fill="#000000" opacity="0.3"/>
      <path fill="${color}" stroke="#ffffff" stroke-width="1.5" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
      ${isOrigin ? `<circle cx="12" cy="9" r="3" fill="#ffffff"/>` : ''}
    </svg>
  `;
  
  return L.divIcon({
    html: pinSvg,
    className: "custom-leaflet-pin",
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
    tooltipAnchor: [0, -36]
  });
};

const originIcon = createCustomIcon("#10B981", true);       // Glowing Emerald for Warehouse
const destinationIcon = createCustomIcon("#0EA5E9", false); // Sky Blue for Stores

// Custom hook to automatically adjust map bounds
function ChangeView({ bounds }: { bounds: L.LatLngBoundsExpression }) {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [bounds, map]);
  return null;
}

export default function RouteMap({ origin, destinations, optimalSequence, trafficSegments }: RouteMapProps) {
  // Collect all coordinates and names
  const allPoints: [number, number][] = [];
  const allNames: string[] = [];
  
  const oLat = parseFloat(origin.lat as string) || 0;
  const oLng = parseFloat(origin.lng as string) || 0;
  if (!isNaN(oLat) && !isNaN(oLng)) {
    allPoints.push([oLat, oLng]);
    allNames.push(origin.name);
  }

  destinations.forEach(d => {
    const dLat = parseFloat(d.lat as string) || 0;
    const dLng = parseFloat(d.lng as string) || 0;
    if (!isNaN(dLat) && !isNaN(dLng)) {
      allPoints.push([dLat, dLng]);
      allNames.push(d.name);
    }
  });

  // Calculate default center and bounds
  const center: [number, number] = allPoints.length > 0 ? allPoints[0] : [-5.4292, 105.2611]; // Lampung center
  const bounds = allPoints.length > 0 ? L.latLngBounds(allPoints) : undefined;

  // Prepare manual route (origin -> dest1 -> dest2 -> ... -> origin)
  const manualRoute: [number, number][] = [];
  if (allPoints.length > 0) {
    allPoints.forEach(p => manualRoute.push(p));
    if (allPoints.length > 1) manualRoute.push(allPoints[0]); // closed loop
  }

  // Get color for traffic status
  const getTrafficColor = (status: string) => {
    if (status === "congested") return "#FF3366";
    if (status === "warning") return "#FFD700";
    return "#00F0FF"; // clear
  };

  // Build the background network (all possible connections between nodes)
  const backgroundLegs: { from: [number, number], to: [number, number], fromName: string, toName: string, status: string }[] = [];
  const n = allPoints.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      backgroundLegs.push({
        from: allPoints[i],
        to: allPoints[j],
        fromName: allNames[i],
        toName: allNames[j],
        status: getClientTrafficStatus(allNames[i], allNames[j])
      });
    }
  }

  return (
    <div className="w-full h-[400px] sm:h-[500px] rounded-2xl overflow-hidden border border-[var(--color-border)] shadow-xl relative z-0">
      <MapContainer 
        center={center} 
        zoom={9} 
        scrollWheelZoom={false} 
        className="w-full h-full"
      >
        {/* Dark Mode CartoDB TileLayer */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        {/* Fit bounds dynamically */}
        {bounds && <ChangeView bounds={bounds} />}

        {/* 1. Background Network: Render all possible segments as thin and faded lines */}
        {backgroundLegs.map((leg, idx) => {
          const dist = haversineDistance(leg.from[0], leg.from[1], leg.to[0], leg.to[1]);
          const statusText = leg.status === "congested" ? "Macet Parah" : (leg.status === "warning" ? "Renovasi Jalan" : "Lancar");
          
          return (
            <Polyline
              key={`bg-leg-${idx}`}
              positions={[leg.from, leg.to]}
              pathOptions={{
                color: getTrafficColor(leg.status),
                weight: 3.5,
                opacity: 0.35, // Clearer, but still background
                dashArray: "4, 8", // Dashed convention for inactive/alternative routes
              }}
            >
              <Popup>
                <div className="text-xs text-gray-800 p-0.5">
                  <p className="font-extrabold mb-1">Rute Alternatif / Inaktif</p>
                  <p className="font-semibold text-gray-600 mb-1">{leg.fromName} &rarr; {leg.toName}</p>
                  <p className="mb-0.5">Status: <span className="font-bold uppercase" style={{ color: getTrafficColor(leg.status) }}>{statusText}</span></p>
                  <p>Jarak: <span className="font-bold">{dist.toFixed(2)} KM</span></p>
                </div>
              </Popup>
            </Polyline>
          );
        })}

        {/* Markers */}
        {allPoints.map((pos, idx) => {
          const isOrigin = idx === 0;
          const locName = isOrigin ? origin.name : destinations[idx - 1]?.name;
          return (
            <Marker 
              key={idx} 
              position={pos}
              icon={isOrigin ? originIcon : destinationIcon}
            >
              <Tooltip direction="top" offset={[0, -20]} opacity={0.95}>
                <div className="text-xs font-semibold text-gray-800 p-0.5">
                  <p className="font-extrabold">{locName}</p>
                  <span className="block text-[10px] font-normal text-gray-500 mt-0.5">
                    {isOrigin ? "📦 Titik Asal (Gudang)" : `📍 Toko Tujuan ${idx}`}
                  </span>
                </div>
              </Tooltip>
            </Marker>
          );
        })}

        {/* Polyline: Manual Route (Dashed Grey) */}
        {!optimalSequence && manualRoute.length > 1 && (
          <Polyline
            positions={manualRoute}
            pathOptions={{ color: "#9ca3af", weight: 3, opacity: 0.6, dashArray: "5, 10" }}
          />
        )}

        {/* Polylines: Optimal Route segmented by Traffic Status */}
        {optimalSequence && trafficSegments && trafficSegments.map((seg, idx) => {
          const startStop = optimalSequence[seg.start_idx];
          const endStop = optimalSequence[seg.end_idx];
          
          if (startStop.lat && startStop.lng && endStop.lat && endStop.lng) {
            return (
              <Polyline
                key={`seg-${idx}`}
                positions={[[startStop.lat, startStop.lng], [endStop.lat, endStop.lng]]}
                pathOptions={{ color: getTrafficColor(seg.status), weight: 5, opacity: 0.9 }}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold">{seg.start_name} &rarr; {seg.end_name}</p>
                    <p>Status: <span className="uppercase font-semibold" style={{ color: getTrafficColor(seg.status) }}>{seg.status}</span></p>
                    <p>Jarak: {seg.distance_km} KM</p>
                  </div>
                </Popup>
              </Polyline>
            );
          }
          return null;
        })}
      </MapContainer>
    </div>
  );
}
