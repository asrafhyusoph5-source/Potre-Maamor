import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Boxes,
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

interface MenuItem {
  id: AdminSection;
  label: string;
  icon: React.FC<{ className?: string }>;
  permission?: StaffPermissionKey;
  adminOnly?: boolean;
}

export const ADMIN_MENU_ITEMS: MenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard' },
  { id: 'culture', label: 'Culture', icon: BookOpen, permission: 'culture' },
  { id: 'gallery', label: 'Gallery', icon: ImageIcon, permission: 'gallery' },
  { id: 'shop', label: 'Shop', icon: ShoppingBag, permission: 'shop' },
  { id: 'inventory', label: 'Inventory', icon: Boxes, permission: 'inventory' },
  { id: 'orders', label: 'Orders', icon: Package, permission: 'orders' },
  { id: 'sales', label: 'Sales', icon: BarChart3, permission: 'sales' },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet, permission: 'reports' },
  { id: 'customers', label: 'Customers', icon: Users, permission: 'customers' },
  { id: 'messages', label: 'Messages', icon: Mail, permission: 'messages' },
  { id: 'staff', label: 'Staff & Roles', icon: ShieldCheck, adminOnly: true },
  { id: 'activity', label: 'Activity Log', icon: Activity, adminOnly: true },
  { id: 'settings', label: 'Site Settings', icon: Settings, adminOnly: true },
];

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

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const activeLabel =
    ADMIN_MENU_ITEMS.find((m) => m.id === activeSection)?.label || 'Portal';

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#2B060B] text-[#FBF4E4] border-r border-[#D4A437]/30">
      <div className="px-5 py-5 border-b border-[#D4A437]/25 flex items-center justify-between">
        <div>
          <p className="font-display text-lg text-[#F2C96B] tracking-wide">Potre Maamor</p>
          <p className="text-[11px] uppercase tracking-widest text-[#F5EBD6]/70">
            {isAdmin ? 'Admin Atelier' : 'Staff Portal'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded hover:bg-[#8B0F1F]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Admin sidebar navigation">
        {visibleItems.map((item) => {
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
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#8B0F1F] text-[#F2C96B] border border-[#D4A437]/60'
                  : 'text-[#F5EBD6]/85 hover:bg-[#4A0A12] hover:text-[#FBF4E4]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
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
    <div className="min-h-screen flex bg-[#FBF4E4] dark:bg-[#230408] text-[#2A070C] dark:text-[#F5F1EA]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Collapsible Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-[#FBF4E4]/95 dark:bg-[#2B060B]/95 backdrop-blur-md border-b border-[#D4A437]/35 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-md border border-[#D4A437]/40 text-[#8B0F1F] dark:text-[#F2C96B] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70 truncate">
              <span>{isAdmin ? 'Admin' : 'Staff'}</span>
              <span>/</span>
              <span className="font-display text-sm font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">
                {activeLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold">{profile?.name || 'Team Member'}</p>
              <p className="text-[11px] text-[#5C3A3F] dark:text-[#F5EBD6]/70">
                {profile?.email} · <span className="uppercase font-semibold">{profile?.role}</span>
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

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
