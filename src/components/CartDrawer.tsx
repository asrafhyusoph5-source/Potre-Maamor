import React, { useState } from 'react';
import { CheckCircle2, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, X } from 'lucide-react';
import { CartItem, PageRoute } from '../types/heritage';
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

const FREE_SHIPPING_PHP = 3500;

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNavigate,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'gcash' | 'maya' | 'card' | 'cod'>('gcash');
  const [orderRef, setOrderRef] = useState('');

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.pricePhp * item.quantity, 0);
  const shippingFee = subtotal === 0 || subtotal >= FREE_SHIPPING_PHP ? 0 : 180;
  const total = subtotal + shippingFee;
  const remainingForFree = Math.max(0, FREE_SHIPPING_PHP - subtotal);

  const handleStartCheckout = () => {
    trackEvent('checkout_start', { subtotal, itemCount: items.length });
    setStep('checkout');
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const code = `PM-${Math.floor(1000 + Math.random() * 9000)}`;
    setOrderRef(code);
    setStep('confirmed');
    onClearCart();
  };

  const resetAndClose = () => {
    setStep('bag');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Heritage shopping bag">
      <div className="w-full max-w-md bg-[#FBF4E4] dark:bg-[#2A070C] text-[#2A070C] dark:text-[#F5F1EA] h-full flex flex-col border-l border-[#D4A437]/40 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#D4A437]/30 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
              {step === 'bag' && 'Your Heritage Bag'}
              {step === 'checkout' && 'Guest Checkout'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
            <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70">
              {step === 'bag' && 'Step 1 of 3 · Review pieces'}
              {step === 'checkout' && 'Step 2 of 3 · Delivery & payment'}
              {step === 'confirmed' && 'Step 3 of 3 · Artisan dispatch queued'}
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
              {/* Free shipping progress */}
              <div className="p-3.5 rounded-lg border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#4A0A12]/60 text-xs space-y-2">
                <p className="font-medium">
                  {remainingForFree === 0 && subtotal > 0
                    ? 'You qualify for complimentary Philippine shipping.'
                    : `Add ₱${remainingForFree.toLocaleString()} more for complimentary Philippine shipping.`}
                </p>
                <div className="h-1.5 w-full rounded-full bg-[#D4A437]/25 overflow-hidden">
                  <div
                    className="h-full bg-[#8B0F1F] dark:bg-[#F2C96B] transition-all duration-300"
                    style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_PHP) * 100)}%` }}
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
                          ₱{(item.product.pricePhp * item.quantity).toLocaleString()}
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
            <form id="guest-checkout-form" onSubmit={handleConfirmOrder} className="space-y-4">
              <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75">
                Guest checkout enabled — no account required. Prepared with modular payment slots ready for PayMongo, GCash, Maya, or Stripe.
              </p>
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
                    placeholder="amina@example.com"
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
                <label className="block text-xs font-medium mb-1" htmlFor="chk-address">Complete Delivery Address</label>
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
              <div>
                <span className="block text-xs font-medium mb-1.5">Payment Method</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'gcash', label: 'GCash (PayMongo)' },
                    { id: 'maya', label: 'Maya Wallet' },
                    { id: 'card', label: 'Card / Stripe' },
                    { id: 'cod', label: 'Cash on Delivery' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id as typeof paymentMethod)}
                      className={`px-3 py-2 rounded border text-xs font-medium text-left cursor-pointer ${
                        paymentMethod === opt.id
                          ? 'border-[#8B0F1F] bg-[#8B0F1F] text-[#FBF4E4]'
                          : 'border-[#D4A437]/40 hover:border-[#D4A437]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-3.5 rounded-lg border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#4A0A12]/50 space-y-1 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₱{subtotal.toLocaleString()}</span>
                </div>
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

          {step === 'confirmed' && (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 mx-auto text-[#1E7F74]" />
              <h3 className="font-display text-xl text-[#8B0F1F] dark:text-[#F2C96B]">
                Shukran, {customerName || 'Friend'}
              </h3>
              <p className="text-sm text-[#5C3A3F] dark:text-[#F5EBD6]/80">
                Reference <strong className="tabular-nums">{orderRef}</strong> has been recorded in this preview checkout flow. Every order supports Maranao partner artisans directly and ships with its printed cultural story card.
              </p>
              <div className="p-4 rounded-lg border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#4A0A12]/50 text-left text-xs space-y-1.5">
                <p><strong>Payment Channel:</strong> {paymentMethod.toUpperCase()} (Demo Gateway)</p>
                <p><strong>Confirmation Email:</strong> {customerEmail}</p>
                <p><strong>Return Guarantee:</strong> 14-day respectful exchange on unused heirlooms.</p>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                className="w-full py-3 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-sm font-semibold border border-[#D4A437]/60 cursor-pointer"
              >
                Return to Potre Maamor
              </button>
            </div>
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
              Proceed to Guest Checkout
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
              form="guest-checkout-form"
              className="flex-1 py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#FBF4E4] font-semibold text-sm border border-[#D4A437] cursor-pointer"
            >
              Place Heritage Order · ₱{total.toLocaleString()}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
