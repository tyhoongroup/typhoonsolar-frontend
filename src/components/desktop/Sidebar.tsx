'use client';

import React from 'react';
import { Sun, LogOut, LayoutDashboard, Users, FileText, Package, Wrench, CreditCard, HelpCircle } from 'lucide-react';
import { getRoleTheme } from '@/lib/role-theme';

interface MenuItem {
  id: string;
  label: string;
  iconName: string;
}

interface SidebarProps {
  roleName: string;
  activeItem: string;
  menuItems: MenuItem[];
  onSelect: (id: string) => void;
  onSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  roleName,
  activeItem,
  menuItems,
  onSelect,
  onSignOut,
}) => {
  const theme = getRoleTheme(roleName);
  const navBg = theme.hex.navGradient || theme.hex.navBg || theme.hex.cardDarkBg || '#0E2038';
  const accentBg = theme.hex.accentBg || '#F5A623';
  const accentText = theme.hex.accentTextColor || '#0E2038';

  const renderIcon = (name: string, isActive: boolean) => {
    const cls = `w-4 h-4 shrink-0 ${isActive ? '' : 'text-white/70'}`;
    switch (name) {
      case 'dashboard':
      case 'inquiries':
        return <LayoutDashboard className={cls} />;
      case 'team':
        return <Users className={cls} />;
      case 'portal':
        return <FileText className={cls} />;
      case 'material':
      case 'stock':
        return <Package className={cls} />;
      case 'install':
      case 'service':
        return <Wrench className={cls} />;
      case 'accounts':
        return <CreditCard className={cls} />;
      default:
        return <HelpCircle className={cls} />;
    }
  };

  return (
    <aside
      style={{
        background: navBg,
      }}
      className="w-[240px] flex flex-col justify-between h-screen fixed left-0 top-0 text-white z-40 border-r border-white/10"
    >
      {/* Brand Header */}
      <div className="flex flex-col min-h-0 flex-1">
        <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="bg-white/95 px-2.5 py-1 rounded-xl shadow-xs shrink-0">
            <img
              src="/images/typhoon-logo.png"
              alt="Typhoon Solar"
              className="h-7 w-auto object-contain"
            />
          </div>
          <span
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.12)',
              color: accentBg,
              borderColor: 'rgba(255, 255, 255, 0.22)',
            }}
            className="text-[10px] uppercase font-semibold px-2.5 py-0.5 rounded-full border truncate"
          >
            {theme.roleName}
          </span>
        </div>

        {/* Menu Navigation */}
        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = item.id === activeItem;
            return (
              <button
                key={item.id}
                onClick={() => onSelect(item.id)}
                style={
                  isActive
                    ? {
                        background: theme.hex.accentGradient || accentBg,
                        color: accentText,
                        boxShadow: theme.hex.accentShadow || '0 4px 14px rgba(0, 0, 0, 0.25)',
                      }
                    : undefined
                }
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'font-semibold'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {renderIcon(item.iconName, isActive)}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Sign Out */}
      <div className="p-4 border-t border-white/10">
        <button
          onClick={onSignOut}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-xs font-medium text-white/60 hover:text-rose-400 hover:bg-white/5 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

