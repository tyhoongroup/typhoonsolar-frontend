'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  Bell,
  LogOut,
  Hash,
  FileText,
  IndianRupee,
  Wrench,
  PlusCircle,
  Package,
  Users,
  CheckCircle2,
  Receipt,
  Clock,
  Settings,
  Hammer,
  Zap,
  Truck,
  Wallet,
  ShieldCheck,
  Gauge,
  CalendarClock,
  Boxes,
  FolderOpen,
  PhoneCall,
  Headphones,
  Sun,
} from 'lucide-react';
import { toast } from 'sonner';
import { requestNotificationPermission, triggerSystemNotification } from '@/lib/fcm-client';
import { getRoleTheme } from '@/lib/role-theme';

interface MoreMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  onOpenNotifications?: () => void;
  onOpenInstall?: () => void;
}

interface MenuItem {
  num: string;
  title: string;
  desc: string;
  path: string;
  isExternal?: boolean;
}

interface RoleConfig {
  roleTag: string;
  primaryCta: {
    label: string;
    path: string;
  };
  metrics: {
    val1: string;
    label1: string;
    val2: string;
    label2: string;
  };
  items: MenuItem[];
}

export function MoreMenuModal({
  isOpen,
  onClose,
  user,
}: MoreMenuModalProps) {
  const router = useRouter();

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleNavigate = (path: string) => {
    onClose();
    if (typeof window !== 'undefined') {
      window.location.href = path;
    } else {
      router.push(path);
    }
  };

  const handleItemClick = (item: MenuItem) => {
    if (item.isExternal) {
      window.open(item.path, '_blank');
    } else {
      handleNavigate(item.path);
    }
  };

  const handleNotificationRequest = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      toast.error('This browser does not support push notifications.');
      return;
    }

    if (!window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      localStorage.setItem('typhoon_inapp_notifications', 'true');
      toast.info(
        'Outside-browser push requires HTTPS. Open https://staging.typhoongroup.co.in to allow browser notifications.',
        { duration: 8000 }
      );
      return;
    }

    if (Notification.permission === 'granted') {
      await requestNotificationPermission();
      toast.success('Push notifications are active!');
      return;
    }

    if (Notification.permission === 'denied') {
      toast.error(
        'Notifications are blocked in browser. Tap lock/tune icon in address bar -> Permissions -> Notifications -> Allow.',
        { duration: 8000 }
      );
      return;
    }

    try {
      const permission = await requestNotificationPermission();
      if (permission === 'granted') {
        toast.success(`Push notifications enabled for ${user?.fullName || 'you'}!`);
        await triggerSystemNotification('Typhoon Solar Notifications Active', {
          body: `Hi ${user?.fullName || 'Team Member'}, you will receive instant alerts for inquiries, milestones, and handovers.`,
        });
      } else {
        toast.error('Notifications were not allowed.');
      }
    } catch {
      toast.error('Could not request notification permission.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    toast.success('Signed out successfully');
    onClose();
    router.push('/');
  };

  // Dynamic greeting based on current time
  const getGreeting = () => {
    const hour = new Date().getHours();
    let timeGreeting = 'Good morning,';
    if (hour >= 12 && hour < 17) {
      timeGreeting = 'Good afternoon,';
    } else if (hour >= 17) {
      timeGreeting = 'Good evening,';
    }

    const rawName = user?.fullName || 'Team Member';
    const firstName = rawName.trim().split(' ')[0] || 'Team';
    return { timeGreeting, firstName };
  };

  const { timeGreeting, firstName } = getGreeting();

  // Role Configuration tailored according to user role with simple, clear labels
  const getRoleConfig = (role?: string): RoleConfig => {
    switch (role) {
      case 'SALESPERSON':
        return {
          roleTag: 'SALESPERSON',
          primaryCta: {
            label: '+ Add New Inquiry',
            path: '/inquiries/new',
          },
          metrics: { val1: 'Live', label1: 'My leads', val2: 'Active', label2: 'Follow-ups' },
          items: [
            { num: '01', title: 'My Leads', desc: 'View your customer leads & site visits', path: '/inquiries' },
            { num: '02', title: 'Add New Inquiry', desc: 'Enter new customer details & kW size', path: '/inquiries/new' },
            { num: '03', title: 'Make Quotation', desc: 'Create price quote with subsidy & BOM', path: '/quotations/new' },
            { num: '04', title: 'My Follow-ups', desc: 'Check calls and visit reminder dates', path: '/followups' },
            { num: '05', title: 'Customer Documents', desc: 'Upload light bill, Aadhaar & site photos', path: '/projects' },
            { num: '06', title: 'Payment Status', desc: 'See customer paid & pending amounts', path: '/payments?tab=due' },
          ],
        };

      case 'PORTAL_USER':
        return {
          roleTag: 'PORTAL USER',
          primaryCta: {
            label: '+ Open Portal Projects',
            path: '/portal',
          },
          metrics: { val1: 'Live', label1: 'Portal jobs', val2: 'Active', label2: 'Pending' },
          items: [
            { num: '01', title: 'Portal Projects', desc: 'KYC upload, application & portal steps', path: '/portal?tab=docs' },
            { num: '02', title: 'Enter SR Number', desc: 'Save DISCOM SR number & receipt', path: '/portal?tab=sr' },
            { num: '03', title: 'Meter File & Dates', desc: 'Upload meter file & log install date', path: '/portal?tab=meter' },
            { num: '04', title: 'Subsidy Claim', desc: 'Mark subsidy claimed & disbursed', path: '/portal?tab=subsidy' },
            { num: '05', title: 'Follow-ups', desc: 'Check reminders & pending portal tasks', path: '/followups' },
            { num: '06', title: 'All Project Files', desc: 'View customer bills, Aadhaar & agreements', path: '/projects' },
          ],
        };

      case 'MATERIAL_MANAGER':
        return {
          roleTag: 'MATERIAL MANAGER',
          primaryCta: {
            label: '+ Open Material Dispatch',
            path: '/material',
          },
          metrics: { val1: 'Live', label1: 'To dispatch', val2: 'BOM', label2: 'Ready' },
          items: [
            { num: '01', title: 'Material & Dispatch', desc: 'Prepare BOM, delivery call & unload', path: '/material' },
            { num: '02', title: 'Pending Material List', desc: 'Projects waiting for material planning', path: '/material?tab=pending' },
            { num: '03', title: 'Site Unload & Proofs', desc: 'Upload unload photos & check work', path: '/material?tab=unloaded' },
            { num: '04', title: 'Stock & Inventory', desc: 'Check available panels, inverters & items', path: '/stock' },
            { num: '05', title: 'All Projects', desc: 'View all active solar project details', path: '/projects' },
          ],
        };

      case 'FABRICATION_TEAM':
        return {
          roleTag: 'FABRICATION TEAM',
          primaryCta: {
            label: '+ My Fabrication Jobs',
            path: '/fabrication',
          },
          metrics: { val1: 'Live', label1: 'Assigned', val2: 'Site', label2: 'Queue' },
          items: [
            { num: '01', title: 'My Fabrication Jobs', desc: 'Mark arrived, upload structure photos & done', path: '/fabrication' },
            { num: '02', title: 'All Projects', desc: 'Check customer address & project details', path: '/projects' },
            { num: '03', title: 'My Follow-ups', desc: 'Log site notes & next visit date', path: '/followups' },
          ],
        };

      case 'WIRING_TEAM':
        return {
          roleTag: 'WIRING TEAM',
          primaryCta: {
            label: '+ My Wiring Jobs',
            path: '/wiring',
          },
          metrics: { val1: 'Live', label1: 'Assigned', val2: 'Site', label2: 'Queue' },
          items: [
            { num: '01', title: 'My Wiring Jobs', desc: 'Mark arrived, add serials & upload photos', path: '/wiring' },
            { num: '02', title: 'All Projects', desc: 'Check customer address & project details', path: '/projects' },
            { num: '03', title: 'My Follow-ups', desc: 'Log site notes & next visit date', path: '/followups' },
          ],
        };

      case 'INSTALLATION_TEAM':
        return {
          roleTag: 'INSTALLATION TEAM',
          primaryCta: {
            label: '+ My Installation Jobs',
            path: '/installation',
          },
          metrics: { val1: 'Live', label1: 'Site jobs', val2: 'Active', label2: 'Queue' },
          items: [
            { num: '01', title: 'My Installation Jobs', desc: 'View assigned sites & mark work done', path: '/installation' },
            { num: '02', title: 'Completed Jobs', desc: 'View finished installations & serials', path: '/installation?tab=done' },
            { num: '03', title: 'All Projects', desc: 'Check customer address & site details', path: '/projects' },
            { num: '04', title: 'My Follow-ups', desc: 'Log site notes & handover dates', path: '/followups' },
          ],
        };

      case 'ACCOUNTANT':
        return {
          roleTag: 'ACCOUNTANT',
          primaryCta: {
            label: '+ Record Payment',
            path: '/payments',
          },
          metrics: { val1: 'Live', label1: 'Ledgers', val2: 'Due', label2: 'Bills' },
          items: [
            { num: '01', title: 'All Payment Ledgers', desc: 'See paid & pending money for every project', path: '/payments' },
            { num: '02', title: 'Pending Payments', desc: 'Collect cash, UPI, cheque or NEFT', path: '/payments?tab=due' },
            { num: '03', title: 'Paid Receipts', desc: 'View completed payments & receipts', path: '/payments?tab=paid' },
            { num: '04', title: 'Payment Follow-ups', desc: 'Remind customers for due payments', path: '/followups' },
            { num: '05', title: 'All Projects', desc: 'Check quotation, bills & project documents', path: '/projects' },
            { num: '06', title: 'Office Expenses', desc: 'Track rent, utilities, travel & bills', path: '/expenses' },
          ],
        };

      case 'SERVICE_TECH':
        return {
          roleTag: 'SERVICE TECH',
          primaryCta: {
            label: '+ Open Service Tickets',
            path: '/service',
          },
          metrics: { val1: 'Live', label1: 'Tickets', val2: 'Active', label2: 'Queue' },
          items: [
            { num: '01', title: 'My Service Tickets', desc: 'View assigned complaints & resolve them', path: '/service' },
            { num: '02', title: 'Resolved Tickets', desc: 'View completed service & repair work', path: '/service?tab=resolved' },
            { num: '03', title: 'Service Follow-ups', desc: 'Check customer visit dates & notes', path: '/followups' },
            { num: '04', title: 'Add New Solar Inquiry', desc: 'Add a new solar lead from a customer', path: '/inquiries/new' },
          ],
        };

      case 'STOCK_MANAGER':
        return {
          roleTag: 'STOCK MANAGER',
          primaryCta: {
            label: '+ Manage Stock',
            path: '/stock',
          },
          metrics: { val1: 'Live', label1: 'Stock', val2: 'BOM', label2: 'Synced' },
          items: [
            { num: '01', title: 'Stock & Inventory', desc: 'Add or update panels, inverters & items', path: '/stock' },
            { num: '02', title: 'Material Planning', desc: 'See material needed for upcoming jobs', path: '/material' },
            { num: '03', title: 'All Projects', desc: 'Check project details & system sizes', path: '/projects' },
          ],
        };

      case 'ADMIN':
        return {
          roleTag: 'ADMIN PORTAL',
          primaryCta: {
            label: '+ Manage Users & Roles',
            path: '/users',
          },
          metrics: { val1: 'All', label1: 'Full access', val2: 'Live', label2: 'Control' },
          items: [
            { num: '01', title: 'Users & Roles', desc: 'Create users, assign roles & permanent IDs', path: '/users' },
            { num: '02', title: 'Office Expenses', desc: 'Track rent, utilities, travel & bills', path: '/expenses' },
            { num: '03', title: 'All Leads & Inquiries', desc: 'Assign salesperson & manage inquiries', path: '/inquiries' },
            { num: '03', title: 'Add New Inquiry', desc: 'Create a new solar customer inquiry', path: '/inquiries/new' },
            { num: '04', title: 'Team Work Tracker', desc: 'Check staff progress & delays', path: '/team' },
            { num: '05', title: 'All Projects', desc: 'View documents & stage for all projects', path: '/projects' },
            { num: '06', title: 'Portal & Subsidy', desc: 'Manage DISCOM SR, meter & subsidy steps', path: '/portal' },
            { num: '07', title: 'Material & Stock', desc: 'Manage BOM, dispatch & inventory', path: '/material' },
            { num: '08', title: 'Payments & Service', desc: 'Check ledgers, bills & service tickets', path: '/payments' },
          ],
        };

      case 'OPS_MANAGER':
      default:
        return {
          roleTag: 'OPS MANAGER',
          primaryCta: {
            label: '+ Add New Inquiry',
            path: '/inquiries/new',
          },
          metrics: { val1: 'Live', label1: 'Active', val2: 'SLA', label2: 'Follow-ups' },
          items: [
            { num: '01', title: 'All Leads & Inquiries', desc: 'Assign salesperson & track lead status', path: '/inquiries' },
            { num: '02', title: 'All Follow-ups', desc: 'See team calls, visits & due dates', path: '/followups' },
            { num: '03', title: 'Team Work Tracker', desc: 'Check staff progress & delays', path: '/team' },
            { num: '04', title: 'Make Quotation', desc: 'Create price quote & BOM', path: '/quotations/new' },
            { num: '05', title: 'Portal & Subsidy', desc: 'Check DISCOM SR, meter & subsidy steps', path: '/portal' },
            { num: '06', title: 'Material & Dispatch', desc: 'Check BOM, delivery & unload status', path: '/material' },
            { num: '07', title: 'Service Tickets', desc: 'Assign technician & track complaints', path: '/service' },
          ],
        };
    }
  };

  const baseRoleConfig = getRoleConfig(user?.role);
  const hasAfterService = baseRoleConfig.items.some((i) => i.path === '/service/new');
  const roleConfig: RoleConfig = hasAfterService
    ? baseRoleConfig
    : {
        ...baseRoleConfig,
        items: [
          ...baseRoleConfig.items,
          {
            num: String(baseRoleConfig.items.length + 1).padStart(2, '0'),
            title: 'After-Service Request',
            desc: 'Submit a repair or maintenance request',
            path: '/service/new',
          },
        ],
      };

  const roleTheme = getRoleTheme(user?.role);
  const darkColor = roleTheme.hex.cardDarkBg || roleTheme.hex.navBg || '#0B192C';
  const accentColor = roleTheme.hex.accentBg || '#F5A623';
  const tileBg = `color-mix(in srgb, ${accentColor} 14%, #ffffff)`;

  const getTileIcon = (item: MenuItem) => {
    const p = item.path.toLowerCase();
    const t = item.title.toLowerCase();
    const cls = 'w-5 h-5';

    // Settings & Profile
    if (p.includes('/profile') || t.includes('setting')) return <Settings className={cls} />;

    // After-Service & Service Tickets
    if (p.includes('/service/new') || t.includes('after-service')) return <Headphones className={cls} />;
    if (t.includes('resolved')) return <CheckCircle2 className={cls} />;
    if (p.includes('/service') || t.includes('ticket')) return <Wrench className={cls} />;

    // Follow-ups & Reminders
    if (p.includes('/followups') || t.includes('follow-up')) return <CalendarClock className={cls} />;

    // Inquiries / Leads & Quotations
    if (p.includes('/inquiries/new') || t.includes('add new')) return <PlusCircle className={cls} />;
    if (p.includes('/inquiries') || t.includes('lead')) return <PhoneCall className={cls} />;
    if (p.includes('/quotations') || t.includes('quotation')) return <FileText className={cls} />;

    // Payments & Accounts
    if (t.includes('paid receipt') || t.includes('receipt')) return <Receipt className={cls} />;
    if (t.includes('pending payment') || t.includes('due')) return <Clock className={cls} />;
    if (p.includes('/expenses') || t.includes('expense')) return <Receipt className={cls} />;
    if (p.includes('/payments') || t.includes('payment') || t.includes('ledger')) return <Wallet className={cls} />;

    // Portal & Subsidy
    if (t.includes('sr number') || p.includes('tab=sr')) return <Hash className={cls} />;
    if (t.includes('meter') || p.includes('tab=meter')) return <Gauge className={cls} />;
    if (t.includes('subsidy') || p.includes('tab=subsidy')) return <IndianRupee className={cls} />;
    if (p.includes('/portal') || t.includes('portal')) return <ShieldCheck className={cls} />;

    // Team & Users
    if (p.includes('/users') || t.includes('user')) return <Users className={cls} />;
    if (p.includes('/team') || t.includes('team')) return <Users className={cls} />;

    // Stock & Material
    if (t.includes('unload') || p.includes('tab=unloaded')) return <Truck className={cls} />;
    if (t.includes('pending material') || p.includes('tab=pending')) return <Clock className={cls} />;
    if (p.includes('/stock') || t.includes('stock')) return <Boxes className={cls} />;
    if (p.includes('/material') || t.includes('material')) return <Package className={cls} />;

    // Fabrication, Wiring & Installation
    if (t.includes('completed') || p.includes('tab=done')) return <CheckCircle2 className={cls} />;
    if (p.includes('/fabrication') || t.includes('fabrication')) return <Hammer className={cls} />;
    if (p.includes('/wiring') || t.includes('wiring')) return <Zap className={cls} />;
    if (p.includes('/installation') || t.includes('install')) return <Sun className={cls} />;

    // Project Files & Documents
    if (t.includes('document') || t.includes('file') || p === '/projects') return <FolderOpen className={cls} />;

    return <FolderOpen className={cls} />;
  };

  const getShortLabel = (title: string) => {
    const t = title.toLowerCase();
    if (t.includes('portal project')) return 'Projects';
    if (t.includes('sr number')) return 'SR Number';
    if (t.includes('meter file')) return 'Meter & Dates';
    if (t.includes('subsidy')) return 'Subsidy';
    if (t.includes('follow-up')) return 'Follow-ups';
    if (t.includes('all project files') || t === 'all projects') return 'All Files';
    if (t.includes('after-service')) return 'After-Service';
    if (t.includes('my leads')) return 'My Leads';
    if (t.includes('add new inquiry') || t.includes('add new solar')) return 'New Lead';
    if (t.includes('quotation')) return 'Quotation';
    if (t.includes('customer document')) return 'Documents';
    if (t.includes('payment status') || t.includes('all payment')) return 'Payments';
    if (t.includes('pending payment')) return 'Due Pay';
    if (t.includes('paid receipt')) return 'Receipts';
    if (t.includes('material & dispatch')) return 'Material';
    if (t.includes('pending material')) return 'Pending BOM';
    if (t.includes('unload')) return 'Unload';
    if (t.includes('stock')) return 'Stock';
    if (t.includes('fabrication')) return 'Fabrication';
    if (t.includes('wiring')) return 'Wiring';
    if (t.includes('installation')) return 'Install Jobs';
    if (t.includes('completed')) return 'Completed';
    if (t.includes('service ticket')) return 'Tickets';
    if (t.includes('resolved')) return 'Resolved';
    if (t.includes('team work')) return 'Team SLA';
    if (t.includes('all leads')) return 'All Leads';
    if (t.includes('portal & subsidy')) return 'Portal';
    return title.split(' ').slice(0, 2).join(' ');
  };

  const gridItems = [
    ...roleConfig.items,
    {
      num: '00',
      title: 'Settings',
      desc: 'My Profile & Settings',
      path: '/profile',
    },
  ];

  const greetingClean = timeGreeting.replace(',', '');

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs transition-opacity duration-300 pt-10 px-0 sm:p-4"
    >
      {/* Modal / Bottom Sheet Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-md rounded-t-[28px] sm:rounded-[28px] overflow-hidden max-h-[85vh] flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-300"
      >
        {/* Drag Handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 bg-slate-200 rounded-full" />
        </div>

        {/* Clean Header Row */}
        <div className="px-5 pt-2 pb-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              style={{ backgroundColor: darkColor }}
              className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-xs"
            >
              {roleTheme.tag}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 leading-tight truncate">
                {greetingClean}, {firstName}
              </h2>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {roleTheme.roleName} · Typhoon Solar System
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="px-5 pb-5 overflow-y-auto flex-1 space-y-5">
          {/* 4-Column Icon Tile Grid */}
          <div className="grid grid-cols-4 gap-x-2 gap-y-4 pt-1">
            {gridItems.map((item, idx) => (
              <button
                key={idx}
                onClick={() => handleItemClick(item)}
                className="flex flex-col items-center group cursor-pointer active:scale-95 transition"
              >
                <div
                  style={{ backgroundColor: tileBg, color: darkColor }}
                  className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xs group-hover:shadow-sm transition"
                >
                  {getTileIcon(item)}
                </div>
                <span className="text-[11px] font-medium text-slate-800 text-center leading-tight mt-1.5 line-clamp-2 px-0.5">
                  {getShortLabel(item.title)}
                </span>
              </button>
            ))}
          </div>

          {/* Primary Role CTA Pill */}
          <button
            onClick={() => handleNavigate(roleConfig.primaryCta.path)}
            style={{
              background: roleTheme.hex.cardDarkGradient || darkColor,
              color: '#FFFFFF',
            }}
            className="w-full hover:opacity-95 active:scale-[0.99] rounded-2xl py-3.5 px-4 font-semibold text-sm flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer"
          >
            <span>+</span>
            <span>{roleConfig.primaryCta.label.replace(/^\+\s*/, '')}</span>
          </button>

          {/* Push Notifications Card */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <Bell style={{ color: darkColor }} className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-900 block truncate">
                  Push notifications
                </span>
                <span className="text-[11px] text-slate-500 block truncate">
                  Live project SLA alerts
                </span>
              </div>
            </div>
            <button
              onClick={handleNotificationRequest}
              style={{ backgroundColor: darkColor }}
              className="px-4 py-1.5 rounded-full hover:opacity-90 text-white font-semibold text-xs shadow-xs transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              Enable
            </button>
          </div>

          {/* Sign Out Link */}
          <button
            onClick={handleLogout}
            className="w-full py-2 text-rose-600 hover:text-rose-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
