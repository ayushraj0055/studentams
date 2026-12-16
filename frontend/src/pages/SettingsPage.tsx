import React, { useEffect, useState } from 'react';
import { MapPin, Navigation, RotateCcw, Save, Shield } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { Badge } from '../components/Badge';
import { OpenStreetMapPreview } from '../components/OpenStreetMapPreview';
import type { AuditLog, CampusLocation } from '../types';

export const SettingsPage: React.FC = () => {
  const { connectionMode } = useAuth();
  const geo = useGeolocation();

  const [campus, setCampus] = useState<CampusLocation | null>(null);
  const [audits, setAudits] = useState<AuditLog[]>([]);
  const [name, setName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [radiusMeters, setRadiusMeters] = useState('100');
  const [address, setAddress] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const [cat, logs] = await Promise.all([apiClient.getCatalog(), apiClient.listAuditLogs()]);
    const primary = cat.campusLocations[0];
    if (primary) {
      setCampus(primary);
      setName(primary.name);
      setLatitude(String(primary.latitude));
      setLongitude(String(primary.longitude));
      setRadiusMeters(String(primary.radius_meters));
      setAddress(primary.address || '');
    }
    setAudits(logs);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.updateCampusLocation({
      id: campus?.id || 1,
      name,
      latitude: Number(latitude),
      longitude: Number(longitude),
      radiusMeters: Number(radiusMeters),
      radius_meters: Number(radiusMeters),
      address,
    });
    setMsg('Campus GPS coordinates and geofence radius saved.');
    await load();
  };

  const handleUseMyLocation = async () => {
    try {
      const r = await geo.requestLocation();
      setLatitude(r.latitude.toFixed(7));
      setLongitude(r.longitude.toFixed(7));
      setMsg('Loaded your current browser GPS coordinates. Click Save Geofence to apply.');
    } catch {
      // handled by geo.error
    }
  };

  const handleResetDemo = () => {
    apiClient.resetDemoData();
    setMsg('Demo database reset to initial seeded state.');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Campus Geofence & System Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure institutional GPS coordinates, permitted attendance radius, and inspect security audit logs.
          </p>
        </div>
        {connectionMode === 'DEMO_LOCAL' && (
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="w-4 h-4" /> Reset Demo Data
          </button>
        )}
      </div>

      {msg && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#16A34A]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#2563EB]" />
              <h2 className="text-base font-bold text-[#0F172A]">Campus GPS Geofence</h2>
            </div>
            <button
              type="button"
              onClick={handleUseMyLocation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-[#2563EB] text-xs font-bold hover:bg-blue-100"
            >
              <Navigation className="w-3.5 h-3.5" /> Use My Current Location
            </button>
          </div>

          {geo.error && <p className="text-xs font-semibold text-[#DC2626]">{geo.error}</p>}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campus Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                <input required type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-xl font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
                <input required type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-xl font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Allowed Attendance Radius (meters)</label>
              <input required type="number" min={10} max={5000} value={radiusMeters} onChange={(e) => setRadiusMeters(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700"
          >
            <Save className="w-4 h-4" /> Save Geofence Configuration
          </button>
        </form>

        <OpenStreetMapPreview
          latitude={Number(latitude || 12.9715987)}
          longitude={Number(longitude || 77.5945627)}
          radiusMeters={Number(radiusMeters || 100)}
          campusName={name || 'Campus'}
        />
      </div>

      {/* Audit Logs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#4F46E5]" />
          <h2 className="text-sm font-bold text-[#0F172A]">System Audit Logs ({audits.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Details / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {audits.slice(0, 20).map((log) => (
                <tr key={log.id}>
                  <td className="py-3 px-4 text-xs text-slate-500">{new Date(log.created_at).toLocaleString()}</td>
                  <td className="py-3 px-4 text-xs font-semibold">
                    {log.actor_name || 'System'} ({log.actor_role})
                  </td>
                  <td className="py-3 px-4"><Badge variant="indigo">{log.action}</Badge></td>
                  <td className="py-3 px-4 text-xs font-mono">{log.entity_type} #{log.entity_id || '—'}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{log.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
