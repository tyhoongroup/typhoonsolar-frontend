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
      <div className="h-16 bg-white border-b border-typhoon-border px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
        {/* Left Search Bar */}
        <div className="relative w-full max-w-xs lg:max-w-sm">
          <Search className="w-4 h-4 text-typhoon-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search customer name, phone, or Follow-up ID..."
            className="w-full pl-9 pr-4 py-2 bg-typhoon-sand rounded-xl text-xs text-typhoon-navy placeholder:text-typhoon-muted border border-transparent focus:border-typhoon-gold focus:outline-none transition-all font-sans"
          />
        </div>

        {/* Right Notifications and User Info */}
        <div className="flex items-center gap-4">
          <BackendStatusBadge />

          <button
            onClick={onBellClick}
            className="w-9 h-9 rounded-full bg-typhoon-sand hover:bg-typhoon-sand-dark flex items-center justify-center text-typhoon-navy transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsProfileOpen(true)}
            className="flex items-center gap-3 pl-2 border-l border-typhoon-border hover:opacity-85 transition cursor-pointer text-left"
            title="Click for Profile & Logout"
          >
            <div
              style={{
                backgroundColor: aColor,
                color: onColor,
              }}
              className="w-8 h-8 rounded-full font-medium text-xs flex items-center justify-center shadow-xs"
            >
              {userName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <span className="text-xs font-medium text-typhoon-navy block leading-tight font-sans">
                {userName}
              </span>
              <span className="text-[10px] text-typhoon-muted block">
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

