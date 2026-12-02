import React, { useEffect, useMemo, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronRight,
  CreditCard,
  Lock,
  MapPin,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { formatFirestoreError } from '../lib/adminUtils';
import { trackEvent } from '../lib/analytics';
import {
  clearCheckoutDraft,
  loadCheckoutDraft,
  saveCheckoutDraft,
} from '../lib/addressUtils';
import {
  CartItem,
  Coupon,
  OrderPaymentMethod,
  ShippingAddress,
} from '../types/heritage';
import { resolveAssetUrl } from '../components/HeritageImage';
import { LeafletMapView } from '../components/LeafletMapView';

const GUEST_ADDRESS_KEY = 'potre_maamor_guest_address';

export function loadGuestAddress(): ShippingAddress | null {
  try {
    const raw = sessionStorage.getItem(GUEST_ADDRESS_KEY);
    return raw ? (JSON.parse(raw) as ShippingAddress) : null;
  } catch {
    return null;
  }
}

export function saveGuestAddress(addr: ShippingAddress | null): void {
  try {
    if (!addr) {
      sessionStorage.removeItem(GUEST_ADDRESS_KEY);
    } else {
      sessionStorage.setItem(GUEST_ADDRESS_KEY, JSON.stringify(addr));
    }
  } catch {
    // ignore
  }
}

interface CheckoutPageProps {
  items: CartItem[];
  onClearCart: () => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ items, onClearCart }) => {
  const { user, profile, openAuthModal, saveCustomerAddress } = useAuth();
  const { settings } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const initialDraft = useMemo(() => loadCheckoutDraft(), []);
  const [guestAddress, setGuestAddress] = useState<ShippingAddress | null>(() => loadGuestAddress());

  const [contactName, setContactName] = useState(initialDraft.contactName || '');
  const [contactEmail, setContactEmail] = useState(initialDraft.contactEmail || '');
  const [contactPhone, setContactPhone] = useState(initialDraft.contactPhone || '');
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>(
    initialDraft.paymentMethod || 'GCash (manual)'
  );
  const [notes, setNotes] = useState(initialDraft.notes || '');
  const [couponInput, setCouponInput] = useState(initialDraft.couponInput || '');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponChecking, setCouponChecking] = useState(false);

  const [selectedAddressId, setSelectedAddressId] = useState(initialDraft.selectedAddressId || '');
  const [addressPickerOpen, setAddressPickerOpen] = useState(false);
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const [addressError, setAddressError] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Prefill contact info from profile if fields are blank
  useEffect(() => {
    if (profile) {
      setContactName((prev) => prev || profile.name || '');
      setContactEmail((prev) => prev || profile.email || '');
      setContactPhone((prev) => prev || profile.phone || '');
    }
  }, [profile]);

  // If a guest saved an address before logging in, sync it into their profile on login
  useEffect(() => {
    if (!user || !profile || !guestAddress) return;
    let active = true;
    const syncGuestAddr = async () => {
      try {
        const existingCount = profile.addresses?.length || 0;
        if (existingCount < 5) {
          const saved = await saveCustomerAddress(guestAddress);
          if (active) {
            setSelectedAddressId(saved.id);
            saveCheckoutDraft({ selectedAddressId: saved.id });
            saveGuestAddress(null);
            setGuestAddress(null);
          }
        }
      } catch {
        // Keep guestAddress as fallback in state
      }
    };
    void syncGuestAddr();
    return () => {
      active = false;
    };
  }, [guestAddress, profile, saveCustomerAddress, user]);

  // Persist checkout draft whenever fields change
  useEffect(() => {
    saveCheckoutDraft({
      contactName,
      contactEmail,
      contactPhone,
      paymentMethod,
      notes,
      couponInput,
      appliedCouponCode: appliedCoupon?.code || '',
      selectedAddressId,
    });
  }, [appliedCoupon, contactEmail, contactName, contactPhone, couponInput, notes, paymentMethod, selectedAddressId]);

  const savedAddresses = useMemo(() => profile?.addresses || [], [profile]);

  const activeAddress: ShippingAddress | null = useMemo(() => {
    if (savedAddresses.length > 0) {
      const matched = savedAddresses.find((a) => a.id === selectedAddressId);
      if (matched) return matched;
      if (profile?.defaultAddress) return profile.defaultAddress;
      return savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null;
    }
    return guestAddress;
  }, [guestAddress, profile?.defaultAddress, savedAddresses, selectedAddressId]);

  useEffect(() => {
    if (activeAddress) {
      setAddressError('');
    }
  }, [activeAddress]);

  const freeShippingThreshold = settings.freeShippingThreshold || 3500;
  const standardShippingFee = settings.shippingFee ?? 180;

  const unitPrice = (item: CartItem) =>
    item.product.salePricePhp && item.product.salePricePhp < item.product.pricePhp
      ? item.product.salePricePhp
      : item.product.pricePhp;

  const subtotal = items.reduce((sum, item) => sum + unitPrice(item) * item.quantity, 0);

  let discount = 0;
  if (appliedCoupon) {
    discount =
      appliedCoupon.type === 'percent'
        ? Math.round((subtotal * appliedCoupon.value) / 100)
        : Math.min(subtotal, appliedCoupon.value);
  }
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shippingFee =
    discountedSubtotal === 0 || discountedSubtotal >= freeShippingThreshold ? 0 : standardShippingFee;
  const total = discountedSubtotal + shippingFee;

  const handleApplyCoupon = async () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) return;
    setCouponChecking(true);
    try {
      const snap = await getDoc(doc(db, 'coupons', clean));
      if (!snap.exists()) {
        showToast('Discount code not found.', 'error');
        setAppliedCoupon(null);
        return;
      }
      const data = snap.data() as Omit<Coupon, 'id'>;
      if (!data.active) {
        showToast('This discount code is currently inactive.', 'error');
        setAppliedCoupon(null);
        return;
      }
      if (data.expiry && new Date(data.expiry).getTime() < Date.now()) {
        showToast('This discount code has expired.', 'error');
        setAppliedCoupon(null);
        return;
      }
      setAppliedCoupon({ id: snap.id, ...data });
      showToast(`Coupon ${clean} applied!`, 'success');
    } catch {
      showToast('Could not verify coupon code right now.', 'error');
    } finally {
      setCouponChecking(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (items.length === 0) {
      showToast('Your heritage bag is empty.', 'error');
      return;
    }

    if (settings.maintenanceMode) {
      showToast('Store checkout is temporarily paused for maintenance.', 'error');
      return;
    }

    if (!user || !profile) {
      setGuestModalOpen(true);
      return;
    }

    if (!activeAddress) {
      setAddressError('Please set your shipping address');
      showToast('Please set your shipping address', 'error');
      return;
    }

    if (!contactName.trim() || !contactEmail.trim() || !contactPhone.trim()) {
      showToast('Please complete your contact details.', 'error');
      return;
    }

    setPlacingOrder(true);
    const orderId = `PM-${Date.now().toString().slice(-6)}`;
    const orderRef = doc(db, 'orders', orderId);

    const orderPayload = {
      userId: user.uid,
      customerName: contactName.trim(),
      email: contactEmail.trim(),
      phone: contactPhone.trim(),
      shippingAddress: activeAddress,
      shippingLocation: {
        lat: activeAddress.lat,
        lng: activeAddress.lng,
      },
      items: items.map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        price: unitPrice(item),
        qty: item.quantity,
        variant: Object.values(item.selectedVariants).join(' · '),
        image: item.product.image,
        category: item.product.category,
      })),
      subtotal,
      discount,
      couponCode: appliedCoupon ? appliedCoupon.code : '',
      shippingFee,
      total,
      paymentMethod,
      paymentStatus: 'unpaid' as const,
      status: 'pending' as const,
      stockDeducted: false,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      trackEvent('checkout_start', { subtotal, itemCount: items.length });
      await setDoc(orderRef, orderPayload);
      onClearCart();
      clearCheckoutDraft();
      saveGuestAddress(null);
      showToast(`Order ${orderId} placed successfully!`, 'success');
      navigate(`/order-confirmation/${orderId}`, {
        state: { order: { id: orderId, ...orderPayload } },
      });
    } catch (err) {
      showToast(formatFirestoreError(err, 'place your order'), 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen text-[#2A070C] dark:text-[#F5F1EA]">
      {/* Page Header & Progress */}
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-8 border-b border-[#D4A437]/35">
        <div className="max-w-6xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2C96B] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Heritage Shop</span>
            </Link>

            {/* Progress Indicator: Bag > Checkout > Confirmation */}
            <nav aria-label="Checkout progress" className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#F5EBD6]/75">
                <Check className="w-3.5 h-3.5 text-[#F2C96B]" />
                <span>Bag</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[#D4A437]/60" />
              <span className="px-2.5 py-1 rounded bg-[#8B0F1F] border border-[#D4A437]/70 text-[#F2C96B] font-semibold">
                Checkout
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[#D4A437]/60" />
              <span className="text-[#F5EBD6]/55">Confirmation</span>
            </nav>
          </div>

          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Atelier Order</p>
            <h1 className="font-display text-2xl sm:text-3xl text-[#FBF4E4]">Heritage Checkout</h1>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {settings.maintenanceMode && (
          <div className="mb-6 p-4 rounded-xl border border-[#8B0F1F]/50 bg-[#8B0F1F]/10 flex items-start gap-3 text-xs">
            <AlertTriangle className="w-5 h-5 text-[#8B0F1F] dark:text-[#F2C96B] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">
                Checkout Temporarily Paused
              </p>
              <p className="opacity-85 mt-0.5">
                Potre Maamor is currently in maintenance mode. You may browse pieces and prepare your bag, and place orders once maintenance concludes.
              </p>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="max-w-xl mx-auto my-8 p-10 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] text-center space-y-4">
            <ShoppingBag className="w-12 h-12 mx-auto text-[#D4A437]" />
            <h2 className="font-display text-2xl">Your Heritage Bag is Empty</h2>
            <p className="text-sm text-[#5C3A3F] dark:text-[#F5EBD6]/75">
              Select handwoven malongs, okir brassware, or halal attars before proceeding to checkout.
            </p>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-6 py-2.5 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
            >
              Browse Heritage Collection
            </button>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Contact, Shipping Address, Payment, Notes */}
            <div className="lg:col-span-7 space-y-6">
              {/* Contact Information */}
              <section className="p-5 sm:p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                    1. Contact Details
                  </h2>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => openAuthModal('login', '/checkout')}
                      className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] underline cursor-pointer"
                    >
                      Already have an account? Log in
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-medium mb-1" htmlFor="chk-contact-name">
                      Full Name*
                    </label>
                    <input
                      id="chk-contact-name"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Amina Alonto"
                      className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1" htmlFor="chk-contact-email">
                      Email Address*
                    </label>
                    <input
                      id="chk-contact-email"
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1" htmlFor="chk-contact-phone">
                      Mobile Number*
                    </label>
                    <input
                      id="chk-contact-phone"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="0917 000 0000"
                      className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                    />
                  </div>
                </div>
              </section>

              {/* Shipping Address */}
              <section className="p-5 sm:p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                    2. Shipping Address
                  </h2>
                  {activeAddress && (
                    <div className="flex items-center gap-2">
                      {savedAddresses.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setAddressPickerOpen((v) => !v)}
                          className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] underline cursor-pointer"
                        >
                          {addressPickerOpen ? 'Hide Saved' : `Switch (${savedAddresses.length})`}
                        </button>
                      )}
                      {savedAddresses.length < 5 && (
                        <button
                          type="button"
                          onClick={() => navigate('/checkout/address?mode=new&returnTo=/checkout')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4A437]/60 text-xs font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {addressPickerOpen && savedAddresses.length > 0 && (
                  <div className="p-3 rounded-lg bg-[#FBF4E4] dark:bg-[#230408] border border-[#D4A437]/35 space-y-2">
                    <p className="text-[11px] uppercase tracking-wider font-semibold opacity-75">
                      Choose a Saved Address
                    </p>
                    <div className="space-y-2">
                      {savedAddresses.map((addr) => {
                        const isSelected = activeAddress?.id === addr.id;
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => {
                              setSelectedAddressId(addr.id);
                              setAddressPickerOpen(false);
                            }}
                            className={`w-full text-left p-3 rounded-lg border text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[#8B0F1F] bg-[#8B0F1F]/10 dark:border-[#F2C96B]'
                                : 'border-[#D4A437]/30 hover:border-[#D4A437]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold">
                                {addr.recipient} · {addr.phone}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded bg-[#D4A437]/25 text-[10px] font-semibold">
                                  {addr.label}
                                </span>
                                {addr.isDefault && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#1E7F74] text-[#FBF4E4] text-[10px] font-semibold">
                                    Default
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="opacity-80 mt-1">{addr.fullText}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeAddress ? (
                  <div className="p-4 rounded-xl bg-[#FBF4E4] dark:bg-[#230408] border border-[#D4A437]/45 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-7 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#8B0F1F] text-[#F2C96B] text-[10px] font-semibold uppercase tracking-wider">
                          {activeAddress.label}
                        </span>
                        {activeAddress.isDefault && (
                          <span className="px-2 py-0.5 rounded bg-[#1E7F74] text-[#FBF4E4] text-[10px] font-semibold uppercase tracking-wider">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-sm">{activeAddress.recipient}</p>
                      <p className="opacity-80">{activeAddress.phone}</p>
                      <p className="leading-relaxed opacity-90">{activeAddress.fullText}</p>
                      {activeAddress.landmark && (
                        <p className="text-[11px] opacity-75">Landmark: {activeAddress.landmark}</p>
                      )}
                      <div className="pt-1.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              activeAddress.id && user
                                ? `/checkout/address?editId=${encodeURIComponent(activeAddress.id)}&returnTo=/checkout`
                                : '/checkout/address?returnTo=/checkout'
                            )
                          }
                          className="px-3.5 py-1.5 rounded border border-[#D4A437]/70 text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:bg-[#8B0F1F]/10 cursor-pointer"
                        >
                          Change
                        </button>
                      </div>
                    </div>
                    <div className="sm:col-span-5">
                      <LeafletMapView
                        lat={activeAddress.lat}
                        lng={activeAddress.lng}
                        zoom={15}
                        interactive={false}
                        heightClass="h-32 sm:h-36"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-5 rounded-xl border border-dashed border-[#D4A437]/60 bg-[#FBF4E4]/70 dark:bg-[#230408]/60 text-center space-y-3">
                    <MapPin className="w-7 h-7 mx-auto text-[#8B0F1F] dark:text-[#F2C96B]" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">No shipping address selected yet</p>
                      <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75">
                        Enter your full Philippine delivery address and pin your location on the map.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/checkout/address?returnTo=/checkout')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
                    >
                      <MapPin className="w-4 h-4 text-[#F2C96B]" />
                      <span>Set Shipping Address</span>
                    </button>
                    {addressError && (
                      <p className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B]" role="alert">
                        {addressError}
                      </p>
                    )}
                  </div>
                )}
              </section>

              {/* Discount & Payment */}
              <section className="p-5 sm:p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-5">
                <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                  3. Discount &amp; Payment
                </h2>

                {/* Coupon */}
                <div>
                  <label className="block text-xs font-medium mb-1.5" htmlFor="chk-page-coupon">
                    Discount Code (Optional)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
                      <input
                        id="chk-page-coupon"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="RANAO10"
                        className="w-full pl-9 pr-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs uppercase"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={couponChecking}
                      onClick={handleApplyCoupon}
                      className="px-4 py-2.5 rounded border border-[#D4A437]/70 text-xs font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
                    >
                      {couponChecking ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                  {appliedCoupon && (
                    <p className="mt-1.5 text-xs font-semibold text-[#1E7F74] dark:text-[#F2C96B]">
                      Applied {appliedCoupon.code} ({appliedCoupon.type === 'percent' ? `${appliedCoupon.value}% off` : `₱${appliedCoupon.value} off`})
                    </p>
                  )}
                </div>

                {/* Payment Method */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium">
                    <CreditCard className="w-3.5 h-3.5 text-[#8B0F1F] dark:text-[#F2C96B]" />
                    <span>Payment Method</span>
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(['COD', 'GCash (manual)', 'Bank Transfer'] as OrderPaymentMethod[]).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setPaymentMethod(opt)}
                        className={`px-3 py-2.5 rounded-lg border text-xs font-semibold text-center transition-colors cursor-pointer ${
                          paymentMethod === opt
                            ? 'border-[#8B0F1F] bg-[#8B0F1F] text-[#FBF4E4] shadow-sm'
                            : 'border-[#D4A437]/45 bg-[#FBF4E4] dark:bg-[#230408] hover:border-[#D4A437]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {paymentMethod === 'GCash (manual)' && settings.gcashInstructions && (
                    <div className="p-3 rounded-lg bg-[#FBF4E4] dark:bg-[#230408] border border-[#D4A437]/30 text-xs leading-relaxed">
                      <strong className="block text-[#8B0F1F] dark:text-[#F2C96B] mb-0.5">
                        GCash Payment Instructions
                      </strong>
                      {settings.gcashInstructions}
                    </div>
                  )}
                  {paymentMethod === 'Bank Transfer' && settings.bankInstructions && (
                    <div className="p-3 rounded-lg bg-[#FBF4E4] dark:bg-[#230408] border border-[#D4A437]/30 text-xs leading-relaxed">
                      <strong className="block text-[#8B0F1F] dark:text-[#F2C96B] mb-0.5">
                        Bank Transfer Instructions
                      </strong>
                      {settings.bankInstructions}
                    </div>
                  )}
                </div>

                {/* Order Notes */}
                <div>
                  <label className="block text-xs font-medium mb-1.5" htmlFor="chk-page-notes">
                    Order Notes (Optional)
                  </label>
                  <textarea
                    id="chk-page-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Gift card message, preferred delivery hours, or care notes"
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
                  />
                </div>
              </section>
            </div>

            {/* Right Column: Order Summary */}
            <aside className="lg:col-span-5">
              <div className="lg:sticky lg:top-24 p-5 sm:p-6 rounded-xl border border-[#D4A437]/50 bg-[#F5EBD6] dark:bg-[#33060C] space-y-5 shadow-lg">
                <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                  Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)
                </h2>

                <ul className="divide-y divide-[#D4A437]/25 max-h-80 overflow-y-auto pr-1">
                  {items.map((item, idx) => (
                    <li key={`${item.product.id}-${idx}`} className="py-3 flex gap-3 items-center">
                      <img
                        src={resolveAssetUrl(item.product.image)}
                        alt={item.product.alt}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 object-cover rounded border border-[#D4A437]/35 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-display text-sm font-semibold truncate">{item.product.name}</p>
                        <p className="text-[11px] opacity-75 truncate">
                          {Object.values(item.selectedVariants).join(' · ') || 'Standard'} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="text-xs font-bold tabular-nums shrink-0">
                        ₱{(unitPrice(item) * item.quantity).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="p-4 rounded-lg bg-[#FBF4E4] dark:bg-[#230408] border border-[#D4A437]/30 space-y-2 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₱{subtotal.toLocaleString()}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#1E7F74] dark:text-[#F2C96B] font-semibold">
                      <span>Discount ({appliedCoupon?.code})</span>
                      <span>-₱{discount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{shippingFee === 0 ? 'Complimentary' : `₱${shippingFee.toLocaleString()}`}</span>
                  </div>
                  <div className="flex justify-between font-bold text-base pt-2 border-t border-[#D4A437]/25 text-[#8B0F1F] dark:text-[#F2C96B]">
                    <span>Total</span>
                    <span>₱{total.toLocaleString()}</span>
                  </div>
                </div>

                {user && !activeAddress && (
                  <p className="text-xs font-medium text-[#8B0F1F] dark:text-[#F2C96B] text-center">
                    Please set your shipping address before placing your order.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={placingOrder || items.length === 0 || settings.maintenanceMode || (Boolean(user) && !activeAddress)}
                  className="w-full py-3.5 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-55 text-[#FBF4E4] font-semibold text-sm border border-[#D4A437] transition-colors cursor-pointer"
                >
                  {placingOrder
                    ? 'Placing Heritage Order...'
                    : `Place Heritage Order · ₱${total.toLocaleString()}`}
                </button>

                <div className="flex items-center justify-center gap-2 text-[11px] text-[#5C3A3F] dark:text-[#F5EBD6]/75">
                  <ShieldCheck className="w-4 h-4 text-[#1E7F74]" />
                  <span>Authenticity Guaranteed · Woven &amp; Crafted in Lanao</span>
                </div>
              </div>
            </aside>
          </form>
        )}
      </div>

      {/* Guest Login Required Modal */}
      {guestModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Log in required to place order"
        >
          <div className="max-w-md w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] border border-[#D4A437]/60 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#4A0A12] text-[#FBF4E4] border-b border-[#D4A437]/30 flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-[#F2C96B]" />
              <h2 className="font-display text-lg">Sign In Required</h2>
            </div>
            <div className="p-6 space-y-5">
              <p className="text-sm leading-relaxed">
                Please log in first to place your order. Your bag items and checkout details will stay right here when you return.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setGuestModalOpen(false);
                    openAuthModal('login', '/checkout');
                  }}
                  className="py-2.5 px-4 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGuestModalOpen(false);
                    openAuthModal('signup', '/checkout');
                  }}
                  className="py-2.5 px-4 rounded-md border border-[#D4A437] text-[#8B0F1F] dark:text-[#F2C96B] hover:bg-[#8B0F1F]/10 text-xs font-semibold cursor-pointer"
                >
                  Create account
                </button>
              </div>
              <button
                type="button"
                onClick={() => setGuestModalOpen(false)}
                className="w-full text-xs opacity-75 hover:underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
