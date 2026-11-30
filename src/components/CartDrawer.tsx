import React, { useEffect, useState } from 'react';
import { doc, getDoc, runTransaction, setDoc } from 'firebase/firestore';
import { Minus, Plus, ShieldCheck, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { CartItem, Coupon, OrderPaymentMethod, PageRoute } from '../types/heritage';
import { trackEvent } from '../lib/analytics';
import { resolveAssetUrl } from './HeritageImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onClearCart: () => void;
  onNavigate: (page: PageRoute) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNavigate,
}) => {
  const { user, profile, openAuthModal } = useAuth();
  const { settings, refreshData } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<'bag' | 'checkout'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>('GCash (manual)');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponChecking, setCouponChecking] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.name);
      setCustomerEmail((prev) => prev || profile.email);
      setCustomerPhone((prev) => prev || profile.phone);
      setAddress((prev) => prev || profile.address);
    }
  }, [profile]);

  if (!open) return null;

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
  const remainingForFree = Math.max(0, freeShippingThreshold - discountedSubtotal);

  const handleStartCheckout = () => {
    if (!user || !profile) {
      showToast('Please log in or sign up to complete your heritage order.', 'info');
      onClose();
      openAuthModal('login', null);
      return;
    }
    if (settings.maintenanceMode) {
      showToast('Store checkout is temporarily paused for maintenance.', 'error');
      return;
    }
    trackEvent('checkout_start', { subtotal, itemCount: items.length });
    setStep('checkout');
  };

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

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      openAuthModal('login', null);
      return;
    }
    setPlacingOrder(true);
    const orderId = `PM-${Date.now().toString().slice(-6)}`;
    const orderRef = doc(db, 'orders', orderId);

    const orderPayload = {
      userId: user.uid,
      customerName: customerName.trim(),
      email: customerEmail.trim(),
      phone: customerPhone.trim(),
      shippingAddress: address.trim(),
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
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      // Attempt atomic Firestore transaction to verify & decrement stock + create order
      try {
        await runTransaction(db, async (tx) => {
          const prodUpdates: Array<{ ref: ReturnType<typeof doc>; nextStock: number }> = [];
          for (const item of items) {
            const pRef = doc(db, 'products', item.product.id);
            const pSnap = await tx.get(pRef);
            if (pSnap.exists()) {
              const curStock = Number(pSnap.data().stock ?? 0);
              if (curStock < item.quantity) {
                throw new Error(`INSUFFICIENT_STOCK:${item.product.name}`);
              }
              prodUpdates.push({ ref: pRef, nextStock: curStock - item.quantity });
            }
          }
          for (const upd of prodUpdates) {
            tx.update(upd.ref, {
              stock: upd.nextStock,
              inStock: upd.nextStock > 0,
            });
          }
          tx.set(orderRef, orderPayload);
        });
      } catch (txErr) {
        if (txErr instanceof Error && txErr.message.startsWith('INSUFFICIENT_STOCK:')) {
          throw new Error(`Sorry, "${txErr.message.split(':')[1]}" does not have enough stock remaining.`);
        }
        // If Firestore rules restrict customer writes on `products`, still create the pending order cleanly
        await setDoc(orderRef, orderPayload);
      }

      onClearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      setNotes('');
      setStep('bag');
      onClose();
      refreshData();
      showToast(`Order ${orderId} placed successfully!`, 'success');
      navigate(`/order-confirmation/${orderId}`, { state: { order: { id: orderId, ...orderPayload } } });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to place order. Please try again.', 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  const resetAndClose = () => {
    setStep('bag');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Heritage shopping bag"
    >
      <div className="w-full max-w-md bg-[#FBF4E4] dark:bg-[#2A070C] text-[#2A070C] dark:text-[#F5F1EA] h-full flex flex-col border-l border-[#D4A437]/40 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#D4A437]/30 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
              {step === 'bag' ? 'Your Heritage Bag' : 'Checkout'}
            </h2>
            <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70">
              {step === 'bag' ? 'Step 1 of 2 · Review pieces' : 'Step 2 of 2 · Shipping & Payment'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close bag drawer"
            className="w-10 h-10 flex items-center justify-center rounded-md border border-[#D4A437]/30 hover:bg-[#8B0F1F]/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {step === 'bag' && (
            <>
              <div className="p-3.5 rounded-lg border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#4A0A12]/60 text-xs space-y-2">
                <p className="font-medium">
                  {remainingForFree === 0 && subtotal > 0
                    ? 'You qualify for complimentary Philippine shipping.'
                    : `Add ₱${remainingForFree.toLocaleString()} more for complimentary Philippine shipping.`}
                </p>
                <div className="h-1.5 w-full rounded-full bg-[#D4A437]/25 overflow-hidden">
                  <div
                    className="h-full bg-[#8B0F1F] dark:bg-[#F2C96B] transition-all duration-300"
                    style={{ width: `${Math.min(100, (discountedSubtotal / freeShippingThreshold) * 100)}%` }}
                  />
                </div>
              </div>

              {items.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <ShoppingBag className="w-10 h-10 mx-auto text-[#D4A437]" />
                  <p className="font-display text-lg">Your bag is currently empty</p>
                  <p className="text-sm text-[#5C3A3F] dark:text-[#F5EBD6]/75 max-w-xs mx-auto">
                    Explore handwoven malongs, Tugaya brassware, and halal attars—each carrying a documented Maranao story.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      resetAndClose();
                      onNavigate('shop');
                    }}
                    className="px-5 py-2.5 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-sm font-medium border border-[#D4A437]/60 cursor-pointer"
                  >
                    Browse Heritage Collection
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#D4A437]/25">
                  {items.map((item, idx) => (
                    <li key={`${item.product.id}-${idx}`} className="py-4 flex gap-4">
                      <img
                        src={resolveAssetUrl(item.product.image)}
                        alt={item.product.alt}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 object-cover rounded border border-[#D4A437]/35 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-display text-sm font-semibold truncate">{item.product.name}</h3>
                        <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70 mt-0.5">
                          {Object.values(item.selectedVariants).join(' · ')}
                        </p>
                        <p className="text-sm font-semibold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B] mt-1">
                          ₱{(unitPrice(item) * item.quantity).toLocaleString()}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center border border-[#D4A437]/40 rounded">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(idx, -1)}
                              aria-label="Decrease quantity"
                              className="p-1.5 hover:bg-[#8B0F1F]/10 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-medium tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(idx, 1)}
                              aria-label="Increase quantity"
                              className="p-1.5 hover:bg-[#8B0F1F]/10 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(idx)}
                            aria-label="Remove item"
                            className="text-xs text-[#8B0F1F] dark:text-[#F2C96B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="heritage-checkout-form" onSubmit={handleConfirmOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="chk-name">Full Name</label>
                <input
                  id="chk-name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Amina Alonto"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="chk-email">Email</label>
                  <input
                    id="chk-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="chk-phone">Mobile Number</label>
                  <input
                    id="chk-phone"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+63 917 000 0000"
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="chk-address">Complete Shipping Address</label>
                <textarea
                  id="chk-address"
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, Barangay, City / Province, Postal Code"
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
              </div>

              {/* Coupon Code */}
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="chk-coupon">Discount Code (Optional)</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C3A3F] dark:text-[#F5EBD6]/60" />
                    <input
                      id="chk-coupon"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="POTRE10"
                      className="w-full pl-8 pr-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs uppercase"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={couponChecking}
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 rounded border border-[#D4A437]/60 text-xs font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
                  >
                    {couponChecking ? '...' : 'Apply'}
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <span className="block text-xs font-medium mb-1.5">Payment Method</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['COD', 'GCash (manual)', 'Bank Transfer'] as OrderPaymentMethod[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPaymentMethod(opt)}
                      className={`px-2.5 py-2 rounded border text-[11px] font-medium text-center cursor-pointer ${
                        paymentMethod === opt
                          ? 'border-[#8B0F1F] bg-[#8B0F1F] text-[#FBF4E4]'
                          : 'border-[#D4A437]/40 hover:border-[#D4A437]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {paymentMethod === 'GCash (manual)' && (
                  <p className="text-[11px] text-[#5C3A3F] dark:text-[#F5EBD6]/80 mt-2 p-2.5 rounded bg-[#F5EBD6] dark:bg-[#4A0A12]/60 border border-[#D4A437]/25">
                    {settings.gcashInstructions}
                  </p>
                )}
                {paymentMethod === 'Bank Transfer' && (
                  <p className="text-[11px] text-[#5C3A3F] dark:text-[#F5EBD6]/80 mt-2 p-2.5 rounded bg-[#F5EBD6] dark:bg-[#4A0A12]/60 border border-[#D4A437]/25">
                    {settings.bankInstructions}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="chk-notes">Order Notes (Optional)</label>
                <input
                  id="chk-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Gift card message or delivery landmarks"
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
                />
              </div>

              <div className="p-3.5 rounded-lg border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#4A0A12]/50 space-y-1 text-xs tabular-nums">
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
                  <span>{shippingFee === 0 ? 'Complimentary' : `₱${shippingFee}`}</span>
                </div>
                <div className="flex justify-between font-bold text-sm pt-1 border-t border-[#D4A437]/25">
                  <span>Total</span>
                  <span>₱{total.toLocaleString()}</span>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        {step === 'bag' && items.length > 0 && (
          <div className="px-6 py-4 border-t border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#1E0307] space-y-3">
            <div className="space-y-1 text-sm tabular-nums">
              <div className="flex justify-between text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75">
                <span>Subtotal</span>
                <span>₱{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? 'Complimentary' : `₱${shippingFee}`}</span>
              </div>
              <div className="flex justify-between font-bold text-base pt-1 border-t border-[#D4A437]/25">
                <span>Total</span>
                <span>₱{total.toLocaleString()}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleStartCheckout}
              className="w-full py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#FBF4E4] font-semibold text-sm border border-[#D4A437] transition-colors cursor-pointer"
            >
              {user ? 'Proceed to Checkout' : 'Log in to Checkout'}
            </button>
            <div className="flex items-center justify-center gap-2 text-[11px] text-[#5C3A3F] dark:text-[#F5EBD6]/70">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1E7F74]" />
              <span>Authenticity Guaranteed · Made by Maranao Hands</span>
            </div>
          </div>
        )}

        {step === 'checkout' && (
          <div className="px-6 py-4 border-t border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#1E0307] flex gap-3">
            <button
              type="button"
              onClick={() => setStep('bag')}
              className="px-4 py-3 rounded-md border border-[#D4A437]/50 text-xs font-semibold cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              form="heritage-checkout-form"
              disabled={placingOrder}
              className="flex-1 py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-60 text-[#FBF4E4] font-semibold text-sm border border-[#D4A437] cursor-pointer"
            >
              {placingOrder ? 'Placing Order...' : `Place Heritage Order · ₱${total.toLocaleString()}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
