import React from 'react';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';

interface OpenStreetMapPreviewProps {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  campusName: string;
  studentLat?: number | null;
  studentLon?: number | null;
}

export const OpenStreetMapPreview: React.FC<OpenStreetMapPreviewProps> = ({
  latitude,
  longitude,
  radiusMeters,
  campusName,
  studentLat,
  studentLon,
}) => {
  const delta = 0.003;
  const bbox = `${(longitude - delta).toFixed(6)},${(latitude - delta).toFixed(6)},${(
    longitude + delta
  ).toFixed(6)},${(latitude + delta).toFixed(6)}`;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200/70">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#2563EB]" />
          <div>
            <p className="text-xs font-bold text-[#0F172A]">{campusName}</p>
            <p className="text-[11px] text-slate-500">
              Campus Center: {latitude.toFixed(6)}, {longitude.toFixed(6)} • Geofence Radius: {radiusMeters}m
            </p>
          </div>
        </div>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#4F46E5]"
        >
          Open in Google Maps <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="relative h-52 bg-slate-100">
        <iframe
          title={`Campus map for ${campusName}`}
          src={osmEmbedUrl}
          className="w-full h-full border-0"
          loading="lazy"
        />
      </div>

      {studentLat != null && studentLon != null && (
        <div className="px-4 py-2.5 bg-blue-50/70 border-t border-blue-100 flex items-center gap-2 text-xs text-blue-800">
          <Navigation className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>
            Your GPS Reading: <span className="font-mono font-semibold">{studentLat.toFixed(6)}, {studentLon.toFixed(6)}</span>
          </span>
        </div>
      )}
    </div>
  );
};
