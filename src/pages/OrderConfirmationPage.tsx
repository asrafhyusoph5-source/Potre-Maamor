import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { Check, CheckCircle2, ChevronRight, Package, ShoppingBag } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { db } from '../firebase';
import { useData } from '../contexts/DataContext';
import { extractOrderLocation, formatOrderAddress } from '../lib/addressUtils';
import { LeafletMapView } from '../components/LeafletMapView';
import { OrderRecord } from '../types/heritage';

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = useData();

  const stateOrder = (location.state as { order?: OrderRecord } | null)?.order || null;
  const [order, setOrder] = useState<OrderRecord | null>(stateOrder);
  const [loading, setLoading] = useState(!stateOrder);

  useEffect(() => {
    if (!orderId || stateOrder) return;
    getDoc(doc(db, 'orders', orderId))
      .then((snap) => {
        if (snap.exists()) {
          setOrder({ id: snap.id, ...(snap.data() as Omit<OrderRecord, 'id'>) });
        }
      })
      .finally(() => setLoading(false));
  }, [orderId, stateOrder]);

  const formattedAddress = order ? formatOrderAddress(order.shippingAddress) : '';
  const pinnedLoc = order ? extractOrderLocation(order) : null;

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen py-10 sm:py-14 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Progress Indicator: Bag > Checkout > Confirmation */}
        <div className="flex items-center justify-center gap-2 text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75">
          <span className="inline-flex items-center gap-1">
            <Check className="w-3.5 h-3.5 text-[#1E7F74]" />
            <span>Bag</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 opacity-50" />
          <span className="inline-flex items-center gap-1">
            <Check className="w-3.5 h-3.5 text-[#1E7F74]" />
            <span>Checkout</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 opacity-50" />
          <span className="px-2.5 py-1 rounded bg-[#8B0F1F] text-[#F2C96B] border border-[#D4A437]/70 font-semibold">
            Confirmation
          </span>
        </div>

        <div className="rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] p-6 sm:p-10 space-y-6 shadow-xl">
          <div className="text-center space-y-3">
            <CheckCircle2 className="w-14 h-14 mx-auto text-[#1E7F74]" />
            <p className="text-xs tracking-[0.18em] uppercase text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
              Order Confirmed
            </p>
            <h1 className="font-display text-3xl text-[#2A070C] dark:text-[#FBF4E4]">
              Shukran for Honoring Maranao Craft
            </h1>
            <p className="text-sm text-[#5C3A3F] dark:text-[#F5EBD6]/80">
              Order Reference: <strong className="tabular-nums text-[#8B0F1F] dark:text-[#F2C96B]">{orderId}</strong>
            </p>
          </div>

          {loading ? (
            <div className="h-32 rounded-lg bg-[#FBF4E4]/50 dark:bg-[#230408]/50 animate-pulse" />
          ) : order ? (
            <div className="space-y-5 text-sm">
              <div className="p-4 rounded-lg bg-[#FBF4E4] dark:bg-[#230408] border border-[#D4A437]/30 space-y-2 text-xs">
                <p><strong>Recipient:</strong> {order.customerName} ({order.phone})</p>
                <p><strong>Shipping Address:</strong> {formattedAddress}</p>
                <p><strong>Payment Method:</strong> {order.paymentMethod} · Status: {order.paymentStatus}</p>
                {order.paymentMethod === 'GCash (manual)' && (
                  <p className="pt-1 text-[#8B0F1F] dark:text-[#F2C96B]">{settings.gcashInstructions}</p>
                )}
                {order.paymentMethod === 'Bank Transfer' && (
                  <p className="pt-1 text-[#8B0F1F] dark:text-[#F2C96B]">{settings.bankInstructions}</p>
                )}
                {pinnedLoc && (
                  <div className="pt-2">
                    <LeafletMapView
                      lat={pinnedLoc.lat}
                      lng={pinnedLoc.lng}
                      zoom={15}
                      interactive={false}
                      heightClass="h-36"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-base">Items Ordered</h2>
                <ul className="divide-y divide-[#D4A437]/25">
                  {order.items.map((item, i) => (
                    <li key={i} className="py-2 flex justify-between text-xs">
                      <span>
                        {item.name} ({item.variant}) × {item.qty}
                      </span>
                      <span className="font-semibold tabular-nums">
                        ₱{(item.price * item.qty).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2 border-t border-[#D4A437]/30 flex justify-between font-bold text-base tabular-nums">
                  <span>Total</span>
                  <span className="text-[#8B0F1F] dark:text-[#F2C96B]">₱{order.total.toLocaleString()}</span>
                </div>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3 pt-2 justify-center">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
            >
              <Package className="w-4 h-4 text-[#F2C96B]" />
              <span>Track in My Orders</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-[#D4A437]/50 text-xs font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Continue Exploring</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
