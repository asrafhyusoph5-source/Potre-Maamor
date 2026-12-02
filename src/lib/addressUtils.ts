import { AddressLabel, OrderPaymentMethod, ShippingAddress, ShippingLocation } from '../types/heritage';

export interface AddressDraft {
  id?: string;
  recipient: string;
  phone: string;
  country: string;
  region: string;
  province: string;
  city: string;
  barangay: string;
  subdivision: string;
  street: string;
  building: string;
  postalCode: string;
  landmark: string;
  label: AddressLabel;
  isDefault: boolean;
  lat?: number;
  lng?: number;
}

export interface CheckoutDraft {
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  couponInput: string;
  appliedCouponCode: string;
  paymentMethod: OrderPaymentMethod;
  notes: string;
  selectedAddressId: string;
}

export interface NominatimSearchResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export const PH_DEFAULT_CENTER: ShippingLocation = {
  lat: 12.8797,
  lng: 121.774,
};

export const PH_REGIONS = [
  'NCR (National Capital Region)',
  'BARMM (Bangsamoro Autonomous Region in Muslim Mindanao)',
  'Region X (Northern Mindanao)',
  'CAR (Cordillera Administrative Region)',
  'Region I (Ilocos Region)',
  'Region II (Cagayan Valley)',
  'Region III (Central Luzon)',
  'Region IV-A (CALABARZON)',
  'MIMAROPA Region',
  'Region V (Bicol Region)',
  'Region VI (Western Visayas)',
  'Region VII (Central Visayas)',
  'Region VIII (Eastern Visayas)',
  'Region IX (Zamboanga Peninsula)',
  'Region XI (Davao Region)',
  'Region XII (SOCCSKSARGEN)',
  'Region XIII (Caraga)',
];

const CHECKOUT_DRAFT_KEY = 'potre_maamor_checkout_draft';
const ADDRESS_DRAFT_KEY = 'potre_maamor_address_draft';

export function formatFullAddress(
  addr: Pick<
    ShippingAddress,
    | 'building'
    | 'street'
    | 'subdivision'
    | 'barangay'
    | 'city'
    | 'province'
    | 'region'
    | 'postalCode'
    | 'country'
  >
): string {
  const parts = [
    addr.building,
    addr.street,
    addr.subdivision,
    addr.barangay ? `Brgy. ${addr.barangay.replace(/^brgy\.?\s*/i, '')}` : '',
    addr.city,
    addr.province,
    addr.region,
    addr.postalCode,
    addr.country,
  ]
    .map((p) => (p || '').trim())
    .filter(Boolean);

  return parts.join(', ');
}

export function formatOrderAddress(
  shippingAddress: string | ShippingAddress | undefined | null
): string {
  if (!shippingAddress) return '';
  if (typeof shippingAddress === 'string') return shippingAddress;
  if (shippingAddress.fullText) return shippingAddress.fullText;
  return formatFullAddress(shippingAddress);
}

export function extractOrderLocation(order: {
  shippingAddress?: string | ShippingAddress;
  shippingLocation?: ShippingLocation | null;
}): ShippingLocation | null {
  if (
    order.shippingLocation &&
    typeof order.shippingLocation.lat === 'number' &&
    typeof order.shippingLocation.lng === 'number'
  ) {
    return order.shippingLocation;
  }
  if (
    order.shippingAddress &&
    typeof order.shippingAddress !== 'string' &&
    typeof order.shippingAddress.lat === 'number' &&
    typeof order.shippingAddress.lng === 'number'
  ) {
    return { lat: order.shippingAddress.lat, lng: order.shippingAddress.lng };
  }
  return null;
}

export function normalizePhMobile(raw: string): string {
  const stripped = raw.replace(/[\s\-()]/g, '');
  return stripped;
}

export function validatePhMobile(raw: string): boolean {
  const clean = normalizePhMobile(raw);
  return /^(09\d{9}|\+639\d{9})$/.test(clean);
}

export function validatePostalCode(raw: string): boolean {
  return /^\d{4}$/.test(raw.trim());
}

export function loadCheckoutDraft(): Partial<CheckoutDraft> {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Partial<CheckoutDraft>) : {};
  } catch {
    return {};
  }
}

export function saveCheckoutDraft(draft: Partial<CheckoutDraft>): void {
  try {
    const current = loadCheckoutDraft();
    sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify({ ...current, ...draft }));
  } catch {
    // ignore storage errors
  }
}

export function clearCheckoutDraft(): void {
  try {
    sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
  } catch {
    // ignore
  }
}

export function loadAddressDraft(): AddressDraft | null {
  try {
    const raw = sessionStorage.getItem(ADDRESS_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as AddressDraft) : null;
  } catch {
    return null;
  }
}

export function saveAddressDraft(draft: AddressDraft): void {
  try {
    sessionStorage.setItem(ADDRESS_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function clearAddressDraft(): void {
  try {
    sessionStorage.removeItem(ADDRESS_DRAFT_KEY);
  } catch {
    // ignore
  }
}

// Strict client-side Nominatim throttling: at most 1 request per second
let lastNominatimCall = 0;

async function waitForNominatimSlot(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastNominatimCall;
  if (elapsed < 1050) {
    await new Promise((resolve) => setTimeout(resolve, 1050 - elapsed));
  }
  lastNominatimCall = Date.now();
}

export async function searchNominatim(
  queryText: string,
  signal?: AbortSignal
): Promise<NominatimSearchResult[]> {
  const clean = queryText.trim();
  if (!clean) return [];
  await waitForNominatimSlot();

  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('format', 'json');
  url.searchParams.set('countrycodes', 'ph');
  url.searchParams.set('limit', '6');
  url.searchParams.set('q', clean);

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });
  if (!res.ok) {
    throw new Error('Address lookup service is temporarily busy. Please try again in a moment.');
  }
  const data = (await res.json()) as NominatimSearchResult[];
  return Array.isArray(data) ? data : [];
}

export async function reverseNominatim(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<string> {
  await waitForNominatimSlot();

  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('format', 'json');
  url.searchParams.set('lat', lat.toFixed(6));
  url.searchParams.set('lon', lng.toFixed(6));
  url.searchParams.set('zoom', '18');

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });
  if (!res.ok) return '';
  const data = (await res.json()) as { display_name?: string };
  return data.display_name || '';
}

export function buildGoogleMapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
}
