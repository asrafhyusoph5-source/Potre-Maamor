import React, { useEffect, useRef } from 'react';
import { ensureLeafletIcons, L } from '../lib/leafletSetup';

interface LeafletMapViewProps {
  lat: number;
  lng: number;
  zoom?: number;
  interactive?: boolean;
  popupText?: string;
  heightClass?: string;
  className?: string;
  onPinMove?: (lat: number, lng: number) => void;
}

export const LeafletMapView: React.FC<LeafletMapViewProps> = ({
  lat,
  lng,
  zoom = 16,
  interactive = false,
  popupText,
  heightClass = 'h-48',
  className = '',
  onPinMove,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onPinMoveRef = useRef(onPinMove);

  useEffect(() => {
    onPinMoveRef.current = onPinMove;
  }, [onPinMove]);

  useEffect(() => {
    ensureLeafletIcons();
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom,
      zoomControl: interactive,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
      touchZoom: interactive,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      draggable: interactive,
    }).addTo(map);

    if (popupText) {
      marker.bindPopup(popupText);
    }

    if (interactive) {
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onPinMoveRef.current?.(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        const nextLat = Number(e.latlng.lat.toFixed(6));
        const nextLng = Number(e.latlng.lng.toFixed(6));
        marker.setLatLng([nextLat, nextLng]);
        onPinMoveRef.current?.(nextLat, nextLng);
      });
    }

    mapRef.current = map;
    markerRef.current = marker;

    // Handle initial layout sizing inside drawers/modals
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Initialize map once; subsequent lat/lng/zoom updates run in the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const cur = marker.getLatLng();
    const movedSignificantly =
      Math.abs(cur.lat - lat) > 0.00001 || Math.abs(cur.lng - lng) > 0.00001;

    marker.setLatLng([lat, lng]);
    if (movedSignificantly) {
      map.setView([lat, lng], zoom, { animate: true });
    } else if (map.getZoom() !== zoom) {
      map.setZoom(zoom);
    }

    if (popupText) {
      marker.bindPopup(popupText);
    }
  }, [lat, lng, zoom, popupText]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-lg overflow-hidden border border-[#D4A437]/40 z-0 ${className}`}
    />
  );
};
