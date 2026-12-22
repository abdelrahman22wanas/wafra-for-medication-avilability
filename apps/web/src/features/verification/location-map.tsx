"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

export type LatLng = { lat: number; lng: number };

// A plain CSS pin, so no marker images need bundling.
const pin = L.divIcon({
  className: "",
  html: '<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#0B5D52;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)"></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function ClickToMove({ onChange }: { onChange: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function FollowPin({ value }: { value: LatLng }) {
  const map = useMap();
  useEffect(() => {
    map.panTo([value.lat, value.lng]);
  }, [map, value.lat, value.lng]);
  return null;
}

/** OpenStreetMap picker. Tap the map or drag the pin. Loaded only in the browser. */
export default function LocationMap({ value, onChange }: { value: LatLng; onChange: (p: LatLng) => void }) {
  return (
    <MapContainer
      center={[value.lat, value.lng]}
      zoom={14}
      scrollWheelZoom={false}
      className="h-56 w-full md:h-80 rounded-xl border border-border"
      style={{ zIndex: 0 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker
        position={[value.lat, value.lng]}
        icon={pin}
        draggable
        eventHandlers={{
          dragend: (e) => {
            const p = (e.target as L.Marker).getLatLng();
            onChange({ lat: p.lat, lng: p.lng });
          },
        }}
      />
      <ClickToMove onChange={onChange} />
      <FollowPin value={value} />
    </MapContainer>
  );
}
