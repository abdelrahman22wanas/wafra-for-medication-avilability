"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import Link from "next/link";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";

export type MapPlace = { id: string; name: string; detail: string; latitude: number; longitude: number };

const pin = L.divIcon({
  className: "",
  html: '<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--sea);border:3px solid var(--on-sea);box-shadow:0 2px 6px rgba(0,0,0,.3)"></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -26],
});

/** Pharmacies on OpenStreetMap; each pin opens the pharmacy's page. Loaded only in the browser. */
export default function PharmaciesMap({ places }: { places: MapPlace[] }) {
  return (
    <MapContainer
      bounds={L.latLngBounds(places.map((p) => [p.latitude, p.longitude])).pad(0.2)}
      boundsOptions={{ maxZoom: 15 }}
      scrollWheelZoom={false}
      className="h-80 w-full rounded-2xl border border-border md:h-[28rem]"
      style={{ zIndex: 0 }}
    >
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {places.map((p) => (
        <Marker key={p.id} position={[p.latitude, p.longitude]} icon={pin} title={p.name} alt={p.name}>
          <Popup>
            <Link href={`/app/pharmacy/${p.id}`}>{p.name}</Link>
            <br />
            {p.detail}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
