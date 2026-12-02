import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  LocateFixed,
  MapPin,
  Search,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  NominatimSearchResult,
  PH_DEFAULT_CENTER,
  clearAddressDraft,
  formatFullAddress,
  loadAddressDraft,
  reverseNominatim,
  saveAddressDraft,
  saveCheckoutDraft,
  searchNominatim,
} from '../lib/addressUtils';
import { LeafletMapView } from '../components/LeafletMapView';
import { saveGuestAddress } from './CheckoutPage';
import { ShippingAddress } from '../types/heritage';

export const CheckoutAddressMapPage: React.FC = () => {
  const { user, profile, saveCustomerAddress } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const returnTo = searchParams.get('returnTo') || '/checkout';
  const editId = searchParams.get('editId') || '';

  const draft = useMemo(() => loadAddressDraft(), []);

  const initialQuery = useMemo(() => {
    if (!draft) return '';
    return [draft.street, draft.barangay, draft.city, draft.province, draft.country || 'Philippines']
      .filter(Boolean)
      .join(', ');
  }, [draft]);

  const [lat, setLat] = useState<number>(draft?.lat ?? PH_DEFAULT_CENTER.lat);
  const [lng, setLng] = useState<number>(draft?.lng ?? PH_DEFAULT_CENTER.lng);
  const [zoom, setZoom] = useState<number>(draft?.lat ? 16 : 6);

  const [searchText, setSearchText] = useState(initialQuery);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<NominatimSearchResult[]>([]);
  const [noResultsNote, setNoResultsNote] = useState('');

  const [reverseLabel, setReverseLabel] = useState('');
  const [reversing, setReversing] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);

  const reverseTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!draft) {
      navigate(`/checkout/address?returnTo=${encodeURIComponent(returnTo)}`, { replace: true });
    }
  }, [draft, navigate, returnTo]);

  const runReverseLookup = useCallback((nextLat: number, nextLng: number) => {
    if (reverseTimerRef.current) {
      window.clearTimeout(reverseTimerRef.current);
    }
    reverseTimerRef.current = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setReversing(true);
      try {
        const display = await reverseNominatim(nextLat, nextLng, ctrl.signal);
        if (display) setReverseLabel(display);
      } catch {
        // Ignore aborted or transient reverse-lookup errors
      } finally {
        setReversing(false);
      }
    }, 1050);
  }, []);

  // Auto-geocode typed address once on initial load if no coordinates yet
  useEffect(() => {
    if (!draft || (typeof draft.lat === 'number' && typeof draft.lng === 'number')) {
      if (draft?.lat && draft?.lng) {
        runReverseLookup(draft.lat, draft.lng);
      }
      return;
    }

    const ctrl = new AbortController();
    const candidates = [
      [draft.street, draft.barangay, draft.city, draft.province, 'Philippines'].filter(Boolean).join(', '),
      [draft.barangay, draft.city, draft.province, 'Philippines'].filter(Boolean).join(', '),
      [draft.city, draft.province, 'Philippines'].filter(Boolean).join(', '),
    ].filter(Boolean);

    const bootstrap = async () => {
      setSearching(true);
      try {
        for (const q of candidates) {
          const found = await searchNominatim(q, ctrl.signal);
          if (found.length > 0) {
            const top = found[0];
            const foundLat = Number(top.lat);
            const foundLng = Number(top.lon);
            setLat(foundLat);
            setLng(foundLng);
            setZoom(16);
            setReverseLabel(top.display_name);
            break;
          }
        }
      } catch {
        // Keep Philippines fallback center
      } finally {
        setSearching(false);
      }
    };

    void bootstrap();
    return () => {
      ctrl.abort();
      if (reverseTimerRef.current) window.clearTimeout(reverseTimerRef.current);
      abortRef.current?.abort();
    };
  }, [draft, runReverseLookup]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchText.trim();
    if (!clean) return;
    setSearching(true);
    setNoResultsNote('');
    try {
      const found = await searchNominatim(clean);
      setResults(found);
      if (found.length === 0) {
        setNoResultsNote(
          'No exact match found in the Philippines. Try a nearby street or barangay, or drag the pin directly on the map.'
        );
      } else {
        const first = found[0];
        const nextLat = Number(first.lat);
        const nextLng = Number(first.lon);
        setLat(nextLat);
        setLng(nextLng);
        setZoom(16);
        setReverseLabel(first.display_name);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to search location right now.', 'error');
    } finally {
      setSearching(false);
    }
  };

  const handlePinMove = (nextLat: number, nextLng: number) => {
    setLat(nextLat);
    setLng(nextLng);
    setZoom((z) => (z < 14 ? 16 : z));
    if (draft) {
      saveAddressDraft({ ...draft, lat: nextLat, lng: nextLng });
    }
    runReverseLookup(nextLat, nextLng);
  };

  const handleUseCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      showToast('Geolocation is not supported by your browser.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        setLat(nextLat);
        setLng(nextLng);
        setZoom(17);
        setLocating(false);
        runReverseLookup(nextLat, nextLng);
        showToast('Centered on your current location.', 'success');
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          showToast('Location permission was denied. Please drag the pin manually or search above.', 'error');
        } else {
          showToast('Could not detect your current location. Please search or tap the map.', 'error');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleConfirmAddress = async () => {
    if (!draft) return;
    setSaving(true);

    const fullText = formatFullAddress({
      building: draft.building,
      street: draft.street,
      subdivision: draft.subdivision,
      barangay: draft.barangay,
      city: draft.city,
      province: draft.province,
      region: draft.region,
      postalCode: draft.postalCode,
      country: draft.country,
    });

    const addressObj: ShippingAddress = {
      id: draft.id || `addr-${Date.now()}`,
      recipient: draft.recipient.trim(),
      phone: draft.phone.trim(),
      country: draft.country.trim(),
      region: draft.region.trim(),
      province: draft.province.trim(),
      city: draft.city.trim(),
      barangay: draft.barangay.trim(),
      subdivision: draft.subdivision.trim(),
      street: draft.street.trim(),
      building: draft.building.trim(),
      postalCode: draft.postalCode.trim(),
      landmark: draft.landmark.trim(),
      label: draft.label,
      lat,
      lng,
      fullText,
      isDefault: draft.isDefault,
    };

    try {
      if (user && profile) {
        const saved = await saveCustomerAddress(addressObj);
        saveCheckoutDraft({ selectedAddressId: saved.id });
        showToast('Shipping address saved with pinned location!', 'success');
      } else {
        saveGuestAddress(addressObj);
        showToast('Shipping address ready for checkout!', 'success');
      }
      clearAddressDraft();
      navigate(returnTo);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save address.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!draft) return null;

  const backParams = new URLSearchParams();
  backParams.set('returnTo', returnTo);
  if (editId) backParams.set('editId', editId);

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen text-[#2A070C] dark:text-[#F5F1EA]">
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-7 border-b border-[#D4A437]/35">
        <div className="max-w-4xl mx-auto space-y-2.5">
          <button
            type="button"
            onClick={() => {
              saveAddressDraft({ ...draft, lat, lng });
              navigate(`/checkout/address?${backParams.toString()}`);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2C96B] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Address Details</span>
          </button>
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">
              Step 2 of 2 · Exact Map Pin
            </p>
            <h1 className="font-display text-2xl sm:text-3xl text-[#FBF4E4]">
              Pin Location on Map
            </h1>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        {/* Search Bar (manual submit, no keystroke autocomplete) */}
        <form onSubmit={handleSearchSubmit} className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search street, barangay, or landmark in the Philippines..."
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#D4A437]/50 bg-white dark:bg-[#1A0306] text-xs sm:text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2.5 rounded-lg bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-60 text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer shrink-0"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>

          {noResultsNote && (
            <p className="text-xs text-[#8B0F1F] dark:text-[#F2C96B]">{noResultsNote}</p>
          )}

          {results.length > 0 && (
            <ul className="rounded-lg border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] divide-y divide-[#D4A437]/20 max-h-48 overflow-y-auto text-xs">
              {results.map((r) => (
                <li key={r.place_id}>
                  <button
                    type="button"
                    onClick={() => {
                      const nextLat = Number(r.lat);
                      const nextLng = Number(r.lon);
                      setLat(nextLat);
                      setLng(nextLng);
                      setZoom(17);
                      setReverseLabel(r.display_name);
                      setResults([]);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#8B0F1F]/10 flex items-start gap-2 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#8B0F1F] dark:text-[#F2C96B] shrink-0 mt-0.5" />
                    <span>{r.display_name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        {/* Interactive Leaflet Map with Floating Geolocation Button */}
        <div className="relative">
          <LeafletMapView
            lat={lat}
            lng={lng}
            zoom={zoom}
            interactive={true}
            heightClass="h-[360px] sm:h-[440px]"
            onPinMove={handlePinMove}
          />
          <button
            type="button"
            disabled={locating}
            onClick={handleUseCurrentLocation}
            title="Recenter / Use my current location"
            aria-label="Recenter / Use my current location"
            className="absolute bottom-4 right-4 z-[400] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#4A0A12] hover:bg-[#8B0F1F] text-[#F2C96B] border border-[#D4A437] shadow-lg text-xs font-semibold cursor-pointer"
          >
            <LocateFixed className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{locating ? 'Locating...' : 'Use my current location'}</span>
          </button>
        </div>

        {/* Pin Details & Confirm CTA */}
        <div className="p-5 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <p className="font-semibold uppercase tracking-wider text-[11px] text-[#8B0F1F] dark:text-[#F2C96B]">
                Entered Delivery Address
              </p>
              <p className="font-semibold">{draft.recipient} · {draft.phone}</p>
              <p className="opacity-85">
                {formatFullAddress({
                  building: draft.building,
                  street: draft.street,
                  subdivision: draft.subdivision,
                  barangay: draft.barangay,
                  city: draft.city,
                  province: draft.province,
                  region: draft.region,
                  postalCode: draft.postalCode,
                  country: draft.country,
                })}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold uppercase tracking-wider text-[11px] text-[#8B0F1F] dark:text-[#F2C96B]">
                Map Pin Coordinates
              </p>
              <p className="font-mono text-xs tabular-nums">
                {lat.toFixed(6)}, {lng.toFixed(6)}
              </p>
              <p className="opacity-80">
                {reversing
                  ? 'Looking up pinned street...'
                  : reverseLabel || 'Drag the marker or tap anywhere on the map to adjust your pin.'}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#D4A437]/25 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                saveAddressDraft({ ...draft, lat, lng });
                navigate(`/checkout/address?${backParams.toString()}`);
              }}
              className="px-4 py-2.5 rounded-md border border-[#D4A437]/60 text-xs font-semibold cursor-pointer"
            >
              Edit Address Text
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmAddress}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-60 text-[#FBF4E4] text-sm font-semibold border border-[#D4A437] cursor-pointer"
            >
              <Check className="w-4 h-4 text-[#F2C96B]" />
              <span>{saving ? 'Saving Address...' : 'Confirm Address'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
