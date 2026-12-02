import React from 'react';
import { Minus, Plus, ShieldCheck, ShoppingBag, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import { trackEvent } from '../lib/analytics';
import { CartItem, PageRoute } from '../types/heritage';
import { resolveAssetUrl } from './HeritageImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onNavigate: (page: PageRoute) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
}) => {
  const { settings } = useData();
  const navigate = useNavigate();

  if (!open) return null;

  const freeShippingThreshold = settings.freeShippingThreshold || 3500;
  const standardShippingFee = settings.shippingFee ?? 180;

  const unitPrice = (item: CartItem) =>
    item.product.salePricePhp && item.product.salePricePhp < item.product.pricePhp
      ? item.product.salePricePhp
      : item.product.pricePhp;

  const subtotal = items.reduce((sum, item) => sum + unitPrice(item) * item.quantity, 0);
  const shippingFee =
    subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : standardShippingFee;
  const total = subtotal + shippingFee;
  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);

  const handleProceedToCheckout = () => {
    trackEvent('checkout_start', { subtotal, itemCount: items.length });
    onClose();
    navigate('/checkout');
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
              Your Heritage Bag
            </h2>
            <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70">
              Review pieces before checkout
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag drawer"
            className="w-10 h-10 flex items-center justify-center rounded-md border border-[#D4A437]/30 hover:bg-[#8B0F1F]/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="p-3.5 rounded-lg border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#4A0A12]/60 text-xs space-y-2">
            <p className="font-medium">
              {remainingForFree === 0 && subtotal > 0
                ? 'You qualify for complimentary Philippine shipping.'
                : `Add ₱${remainingForFree.toLocaleString()} more for complimentary Philippine shipping.`}
            </p>
            <div className="h-1.5 w-full rounded-full bg-[#D4A437]/25 overflow-hidden">
              <div
                className="h-full bg-[#8B0F1F] dark:bg-[#F2C96B] transition-all duration-300"
                style={{ width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%` }}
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
                  onClose();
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
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && (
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
              onClick={handleProceedToCheckout}
              className="w-full py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#FBF4E4] font-semibold text-sm border border-[#D4A437] transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
            <div className="flex items-center justify-center gap-2 text-[11px] text-[#5C3A3F] dark:text-[#F5EBD6]/70">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1E7F74]" />
              <span>Authenticity Guaranteed · Made by Maranao Hands</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
