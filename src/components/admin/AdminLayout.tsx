import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Boxes,
  ChevronRight,
  FileSpreadsheet,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { StaffPermissionKey } from '../../types/heritage';

export type AdminSection =
  | 'dashboard'
  | 'culture'
  | 'gallery'
  | 'shop'
  | 'inventory'
  | 'orders'
  | 'sales'
  | 'reports'
  | 'customers'
  | 'messages'
  | 'staff'
  | 'activity'
  | 'settings';

export type AdminMenuGroup = 'Overview' | 'Content' | 'Commerce' | 'People' | 'System';

interface MenuItem {
  id: AdminSection;
  label: string;
  group: AdminMenuGroup;
  icon: React.FC<{ className?: string }>;
  permission?: StaffPermissionKey;
  adminOnly?: boolean;
}

export const ADMIN_MENU_ITEMS: MenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Overview', icon: LayoutDashboard, permission: 'dashboard' },
  { id: 'culture', label: 'Culture', group: 'Content', icon: BookOpen, permission: 'culture' },
  { id: 'gallery', label: 'Gallery', group: 'Content', icon: ImageIcon, permission: 'gallery' },
  { id: 'shop', label: 'Shop', group: 'Commerce', icon: ShoppingBag, permission: 'shop' },
  { id: 'inventory', label: 'Inventory', group: 'Commerce', icon: Boxes, permission: 'inventory' },
  { id: 'orders', label: 'Orders', group: 'Commerce', icon: Package, permission: 'orders' },
  { id: 'sales', label: 'Sales', group: 'Commerce', icon: BarChart3, permission: 'sales' },
  { id: 'reports', label: 'Reports', group: 'Commerce', icon: FileSpreadsheet, permission: 'reports' },
  { id: 'customers', label: 'Customers', group: 'People', icon: Users, permission: 'customers' },
  { id: 'messages', label: 'Messages', group: 'People', icon: Mail, permission: 'messages' },
  { id: 'staff', label: 'Staff & Roles', group: 'System', icon: ShieldCheck, adminOnly: true },
  { id: 'activity', label: 'Activity Log', group: 'System', icon: Activity, adminOnly: true },
  { id: 'settings', label: 'Site Settings', group: 'System', icon: Settings, adminOnly: true },
];

const GROUP_ORDER: AdminMenuGroup[] = ['Overview', 'Content', 'Commerce', 'People', 'System'];

const SECTION_SUBTITLES: Record<AdminSection, string> = {
  dashboard: 'Royal overview of storefront sales, pending fulfillment, and inventory alerts.',
  culture: 'Manage Culture Hub chapters, interactive notes, and glossary stories.',
  gallery: 'Curate photography plates, Voices of Lanao, and documentary features.',
  shop: 'Organize artisan categories, products, pricing, and heritage coupons.',
  inventory: 'Monitor stock counts, movement history, low-stock alerts, and suppliers.',
  orders: 'Inspect shipping pins, update order milestones, and reconcile payments.',
  sales: 'Track revenue trends, payment breakdown, and top-performing heritage pieces.',
  reports: 'Export financial, order, customer, and inventory reports.',
  customers: 'Directory of patrons, sign-in methods, saved map pins, and order history.',
  messages: 'Real-time customer conversations, contact inquiries, and newsletter leads.',
  staff: 'Manage staff roles, permissions, and account activation.',
  activity: 'Audit log of administrative and fulfillment changes.',
  settings: 'Configure announcement banners, shipping rates, payments, and maintenance mode.',
};

