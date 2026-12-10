'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '../../../components/Header';
import { PriorityCard } from '../../../components/PriorityCard';
import { UpNextList, UpNextItem } from '../../../components/UpNextList';
import { MainButton } from '../../../components/MainButton';
import { DataTable, DataRowItem } from '../../../components/desktop/DataTable';
import { SidePanel } from '../../../components/desktop/SidePanel';
import {
  Users,
  PhoneCall,
  Camera,
  FileText,
  Clock,
  Package,
  Plus,
  Send,
  Upload,
  CheckCircle2,
  AlertTriangle,
  IndianRupee,
  Layers,
  ArrowRight,
  Briefcase,
  CheckSquare,
  Phone,
  Sun,
  Wrench,
  Wallet,
  Truck,
  Scan,
  Receipt,
} from 'lucide-react';

import { getRoleTheme } from '../../../lib/role-theme';

function formatStageLabel(stage?: string): string {
  switch (stage) {
    case 'INQUIRY_RECEIVED':
      return 'New Lead';
    case 'SITE_VISIT_PLANNED':
      return 'Site Visit';
    case 'QUOTATION_SENT':
      return 'Quote Sent';
    case 'DEAL_CLOSED':
      return 'Deal Closed';
    case 'GOVT_DOCS_SUBMITTED':
      return 'Docs Filed';
    case 'SR_NUMBER_ISSUED':
      return 'SR Issued';
    case 'MATERIAL_PLANNED':
      return 'BOM Ready';
    case 'MATERIAL_UNLOADED':
      return 'Unloaded';
    case 'INSTALLATION_DONE':
      return 'Installed';
    case 'METER_FILE_SUBMITTED':
      return 'Meter Filed';
    case 'METER_STARTED':
      return 'Meter Live';
    case 'SUBSIDY_CLAIMED':
      return 'Claimed';
    case 'SUBSIDY_DISBURSED':
      return 'Disbursed';
    case 'SUBSIDY_RECEIVED':
      return 'Received';
    case 'COMPLETED':
      return 'Completed';
    default:
      return 'Active';
  }
}

