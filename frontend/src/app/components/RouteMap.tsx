"use client";

import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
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
  // Collect all coordinates to set map bounds
  const allPoints: [number, number][] = [];
  
  const oLat = parseFloat(origin.lat as string) || 0;
  const oLng = parseFloat(origin.lng as string) || 0;
  if (!isNaN(oLat) && !isNaN(oLng)) allPoints.push([oLat, oLng]);

  destinations.forEach(d => {
    const dLat = parseFloat(d.lat as string) || 0;
    const dLng = parseFloat(d.lng as string) || 0;
    if (!isNaN(dLat) && !isNaN(dLng)) allPoints.push([dLat, dLng]);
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

        {/* Markers */}
        {allPoints.map((pos, idx) => {
          const isOrigin = idx === 0;
          const locName = isOrigin ? origin.name : destinations[idx - 1]?.name;
          return (
            <Marker key={idx} position={pos}>
              <Popup>
                <div className="text-sm font-semibold text-gray-800">
                  {locName}
                  <span className="block text-xs font-normal text-gray-500">
                    {isOrigin ? "Origin (Gudang)" : `Destination ${idx}`}
                  </span>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Polyline: Manual Route (Dashed Grey) */}
        {!optimalSequence && manualRoute.length > 1 && (
          <Polyline
            positions={manualRoute}
            pathOptions={{ color: "#9ca3af", weight: 3, dashArray: "5, 10" }}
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
