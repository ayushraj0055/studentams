import { useCallback, useState } from 'react';

export interface GeoReading {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  timestamp: number;
}

export function useGeolocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState<GeoReading | null>(null);

  const requestLocation = useCallback((): Promise<GeoReading> => {
    setLoading(true);
    setError(null);

    return new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        const msg = 'Browser Geolocation API is not supported on this device.';
        setError(msg);
        setLoading(false);
        reject(new Error(msg));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const nextReading: GeoReading = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracyMeters: pos.coords.accuracy,
            timestamp: pos.timestamp,
          };
          setReading(nextReading);
          setLoading(false);
          resolve(nextReading);
        },
        (err) => {
          let message = 'Unable to acquire GPS location.';
          if (err.code === err.PERMISSION_DENIED) {
            message = 'Location permission denied. Enable GPS/Location access in your browser settings.';
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            message = 'GPS signal unavailable. Please move near a window or open area.';
          } else if (err.code === err.TIMEOUT) {
            message = 'Location request timed out. Please retry.';
          }
          setError(message);
          setLoading(false);
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  return { loading, error, reading, requestLocation, setReading, setError };
}
