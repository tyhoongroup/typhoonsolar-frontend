'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Sidebar } from '../../components/desktop/Sidebar';
import { TopBar } from '../../components/desktop/TopBar';
import { BottomNav, NavItem } from '../../components/BottomNav';
import { MoreMenuModal } from '../../components/MoreMenuModal';
import { NotificationModal } from '../../components/NotificationModal';
import { getRoleTheme } from '@/lib/role-theme';
import { requestNotificationPermission } from '@/lib/fcm-client';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('accessToken');
    if (!storedUser || !storedToken || storedToken === 'null' || storedToken === 'undefined') {
      localStorage.clear();
      router.push('/');
      return;
    }
    try {
      setUser(JSON.parse(storedUser));
    } catch {
      localStorage.clear();
      router.push('/');
      return;
    }
    // Register FCM web push notifications
    requestNotificationPermission().catch(console.error);
  }, [router]);

  // Keep active tab in sync with current URL pathname and enforce role route protection
  useEffect(() => {
    if (pathname.includes('/portal')) {
      if (typeof window !== 'undefined' && (window.location.search.includes('tab=meter') || window.location.search.includes('tab=subsidy'))) {
        setActiveTab('meter');
      } else {
        setActiveTab('portal');
      }
    } else if (pathname.includes('/stock')) {
      setActiveTab('stock');
    } else if (pathname.includes('/material')) {
      if (typeof window !== 'undefined' && window.location.search.includes('tab=unloaded')) {
        setActiveTab('verify');
      } else {
        setActiveTab('material');
      }
    } else if (pathname.includes('/fabrication')) {
      setActiveTab('fabrication');
    } else if (pathname.includes('/wiring')) {
      setActiveTab('wiring');
    } else if (pathname.includes('/installation')) {
      if (typeof window !== 'undefined' && window.location.search.includes('tab=done')) {
        setActiveTab('serials');
      } else {
        setActiveTab('installation');
      }
    } else if (pathname.includes('/payments')) {
      if (typeof window !== 'undefined' && window.location.search.includes('tab=due')) {
        setActiveTab('payments');
      } else {
        setActiveTab('projects');
      }
    } else if (pathname === '/service/new' || pathname.startsWith('/service/new')) {
      setActiveTab('service_new');
    } else if (pathname.includes('/service')) {
      if (typeof window !== 'undefined' && window.location.search.includes('tab=open')) {
        setActiveTab('service');
      } else {
        setActiveTab('tickets');
      }
    } else if (pathname === '/projects' || pathname.startsWith('/projects/')) {
      setActiveTab('projects');
    } else if (pathname === '/followups' || pathname.startsWith('/followups')) {
      setActiveTab('followups');
    } else if (pathname === '/inquiries/new' || pathname.startsWith('/inquiries/new')) {
      setActiveTab('new_inquiry');
    } else if (pathname === '/inquiries') {
      setActiveTab('inquiries');
    } else if (pathname.includes('/inquiries')) {
      setActiveTab('inquiries');
    } else if (pathname.includes('/quotations')) {
      setActiveTab('quotations');
    } else if (pathname.includes('/users')) {
      setActiveTab('users');
    } else if (pathname.includes('/expenses')) {
      setActiveTab('expenses');
    } else if (pathname.includes('/team')) {
      setActiveTab('team');
    } else {
      setActiveTab('home');
    }

    // Role Route Protection: Prevent unauthorized roles from entering other department pages
    if (user && user.role !== 'ADMIN' && user.role !== 'OPS_MANAGER') {
      const role = user.role;
      const allowedPrefixes = ['/dashboard', '/track', '/profile', '/followups', '/inquiries/new', '/service/new', '/projects'];

      if (role === 'SALESPERSON') {
        allowedPrefixes.push('/inquiries', '/quotations', '/payments');
      } else if (role === 'PORTAL_USER') {
        allowedPrefixes.push('/portal');
      } else if (role === 'MATERIAL_MANAGER') {
        allowedPrefixes.push('/material', '/stock', '/installation', '/fabrication', '/wiring');
      } else if (role === 'STOCK_MANAGER') {
        allowedPrefixes.push('/stock', '/material');
      } else if (role === 'FABRICATION_TEAM') {
        allowedPrefixes.push('/fabrication', '/installation');
      } else if (role === 'WIRING_TEAM') {
        allowedPrefixes.push('/wiring', '/installation');
      } else if (role === 'INSTALLATION_TEAM') {
        allowedPrefixes.push('/installation', '/fabrication', '/wiring', '/material');
      } else if (role === 'ACCOUNTANT') {
        allowedPrefixes.push('/payments');
      } else if (role === 'SERVICE_TECH') {
        allowedPrefixes.push('/service');
      }

      const isAllowed = allowedPrefixes.some((prefix) => pathname.startsWith(prefix));
      if (!isAllowed) {
        router.push('/dashboard');
      }
    }
  }, [pathname, user, router]);

  const handleSignOut = () => {
    localStorage.clear();
    router.push('/');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-typhoon-sand flex items-center justify-center text-xs text-typhoon-muted">
        Loading Typhoon Solar...
      </div>
    );
  }

  // Role-specific navigation items matching each user type's operational responsibilities
  const getNavItems = (): { mobile: NavItem[]; desktop: any[] } => {
    const role = user.role;

    if (role === 'SALESPERSON') {
      return {
        mobile: [
          { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
          { id: 'inquiries', label: 'Leads', iconName: 'inquiries', href: '/inquiries' },
          { id: 'quotations', label: 'Quote', iconName: 'portal', href: '/quotations/new' },
          { id: 'new_inquiry', label: 'Inquiry', iconName: 'visits', href: '/inquiries/new' },
          { id: 'more', label: 'More', iconName: 'more', href: '#more' },
        ],
        desktop: [
          { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
          { id: 'inquiries', label: 'My Leads', iconName: 'inquiries' },
          { id: 'quotations', label: 'Quotation & BOM', iconName: 'portal' },
          { id: 'projects', label: 'Deals & Docs', iconName: 'portal' },
          { id: 'followups', label: 'Follow-ups', iconName: 'team' },
          { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
          { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
        ],
      };
    }

    if (role === 'PORTAL_USER') {
      return {
        mobile: [
          { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
          { id: 'portal', label: 'Portal', iconName: 'portal', href: '/portal' },
          { id: 'new_inquiry', label: 'Inquiry', iconName: 'inquiries', href: '/inquiries/new' },
          { id: 'more', label: 'More', iconName: 'more', href: '#more' },
        ],
        desktop: [
          { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
          { id: 'portal', label: 'Portal Projects', iconName: 'portal' },
          { id: 'meter', label: 'CEI & Subsidy', iconName: 'portal' },
          { id: 'projects', label: 'All Projects', iconName: 'portal' },
          { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
          { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
        ],
      };
    }

    if (role === 'MATERIAL_MANAGER') {
      return {
        mobile: [
          { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
          { id: 'material', label: 'Material', iconName: 'material', href: '/material' },
          { id: 'new_inquiry', label: 'Inquiry', iconName: 'inquiries', href: '/inquiries/new' },
          { id: 'more', label: 'More', iconName: 'more', href: '#more' },
        ],
        desktop: [
          { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
          { id: 'material', label: 'Material & Challan', iconName: 'material' },
          { id: 'verify', label: 'Unloaded & Proofs', iconName: 'material' },
          { id: 'stock', label: 'Stock & Inventory', iconName: 'stock' },
          { id: 'projects', label: 'All Projects', iconName: 'portal' },
          { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
          { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
        ],
      };
    }

    if (role === 'FABRICATION_TEAM') {
      return {
        mobile: [
          { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
          { id: 'fabrication', label: 'Fabrication', iconName: 'installation', href: '/fabrication' },
          { id: 'new_inquiry', label: 'Inquiry', iconName: 'inquiries', href: '/inquiries/new' },
          { id: 'more', label: 'More', iconName: 'more', href: '#more' },
        ],
        desktop: [
          { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
          { id: 'fabrication', label: 'Fabrication Jobs', iconName: 'install' },
          { id: 'projects', label: 'All Projects', iconName: 'portal' },
          { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
          { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
        ],
      };
    }

    if (role === 'WIRING_TEAM') {
      return {
        mobile: [
          { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
          { id: 'wiring', label: 'Wiring', iconName: 'installation', href: '/wiring' },
          { id: 'new_inquiry', label: 'Inquiry', iconName: 'inquiries', href: '/inquiries/new' },
          { id: 'more', label: 'More', iconName: 'more', href: '#more' },
        ],
        desktop: [
          { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
          { id: 'wiring', label: 'Wiring Jobs', iconName: 'install' },
          { id: 'projects', label: 'All Projects', iconName: 'portal' },
          { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
          { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
        ],
      };
    }

    if (role === 'INSTALLATION_TEAM') {
      return {
        mobile: [
          { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
          { id: 'installation', label: 'Jobs', iconName: 'installation', href: '/installation' },
          { id: 'new_inquiry', label: 'Inquiry', iconName: 'inquiries', href: '/inquiries/new' },
          { id: 'more', label: 'More', iconName: 'more', href: '#more' },
        ],
        desktop: [
          { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
          { id: 'installation', label: 'Installation Jobs', iconName: 'install' },
          { id: 'serials', label: 'Completed Jobs', iconName: 'install' },
          { id: 'projects', label: 'All Projects', iconName: 'portal' },
          { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
          { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
        ],
      };
    }

    if (role === 'ACCOUNTANT') {
      return {
        mobile: [
          { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
          { id: 'payments', label: 'Ledgers', iconName: 'payments', href: '/payments' },
          { id: 'new_inquiry', label: 'Inquiry', iconName: 'inquiries', href: '/inquiries/new' },
          { id: 'more', label: 'More', iconName: 'more', href: '#more' },
        ],
        desktop: [
          { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
          { id: 'payments', label: 'Payment Ledgers', iconName: 'accounts' },
          { id: 'expenses', label: 'Office Expenses', iconName: 'accounts' },
          { id: 'accounts', label: 'Bill Filing & Invoices', iconName: 'accounts' },
          { id: 'projects', label: 'All Projects', iconName: 'portal' },
          { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
          { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
        ],
      };
    }

    if (role === 'STOCK_MANAGER') {
      return {
        mobile: [
          { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
          { id: 'stock', label: 'Stock', iconName: 'stock', href: '/stock' },
          { id: 'material', label: 'Material', iconName: 'material', href: '/material' },
          { id: 'new_inquiry', label: 'Inquiry', iconName: 'inquiries', href: '/inquiries/new' },
          { id: 'more', label: 'More', iconName: 'more', href: '#more' },
        ],
        desktop: [
          { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
          { id: 'stock', label: 'Stock & Inventory', iconName: 'stock' },
          { id: 'material', label: 'Material Planning', iconName: 'material' },
          { id: 'projects', label: 'All Projects', iconName: 'portal' },
          { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
          { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
        ],
      };
    }

    if (role === 'SERVICE_TECH') {
      return {
        mobile: [
          { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
          { id: 'tickets', label: 'Tickets', iconName: 'tickets', href: '/service' },
          { id: 'new_inquiry', label: 'Inquiry', iconName: 'inquiries', href: '/inquiries/new' },
          { id: 'more', label: 'More', iconName: 'more', href: '#more' },
        ],
        desktop: [
          { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
          { id: 'tickets', label: 'Service Tickets', iconName: 'service' },
          { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
          { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
        ],
      };
    }

    if (role === 'ADMIN') {
      return {
        mobile: [
          { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
          { id: 'users', label: 'Users', iconName: 'team', href: '/users' },
          { id: 'inquiries', label: 'Leads', iconName: 'inquiries', href: '/inquiries' },
          { id: 'new_inquiry', label: 'Inquiry', iconName: 'jobs', href: '/inquiries/new' },
          { id: 'more', label: 'More', iconName: 'more', href: '#more' },
        ],
        desktop: [
          { id: 'dashboard', label: 'Admin Portal', iconName: 'dashboard' },
          { id: 'users', label: 'Users & Access', iconName: 'team' },
          { id: 'expenses', label: 'Office Expenses', iconName: 'accounts' },
          { id: 'pipeline', label: 'Inquiries & Projects', iconName: 'inquiries' },
          { id: 'team', label: 'Team & Follow-ups', iconName: 'team' },
          { id: 'followups', label: 'All Follow-ups', iconName: 'portal' },
          { id: 'projects', label: 'All Projects', iconName: 'portal' },
          { id: 'quotations', label: 'Quotations & BOM', iconName: 'portal' },
          { id: 'portal', label: 'Portal & Subsidy', iconName: 'portal' },
          { id: 'material', label: 'Material & Challan', iconName: 'material' },
          { id: 'stock', label: 'Stock & Inventory', iconName: 'stock' },
          { id: 'installation', label: 'Site Installation', iconName: 'install' },
          { id: 'payments', label: 'Accounts & Ledgers', iconName: 'accounts' },
          { id: 'tickets', label: 'Service Tickets', iconName: 'service' },
          { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
          { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
        ],
      };
    }

    // Default: Operations Manager
    return {
      mobile: [
        { id: 'home', label: 'Home', iconName: 'home', href: '/dashboard' },
        { id: 'inquiries', label: 'Leads', iconName: 'inquiries', href: '/inquiries' },
        { id: 'team', label: 'Team', iconName: 'visits', href: '/team' },
        { id: 'new_inquiry', label: 'Inquiry', iconName: 'jobs', href: '/inquiries/new' },
        { id: 'more', label: 'More', iconName: 'more', href: '#more' },
      ],
      desktop: [
        { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
        { id: 'pipeline', label: 'Inquiries & Projects', iconName: 'inquiries' },
        { id: 'team', label: 'Team & Follow-ups', iconName: 'team' },
        { id: 'followups', label: 'All Follow-ups', iconName: 'portal' },
        { id: 'projects', label: 'All Projects', iconName: 'portal' },
        { id: 'quotations', label: 'Quotations & BOM', iconName: 'portal' },
        { id: 'portal', label: 'Portal & Subsidy', iconName: 'portal' },
        { id: 'material', label: 'Material & Challan', iconName: 'material' },
        { id: 'stock', label: 'Stock & Inventory', iconName: 'stock' },
        { id: 'installation', label: 'Site Installation', iconName: 'install' },
        { id: 'payments', label: 'Accounts & Ledgers', iconName: 'accounts' },
        { id: 'tickets', label: 'Service Tickets', iconName: 'service' },
        { id: 'new_inquiry', label: 'Public Inquiry', iconName: 'inquiries' },
        { id: 'service_new', label: 'After-Service Inquiry', iconName: 'service' },
      ],
    };
  };

  const nav = getNavItems();

  const getMobileActiveTab = (): string => {
    const mobileIds = new Set(nav.mobile.map((item) => item.id));
    if (mobileIds.has(activeTab)) return activeTab;

    const fallbackMap: Record<string, string> = {
      meter: 'portal',
      subsidy: 'portal',
      sr: 'portal',
      verify: 'material',
      unload: 'material',
      planning: 'material',
      serials: 'installation',
      checklist: 'installation',
      jobs: 'installation',
      accounts: 'payments',
      milestones: 'payments',
      service: 'tickets',
      pipeline: 'inquiries',
    };

    if (pathname.includes('/payments') && mobileIds.has('payments')) {
      return 'payments';
    }
    const mapped = fallbackMap[activeTab];
    if (mapped && mobileIds.has(mapped)) return mapped;
    if (pathname !== '/dashboard' && mobileIds.has('more')) return 'more';
    return 'home';
  };

  const mobileActiveTab = getMobileActiveTab();

  const handleNavSelect = (id: string) => {
    if (id === 'more') {
      setIsMoreOpen(true);
      return;
    }
    setActiveTab(id);
    if (id === 'home' || id === 'dashboard') router.push('/dashboard');
    else if (id === 'new_inquiry') router.push('/inquiries/new');
    else if (id === 'pipeline' || id === 'inquiries') router.push('/inquiries');
    else if (id === 'followups' || id === 'visits') router.push('/followups');
    else if (id === 'projects') router.push('/projects');
    else if (id === 'quotations') router.push('/quotations/new');
    else if (id === 'meter' || id === 'subsidy') router.push('/portal?tab=meter');
    else if (id === 'portal' || id === 'sr') router.push('/portal');
    else if (id === 'verify' || id === 'unload') router.push('/material?tab=unloaded');
    else if (id === 'stock') router.push('/stock');
    else if (id === 'material' || id === 'planning') router.push('/material');
    else if (id === 'fabrication') router.push('/fabrication');
    else if (id === 'wiring') router.push('/wiring');
    else if (id === 'serials' || id === 'checklist') router.push('/installation?tab=done');
    else if (id === 'installation' || id === 'jobs') router.push('/installation');
    else if (id === 'payments' || id === 'milestones') router.push('/payments?tab=due');
    else if (id === 'accounts') router.push('/payments');
    else if (id === 'users') router.push('/users');
    else if (id === 'expenses') router.push('/expenses');
    else if (id === 'team') router.push('/team');
    else if (id === 'service_new') router.push('/service/new');
    else if (id === 'service') router.push('/service?tab=open');
    else if (id === 'tickets') router.push('/service');
    else router.push('/dashboard');
  };

  const theme = getRoleTheme(user?.role);

  return (
    <div
      style={
        {
          backgroundColor: theme.hex.lightBg,
          '--role-light-bg': theme.hex.lightBg,
          '--role-dark-bg': theme.hex.cardDarkBg || '#0E2038',
          '--role-accent': theme.hex.accentBg,
          '--role-accent-text': theme.hex.accentTextColor,
          '--role-border': theme.hex.headerBorder || theme.hex.lightBorder,
        } as React.CSSProperties
      }
      className="min-h-screen w-full overflow-x-hidden"
    >
      {/* 1. DESKTOP VIEW (Screens >= 1024px) */}
      <div className="hidden lg:flex min-h-screen w-full">
        <Sidebar
          roleName={user.role}
          activeItem={activeTab}
          menuItems={nav.desktop}
          onSelect={handleNavSelect}
          onSignOut={handleSignOut}
        />

        <div
          style={{ backgroundColor: theme.hex.lightBg }}
          className="flex-1 ml-[240px] min-w-0 flex flex-col min-h-screen"
        >
          <TopBar
            roleName={user.role}
            userName={user.fullName}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onBellClick={() => setIsNotifOpen(true)}
          />
          <main className="desktop-main p-6 xl:p-8 max-w-[1360px] w-full mx-auto flex-1">
            {pathname !== '/dashboard' && (
              <nav
                aria-label="Breadcrumb"
                className="hidden lg:flex items-center gap-1.5 text-xs mb-4 px-1 flex-wrap"
              >
                <button
                  type="button"
                  onClick={() => router.push('/dashboard')}
                  className="text-typhoon-muted hover:text-typhoon-navy font-medium transition cursor-pointer"
                >
                  Dashboard
                </button>
                {(() => {
                  const segments = pathname.split('/').filter(Boolean);
                  const labelMap: Record<string, string> = {
                    inquiries: 'Inquiries',
                    projects: 'Projects',
                    portal: 'Portal Projects',
                    material: 'Material Planning',
                    fabrication: 'Fabrication',
                    wiring: 'Wiring',
                    installation: 'Installation',
                    payments: 'Payments & Billing',
                    service: 'Service Tickets',
                    stock: 'Stock & Inventory',
                    quotations: 'Quotations',
                    followups: 'Follow-ups',
                    users: 'Users & Access',
                    expenses: 'Office Expenses',
                    team: 'Team',
                    documents: 'Documents',
                    assign: 'Assign',
                    'deal-closed': 'Close Deal',
                    'site-visit': 'Site Visit',
                    'log-call': 'Log Call',
                    new: 'New',
                    preview: 'Preview',
                  };
                  return segments.map((seg, idx) => {
                    const href = '/' + segments.slice(0, idx + 1).join('/');
                    const isLast = idx === segments.length - 1;
                    const label = labelMap[seg] || decodeURIComponent(seg);
                    // Skip redundant "projects" segment when preceded by portal/material/fabrication/wiring/installation/payments
                    if (seg === 'projects' && idx > 0) return null;
                    return (
                      <React.Fragment key={href}>
                        <span className="text-typhoon-muted/60">/</span>
                        {isLast ? (
                          <span
                            style={{ color: theme.hex.cardDarkBg || '#0E2038' }}
                            className="font-semibold"
                          >
                            {label}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => router.push(href)}
                            className="text-typhoon-muted hover:text-typhoon-navy font-medium transition cursor-pointer"
                          >
                            {label}
                          </button>
                        )}
                      </React.Fragment>
                    );
                  });
                })()}
              </nav>
            )}
            {children}
          </main>
        </div>
      </div>

      {/* 2. MOBILE VIEW (Screens < 1024px) */}
      <div
        style={{
          backgroundColor: theme.hex.lightBg,
          color: theme.hex.cardDarkBg,
        }}
        className="lg:hidden w-full min-h-screen pb-24 relative overflow-x-hidden font-sans"
      >
        {children}
        <BottomNav
          role={user.role}
          items={nav.mobile}
          activeId={mobileActiveTab}
          onTabChange={handleNavSelect}
          onMoreClick={() => setIsMoreOpen(true)}
        />
        <MoreMenuModal
          isOpen={isMoreOpen}
          onClose={() => setIsMoreOpen(false)}
          user={user}
        />
      </div>

      <NotificationModal
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
      />
    </div>
  );
}
