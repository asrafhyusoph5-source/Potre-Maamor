import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  FileSpreadsheet,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export type AdminSection =
  | 'dashboard'
  | 'culture'
  | 'gallery'
  | 'shop'
  | 'orders'
  | 'sales'
  | 'reports'
  | 'customers'
  | 'messages'
  | 'settings';

interface AdminLayoutProps {
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  children: React.ReactNode;
}

const MENU_ITEMS: Array<{ id: AdminSection; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'culture', label: 'Culture', icon: BookOpen },
  { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  { id: 'shop', label: 'Shop', icon: ShoppingBag },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'sales', label: 'Sales', icon: BarChart3 },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'messages', label: 'Messages', icon: Mail },
  { id: 'settings', label: 'Site Settings', icon: Settings },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeSection,
  onSelectSection,
  children,
}) => {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const activeLabel = MENU_ITEMS.find((m) => m.id === activeSection)?.label || 'Dashboard';

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#2B060B] text-[#FBF4E4] border-r border-[#D4A437]/30">
      <div className="px-5 py-5 border-b border-[#D4A437]/25 flex items-center justify-between">
        <div>
          <p className="font-display text-lg text-[#F2C96B] tracking-wide">Potre Maamor</p>
          <p className="text-[11px] uppercase tracking-widest text-[#F5EBD6]/70">Admin Atelier</p>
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
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#8B0F1F] text-[#F2C96B] border border-[#D4A437]/60'
                  : 'text-[#F5EBD6]/85 hover:bg-[#4A0A12] hover:text-[#FBF4E4]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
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
              <span>Admin</span>
              <span>/</span>
              <span className="font-display text-sm font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">
                {activeLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold">{profile?.name || 'Administrator'}</p>
              <p className="text-[11px] text-[#5C3A3F] dark:text-[#F5EBD6]/70">{profile?.email}</p>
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
