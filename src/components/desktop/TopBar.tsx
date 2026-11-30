'use client';

import React, { useState } from 'react';
import { Search, Bell } from 'lucide-react';
import { BackendStatusBadge } from '../BackendStatusBadge';
import { ProfileModal } from '../ProfileModal';
import { getRoleTheme } from '@/lib/role-theme';

interface TopBarProps {
  roleName: string;
  userName: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onBellClick?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  roleName,
  userName,
  searchQuery,
  onSearchChange,
  onBellClick,
}) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const theme = getRoleTheme(roleName);
  const aColor = theme.hex.accentBg || '#F5A623';
  const onColor = theme.hex.accentTextColor || '#FFFFFF';

  return (
    <>
      <div
        style={{
          borderTop: `3px solid ${aColor}`,
          borderBottomColor: theme.hex.headerBorder,
        }}
        className="h-16 bg-white border-b px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 shadow-2xs"
      >
        {/* Left Search Bar */}
        <div className="relative w-full max-w-xs lg:max-w-sm">
          <Search className="w-4 h-4 text-typhoon-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search customer name, phone, or Follow-up ID..."
            style={{
              backgroundColor: theme.hex.lightBg,
            }}
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs text-typhoon-navy placeholder:text-typhoon-muted border border-typhoon-border/60 focus:border-typhoon-gold focus:outline-none transition-all font-sans"
          />
        </div>

        {/* Right Notifications and User Info */}
        <div className="flex items-center gap-4">
          <BackendStatusBadge />

          <button
            onClick={onBellClick}
            style={{
              backgroundColor: theme.hex.lightBg,
              color: theme.hex.cardDarkBg,
            }}
            className="w-9 h-9 rounded-full hover:opacity-85 flex items-center justify-center transition-all cursor-pointer border border-typhoon-border/60"
          >
            <Bell className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsProfileOpen(true)}
            className="flex items-center gap-3 pl-3 border-l border-typhoon-border hover:opacity-85 transition cursor-pointer text-left"
            title="Click for Profile & Logout"
          >
            <div
              style={{
                background: theme.hex.accentGradient || aColor,
                color: onColor,
              }}
              className="w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center shadow-xs"
            >
              {userName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <span className="text-xs font-semibold text-typhoon-navy block leading-tight font-sans">
                {userName}
              </span>
              <span
                style={{ color: theme.hex.cardDarkBg }}
                className="text-[10px] font-medium opacity-75 block"
              >
                {theme.roleName}
              </span>
            </div>
          </button>
        </div>
      </div>

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />
    </>
  );
};

