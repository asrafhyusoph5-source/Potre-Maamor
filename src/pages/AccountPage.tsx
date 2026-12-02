import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import {
  Edit2,
  ExternalLink,
  Heart,
  Lock,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import {
  buildGoogleMapsLink,
  clearAddressDraft,
  formatOrderAddress,
} from '../lib/addressUtils';
import { OrderRecord, OrderStatus, PageRoute, Product } from '../types/heritage';
import { HeritageImage } from '../components/HeritageImage';
import { LeafletMapView } from '../components/LeafletMapView';

export const MyAccountPage: React.FC = () => {
  const {
    profile,
    updateAccountDetails,
    changeUserPassword,
    setDefaultCustomerAddress,
    deleteCustomerAddress,
  } = useAuth();
  const { showToast, confirm } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setPhone(profile.phone);
      setAddress(profile.address);
    }
  }, [profile]);

  const savedAddresses = profile?.addresses || [];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateAccountDetails({ name, phone, address });
      showToast('Account details saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save details.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPw(true);
    try {
      await changeUserPassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to change password.', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const handleDeleteAddress = async (addrId: string, label: string) => {
    const ok = await confirm({
      title: 'Remove Saved Address?',
      message: `Are you sure you want to remove your saved "${label}" delivery address?`,
      confirmLabel: 'Remove',
    });
    if (!ok) return;
    try {
      await deleteCustomerAddress(addrId);
      showToast('Address removed.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to remove address.', 'error');
    }
  };

  const handleSetDefault = async (addrId: string) => {
    try {
      await setDefaultCustomerAddress(addrId);
      showToast('Default delivery address updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update default address.', 'error');
    }
  };

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen">
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-10 border-b border-[#D4A437]/30">
        <div className="max-w-5xl mx-auto space-y-2">
          <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Patron Profile</p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#FBF4E4]">My Account</h1>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-7 p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#8B0F1F] dark:text-[#F2C96B]">
                <User className="w-5 h-5" />
                <h2 className="font-display text-xl">Personal Information</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded bg-[#4A0A12] text-[#F2C96B] text-[10px] font-semibold uppercase tracking-wider">
                {profile?.authProvider === 'google' ? 'Google Sign-In' : 'Email / Password'}
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="acc-email">Email</label>
              <input
                id="acc-email"
                disabled
                value={profile?.email || ''}
                className="w-full px-3 py-2.5 rounded border border-[#D4A437]/30 bg-white/50 dark:bg-[#1A0306]/50 text-sm opacity-75"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="acc-name">Full Name</label>
              <input
                id="acc-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="acc-phone">Phone Number</label>
              <input
                id="acc-phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          <div className="lg:col-span-5 p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4 h-fit">
            <div className="flex items-center gap-2 text-[#8B0F1F] dark:text-[#F2C96B]">
              <Lock className="w-5 h-5" />
              <h2 className="font-display text-xl">Security &amp; Sign-In</h2>
            </div>

            {profile?.authProvider === 'google' ? (
              <div className="p-4 rounded-lg bg-[#FBF4E4] dark:bg-[#230408] border border-[#D4A437]/35 text-xs space-y-2">
                <p className="font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">
                  Managed by Google Account
                </p>
                <p className="leading-relaxed opacity-85">
                  You sign in with Google ({profile.email}). Password management and 2-step verification are handled directly through your Google Account settings.
                </p>
              </div>
            ) : (
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="pw-cur">Current Password</label>
                  <input
                    id="pw-cur"
                    type="password"
                    required
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="pw-new">New Password</label>
                  <input
                    id="pw-new"
                    type="password"
                    required
                    minLength={6}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="pw-confirm">Confirm New Password</label>
                  <input
                    id="pw-confirm"
                    type="password"
                    required
                    minLength={6}
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPw}
                  className="w-full py-2.5 rounded-md border border-[#D4A437] text-[#8B0F1F] dark:text-[#F2C96B] hover:bg-[#8B0F1F]/10 text-xs font-semibold cursor-pointer"
                >
                  {savingPw ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Saved Shipping Addresses (Max 5) */}
        <section className="p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[#8B0F1F] dark:text-[#F2C96B]">
                <MapPin className="w-5 h-5" />
                <h2 className="font-display text-xl">Saved Shipping Addresses</h2>
              </div>
              <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75 mt-0.5">
                Store up to 5 pinned Philippine delivery addresses ({savedAddresses.length}/5 used).
              </p>
            </div>
            <button
              type="button"
              disabled={savedAddresses.length >= 5}
              onClick={() => {
                clearAddressDraft();
                navigate('/checkout/address?mode=new&returnTo=/account');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-50 text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#F2C96B]" />
              <span>Add Address</span>
            </button>
          </div>

          {savedAddresses.length === 0 ? (
            <div className="p-8 rounded-lg border border-dashed border-[#D4A437]/50 bg-[#FBF4E4]/60 dark:bg-[#230408]/60 text-center space-y-2">
              <p className="text-sm font-semibold">No pinned shipping addresses yet</p>
              <p className="text-xs opacity-75">
                Save your delivery address with an exact map pin for one-tap checkout.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedAddresses.map((addr) => (
                <article
                  key={addr.id}
                  className="p-4 rounded-xl border border-[#D4A437]/40 bg-[#FBF4E4] dark:bg-[#230408] flex flex-col justify-between gap-3 text-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-[#8B0F1F] text-[#F2C96B] text-[10px] font-semibold uppercase tracking-wider">
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <span className="px-2 py-0.5 rounded bg-[#1E7F74] text-[#FBF4E4] text-[10px] font-semibold uppercase tracking-wider">
                            Default
                          </span>
                        )}
                      </div>
                      <a
                        href={buildGoogleMapsLink(addr.lat, addr.lng)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:underline"
                      >
                        <span>Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <p className="font-semibold text-sm">{addr.recipient}</p>
                    <p className="opacity-80">{addr.phone}</p>
                    <p className="opacity-90 leading-relaxed">{addr.fullText}</p>
                    {addr.landmark && (
                      <p className="text-[11px] opacity-75">Landmark: {addr.landmark}</p>
                    )}

                    <LeafletMapView
                      lat={addr.lat}
                      lng={addr.lng}
                      zoom={15}
                      interactive={false}
                      heightClass="h-28"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#D4A437]/25">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#D4A437]/55 font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
                      >
                        <Star className="w-3 h-3" />
                        <span>Set Default</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        clearAddressDraft();
                        navigate(`/checkout/address?editId=${encodeURIComponent(addr.id)}&returnTo=/account`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#D4A437]/55 font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id, addr.label)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] dark:text-[#F2C96B] font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

const STATUS_STEPS: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];

export const MyOrdersPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    // Strict security-rule compliant query: only read orders owned by userId == uid
    getDocs(query(collection(db, 'orders'), where('userId', '==', user.uid)))
      .then((snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderRecord, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setOrders(list);
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen">
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-10 border-b border-[#D4A437]/30">
        <div className="max-w-5xl mx-auto space-y-2">
          <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Order Tracking</p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#FBF4E4]">My Orders</h1>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div key={n} className="h-36 rounded-xl bg-[#F5EBD6] dark:bg-[#33060C] animate-pulse border border-[#D4A437]/25" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] text-center space-y-4">
            <Package className="w-10 h-10 mx-auto text-[#D4A437]" />
            <h2 className="font-display text-2xl">No Heritage Orders Yet</h2>
            <p className="text-sm text-[#5C3A3F] dark:text-[#F5EBD6]/75 max-w-md mx-auto">
              When you place an order in the Heritage Shop, its preparation and delivery progress will appear here.
            </p>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-5 py-2.5 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
            >
              Explore the Heritage Shop
            </button>
          </div>
        ) : (
          orders.map((order) => {
            const currentIdx = STATUS_STEPS.indexOf(order.status);
            const shipAddr = formatOrderAddress(order.shippingAddress);
            return (
              <article
                key={order.id}
                className="p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#D4A437]/25">
                  <div>
                    <p className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B] tabular-nums">
                      Order {order.id}
                    </p>
                    <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75">
                      {new Date(order.createdAt).toLocaleDateString()} · {order.paymentMethod} · Payment: {order.paymentStatus}
                    </p>
                    {shipAddr && (
                      <p className="text-[11px] opacity-80 mt-0.5">Ship to: {shipAddr}</p>
                    )}
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-bold text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                      ₱{order.total.toLocaleString()}
                    </p>
                    <p className="text-xs uppercase tracking-wider font-semibold">
                      Status: {order.status}
                    </p>
                  </div>
                </div>

                {/* Status Progress Bar */}
                {order.status === 'cancelled' ? (
                  <div className="p-3 rounded bg-[#8B0F1F]/15 border border-[#8B0F1F]/40 text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">
                    Order Cancelled
                  </div>
                ) : (
                  <div className="grid grid-cols-5 gap-2 text-center text-[11px]">
                    {STATUS_STEPS.map((st, idx) => {
                      const done = idx <= currentIdx;
                      return (
                        <div key={st} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full ${
                              done ? 'bg-[#1E7F74]' : 'bg-[#D4A437]/25'
                            }`}
                          />
                          <span className={`capitalize block ${done ? 'font-semibold text-[#1E7F74] dark:text-[#F2C96B]' : 'opacity-60'}`}>
                            {st}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <ul className="divide-y divide-[#D4A437]/20">
                  {order.items.map((item, i) => (
                    <li key={i} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-[#5C3A3F] dark:text-[#F5EBD6]/75">
                          {item.variant} · Qty {item.qty}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums">
                        ₱{(item.price * item.qty).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};

export const WishlistPage: React.FC<{
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onNavigate: (page: PageRoute, slug?: string) => void;
}> = ({ onOpenProduct, onQuickAdd, onNavigate }) => {
  const { wishlist, toggleWishlist } = useAuth();
  const { products } = useData();

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen">
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-10 border-b border-[#D4A437]/30">
        <div className="max-w-7xl mx-auto space-y-2">
          <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Saved Collection</p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#FBF4E4]">My Wishlist</h1>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {savedProducts.length === 0 ? (
          <div className="p-12 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] text-center space-y-4">
            <Heart className="w-10 h-10 mx-auto text-[#D4A437]" />
            <h2 className="font-display text-2xl">Your Wishlist is Empty</h2>
            <p className="text-sm text-[#5C3A3F] dark:text-[#F5EBD6]/75 max-w-md mx-auto">
              Save handwoven malongs, okir brassware, or halal attars while exploring the Heritage Shop.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="px-5 py-2.5 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
            >
              Browse Heritage Shop
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedProducts.map((product) => {
              const stockCount = typeof product.stock === 'number' ? product.stock : product.inStock ? 10 : 0;
              const outOfStock = stockCount <= 0;
              return (
              <div
                key={product.id}
                className="rounded-xl overflow-hidden border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => onOpenProduct(product)}
                  className="text-left cursor-pointer"
                >
                  <HeritageImage
                    src={product.image}
                    alt={product.alt}
                    fallbackTitle={product.name}
                    motif={product.svgMotif}
                    aspectClass="aspect-[4/3]"
                  />
                </button>
                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#8B0F1F] dark:text-[#F2C96B]">
                      {product.category}
                    </p>
                    <h3 className="font-display text-lg font-semibold">{product.name}</h3>
                    <p className="text-sm font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B] mt-1">
                      ₱{(product.salePricePhp && product.salePricePhp < product.pricePhp ? product.salePricePhp : product.pricePhp).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => onQuickAdd(product)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-md bg-[#8B0F1F] disabled:opacity-50 text-[#FBF4E4] text-xs font-semibold cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{outOfStock ? 'Sold out' : 'Add to Bag'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      className="px-3 py-2.5 rounded-md border border-[#D4A437]/45 text-xs font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