function MobileTabs({
  tabs,
  active,
  onChange,
  role,
}: {
  tabs: Array<{ id: string; label: string }>;
  active: string;
  onChange: (id: string) => void;
  role: string;
}) {
  const theme = getRoleTheme(role);
  const darkBg = theme.hex.cardDarkBg || theme.hex.navBg || '#0B192C';
  return (
    <div className="px-3.5 mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
      {tabs.map((t) => {
        const isActive = active === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            style={
              isActive
                ? { backgroundColor: darkBg, color: '#FFFFFF' }
                : { backgroundColor: '#FFFFFF', color: darkBg }
            }
            className={`px-3.5 py-2 rounded-full text-[11px] font-semibold whitespace-nowrap border transition cursor-pointer shrink-0 ${
              isActive ? 'border-transparent shadow-xs' : 'border-black/10 opacity-80 hover:opacity-100'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [mobileTab, setMobileTab] = useState<string>('default');
  const [liveInquiries, setLiveInquiries] = useState<any[]>([]);
  const [liveFollowups, setLiveFollowups] = useState<any[]>([]);
  const [liveServiceTickets, setLiveServiceTickets] = useState<any[]>([]);
  const [liveMaterialQueue, setLiveMaterialQueue] = useState<any[]>([]);
  const [liveInventory, setLiveInventory] = useState<any[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    const parsedUser = stored ? JSON.parse(stored) : null;
    if (parsedUser) setUser(parsedUser);

    const token = localStorage.getItem('accessToken');
    if (token) {
      fetch('/api/v1/inquiries', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          const list = Array.isArray(data) ? data : (data?.data || []);
          setLiveInquiries(Array.isArray(list) ? list : []);
        })
        .catch(() => setLiveInquiries([]));

      fetch('/api/v1/followups', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          const list = Array.isArray(data) ? data : (data?.data || []);
          setLiveFollowups(Array.isArray(list) ? list : []);
        })
        .catch(() => setLiveFollowups([]));

      if (parsedUser?.role === 'OPS_MANAGER' || parsedUser?.role === 'ADMIN') {
        fetch('/api/v1/service/tickets', {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => (res.ok ? res.json() : []))
          .then((data) => {
            const list = Array.isArray(data) ? data : (data?.data || []);
            setLiveServiceTickets(Array.isArray(list) ? list : []);
          })
          .catch(() => setLiveServiceTickets([]));
      }

      if (parsedUser?.role === 'MATERIAL_MANAGER') {
        fetch('/api/v1/material/queue', {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => (res.ok ? res.json() : []))
          .then((data) => {
            const list = Array.isArray(data) ? data : (data?.data || []);
            setLiveMaterialQueue(Array.isArray(list) ? list : []);
          })
          .catch(() => setLiveMaterialQueue([]));
      }

      if (parsedUser?.role === 'STOCK_MANAGER') {
        fetch('/api/v1/inventory', {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => (res.ok ? res.json() : []))
          .then((data) => {
            const list = Array.isArray(data) ? data : (data?.data || []);
            setLiveInventory(Array.isArray(list) ? list : []);
          })
          .catch(() => setLiveInventory([]));
      }
    }
  }, []);

  if (!user) return null;

  // =========================================================================
  // 1. OPERATIONS MANAGER / ADMIN
  // =========================================================================
  if (user.role === 'OPS_MANAGER' || user.role === 'ADMIN') {
    const salesInquiries = liveInquiries.filter(
      (i: any) => !String(i.followupId || '').startsWith('F-SVC-')
    );
    const unassignedSales = salesInquiries.filter(
      (i: any) => !i.assignedSalespersonId && !i.assignedSalesperson
    );
    const unassignedService = liveServiceTickets.filter(
      (t: any) => !t.assignedTechnicianId && t.status !== 'RESOLVED'
    );
    const urgentInquiries = salesInquiries.filter((i: any) => i.isUrgent);
    const overdueFollowups = liveFollowups.filter((f: any) => {
      if (f.status === 'DONE') return false;
      if (!f.committedDate) return false;
      return new Date(f.committedDate) < new Date();
    });

    const todayPriority = urgentInquiries[0] || unassignedSales[0] || salesInquiries[0];
    const firstUnassigned = unassignedSales[0];
    const targetAssignId = firstUnassigned?.followupId || firstUnassigned?.id || todayPriority?.followupId || todayPriority?.id || 'F-1024';

    const opsActiveTab = ['sales', 'service', 'sla'].includes(mobileTab)
      ? mobileTab
      : salesInquiries.length > 0
      ? 'sales'
      : liveServiceTickets.length > 0
      ? 'service'
      : 'sla';

    const opsSalesItems: UpNextItem[] = salesInquiries.slice(0, 8).map((inq: any, idx: number) => ({
      id: String(idx + 1),
      icon: inq.isUrgent ? (
        <PhoneCall className="w-4 h-4 text-rose-600" />
      ) : (
        <FileText className="w-4 h-4 text-amber-600" />
      ),
      title: `${inq.followupId || inq.id} · ${inq.customerName}`,
      subtitle: `${inq.requestedKw} kW · ${inq.city || 'Vadodara'} · ${inq.assignedSalesperson?.fullName || 'Unassigned'}`,
      badgeText: inq.isUrgent ? 'Urgent' : !inq.assignedSalespersonId ? 'Assign' : formatStageLabel(inq.currentStage),
      badgeType: inq.isUrgent ? 'due' : !inq.assignedSalespersonId ? 'urgent' : 'active',
      onClick: () =>
        router.push(
          !inq.assignedSalespersonId
            ? `/inquiries/${inq.followupId || inq.id}/assign`
            : inq.currentStage === 'DEAL_CLOSED'
            ? `/projects/${inq.followupId || inq.id}`
            : `/inquiries/${inq.followupId || inq.id}`
        ),
    }));

    const opsServiceItems: UpNextItem[] = liveServiceTickets.slice(0, 8).map((t: any) => ({
      id: t.ticketNo || t.id,
      icon: <Wrench className="w-4 h-4 text-emerald-700" />,
      title: `${t.ticketNo} · ${t.inquiry?.customerName || 'Customer'}`,
      subtitle: `${t.issueType || 'Service Request'} · ${t.assignedTechnician?.fullName || 'Unassigned'}`,
      badgeText: t.status === 'RESOLVED' ? 'Done' : !t.assignedTechnicianId ? 'Assign Tech' : 'Assigned',
      badgeType: t.status === 'RESOLVED' ? 'docs' : !t.assignedTechnicianId ? 'urgent' : 'today',
      onClick: () =>
        router.push(!t.assignedTechnicianId ? `/service/assign/${t.ticketNo}` : '/service'),
    }));

    const opsSlaItems: UpNextItem[] = overdueFollowups.slice(0, 8).map((f: any, idx: number) => ({
      id: f.id || String(idx),
      icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
      title: `${f.inquiry?.followupId || ''} · ${f.inquiry?.customerName || 'Follow-up'}`,
      subtitle: f.description || 'Committed follow-up date passed',
      badgeText: 'Delayed',
      badgeType: 'urgent',
      onClick: () =>
        router.push(f.inquiry?.followupId ? `/inquiries/${f.inquiry.followupId}` : '/followups'),
    }));

    const mobileUpNext: UpNextItem[] =
      opsActiveTab === 'service'
        ? opsServiceItems
        : opsActiveTab === 'sla'
        ? opsSlaItems
        : opsSalesItems;

    // Desktop Data Table Rows
    const liveDesktopRows: DataRowItem[] = salesInquiries.map((inq: any) => ({
      id: inq.followupId || inq.id,
      icon: inq.isUrgent ? (
        <PhoneCall className="w-4 h-4 text-rose-600" />
      ) : (
        <FileText className="w-4 h-4 text-emerald-600" />
      ),
      title: `${inq.followupId || inq.id} · ${inq.customerName}`,
      subtitle: `${inq.requestedKw} kW · ${inq.meterPhase || 'Single Phase'} · ${inq.city || inq.address} · Assigned to ${inq.assignedSalesperson?.fullName || 'Unassigned'}`,
      badgeText: inq.isUrgent ? 'Urgent' : formatStageLabel(inq.currentStage),
      badgeStyle: inq.isUrgent
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200',
    }));

    const desktopTableRows: DataRowItem[] = liveDesktopRows;

    const filterChips = [
      { id: 'all', label: `All Inquiries (${salesInquiries.length})` },
    ];

    const filteredRows = activeFilter === 'all'
      ? desktopTableRows
      : desktopTableRows.filter(r => r.badgeText.toLowerCase().includes(activeFilter));

    return (
      <div>
        {/* ================================================================ */}
        {/* DESKTOP LAYOUT (Web Screen Layout - Follows Web layout guide@2x)  */}
        {/* ================================================================ */}
        <div className="hidden lg:block space-y-6">
          {/* Item 3: Page Header (Serif title, short subtitle, Gold Action button on right) */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-[#0F172A] tracking-tight">
                {user.role === 'ADMIN' ? 'Admin Portal' : 'Operations Overview'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {user.role === 'ADMIN'
                  ? 'Full system access · Manage users, permanent IDs, roles and all departments'
                  : `${salesInquiries.length} active solar inquiries · ${liveServiceTickets.length} service tickets`}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              {user.role === 'ADMIN' && (
                <button
                  onClick={() => router.push('/users')}
                  className="bg-white text-[#0F172A] border border-[#E2E8F0] font-semibold px-4 py-2.5 rounded-xl text-xs hover:bg-slate-50 transition shadow-2xs flex items-center gap-2 cursor-pointer"
                >
                  <Users className="w-4 h-4 text-[#2563EB]" />
                  <span>Users &amp; Roles</span>
                </button>
              )}
              <button
                onClick={() => router.push('/inquiries/new')}
                className={
                  user.role === 'ADMIN'
                    ? 'bg-[#2563EB] text-white font-semibold px-5 py-2.5 rounded-xl text-xs hover:bg-[#1D4ED8] transition shadow-soft flex items-center gap-2 cursor-pointer'
                    : 'bg-typhoon-gold text-typhoon-navy font-bold px-5 py-2.5 rounded-xl text-xs hover:bg-typhoon-gold-dark transition shadow-soft flex items-center gap-2 cursor-pointer'
                }
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Add New Inquiry</span>
              </button>
            </div>
          </div>

          {user.role === 'ADMIN' && (
            <div className="grid grid-cols-6 gap-3">
              {[
                { label: 'Users & IDs', sub: 'Manage staff & roles', path: '/users', accent: 'text-[#2563EB] bg-blue-50' },
                { label: 'Leads & Visits', sub: 'Sales pipeline', path: '/inquiries', accent: 'text-amber-600 bg-amber-50' },
                { label: 'Portal & Subsidy', sub: 'SR, meter & claim', path: '/portal', accent: 'text-teal-600 bg-teal-50' },
                { label: 'Material & Stock', sub: 'BOM & inventory', path: '/material', accent: 'text-sky-600 bg-sky-50' },
                { label: 'Site & Install', sub: 'Fab, wiring & site', path: '/installation', accent: 'text-indigo-600 bg-indigo-50' },
                { label: 'Accounts & Service', sub: 'Ledgers & tickets', path: '/payments', accent: 'text-emerald-600 bg-emerald-50' },
              ].map((card) => (
                <button
                  key={card.path}
                  type="button"
                  onClick={() => router.push(card.path)}
                  className="bg-white border border-[#E2E8F0] hover:border-[#2563EB]/40 rounded-2xl p-3.5 text-left transition shadow-2xs hover:shadow-sm cursor-pointer group"
                >
                  <div className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold mb-1.5 ${card.accent}`}>
                    Open
                  </div>
                  <p className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition">
                    {card.label}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{card.sub}</p>
                </button>
              ))}
            </div>
          )}

          {/* Main 2-Column Area (Item 5: Main Table on Left, Item 6: Side Panel on Right) */}
          <div className="grid grid-cols-12 gap-6 items-start">
            {/* Left 8 Cols: Main Data Table */}
            <div className="col-span-8">
              <DataTable
                filterChips={filterChips}
                activeChip={activeFilter}
                onChipSelect={setActiveFilter}
                items={filteredRows}
                onRowClick={(id) => router.push(`/inquiries/${id}`)}
              />
            </div>

            {/* Right 4 Cols: Side Panel (Navy priority card + today's team follow-ups) */}
            <div className="col-span-4">
              <SidePanel
                priorityTask={{
                  title: unassignedService.length > 0
                    ? `Assign Tech · ${unassignedService[0].ticketNo}`
                    : todayPriority
                    ? `${todayPriority.followupId || todayPriority.id} · ${todayPriority.customerName}`
                    : 'All Inquiries Up to Date',
                  subtitle: unassignedService.length > 0
                    ? `${unassignedService[0].inquiry?.customerName || 'Customer'} · ${unassignedService[0].issueType || 'After-Service'}`
                    : todayPriority
                    ? `${todayPriority.requestedKw} kW · ${todayPriority.city || 'Vadodara'} · ${formatStageLabel(todayPriority.currentStage)}`
                    : 'No pending escalations or unassigned tickets',
                  badgeText: unassignedService.length > 0 ? 'SERVICE' : todayPriority?.isUrgent ? 'URGENT' : 'LIVE',
                  onClick: () =>
                    router.push(
                      unassignedService.length > 0
                        ? `/service/assign/${unassignedService[0].ticketNo}`
                        : todayPriority
                        ? `/inquiries/${todayPriority.followupId || todayPriority.id}`
                        : '/inquiries'
                    ),
                }}
                teamStatuses={
                  liveFollowups.length > 0
                    ? liveFollowups.slice(0, 4).map((f: any, idx: number) => {
                        const isOver = f.status !== 'DONE' && f.committedDate && new Date(f.committedDate) < new Date();
                        return {
                          id: f.id || String(idx),
                          salespersonName: f.createdBy?.fullName || 'Team Member',
                          role: formatStageLabel(f.inquiry?.currentStage || 'ACTIVE'),
                          customerName: f.inquiry?.customerName || 'Customer',
                          inquiryCode: f.inquiry?.followupId || '',
                          statusText: f.status === 'DONE' ? 'Done' : isOver ? 'Overdue' : 'Scheduled',
                          isOverdue: Boolean(isOver),
                          notes: f.description || 'Follow-up scheduled',
                          committedDate: f.committedDate ? new Date(f.committedDate).toLocaleDateString('en-IN') : 'Today',
                        };
                      })
                    : [
                        {
                          id: 'empty-followup',
                          name: 'No Pending Follow-ups',
                          role: 'Live',
                          statusText: 'All caught up',
                          isOverdue: false,
                        },
                      ]
                }
                onMemberClick={() => router.push('/team')}
              />
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* MOBILE LAYOUT                                                    */}
        {/* ================================================================ */}
        <div className="lg:hidden pb-28">
          <Header
            role={user.role}
            initials={user.role === 'ADMIN' ? 'AD' : 'OM'}
            roleTitle={user.role === 'ADMIN' ? 'Admin Portal' : 'Ops Manager'}
            subtitle={user.role === 'ADMIN' ? 'Users, permissions & all operations' : 'Jobs, teams and approvals'}
          />

          <PriorityCard
            role={user.role}
            icon={<Briefcase className="w-4 h-4" />}
            title={
              unassignedService.length > 0
                ? `Assign Tech · ${unassignedService[0].ticketNo}`
                : todayPriority
                ? `${todayPriority.isUrgent ? 'Urgent · ' : ''}${todayPriority.followupId || todayPriority.id}`
                : 'No Pending Tasks'
            }
            subtitle={
              unassignedService.length > 0
                ? `${unassignedService[0].inquiry?.customerName || 'Customer'} · ${unassignedService[0].issueType || 'After-Service'}`
                : todayPriority
                ? `${todayPriority.customerName} · ${todayPriority.requestedKw} kW · ${todayPriority.city || 'Vadodara'}`
                : 'All leads and tickets are up to date'
            }
            badgeText={unassignedService.length > 0 ? 'Service' : 'Today'}
            onClick={() =>
              router.push(
                unassignedService.length > 0
                  ? `/service/assign/${unassignedService[0].ticketNo}`
                  : todayPriority
                  ? `/inquiries/${todayPriority.followupId || todayPriority.id}`
                  : '/inquiries'
              )
            }
          />

          <MobileTabs
            role={user.role}
            active={opsActiveTab}
            onChange={setMobileTab}
            tabs={[
              { id: 'sales', label: `New Leads (${salesInquiries.length})` },
              { id: 'service', label: `Service (${liveServiceTickets.length})` },
              { id: 'sla', label: `Delayed (${overdueFollowups.length})` },
            ]}
          />

          {mobileUpNext.length > 0 ? (
            <UpNextList
              role={user.role}
              title={
                opsActiveTab === 'service'
                  ? 'AFTER-SERVICE TICKETS'
                  : opsActiveTab === 'sla'
                  ? 'DELAYED WORK'
                  : 'SALES LEADS'
              }
              items={mobileUpNext}
            />
          ) : (
            <div className="mx-3.5 mt-3 p-5 bg-white rounded-2xl border border-black/5 text-center text-xs text-typhoon-muted">
              Nothing pending in this tab.
            </div>
          )}

          <div className="px-3.5 mt-3 space-y-2">
            {user.role === 'ADMIN' && (
              <button
                onClick={() => router.push('/users')}
                className="w-full bg-[#0F172A] hover:bg-slate-800 text-white font-semibold py-3.5 px-4 rounded-2xl text-xs sm:text-sm shadow-soft transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
              >
                <Users className="w-4 h-4" />
                <span>Manage Users &amp; Roles</span>
              </button>
            )}
            <button
              onClick={() => router.push(`/inquiries/${targetAssignId}/assign`)}
              className={
                user.role === 'ADMIN'
                  ? 'w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold py-3.5 px-4 rounded-2xl text-xs sm:text-sm shadow-soft transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]'
                  : 'w-full bg-[#6366F1] hover:bg-indigo-600 text-white font-semibold py-3.5 px-4 rounded-2xl text-xs sm:text-sm shadow-soft transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]'
              }
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Assign Salesperson</span>
            </button>

            <button
              onClick={() => router.push('/inquiries/new')}
              className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-gray-50 border border-gray-200 text-[#111827] font-semibold text-xs shadow-xs flex items-center justify-center gap-2 transition cursor-pointer active:scale-98"
            >
              <Plus className="w-4 h-4 text-[#6366F1]" />
              <span>Add New Solar Inquiry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. SALESPERSON (Amit / Kunal / Priya)
  // =========================================================================
  if (user.role === 'SALESPERSON') {
    const myLeads = liveInquiries.filter(
      (i: any) => !String(i.followupId || '').startsWith('F-SVC-')
    );
    const visitLeads = myLeads.filter((i: any) =>
      ['INQUIRY_RECEIVED', 'SITE_VISIT_PLANNED'].includes(i.currentStage)
    );
    const quoteLeads = myLeads.filter((i: any) =>
      ['QUOTATION_SENT', 'DEAL_CLOSED'].includes(i.currentStage)
    );
    const salesTab = ['visits', 'quotes', 'all'].includes(mobileTab)
      ? mobileTab
      : visitLeads.length > 0
      ? 'visits'
      : quoteLeads.length > 0
      ? 'quotes'
      : 'all';
    const salesTabSource =
      salesTab === 'quotes' ? quoteLeads : salesTab === 'all' ? myLeads : visitLeads;

    const salesPriority = visitLeads.find((i: any) => i.isUrgent) || visitLeads[0] || myLeads[0];

    const mobileUpNext: UpNextItem[] = salesTabSource.slice(0, 8).map((inq: any, idx: number) => ({
      id: String(idx + 1),
      icon: inq.isUrgent ? (
        <PhoneCall className="w-4 h-4 text-rose-600" />
      ) : (
        <FileText className="w-4 h-4 text-amber-600" />
      ),
      title: `${inq.followupId || inq.id} · ${inq.customerName}`,
      subtitle: `${inq.requestedKw} kW · ${inq.city || 'Vadodara'} · ${inq.customerPhone || 'Tap to open'}`,
      badgeText: inq.isUrgent ? 'Urgent' : formatStageLabel(inq.currentStage),
      badgeType: inq.isUrgent ? 'due' : 'active',
      onClick: () =>
        router.push(
          inq.currentStage === 'DEAL_CLOSED'
            ? `/projects/${inq.followupId || inq.id}`
            : `/inquiries/${inq.followupId || inq.id}`
        ),
    }));

    const defaultDesktopSalesRows: DataRowItem[] = [
      {
        id: 'F-1024',
        icon: <Camera className="w-4 h-4 text-amber-600" />,
        title: 'F-1024 · Ramesh Patel',
        subtitle: 'Site survey today 2:00 PM · B-42 Shivalik, Anand · 6 kW',
        badgeText: 'Visit Today',
        badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200',
      },
      {
        id: 'F-1022',
        icon: <FileText className="w-4 h-4 text-sky-600" />,
        title: 'F-1022 · Nilesh Desai',
        subtitle: 'Prepare Proposal · 6 kW Three Phase TopCon · Gotri, Vadodara',
        badgeText: 'Quote Needed',
        badgeStyle: 'bg-sky-50 text-sky-700 border-sky-200',
      },
      {
        id: 'F-1019',
        icon: <PhoneCall className="w-4 h-4 text-emerald-600" />,
        title: 'F-1019 · Chetan Shah',
        subtitle: 'Follow-up call · Interested in 3.24 kW subsidy calculation',
        badgeText: 'Call Scheduled',
        badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      },
    ];

    const liveDesktopSalesRows: DataRowItem[] = liveInquiries.map((inq: any) => ({
      id: inq.followupId || inq.id,
      icon: inq.isUrgent ? (
        <PhoneCall className="w-4 h-4 text-rose-600" />
      ) : (
        <Camera className="w-4 h-4 text-amber-600" />
      ),
      title: `${inq.followupId || inq.id} · ${inq.customerName}`,
      subtitle: `${inq.requestedKw} kW · ${inq.meterPhase || 'Single Phase'} · ${inq.city || inq.address}`,
      badgeText: inq.isUrgent ? 'Urgent Lead' : inq.currentStage?.replace(/_/g, ' ') || 'Assigned',
      badgeStyle: inq.isUrgent
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-sky-50 text-sky-700 border-sky-200',
    }));

    const desktopSalesRows: DataRowItem[] = liveDesktopSalesRows;

    return (
      <div>
        {/* DESKTOP */}
        <div className="hidden lg:block space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-typhoon-navy tracking-tight">
                My Sales Pipeline
              </h1>
              <p className="text-xs text-typhoon-muted mt-1">
                Active site visits, quotation drafts, and customer follow-up calls
              </p>
            </div>
            <button
              onClick={() => router.push('/quotations/new')}
              className="bg-typhoon-gold text-typhoon-navy font-bold px-5 py-2.5 rounded-xl text-xs hover:bg-typhoon-gold-dark transition shadow-soft flex items-center gap-2"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Create New Quote</span>
            </button>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-typhoon-sand flex items-center justify-center text-typhoon-navy">
                <Users className="w-6 h-6 text-typhoon-gold" />
              </div>
              <div>
                <span className="text-2xl font-serif font-bold text-typhoon-navy block leading-none">
                  {liveInquiries.length > 0 ? liveInquiries.length : 5}
                </span>
                <span className="text-xs text-typhoon-muted font-medium mt-1 block">Assigned to Me</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <Camera className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <span className="text-2xl font-serif font-bold text-typhoon-navy block leading-none">2</span>
                <span className="text-xs text-typhoon-muted font-medium mt-1 block">Site Surveys Today</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-sky-50 flex items-center justify-center text-sky-600">
                <FileText className="w-6 h-6 text-sky-600" />
              </div>
              <div>
                <span className="text-2xl font-serif font-bold text-typhoon-navy block leading-none">3</span>
                <span className="text-xs text-typhoon-muted font-medium mt-1 block">Quotes Sent</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <span className="text-2xl font-serif font-bold text-typhoon-navy block leading-none">1</span>
                <span className="text-xs text-typhoon-muted font-medium mt-1 block">Deals Closed This Wk</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-6 items-start">
            <div className="col-span-8">
              <DataTable
                filterChips={[
                  { id: 'all', label: `All My Leads (${myLeads.length})` },
                  { id: 'visit', label: `Visits (${visitLeads.length})` },
                  { id: 'quote', label: `Quotes (${quoteLeads.length})` },
                ]}
                activeChip={activeFilter}
                onChipSelect={setActiveFilter}
                items={desktopSalesRows}
                onRowClick={(id) => router.push(`/inquiries/${id}`)}
              />
            </div>

            <div className="col-span-4">
              <SidePanel
                priorityTask={{
                  title: salesPriority
                    ? `${salesPriority.followupId || salesPriority.id} · ${salesPriority.customerName}`
                    : 'No Active Leads',
                  subtitle: salesPriority
                    ? `${salesPriority.requestedKw} kW · ${salesPriority.city || 'Vadodara'} · ${formatStageLabel(salesPriority.currentStage)}`
                    : 'Add a new solar inquiry to start your pipeline',
                  badgeText: salesPriority?.isUrgent ? 'URGENT' : 'NEXT UP',
                  onClick: () =>
                    router.push(
                      salesPriority
                        ? `/inquiries/${salesPriority.followupId || salesPriority.id}`
                        : '/inquiries/new'
                    ),
                }}
                teamStatuses={
                  liveFollowups.length > 0
                    ? liveFollowups.slice(0, 3).map((f: any, idx: number) => ({
                        id: f.id || String(idx),
                        name: `${f.inquiry?.customerName || 'Customer'} (${f.inquiry?.followupId || ''})`,
                        role: f.status === 'DONE' ? 'Done' : 'Follow-up',
                        statusText: f.description || 'Scheduled call/visit',
                        isOverdue: Boolean(f.status !== 'DONE' && f.committedDate && new Date(f.committedDate) < new Date()),
                      }))
                    : [
                        { id: '1', name: 'No Upcoming Follow-ups', role: 'Live', statusText: 'Tap any lead to log a call or visit', isOverdue: false },
                      ]
                }
              />
            </div>
          </div>
        </div>

        {/* MOBILE - Salesperson */}
        <div className="lg:hidden pb-28">
          <Header
            role="SALESPERSON"
            initials="RS"
            roleTitle="Salesperson"
            subtitle="Survey, quotation and closing"
          />
          <PriorityCard
            role="SALESPERSON"
            icon={<Camera className="w-4 h-4" />}
            title={
              salesPriority
                ? `${salesPriority.followupId || salesPriority.id} · ${salesPriority.customerName}`
                : 'No Active Leads'
            }
            subtitle={
              salesPriority
                ? `${salesPriority.requestedKw} kW · ${salesPriority.city || 'Vadodara'} · ${formatStageLabel(salesPriority.currentStage)}`
                : 'Add a new solar inquiry to get started'
            }
            badgeText={salesPriority?.isUrgent ? 'Urgent' : 'Next'}
            onClick={() =>
              router.push(
                salesPriority
                  ? `/inquiries/${salesPriority.followupId || salesPriority.id}`
                  : '/inquiries'
              )
            }
          />
          <MobileTabs
            role="SALESPERSON"
            active={salesTab}
            onChange={setMobileTab}
            tabs={[
              { id: 'visits', label: `Visits (${visitLeads.length})` },
              { id: 'quotes', label: `Quotes (${quoteLeads.length})` },
              { id: 'all', label: `All (${myLeads.length})` },
            ]}
          />
          {mobileUpNext.length > 0 ? (
            <UpNextList
              role="SALESPERSON"
              title={
                salesTab === 'quotes'
                  ? 'QUOTATIONS & DEALS'
                  : salesTab === 'all'
                  ? 'ALL MY LEADS'
                  : 'SITE VISITS & CALLS'
              }
              items={mobileUpNext}
            />
          ) : (
            <div className="mx-3.5 mt-3 p-5 bg-white rounded-2xl border border-black/5 text-center text-xs text-typhoon-muted">
              No leads in this tab yet.
            </div>
          )}
          <MainButton
            role="SALESPERSON"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => router.push('/inquiries/new')}
          >
            Add New Inquiry
          </MainButton>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. MATERIAL MANAGER (Sohail bhai - Matching Screen 3)
  // =========================================================================
  if (user.role === 'STOCK_MANAGER') {
    const lowStockItems = liveInventory.filter(
      (item: any) => Number(item.quantity || 0) <= Number(item.minStockLevel || 5)
    );
    const desktopStockRows: DataRowItem[] =
      liveInventory.length > 0
        ? liveInventory.slice(0, 12).map((item: any) => {
            const qty = Number(item.quantity || 0);
            const isLow = qty <= Number(item.minStockLevel || 5);
            return {
              id: item.id,
              icon: <Package className={`w-4 h-4 ${isLow ? 'text-rose-600' : 'text-orange-600'}`} />,
              title: item.name,
              subtitle: `${item.category?.name || 'Item'} · ${item.brand?.name || 'Standard'} · ${qty} ${item.uom || 'Nos'}`,
              badgeText: isLow ? 'Low Stock' : `${qty} In Stock`,
              badgeStyle: isLow
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200',
            };
          })
        : [
            {
              id: 'SK-1',
              icon: <Package className="w-4 h-4 text-orange-600" />,
              title: 'Add & Manage Warehouse Stock',
              subtitle: 'Add items by Category, Brand, Subcategory, Name & Description',
              badgeText: 'Open Stock',
              badgeStyle: 'bg-orange-50 text-orange-700 border-orange-200',
            },
          ];

    return (
      <div>
        {/* DESKTOP */}
        <div className="hidden lg:block space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-typhoon-navy tracking-tight">
                Stock &amp; Inventory Control
              </h1>
              <p className="text-xs text-typhoon-muted mt-1">
                Manage warehouse stock by Category, Brand, Subcategory &amp; Item Description
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/stock')}
              className="px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold shadow-soft cursor-pointer"
            >
              + Add Stock Item
            </button>
          </div>

          <div className="grid grid-cols-12 gap-6 items-start">
            <div className="col-span-8">
              <DataTable
                filterChips={[{ id: 'all', label: `Warehouse Stock (${liveInventory.length})` }]}
                activeChip="all"
                onChipSelect={() => {}}
                items={desktopStockRows}
                onRowClick={() => router.push('/stock')}
              />
            </div>
            <div className="col-span-4">
              <SidePanel
                priorityTask={{
                  title: 'Warehouse Stock Catalog',
                  subtitle: 'Add categories, brands, subcategories & live stock quantities',
                  badgeText: 'OPEN STOCK',
                  onClick: () => router.push('/stock'),
                }}
                teamStatuses={[
                  {
                    id: '1',
                    name: 'Real-Time Sync Active',
                    role: 'Live',
                    statusText: 'Synced with Material Planning BOM',
                    isOverdue: false,
                  },
                ]}
              />
            </div>
          </div>
        </div>

        {/* MOBILE */}
        <div className="lg:hidden pb-28">
          <Header
            role="STOCK_MANAGER"
            initials="SK"
            roleTitle="Stock Manager"
            subtitle="Category, brand & warehouse stock"
          />
          {(() => {
            const stockTab = ['low', 'all'].includes(mobileTab)
              ? mobileTab
              : lowStockItems.length > 0
              ? 'low'
              : 'all';
            const stockList = (stockTab === 'low' ? lowStockItems : liveInventory).slice(0, 8);
            const firstLow = lowStockItems[0] || liveInventory[0];
            return (
              <>
                <PriorityCard
                  role="STOCK_MANAGER"
                  icon={<Package className="w-4 h-4" />}
                  title={
                    firstLow
                      ? `${firstLow.name} (${firstLow.quantity ?? 0} ${firstLow.uom || 'Nos'})`
                      : 'Manage Stock Catalog'
                  }
                  subtitle={
                    firstLow
                      ? `${firstLow.brand?.name || firstLow.category?.name || 'Warehouse'} · Tap to update stock`
                      : 'Add Category, Brand & Stock Qty'
                  }
                  badgeText={lowStockItems.length > 0 ? 'Low Stock' : 'Stock'}
                  onClick={() => router.push('/stock')}
                />
                <MobileTabs
                  role="STOCK_MANAGER"
                  active={stockTab}
                  onChange={setMobileTab}
                  tabs={[
                    { id: 'low', label: `Low Stock (${lowStockItems.length})` },
                    { id: 'all', label: `All Items (${liveInventory.length})` },
                  ]}
                />
                {stockList.length > 0 ? (
                  <UpNextList
                    role="STOCK_MANAGER"
                    title={stockTab === 'low' ? 'LOW STOCK ALERTS' : 'WAREHOUSE INVENTORY'}
                    items={stockList.map((item: any) => {
                      const isLow = Number(item.quantity || 0) <= Number(item.minStockLevel || 5);
                      return {
                        id: item.id,
                        icon: <Package className="w-4 h-4" />,
                        title: item.name,
                        subtitle: `${item.brand?.name || 'Brand'} · Qty: ${item.quantity ?? 0} ${item.uom || 'Nos'}`,
                        badgeText: isLow ? 'Low' : 'In Stock',
                        badgeType: isLow ? 'urgent' : 'docs',
                        onClick: () => router.push('/stock'),
                      };
                    })}
                  />
                ) : (
                  <div className="mx-3.5 mt-3 p-5 bg-white rounded-2xl border border-black/5 text-center text-xs text-typhoon-muted">
                    {stockTab === 'low' ? 'All stock levels are healthy.' : 'No stock items added yet.'}
                  </div>
                )}
              </>
            );
          })()}
          <MainButton
            role="STOCK_MANAGER"
            icon={<Package className="w-4 h-4" />}
            onClick={() => router.push('/stock')}
          >
            Open Stock Inventory
          </MainButton>
        </div>
      </div>
    );
  }

  // =========================================================================
  if (user.role === 'MATERIAL_MANAGER') {
    const matToSend = liveMaterialQueue.filter(
      (p: any) => !p.materialDispatch?.actualUnloadDate && p.currentStage === 'SR_NUMBER_ISSUED'
    );
    const matUnload = liveMaterialQueue.filter(
      (p: any) => p.currentStage === 'MATERIAL_PLANNED' && !p.materialDispatch?.actualUnloadDate
    );
    const matProofs = liveMaterialQueue.filter(
      (p: any) => p.materialDispatch?.actualUnloadDate || ['MATERIAL_UNLOADED', 'INSTALLATION_DONE'].includes(p.currentStage)
    );
    const matPriority = matToSend[0] || matUnload[0] || matProofs[0] || liveMaterialQueue[0];

    const desktopMatSource =
      activeFilter === 'plan'
        ? matToSend
        : activeFilter === 'proof'
        ? matProofs
        : liveMaterialQueue;

    const desktopMaterialRows: DataRowItem[] = desktopMatSource.map((p: any) => ({
      id: p.followupId || p.id,
      icon: p.materialDispatch?.actualUnloadDate ? (
        <Upload className="w-4 h-4 text-sky-600" />
      ) : (
        <Package className="w-4 h-4 text-emerald-600" />
      ),
      title: `${p.followupId || p.id} · ${p.customerName}`,
      subtitle: `${p.requestedKw} kW · ${p.city || 'Vadodara'} · ${p.portalApplication?.srNumber || 'SR Issued'}`,
      badgeText: formatStageLabel(p.currentStage),
      badgeStyle: p.currentStage === 'SR_NUMBER_ISSUED'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : 'bg-sky-50 text-sky-700 border-sky-200',
    }));

    return (
      <div>
        {/* DESKTOP */}
        <div className="hidden lg:block space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-typhoon-navy tracking-tight">
                Material Store & Dispatch
              </h1>
              <p className="text-xs text-typhoon-muted mt-1">
                Hardware allocation, rooftop unloads, and photo proof verification
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-typhoon-sand flex items-center justify-center text-typhoon-navy">
                <Package className="w-6 h-6 text-typhoon-gold" />
              </div>
              <div>
                <span className="text-2xl font-serif font-bold text-typhoon-navy block leading-none">{matToSend.length}</span>
                <span className="text-xs text-typhoon-muted font-medium mt-1 block">SR No. Received</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <Upload className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <span className="text-2xl font-serif font-bold text-typhoon-navy block leading-none">{matUnload.length}</span>
                <span className="text-xs text-typhoon-muted font-medium mt-1 block">Ready to Unload</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-sky-50 flex items-center justify-center text-sky-600">
                <FileText className="w-6 h-6 text-sky-600" />
              </div>
              <div>
                <span className="text-2xl font-serif font-bold text-typhoon-navy block leading-none">{matProofs.length}</span>
                <span className="text-xs text-typhoon-muted font-medium mt-1 block">Unloaded / Proofs</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <span className="text-2xl font-serif font-bold text-typhoon-navy block leading-none">{liveMaterialQueue.length}</span>
                <span className="text-xs text-typhoon-muted font-medium mt-1 block">Total Material Queue</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-6 items-start">
            <div className="col-span-8">
              <DataTable
                filterChips={[
                  { id: 'all', label: `All Dispatches (${liveMaterialQueue.length})` },
                  { id: 'plan', label: `Plan Dispatch (${matToSend.length})` },
                  { id: 'proof', label: `Unloaded (${matProofs.length})` },
                ]}
                activeChip={activeFilter}
                onChipSelect={setActiveFilter}
                items={desktopMaterialRows}
                onRowClick={(id) => router.push(`/material/projects/${id}`)}
              />
            </div>

            <div className="col-span-4">
              <SidePanel
                priorityTask={{
                  title: matPriority
                    ? `${matPriority.followupId || matPriority.id} · ${matPriority.customerName}`
                    : 'Material Queue Up to Date',
                  subtitle: matPriority
                    ? `${matPriority.requestedKw} kW · ${matPriority.city || 'Vadodara'} · ${formatStageLabel(matPriority.currentStage)}`
                    : 'New SR-issued projects appear here automatically',
                  badgeText: matPriority ? formatStageLabel(matPriority.currentStage) : 'QUEUE',
                  onClick: () =>
                    router.push(
                      matPriority
                        ? `/material/projects/${matPriority.followupId || matPriority.id}`
                        : '/material'
                    ),
                }}
                teamStatuses={
                  liveMaterialQueue.length > 0
                    ? liveMaterialQueue.slice(0, 3).map((p: any) => ({
                        id: p.followupId || p.id,
                        name: `${p.customerName} (${p.followupId || p.id})`,
                        role: `${p.requestedKw} kW`,
                        statusText: formatStageLabel(p.currentStage),
                        isOverdue: false,
                      }))
                    : [{ id: '1', name: 'No Pending Dispatches', role: 'Live', statusText: 'All material tasks cleared', isOverdue: false }]
                }
              />
            </div>
          </div>
        </div>

        {/* MOBILE - Material Manager */}
        <div className="lg:hidden pb-28">
          <Header
            role="MATERIAL_MANAGER"
            initials="MM"
            roleTitle="Material Manager"
            subtitle="Stock, dispatch and orders"
          />
          {(() => {
            const matTab = ['pending', 'unload', 'proofs'].includes(mobileTab)
              ? mobileTab
              : matToSend.length > 0
              ? 'pending'
              : matUnload.length > 0
              ? 'unload'
              : 'proofs';
            const matSource =
              matTab === 'unload' ? matUnload : matTab === 'proofs' ? matProofs : matToSend;

            return (
              <>
                <PriorityCard
                  role="MATERIAL_MANAGER"
                  icon={<Truck className="w-4 h-4" />}
                  title={
                    matPriority
                      ? `${matPriority.followupId || matPriority.id} · ${matPriority.customerName}`
                      : 'No Material Queue Yet'
                  }
                  subtitle={
                    matPriority
                      ? `${matPriority.requestedKw} kW · ${matPriority.city || 'Vadodara'} · ${formatStageLabel(matPriority.currentStage)}`
                      : 'Projects with SR Number will appear here'
                  }
                  badgeText={matPriority ? formatStageLabel(matPriority.currentStage) : 'Queue'}
                  onClick={() =>
                    router.push(
                      matPriority
                        ? `/material/projects/${matPriority.followupId || matPriority.id}`
                        : '/material'
                    )
                  }
                />
                <MobileTabs
                  role="MATERIAL_MANAGER"
                  active={matTab}
                  onChange={setMobileTab}
                  tabs={[
                    { id: 'pending', label: `To Send (${matToSend.length})` },
                    { id: 'unload', label: `Unload (${matUnload.length})` },
                    { id: 'proofs', label: `Check Proofs (${matProofs.length})` },
                  ]}
                />
                {matSource.length > 0 ? (
                  <UpNextList
                    role="MATERIAL_MANAGER"
                    title={
                      matTab === 'unload'
                        ? 'DELIVERY & UNLOAD'
                        : matTab === 'proofs'
                        ? 'APPROVE SITE PROOFS'
                        : 'PREPARE BOM & SEND'
                    }
                    items={matSource.slice(0, 8).map((p: any) => ({
                      id: p.followupId || p.id,
                      icon: <Package className="w-4 h-4" />,
                      title: `${p.followupId || p.id} · ${p.customerName}`,
                      subtitle: `${p.requestedKw} kW · ${p.city || 'Vadodara'} · ${p.portalApplication?.srNumber || 'SR Issued'}`,
                      badgeText: formatStageLabel(p.currentStage),
                      badgeType: matTab === 'pending' ? 'urgent' : 'today',
                      onClick: () => router.push(`/material/projects/${p.followupId || p.id}`),
                    }))}
                  />
                ) : (
                  <div className="mx-3.5 mt-3 p-5 bg-white rounded-2xl border border-black/5 text-center text-xs text-typhoon-muted">
                    No projects in this tab.
                  </div>
                )}
              </>
            );
          })()}
          <MainButton
            role="MATERIAL_MANAGER"
            icon={<Package className="w-4 h-4" />}
            onClick={() => router.push('/material')}
          >
            Open Material Planning
          </MainButton>
        </div>
      </div>
    );
  }

  if (
    user.role === 'PORTAL_USER' ||
    user.role === 'INSTALLATION_TEAM' ||
    user.role === 'FABRICATION_TEAM' ||
    user.role === 'WIRING_TEAM' ||
    user.role === 'SERVICE_TECH'
  ) {
    return <OtherRoleDashboards user={user} />;
  }

  // =========================================================================
  // 4. ACCOUNTANT (Meera - Matching Screen 1)
  // =========================================================================
  const dealProjects = liveInquiries.filter(
    (i: any) =>
      !String(i.followupId || '').startsWith('F-SVC-') &&
      (Number(i.dealAmount || 0) > 0 || (Array.isArray(i.payments) && i.payments.length > 0))
  );
  const getPendingAmt = (p: any) => {
    const payments = Array.isArray(p.payments) ? p.payments : [];
    if (payments.length === 0) return Math.max(0, Number(p.dealAmount || 0));
    return payments
      .filter((m: any) => m.status !== 'PAID')
      .reduce((s: number, m: any) => s + Math.max(0, Number(m.amount || 0) - Number(m.paidAmount || 0)), 0);
  };

  const dueProjects = dealProjects.filter((p: any) => getPendingAmt(p) > 0);
  const billReadyProjects = dealProjects.filter(
    (p: any) =>
      ['SUBSIDY_DISBURSED', 'SUBSIDY_RECEIVED', 'COMPLETED'].includes(p.currentStage) ||
      ['DISBURSED', 'RECEIVED'].includes(p.portalApplication?.subsidyStatus)
  );
  const paidProjects = dealProjects.filter((p: any) => getPendingAmt(p) === 0 && (p.payments || []).length > 0);
  const accPriority = billReadyProjects[0] || dueProjects[0] || dealProjects[0];
  const totalPendingRupees = dueProjects.reduce((sum: number, p: any) => sum + getPendingAmt(p), 0);

  const desktopAccSource =
    activeFilter === 'due'
      ? dueProjects
      : activeFilter === 'bill'
      ? billReadyProjects
      : activeFilter === 'paid'
      ? paidProjects
      : dealProjects;

  const desktopAccRows: DataRowItem[] = desktopAccSource.map((p: any) => {
    const pending = getPendingAmt(p);
    return {
      id: p.followupId || p.id,
      icon: <IndianRupee className={`w-4 h-4 ${pending > 0 ? 'text-rose-600' : 'text-emerald-600'}`} />,
      title: `${p.followupId || p.id} · ${p.customerName}`,
      subtitle: `Deal ₹${Number(p.dealAmount || 0).toLocaleString('en-IN')} · Pending ₹${pending.toLocaleString('en-IN')} · ${p.city || 'Vadodara'}`,
      badgeText: pending > 0 ? 'Payment Due' : 'Paid',
      badgeStyle:
        pending > 0
          ? 'bg-rose-50 text-rose-700 border-rose-200'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  });

  return (
    <div>
      {/* DESKTOP */}
      <div className="hidden lg:block space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-typhoon-navy tracking-tight">
              Payments & Milestone Ledger
            </h1>
            <p className="text-xs text-typhoon-muted mt-1">
              80% material unload & 20% net meter handover milestone collections
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <IndianRupee className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <span className="text-2xl font-serif font-bold text-typhoon-navy block leading-none">
                ₹{totalPendingRupees.toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-typhoon-muted font-medium mt-1 block">Pending Collections</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <span className="text-2xl font-serif font-bold text-emerald-700 block leading-none">{paidProjects.length}</span>
              <span className="text-xs text-typhoon-muted font-medium mt-1 block">Fully Paid Projects</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-sky-50 flex items-center justify-center text-sky-600">
              <Clock className="w-6 h-6 text-sky-600" />
            </div>
            <div>
              <span className="text-2xl font-serif font-bold text-typhoon-navy block leading-none">{billReadyProjects.length}</span>
              <span className="text-xs text-typhoon-muted font-medium mt-1 block">Ready for Bill</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-typhoon-border shadow-soft p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
              <AlertTriangle className="w-6 h-6 text-rose-600" />
            </div>
            <div>
              <span className="text-2xl font-serif font-bold text-rose-700 block leading-none">{dueProjects.length}</span>
              <span className="text-xs text-rose-600 font-medium mt-1 block">Payment Due</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6 items-start">
          <div className="col-span-8">
            <DataTable
              filterChips={[
                { id: 'all', label: `All Deals (${dealProjects.length})` },
                { id: 'due', label: `Payment Due (${dueProjects.length})` },
                { id: 'bill', label: `Ready for Bill (${billReadyProjects.length})` },
                { id: 'paid', label: `Paid (${paidProjects.length})` },
              ]}
              activeChip={activeFilter}
              onChipSelect={setActiveFilter}
              items={desktopAccRows}
              onRowClick={(id) => router.push(`/payments/${id}`)}
            />
          </div>

          <div className="col-span-4">
            <SidePanel
              priorityTask={{
                title: accPriority
                  ? `${accPriority.followupId || accPriority.id} · ${accPriority.customerName}`
                  : 'All Payments Up to Date',
                subtitle: accPriority
                  ? `Pending ₹${getPendingAmt(accPriority).toLocaleString('en-IN')} · ${accPriority.city || 'Vadodara'}`
                  : 'No pending ledgers or bills',
                badgeText: billReadyProjects.length > 0 ? 'BILL READY' : 'DUE',
                onClick: () =>
                  router.push(
                    accPriority
                      ? `/payments/${accPriority.followupId || accPriority.id}`
                      : '/payments'
                  ),
              }}
              teamStatuses={
                dueProjects.length > 0
                  ? dueProjects.slice(0, 3).map((p: any) => ({
                      id: p.followupId || p.id,
                      name: `${p.customerName} (${p.followupId || p.id})`,
                      role: `₹${getPendingAmt(p).toLocaleString('en-IN')}`,
                      statusText: 'Pending collection',
                      isOverdue: true,
                    }))
                  : [{ id: '1', name: 'No Pending Dues', role: 'Live', statusText: 'All ledgers up to date', isOverdue: false }]
              }
            />
          </div>
        </div>
      </div>

      {/* MOBILE - Accountant */}
      <div className="lg:hidden pb-28">
        <Header
          role="ACCOUNTANT"
          initials="AC"
          roleTitle="Accountant"
          subtitle="Invoices, payments and ledgers"
        />
        {(() => {
          const accTab = ['due', 'bill', 'paid'].includes(mobileTab)
            ? mobileTab
            : dueProjects.length > 0
            ? 'due'
            : billReadyProjects.length > 0
            ? 'bill'
            : 'paid';
          const accSource =
            accTab === 'bill' ? billReadyProjects : accTab === 'paid' ? paidProjects : dueProjects;
          const accPriority = billReadyProjects[0] || dueProjects[0] || dealProjects[0];

          return (
            <>
              <PriorityCard
                role="ACCOUNTANT"
                icon={<Receipt className="w-4 h-4" />}
                title={
                  accPriority
                    ? `${accPriority.followupId || accPriority.id} · ${accPriority.customerName}`
                    : 'All Payments Up to Date'
                }
                subtitle={
                  accPriority
                    ? `Pending ₹${getPendingAmt(accPriority).toLocaleString('en-IN')} · ${accPriority.city || 'Vadodara'}`
                    : 'No pending ledgers or bills'
                }
                badgeText={billReadyProjects.length > 0 ? 'Bill Ready' : 'Due'}
                onClick={() =>
                  router.push(
                    accPriority
                      ? `/payments/${accPriority.followupId || accPriority.id}`
                      : '/payments'
                  )
                }
              />
              <MobileTabs
                role="ACCOUNTANT"
                active={accTab}
                onChange={setMobileTab}
                tabs={[
                  { id: 'due', label: `Payment Due (${dueProjects.length})` },
                  { id: 'bill', label: `Ready for Bill (${billReadyProjects.length})` },
                  { id: 'paid', label: `Paid (${paidProjects.length})` },
                ]}
              />
              {accSource.length > 0 ? (
                <UpNextList
                  role="ACCOUNTANT"
                  title={
                    accTab === 'bill'
                      ? 'BILL FILING & TOTAL PDF'
                      : accTab === 'paid'
                      ? 'COMPLETED PAYMENTS'
                      : 'PENDING COLLECTIONS'
                  }
                  items={accSource.slice(0, 8).map((p: any) => {
                    const pending = getPendingAmt(p);
                    return {
                      id: p.followupId || p.id,
                      icon: <Receipt className="w-4 h-4" />,
                      title: `${p.followupId || p.id} · ${p.customerName}`,
                      subtitle: `Deal ₹${Number(p.dealAmount || 0).toLocaleString('en-IN')} · Pending ₹${pending.toLocaleString('en-IN')}`,
                      badgeText: accTab === 'bill' ? 'Bill PDF' : pending > 0 ? 'Due' : 'Paid',
                      badgeType: accTab === 'bill' ? 'today' : pending > 0 ? 'urgent' : 'docs',
                      onClick: () => router.push(`/payments/${p.followupId || p.id}`),
                    };
                  })}
                />
              ) : (
                <div className="mx-3.5 mt-3 p-5 bg-white rounded-2xl border border-black/5 text-center text-xs text-typhoon-muted">
                  Nothing in this tab.
                </div>
              )}
            </>
          );
        })()}
        <MainButton
          role="ACCOUNTANT"
          icon={<Wallet className="w-4 h-4" />}
          onClick={() => router.push('/payments')}
        >
          Open All Ledgers
        </MainButton>
      </div>
    </div>
  );
}

// Support for other roles if they open Dashboard (works on both Desktop & Mobile)
function OtherRoleDashboards({ user }: { user: any }) {
  const router = useRouter();
  const [allocatedJobs, setAllocatedJobs] = useState<any[]>([]);
  const [serviceTickets, setServiceTickets] = useState<any[]>([]);
  const [portalApps, setPortalApps] = useState<any[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [otherTab, setOtherTab] = useState<string>('auto');

  useEffect(() => {
    if (
      user?.role === 'FABRICATION_TEAM' ||
      user?.role === 'WIRING_TEAM' ||
      user?.role === 'INSTALLATION_TEAM'
    ) {
      const token = localStorage.getItem('accessToken');
      if (!token) return;
      setJobsLoading(true);
      fetch('/api/v1/jobs/today', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          const list = Array.isArray(res) ? res : res?.data || [];
          setAllocatedJobs(Array.isArray(list) ? list : []);
        })
        .catch(() => setAllocatedJobs([]))
        .finally(() => setJobsLoading(false));
    } else if (user?.role === 'SERVICE_TECH') {
      const token = localStorage.getItem('accessToken');
      if (!token) return;
      setJobsLoading(true);
      fetch('/api/v1/service/tickets', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          const list = Array.isArray(res) ? res : res?.data || [];
          setServiceTickets(Array.isArray(list) ? list : []);
        })
        .catch(() => setServiceTickets([]))
        .finally(() => setJobsLoading(false));
    } else if (user?.role === 'PORTAL_USER') {
      const token = localStorage.getItem('accessToken');
      if (!token) return;
      setJobsLoading(true);
      fetch('/api/v1/portal/applications', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          const list = Array.isArray(res) ? res : res?.data || [];
          setPortalApps(Array.isArray(list) ? list : []);
        })
        .catch(() => setPortalApps([]))
        .finally(() => setJobsLoading(false));
    }
  }, [user?.role]);

  const renderSiteTeamMobile = (opts: {
    role: string;
    initials: string;
    roleTitle: string;
    subtitle: string;
    pathPrefix: string;
    listRoute: string;
    buttonLabel: string;
    emptyTitle: string;
    emptySub: string;
    isDone: (j: any) => boolean;
    isArrived: (j: any) => boolean;
  }) => {
    const pendingJobs = allocatedJobs.filter((j) => !opts.isDone(j) && !opts.isArrived(j));
    const arrivedJobs = allocatedJobs.filter((j) => !opts.isDone(j) && opts.isArrived(j));
    const doneJobs = allocatedJobs.filter((j) => opts.isDone(j));
    const activeTab = ['tab1', 'tab2', 'tab3'].includes(otherTab)
      ? otherTab
      : pendingJobs.length > 0
      ? 'tab1'
      : arrivedJobs.length > 0
      ? 'tab2'
      : 'tab3';
    const source =
      activeTab === 'tab2' ? arrivedJobs : activeTab === 'tab3' ? doneJobs : pendingJobs;
    const priorityJob = pendingJobs[0] || arrivedJobs[0] || allocatedJobs[0];
    const priorityCode = priorityJob ? priorityJob.followupId || priorityJob.id : '';

    return (
      <div className="lg:hidden pb-28">
        <Header
          role={opts.role}
          initials={opts.initials}
          roleTitle={opts.roleTitle}
          subtitle={opts.subtitle}
        />
        <PriorityCard
          role={opts.role}
          icon={<Wrench className="w-4 h-4" />}
          title={
            priorityJob
              ? `${priorityCode} · ${priorityJob.customerName}`
              : jobsLoading
              ? 'Loading allocated tasks...'
              : opts.emptyTitle
          }
          subtitle={
            priorityJob
              ? `${priorityJob.requestedKw || 6} kW · ${priorityJob.city || priorityJob.address || 'Site'}`
              : opts.emptySub
          }
          badgeText={
            priorityJob
              ? opts.isDone(priorityJob)
                ? 'Done'
                : opts.isArrived(priorityJob)
                ? 'Arrived'
                : 'Next Site'
              : 'Queue'
          }
          onClick={() =>
            router.push(priorityJob ? `${opts.pathPrefix}/${priorityCode}` : opts.listRoute)
          }
        />
        <MobileTabs
          role={opts.role}
          active={activeTab}
          onChange={setOtherTab}
          tabs={[
            { id: 'tab1', label: `Pending (${pendingJobs.length})` },
            { id: 'tab2', label: `Arrived (${arrivedJobs.length})` },
            { id: 'tab3', label: `Done (${doneJobs.length})` },
          ]}
        />
        {source.length > 0 ? (
          <UpNextList
            role={opts.role}
            title={
              activeTab === 'tab2'
                ? 'ON SITE NOW'
                : activeTab === 'tab3'
                ? 'COMPLETED SITES'
                : 'ALLOCATED SITES'
            }
            items={source.slice(0, 8).map((j: any) => {
              const done = opts.isDone(j);
              const arrived = opts.isArrived(j);
              const code = j.followupId || j.id;
              return {
                id: code,
                icon: <Wrench className="w-4 h-4" />,
                title: `${code} · ${j.customerName}`,
                subtitle: `${j.requestedKw || 6} kW · ${j.city || j.address || 'Site'}`,
                badgeText: done ? 'Done' : arrived ? 'Arrived' : 'Pending',
                badgeType: done ? 'docs' : arrived ? 'today' : 'urgent',
                onClick: () => router.push(`${opts.pathPrefix}/${code}`),
              };
            })}
          />
        ) : (
          <div className="mx-3.5 mt-3 p-5 bg-white rounded-2xl border border-black/5 text-center text-xs text-typhoon-muted">
            {jobsLoading ? 'Loading tasks...' : 'Nothing in this tab.'}
          </div>
        )}
        <MainButton
          role={opts.role}
          icon={<Wrench className="w-4 h-4" />}
          onClick={() => router.push(opts.listRoute)}
        >
          {opts.buttonLabel}
        </MainButton>
      </div>
    );
  };
  if (user.role === 'PORTAL_USER') {
    const applySrList = portalApps.filter((p: any) => !p.srNumber);
    const meterList = portalApps.filter(
      (p: any) =>
        Boolean(p.srNumber) &&
        !p.meterInstalledAt &&
        !['APPLIED', 'DISBURSED', 'RECEIVED'].includes(p.subsidyStatus)
    );
    const subsidyList = portalApps.filter(
      (p: any) =>
        Boolean(p.meterInstalledAt) ||
        ['APPLIED', 'DISBURSED', 'RECEIVED'].includes(p.subsidyStatus)
    );
    const portalTab = ['tab1', 'tab2', 'tab3'].includes(otherTab)
      ? otherTab
      : applySrList.length > 0
      ? 'tab1'
      : meterList.length > 0
      ? 'tab2'
      : 'tab3';
    const portalSource =
      portalTab === 'tab2' ? meterList : portalTab === 'tab3' ? subsidyList : applySrList;
    const topPortal = applySrList[0] || meterList[0] || portalApps[0];
    const topCode = topPortal ? topPortal.followupId || topPortal.id : '';

    return (
      <div className="space-y-4">
        <div className="lg:hidden pb-28">
          <Header
            role="PORTAL_USER"
            initials="PU"
            roleTitle="Portal & Subsidy"
            subtitle="SR number, meter file & subsidy"
          />
          <PriorityCard
            role="PORTAL_USER"
            icon={<Sun className="w-4 h-4" />}
            title={
              topPortal
                ? `${topCode} · ${topPortal.customerName || 'Solar Project'}`
                : jobsLoading
                ? 'Loading portal applications...'
                : 'No Portal Applications Yet'
            }
            subtitle={
              topPortal
                ? `${topPortal.requestedKw || 3} kW · ${
                    topPortal.srNumber ? `SR ${topPortal.srNumber}` : 'SR Number Pending'
                  }`
                : 'New portal files appear here once ready'
            }
            badgeText={topPortal ? (topPortal.srNumber ? 'In Progress' : 'SR Needed') : 'Queue'}
            onClick={() =>
              router.push(topPortal ? `/portal/projects/${topCode}` : '/portal')
            }
          />
          <MobileTabs
            role="PORTAL_USER"
            active={portalTab}
            onChange={setOtherTab}
            tabs={[
              { id: 'tab1', label: `Apply & SR (${applySrList.length})` },
              { id: 'tab2', label: `Meter File (${meterList.length})` },
              { id: 'tab3', label: `Subsidy (${subsidyList.length})` },
            ]}
          />
          {portalSource.length > 0 ? (
            <UpNextList
              role="PORTAL_USER"
              title={
                portalTab === 'tab2'
                  ? 'METER FILE & NET METERING'
                  : portalTab === 'tab3'
                  ? 'SUBSIDY TRACKING'
                  : 'APPLY & SR NUMBER'
              }
              items={portalSource.slice(0, 8).map((p: any) => {
                const code = p.followupId || p.id;
                return {
                  id: code,
                  icon: <Sun className="w-4 h-4" />,
                  title: `${code} · ${p.customerName || 'Customer'}`,
                  subtitle: `${p.requestedKw || 3} kW · ${
                    p.srNumber ? `SR ${p.srNumber}` : p.discomName || 'SR Pending'
                  }`,
                  badgeText:
                    portalTab === 'tab3'
                      ? formatStageLabel(p.subsidyStatus || 'Subsidy')
                      : p.srNumber
                      ? 'SR Ready'
                      : 'Apply SR',
                  badgeType: p.srNumber ? 'today' : 'urgent',
                  onClick: () => router.push(`/portal/projects/${code}`),
                };
              })}
            />
          ) : (
            <div className="mx-3.5 mt-3 p-5 bg-white rounded-2xl border border-black/5 text-center text-xs text-typhoon-muted">
              {jobsLoading ? 'Loading portal files...' : 'Nothing in this tab.'}
            </div>
          )}
          <MainButton
            role="PORTAL_USER"
            icon={<Wallet className="w-4 h-4" />}
            onClick={() => router.push('/portal')}
          >
            Open Portal Projects
          </MainButton>
        </div>
        <div className="hidden lg:block space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-typhoon-navy">Portal Overview</h1>
              <p className="text-xs text-typhoon-muted">Manage DISCOM SR numbers, meter files, and PM Surya Ghar subsidies.</p>
            </div>
            <button
              onClick={() => router.push('/portal')}
              className="px-4 py-2.5 rounded-xl bg-typhoon-navy text-white text-xs font-bold cursor-pointer"
            >
              Open Portal Queue ({portalApps.length})
            </button>
          </div>
          <DataTable
            filterChips={[{ id: 'all', label: `Portal Applications (${portalApps.length})` }]}
            activeChip="all"
            onChipSelect={() => {}}
            items={portalApps.map((p: any) => ({
              id: p.followupId || p.id,
              icon: <Sun className="w-4 h-4 text-teal-600" />,
              title: `${p.followupId || p.id} · ${p.customerName || 'Customer'}`,
              subtitle: `${p.requestedKw || 3} kW · ${p.srNumber ? `SR ${p.srNumber}` : p.discomName || 'SR Pending'}`,
              badgeText: p.subsidyStatus && p.subsidyStatus !== 'NOT_ELIGIBLE'
                ? formatStageLabel(p.subsidyStatus)
                : p.srNumber
                ? 'SR Ready'
                : 'Apply SR',
              badgeStyle: p.srNumber
                ? 'bg-teal-50 text-teal-700 border-teal-200'
                : 'bg-amber-50 text-amber-800 border-amber-200',
            }))}
            onRowClick={(id) => router.push(`/portal/projects/${id}`)}
          />
        </div>
      </div>
    );
  }

  if (user.role === 'FABRICATION_TEAM') {
    const fabUpNext: UpNextItem[] = allocatedJobs.map((j: any) => {
      const done = Boolean(j?.installationJob?.structureDone);
      const arrived = Boolean(j?.installationJob?.fabricationArrivedAt);
      const code = j.followupId || j.id;
      return {
        id: code,
        icon: <Wrench className="w-4 h-4" />,
        title: `${code} · ${j.customerName}`,
        subtitle: `${j.requestedKw || 6} kW · ${j.city || j.address || 'Site'}`,
        badgeText: done ? 'Done' : arrived ? 'Arrived' : 'Pending',
        badgeType: done ? 'docs' : arrived ? 'today' : 'urgent',
        onClick: () => router.push(`/fabrication/projects/${code}`),
      };
    });

    const fabDesktopRows: DataRowItem[] = allocatedJobs.map((j: any) => {
      const done = Boolean(j?.installationJob?.structureDone);
      const arrived = Boolean(j?.installationJob?.fabricationArrivedAt);
      const code = j.followupId || j.id;
      return {
        id: code,
        icon: <Wrench className="w-4 h-4 text-sky-600" />,
        title: `${code} · ${j.customerName}`,
        subtitle: `${j.requestedKw || 6} kW · ${j.address || ''}, ${j.city || ''}`,
        badgeText: done ? 'Work Done' : arrived ? 'Arrived' : 'Allocated',
        badgeStyle: done
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : arrived
          ? 'bg-sky-50 text-sky-700 border-sky-200'
          : 'bg-amber-50 text-amber-800 border-amber-200',
      };
    });

    return (
      <div className="space-y-4">
        {renderSiteTeamMobile({
          role: 'FABRICATION_TEAM',
          initials: 'FB',
          roleTitle: 'Fabrication Team',
          subtitle: 'Structure & mounting installation',
          pathPrefix: '/fabrication/projects',
          listRoute: '/fabrication',
          buttonLabel: 'Open Fabrication Jobs',
          emptyTitle: 'No Fabrication Tasks Yet',
          emptySub: 'Tasks appear here once Material team marks unloaded',
          isDone: (j) => Boolean(j?.installationJob?.structureDone),
          isArrived: (j) => Boolean(j?.installationJob?.fabricationArrivedAt),
        })}

        <div className="hidden lg:block space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-typhoon-navy">Allocated Fabrication Tasks</h1>
              <p className="text-xs text-typhoon-muted">Mark arrived at location, upload structure proofs &amp; documents, and mark work done.</p>
            </div>
            <button
              onClick={() => router.push('/fabrication')}
              className="px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
            >
              Open Fabrication Queue ({allocatedJobs.length})
            </button>
          </div>
          <DataTable
            filterChips={[{ id: 'all', label: `Allocated Tasks (${allocatedJobs.length})` }]}
            activeChip="all"
            onChipSelect={() => {}}
            items={fabDesktopRows}
            onRowClick={(id) => router.push(`/fabrication/projects/${id}`)}
          />
        </div>
      </div>
    );
  }

  if (user.role === 'WIRING_TEAM') {
    const isWiringComplete = (j: any) =>
      Boolean(
        j?.installationJob?.wiringCompletedAt ||
          (j?.installationJob?.wiringDone &&
            j?.installationJob?.panelsMounted &&
            j?.installationJob?.earthingSystemCheck)
      );

    const wiringUpNext: UpNextItem[] = allocatedJobs.map((j: any) => {
      const done = isWiringComplete(j);
      const arrived = Boolean(j?.installationJob?.wiringArrivedAt);
      const code = j.followupId || j.id;
      return {
        id: code,
        icon: <Wrench className="w-4 h-4" />,
        title: `${code} · ${j.customerName}`,
        subtitle: `${j.requestedKw || 6} kW · ${j.city || j.address || 'Site'}`,
        badgeText: done ? 'Done' : arrived ? 'Arrived' : 'Pending',
        badgeType: done ? 'docs' : arrived ? 'today' : 'urgent',
        onClick: () => router.push(`/wiring/projects/${code}`),
      };
    });

    const wiringDesktopRows: DataRowItem[] = allocatedJobs.map((j: any) => {
      const done = isWiringComplete(j);
      const arrived = Boolean(j?.installationJob?.wiringArrivedAt);
      const code = j.followupId || j.id;
      return {
        id: code,
        icon: <Wrench className="w-4 h-4 text-teal-600" />,
        title: `${code} · ${j.customerName}`,
        subtitle: `${j.requestedKw || 6} kW · ${j.address || ''}, ${j.city || ''}`,
        badgeText: done ? 'Work Done' : arrived ? 'Arrived' : 'Allocated',
        badgeStyle: done
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : arrived
          ? 'bg-teal-50 text-teal-700 border-teal-200'
          : 'bg-amber-50 text-amber-800 border-amber-200',
      };
    });

    return (
      <div className="space-y-4">
        {renderSiteTeamMobile({
          role: 'WIRING_TEAM',
          initials: 'WR',
          roleTitle: 'Wiring Team',
          subtitle: 'Panels, inverter, ACDB/DCDB & earthing',
          pathPrefix: '/wiring/projects',
          listRoute: '/wiring',
          buttonLabel: 'Open Wiring Jobs',
          emptyTitle: 'No Wiring Tasks Yet',
          emptySub: 'Tasks appear here once Material team marks unloaded',
          isDone: isWiringComplete,
          isArrived: (j) => Boolean(j?.installationJob?.wiringArrivedAt),
        })}

        <div className="hidden lg:block space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-typhoon-navy">Allocated Wiring Tasks</h1>
              <p className="text-xs text-typhoon-muted">Mark arrived at location, enter serials, upload proofs &amp; documents, and mark work done.</p>
            </div>
            <button
              onClick={() => router.push('/wiring')}
              className="px-4 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
            >
              Open Wiring Queue ({allocatedJobs.length})
            </button>
          </div>
          <DataTable
            filterChips={[{ id: 'all', label: `Allocated Tasks (${allocatedJobs.length})` }]}
            activeChip="all"
            onChipSelect={() => {}}
            items={wiringDesktopRows}
            onRowClick={(id) => router.push(`/wiring/projects/${id}`)}
          />
        </div>
      </div>
    );
  }

  if (user.role === 'INSTALLATION_TEAM') {
    const instUpNext: UpNextItem[] = allocatedJobs.map((j: any) => {
      const done = Boolean(j?.installationJob?.completedAt);
      const code = j.followupId || j.id;
      return {
        id: code,
        icon: <Wrench className="w-4 h-4" />,
        title: `${code} · ${j.customerName}`,
        subtitle: `${j.requestedKw || 6} kW · ${j.city || j.address || 'Site'}`,
        badgeText: done ? 'Done' : 'Active',
        badgeType: done ? 'docs' : 'today',
        onClick: () => router.push(`/installation/projects/${code}`),
      };
    });

    const instDesktopRows: DataRowItem[] = allocatedJobs.map((j: any) => {
      const done = Boolean(j?.installationJob?.completedAt);
      const code = j.followupId || j.id;
      return {
        id: code,
        icon: <Wrench className="w-4 h-4 text-cyan-600" />,
        title: `${code} · ${j.customerName}`,
        subtitle: `${j.requestedKw || 6} kW · ${j.address || ''}, ${j.city || ''}`,
        badgeText: done ? 'Completed' : 'Allocated',
        badgeStyle: done
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-cyan-50 text-cyan-700 border-cyan-200',
      };
    });

    return (
      <div className="space-y-4">
        {renderSiteTeamMobile({
          role: 'INSTALLATION_TEAM',
          initials: 'IT',
          roleTitle: 'Install Team',
          subtitle: 'Installation and commissioning',
          pathPrefix: '/installation/projects',
          listRoute: '/installation',
          buttonLabel: 'Start installation',
          emptyTitle: 'No Installation Tasks Yet',
          emptySub: 'View active rooftop installation jobs',
          isDone: (j) => Boolean(j?.installationJob?.completedAt),
          isArrived: (j) => Boolean(j?.installationJob?.arrivedAt || j?.installationJob?.installationArrivedAt),
        })}

        <div className="hidden lg:block space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-typhoon-navy">Allocated Installation Tasks</h1>
              <p className="text-xs text-typhoon-muted">Open any allocated project to mark arrived, enter serial numbers, and upload photos.</p>
            </div>
            <button
              onClick={() => router.push('/installation')}
              className="px-4 py-2.5 rounded-xl bg-cyan-600 text-white text-xs font-bold cursor-pointer"
            >
              Open Installation Queue ({allocatedJobs.length})
            </button>
          </div>
          <DataTable
            filterChips={[{ id: 'all', label: `Allocated Tasks (${allocatedJobs.length})` }]}
            activeChip="all"
            onChipSelect={() => {}}
            items={instDesktopRows}
            onRowClick={(id) => router.push(`/installation/projects/${id}`)}
          />
        </div>
      </div>
    );
  }

  if (user.role === 'SERVICE_TECH') {
    const openTickets = serviceTickets.filter((t) => t.status !== 'RESOLVED');
    const scheduledTickets = serviceTickets.filter((t) => t.status === 'VISIT_SCHEDULED');
    const onlyOpenTickets = serviceTickets.filter(
      (t) => t.status !== 'RESOLVED' && t.status !== 'VISIT_SCHEDULED'
    );
    const resolvedTickets = serviceTickets.filter((t) => t.status === 'RESOLVED');

    const svcTab = ['tab1', 'tab2', 'tab3'].includes(otherTab)
      ? otherTab
      : onlyOpenTickets.length > 0
      ? 'tab1'
      : scheduledTickets.length > 0
      ? 'tab2'
      : 'tab3';
    const svcSource =
      svcTab === 'tab2'
        ? scheduledTickets
        : svcTab === 'tab3'
        ? resolvedTickets
        : onlyOpenTickets;
    const topTicket = onlyOpenTickets[0] || scheduledTickets[0] || openTickets[0];

    const svcDesktopRows: DataRowItem[] = serviceTickets.map((t: any) => {
      const resolved = t.status === 'RESOLVED';
      return {
        id: t.ticketNo || t.id,
        icon: <Wrench className="w-4 h-4 text-emerald-700" />,
        title: `${t.ticketNo} · ${t.inquiry?.customerName || 'Customer'}`,
        subtitle: `${t.issueType || 'Service Request'} · ${t.inquiry?.customerPhone || ''} · ${t.inquiry?.city || 'Gujarat'}`,
        badgeText: resolved ? 'Resolved' : t.status === 'VISIT_SCHEDULED' ? 'Assigned' : 'Open',
        badgeStyle: resolved
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : t.isUrgent
          ? 'bg-rose-50 text-rose-700 border-rose-200'
          : 'bg-amber-50 text-amber-800 border-amber-200',
      };
    });

    return (
      <div className="space-y-4">
        <div className="lg:hidden pb-28">
          <Header
            role="SERVICE_TECH"
            initials="ST"
            roleTitle="Service technician"
            subtitle="Warranty, cleaning and maintenance"
          />
          <PriorityCard
            role="SERVICE_TECH"
            icon={<AlertTriangle className="w-5 h-5 text-[#facc15]" />}
            title={
              topTicket
                ? `${topTicket.ticketNo} · ${topTicket.inquiry?.customerName || 'Customer'}`
                : jobsLoading
                ? 'Loading assigned tickets...'
                : 'No Assigned Tickets Yet'
            }
            subtitle={
              topTicket
                ? `${topTicket.issueType || 'Service Request'} · ${topTicket.inquiry?.city || 'Gujarat'}`
                : 'Service tickets assigned by Ops Manager will appear here'
            }
            badgeText={topTicket ? (topTicket.isUrgent ? 'Urgent' : 'Open') : 'Queue'}
            onClick={() => router.push('/service')}
          />
          <MobileTabs
            role="SERVICE_TECH"
            active={svcTab}
            onChange={setOtherTab}
            tabs={[
              { id: 'tab1', label: `Open (${onlyOpenTickets.length})` },
              { id: 'tab2', label: `Scheduled (${scheduledTickets.length})` },
              { id: 'tab3', label: `Done (${resolvedTickets.length})` },
            ]}
          />
          {svcSource.length > 0 ? (
            <UpNextList
              role="SERVICE_TECH"
              title={
                svcTab === 'tab2'
                  ? 'SCHEDULED VISITS'
                  : svcTab === 'tab3'
                  ? 'RESOLVED TICKETS'
                  : 'OPEN TICKETS'
              }
              items={svcSource.slice(0, 8).map((t: any) => {
                const resolved = t.status === 'RESOLVED';
                return {
                  id: t.ticketNo || t.id,
                  icon: <Wrench className="w-4 h-4" />,
                  title: `${t.ticketNo} · ${t.inquiry?.customerName || 'Customer'}`,
                  subtitle: `${t.issueType || 'Service Request'} · ${t.inquiry?.city || 'Gujarat'}`,
                  badgeText: resolved
                    ? 'Done'
                    : t.status === 'VISIT_SCHEDULED'
                    ? 'Scheduled'
                    : t.isUrgent
                    ? 'Urgent'
                    : 'Open',
                  badgeType: resolved ? 'docs' : t.isUrgent ? 'urgent' : 'today',
                  onClick: () => router.push('/service'),
                };
              })}
            />
          ) : (
            <div className="mx-3.5 mt-3 p-5 bg-white rounded-2xl border border-black/5 text-center text-xs text-typhoon-muted">
              {jobsLoading ? 'Loading service tickets...' : 'Nothing in this tab.'}
            </div>
          )}
          <MainButton
            role="SERVICE_TECH"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => router.push('/service')}
          >
            Open Service Tickets
          </MainButton>
        </div>

        <div className="hidden lg:block space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-typhoon-navy">Service &amp; Maintenance</h1>
              <p className="text-xs text-typhoon-muted">Assigned after-service tickets. Click any ticket to log visit, notes, and upload repair proofs.</p>
            </div>
            <button
              onClick={() => router.push('/service')}
              className="px-4 py-2.5 rounded-xl bg-typhoon-navy text-white text-xs font-bold cursor-pointer"
            >
              Open Service Tickets ({openTickets.length} Open)
            </button>
          </div>
          <DataTable
            filterChips={[{ id: 'all', label: `Assigned Tickets (${serviceTickets.length})` }]}
            activeChip="all"
            onChipSelect={() => {}}
            items={svcDesktopRows}
            onRowClick={() => router.push('/service')}
          />
        </div>
      </div>
    );
  }

  return null;
}
