import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  AddressDraft,
  PH_REGIONS,
  loadAddressDraft,
  saveAddressDraft,
  validatePhMobile,
  validatePostalCode,
} from '../lib/addressUtils';
import { AddressLabel } from '../types/heritage';

export const CheckoutAddressPage: React.FC = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const editId = searchParams.get('editId') || '';
  const mode = searchParams.get('mode') || '';
  const returnTo = searchParams.get('returnTo') || '/checkout';

  const existingDraft = useMemo(() => loadAddressDraft(), []);

  const initialValues = useMemo<AddressDraft>(() => {
    if (existingDraft && (!editId || existingDraft.id === editId)) {
      return existingDraft;
    }

    const editMatch = editId
      ? profile?.addresses?.find((a) => a.id === editId)
      : undefined;

    const source = editMatch || (mode !== 'new' ? profile?.defaultAddress : undefined);

    if (source) {
      return {
        id: editMatch ? editMatch.id : mode === 'new' ? undefined : source.id,
        recipient: source.recipient || profile?.name || '',
        phone: source.phone || profile?.phone || '',
        country: source.country || 'Philippines',
        region: source.region || '',
        province: source.province || '',
        city: source.city || '',
        barangay: source.barangay || '',
        subdivision: source.subdivision || '',
        street: source.street || '',
        building: source.building || '',
        postalCode: source.postalCode || '',
        landmark: source.landmark || '',
        label: source.label || 'Home',
        isDefault: source.isDefault ?? true,
        lat: source.lat,
        lng: source.lng,
      };
    }

    return {
      recipient: profile?.name || '',
      phone: profile?.phone || '',
      country: 'Philippines',
      region: '',
      province: '',
      city: '',
      barangay: '',
      subdivision: '',
      street: '',
      building: '',
      postalCode: '',
      landmark: '',
      label: 'Home',
      isDefault: (profile?.addresses?.length || 0) === 0,
    };
  }, [editId, existingDraft, mode, profile]);

  const [form, setForm] = useState<AddressDraft>(initialValues);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const markTouched = (field: string) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!form.recipient.trim()) e.recipient = 'Recipient full name is required.';
    if (!form.phone.trim()) {
      e.phone = 'Mobile number is required.';
    } else if (!validatePhMobile(form.phone)) {
      e.phone = 'Use PH format: 09XXXXXXXXX or +639XXXXXXXXX.';
    }
    if (!form.country.trim()) e.country = 'Country is required.';
    if (!form.region.trim()) e.region = 'Region is required.';
    if (!form.province.trim()) e.province = 'Province is required.';
    if (!form.city.trim()) e.city = 'City/Municipality is required.';
    if (!form.barangay.trim()) e.barangay = 'Barangay is required.';
    if (!form.street.trim()) e.street = 'Street name is required.';
    if (!form.building.trim()) e.building = 'Building/House/Unit No. is required.';
    if (!form.postalCode.trim()) {
      e.postalCode = 'Postal/ZIP code is required.';
    } else if (!validatePostalCode(form.postalCode)) {
      e.postalCode = 'Enter a 4-digit Philippine postal code.';
    }
    return e;
  }, [form]);

  const isValid = Object.keys(errors).length === 0;

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) {
      setTouched({
        recipient: true,
        phone: true,
        country: true,
        region: true,
        province: true,
        city: true,
        barangay: true,
        street: true,
        building: true,
        postalCode: true,
      });
      return;
    }

    saveAddressDraft(form);
    const params = new URLSearchParams();
    params.set('returnTo', returnTo);
    if (editId) params.set('editId', editId);
    navigate(`/checkout/address/map?${params.toString()}`);
  };

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen text-[#2A070C] dark:text-[#F5F1EA]">
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-8 border-b border-[#D4A437]/35">
        <div className="max-w-3xl mx-auto space-y-3">
          <button
            type="button"
            onClick={() => navigate(returnTo)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2C96B] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {returnTo === '/account' ? 'My Account' : 'Checkout'}</span>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">
                Step 1 of 2 · Delivery Address
              </p>
              <h1 className="font-display text-2xl sm:text-3xl text-[#FBF4E4]">
                {editId ? 'Edit Shipping Address' : 'Set Shipping Address'}
              </h1>
            </div>
            <span className="px-3 py-1 rounded-md bg-[#8B0F1F] border border-[#D4A437]/60 text-[11px] font-semibold text-[#F2C96B]">
              Next: Pin Map Location
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <form
          onSubmit={handleNext}
          className="p-5 sm:p-8 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] space-y-6 shadow-md"
        >
          {/* Recipient & Contact */}
          <div className="space-y-4">
            <h2 className="font-display text-base text-[#8B0F1F] dark:text-[#F2C96B] flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>Recipient Details</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium mb-1" htmlFor="addr-recipient">
                  Recipient full name*
                </label>
                <input
                  id="addr-recipient"
                  required
                  value={form.recipient}
                  onBlur={() => markTouched('recipient')}
                  onChange={(e) => setForm({ ...form, recipient: e.target.value })}
                  placeholder="Amina Alonto"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
                {touched.recipient && errors.recipient && (
                  <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] mt-1">{errors.recipient}</p>
                )}
              </div>

              <div>
                <label className="block font-medium mb-1" htmlFor="addr-phone">
                  Mobile number*
                </label>
                <input
                  id="addr-phone"
                  type="tel"
                  required
                  value={form.phone}
                  onBlur={() => markTouched('phone')}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="09171234567 or +639171234567"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
                {touched.phone && errors.phone && (
                  <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] mt-1">{errors.phone}</p>
                )}
              </div>
            </div>
          </div>

          {/* Geographic Hierarchy */}
          <div className="space-y-4 pt-2 border-t border-[#D4A437]/25 text-xs">
            <h2 className="font-display text-base text-[#8B0F1F] dark:text-[#F2C96B]">
              Location Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-1" htmlFor="addr-country">
                  Country*
                </label>
                <input
                  id="addr-country"
                  required
                  value={form.country}
                  onBlur={() => markTouched('country')}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
                {touched.country && errors.country && (
                  <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] mt-1">{errors.country}</p>
                )}
              </div>

              <div>
                <label className="block font-medium mb-1" htmlFor="addr-region">
                  Region*
                </label>
                <select
                  id="addr-region"
                  required
                  value={form.region}
                  onBlur={() => markTouched('region')}
                  onChange={(e) => setForm({ ...form, region: e.target.value })}
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                >
                  <option value="">Select Region...</option>
                  {PH_REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                  {form.region && !PH_REGIONS.includes(form.region) && (
                    <option value={form.region}>{form.region}</option>
                  )}
                </select>
                {touched.region && errors.region && (
                  <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] mt-1">{errors.region}</p>
                )}
              </div>

              <div>
                <label className="block font-medium mb-1" htmlFor="addr-province">
                  Province*
                </label>
                <input
                  id="addr-province"
                  required
                  value={form.province}
                  onBlur={() => markTouched('province')}
                  onChange={(e) => setForm({ ...form, province: e.target.value })}
                  placeholder="Lanao del Sur / Metro Manila"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
                {touched.province && errors.province && (
                  <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] mt-1">{errors.province}</p>
                )}
              </div>

              <div>
                <label className="block font-medium mb-1" htmlFor="addr-city">
                  City/Municipality*
                </label>
                <input
                  id="addr-city"
                  required
                  value={form.city}
                  onBlur={() => markTouched('city')}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Marawi City / Makati City"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
                {touched.city && errors.city && (
                  <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] mt-1">{errors.city}</p>
                )}
              </div>

              <div>
                <label className="block font-medium mb-1" htmlFor="addr-barangay">
                  Barangay*
                </label>
                <input
                  id="addr-barangay"
                  required
                  value={form.barangay}
                  onBlur={() => markTouched('barangay')}
                  onChange={(e) => setForm({ ...form, barangay: e.target.value })}
                  placeholder="Bangon / Poblacion"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
                {touched.barangay && errors.barangay && (
                  <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] mt-1">{errors.barangay}</p>
                )}
              </div>

              <div>
                <label className="block font-medium mb-1" htmlFor="addr-subdivision">
                  Subdivision/Village/Compound (Optional)
                </label>
                <input
                  id="addr-subdivision"
                  value={form.subdivision}
                  onChange={(e) => setForm({ ...form, subdivision: e.target.value })}
                  placeholder="Torogan Compound"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
              </div>

              <div>
                <label className="block font-medium mb-1" htmlFor="addr-street">
                  Street name*
                </label>
                <input
                  id="addr-street"
                  required
                  value={form.street}
                  onBlur={() => markTouched('street')}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                  placeholder="Amai Pakpak Ave."
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
                {touched.street && errors.street && (
                  <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] mt-1">{errors.street}</p>
                )}
              </div>

              <div>
                <label className="block font-medium mb-1" htmlFor="addr-building">
                  Building/House/Unit No.*
                </label>
                <input
                  id="addr-building"
                  required
                  value={form.building}
                  onBlur={() => markTouched('building')}
                  onChange={(e) => setForm({ ...form, building: e.target.value })}
                  placeholder="House 14 / Unit 3B"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
                {touched.building && errors.building && (
                  <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] mt-1">{errors.building}</p>
                )}
              </div>

              <div>
                <label className="block font-medium mb-1" htmlFor="addr-postal">
                  Postal/ZIP code*
                </label>
                <input
                  id="addr-postal"
                  required
                  maxLength={4}
                  inputMode="numeric"
                  value={form.postalCode}
                  onBlur={() => markTouched('postalCode')}
                  onChange={(e) => setForm({ ...form, postalCode: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                  placeholder="9700"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm tabular-nums"
                />
                {touched.postalCode && errors.postalCode && (
                  <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] mt-1">{errors.postalCode}</p>
                )}
              </div>

              <div>
                <label className="block font-medium mb-1" htmlFor="addr-landmark">
                  Landmark / delivery notes (Optional)
                </label>
                <input
                  id="addr-landmark"
                  value={form.landmark}
                  onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                  placeholder="Near green gate / across mosque"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
              </div>
            </div>
          </div>

          {/* Label & Default */}
          <div className="pt-2 border-t border-[#D4A437]/25 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="space-y-1.5">
              <span className="block font-medium">Address label</span>
              <div className="flex gap-2">
                {(['Home', 'Work', 'Other'] as AddressLabel[]).map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setForm({ ...form, label: lbl })}
                    className={`px-3.5 py-1.5 rounded-md border font-semibold cursor-pointer transition-colors ${
                      form.label === lbl
                        ? 'border-[#8B0F1F] bg-[#8B0F1F] text-[#FBF4E4]'
                        : 'border-[#D4A437]/45 bg-[#FBF4E4] dark:bg-[#230408]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 font-medium cursor-pointer pt-4 sm:pt-0">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                className="w-4 h-4 accent-[#8B0F1F]"
              />
              <span>Set as default</span>
            </label>
          </div>

          {/* Submit Next */}
          <div className="pt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate(returnTo)}
              className="px-4 py-2.5 rounded-md border border-[#D4A437]/60 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValid}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-45 text-[#FBF4E4] text-sm font-semibold border border-[#D4A437] transition-colors cursor-pointer"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4 text-[#F2C96B]" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