interface AdminLayoutProps {
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  unassignedChatsCount?: number;
  lowStockAlertCount?: number;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeSection,
  onSelectSection,
  unassignedChatsCount = 0,
  lowStockAlertCount = 0,
  children,
}) => {
  const { profile, isAdmin, canAccess, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleItems = useMemo(
    () =>
      ADMIN_MENU_ITEMS.filter((item) => {
        if (isAdmin) return true;
        if (item.adminOnly) return false;
        return item.permission ? canAccess(item.permission) : false;
      }),
    [canAccess, isAdmin]
  );

  const groupedItems = useMemo(
    () =>
      GROUP_ORDER.map((group) => ({
        group,
        items: visibleItems.filter((item) => item.group === group),
      })).filter((g) => g.items.length > 0),
    [visibleItems]
  );

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const activeMeta = ADMIN_MENU_ITEMS.find((m) => m.id === activeSection);
  const activeLabel = activeMeta?.label || 'Portal';
  const activeGroup = activeMeta?.group || 'Overview';

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#2B060B] text-[#FBF4E4] border-r border-[#D4A437]/30">
      <div className="px-5 py-5 border-b border-[#D4A437]/25 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-lg text-[#F2C96B] tracking-wide truncate">Potre Maamor</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="px-2 py-0.5 rounded bg-[#8B0F1F] border border-[#D4A437]/60 text-[10px] font-bold uppercase tracking-widest text-[#F2C96B]">
              {isAdmin ? 'Admin' : 'Staff'}
            </span>
            <span className="text-[11px] text-[#F5EBD6]/70 truncate">Atelier Portal</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded hover:bg-[#8B0F1F] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Admin sidebar navigation">
        {groupedItems.map(({ group, items }) => (
          <div key={group} className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#D4A437]/75">
              {group}
            </p>
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                const badgeCount =
                  item.id === 'messages'
                    ? unassignedChatsCount
                    : item.id === 'inventory'
                    ? lowStockAlertCount
                    : 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#8B0F1F] text-[#F2C96B] border border-[#D4A437]/70 shadow-sm'
                        : 'text-[#F5EBD6]/85 border border-transparent hover:bg-[#4A0A12] hover:text-[#FBF4E4]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badgeCount > 0 && (
                      <span
                        className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
                          item.id === 'messages'
                            ? 'bg-[#D4A437] text-[#2A070C]'
                            : 'bg-[#8B0F1F] text-[#F2C96B] border border-[#D4A437]/50'
                        }`}
                      >
                        {badgeCount > 99 ? '99+' : badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-[#D4A437]/25 space-y-1.5">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs text-[#F5EBD6]/85 hover:bg-[#4A0A12] cursor-pointer"
        >
          <Store className="w-4 h-4 text-[#F2C96B]" />
          <span>View Public Site</span>
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs text-[#F2C96B] hover:bg-[#8B0F1F] cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FBF4E4] dark:bg-[#230408] text-[#2A070C] dark:text-[#F5F1EA] overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Collapsible Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[85vw] h-full">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-[#FBF4E4]/95 dark:bg-[#2B060B]/95 backdrop-blur-md border-b border-[#D4A437]/35 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-md border border-[#D4A437]/40 text-[#8B0F1F] dark:text-[#F2C96B] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70 min-w-0">
              <span className="hidden sm:inline">{activeGroup}</span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60 hidden sm:inline shrink-0" />
              <span className="font-display text-sm sm:text-base font-semibold text-[#8B0F1F] dark:text-[#F2C96B] truncate">
                {activeLabel}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold">{profile?.name || 'Team Member'}</p>
              <p className="text-[11px] text-[#5C3A3F] dark:text-[#F5EBD6]/70">
                {profile?.email} ·{' '}
                <span className="uppercase font-bold text-[#8B0F1F] dark:text-[#F2C96B]">
                  {profile?.role}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-3 py-1.5 rounded-md border border-[#D4A437]/50 text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:bg-[#8B0F1F]/10 cursor-pointer whitespace-nowrap"
            >
              Storefront
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Consistent Page Banner Header */}
          <div className="pb-4 border-b border-[#D4A437]/25 flex flex-wrap items-end justify-between gap-3 print:hidden">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                {activeGroup}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl text-[#2A070C] dark:text-[#FBF4E4]">
                {activeLabel}
              </h1>
              <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75 mt-1">
                {SECTION_SUBTITLES[activeSection]}
              </p>
            </div>
          </div>

          {children}
        </main>
      </div>
    </div>
  );
};
