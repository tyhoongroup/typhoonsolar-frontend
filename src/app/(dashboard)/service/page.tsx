'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Wrench,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Phone,
  Camera,
  IndianRupee,
  FileText,
  ChevronRight,
  ShieldCheck,
  Zap,
  Plus,
  X,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { SummaryTiles } from '@/components/SummaryTiles';
import { PriorityCard } from '@/components/PriorityCard';
import { FollowUpModal } from '@/components/FollowUpModal';
import { useCurrentUser } from '@/lib/use-current-user';
import { fetchWithAuth, uploadMultipleFilesToServer } from '@/lib/api';
import { toast } from 'sonner';

export default function ServiceMaintenancePage() {
  const router = useRouter();
  const { user, theme } = useCurrentUser();

  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'open' | 'resolved'>('all');

  // Sync tab with URL query parameter (e.g. /service?tab=open)
  useEffect(() => {
    const handleUrlChange = () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        if (tab === 'open' || tab === 'resolved' || tab === 'all') {
          setFilterTab(tab as any);
        }
      }
    };
    handleUrlChange();
    window.addEventListener('popstate', handleUrlChange);
    return () => window.removeEventListener('popstate', handleUrlChange);
  }, []);

  // Selected Ticket Resolution Drawer / Modal
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [customerRemark, setCustomerRemark] = useState('');
  const [techQueryNotes, setTechQueryNotes] = useState('');
  const [partsCost, setPartsCost] = useState('0');
  const [isChargeable, setIsChargeable] = useState(false);
  const [proofPhotos, setProofPhotos] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Universal Followup Modal
  const [isFollowupOpen, setIsFollowupOpen] = useState(false);

  const loadTickets = () => {
    const token = localStorage.getItem('accessToken');
    if (!token || token === 'null' || token === 'undefined') {
      localStorage.clear();
      router.push('/');
      return;
    }

    setLoading(true);
    fetch('/api/v1/service/tickets', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const list = Array.isArray(data) ? data : (data?.data || []);
        setTickets(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        setTickets([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const openResolution = (ticket: any) => {
    setSelectedTicket(ticket);
    setCustomerRemark(ticket.customerRemark || 'Customer reported inverter red light flashing since yesterday.');
    setTechQueryNotes(ticket.issueType || '');
    setPartsCost(ticket.isChargeable ? '450' : '0');
    setIsChargeable(ticket.isChargeable || false);
    setProofPhotos(ticket.repairPhotos || ['inverter_display.jpg']);
  };

  const [proofFiles, setProofFiles] = useState<File[]>([]);

  const handleResolveTicket = async (status: 'RESOLVED' | 'DRAFT') => {
    if (!selectedTicket) return;

    setIsSubmitting(true);
    try {
      let uploadedPaths = proofPhotos;
      if (proofFiles.length > 0) {
        uploadedPaths = await uploadMultipleFilesToServer(proofFiles, 'service');
      }

      const res = await fetchWithAuth(`/api/v1/service/tickets/${selectedTicket.id}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partsUsed: [techQueryNotes || 'Inspection & tuning'],
          daysToResolve: 1,
          isChargeable,
          repairCost: Number(partsCost) || 0,
          description: techQueryNotes,
          customerRemark,
          repairPhotos: uploadedPaths,
        }),
      });

      if (res.ok) {
        toast.success(
          status === 'RESOLVED'
            ? `Service Ticket ${selectedTicket.ticketNo} marked Resolved!`
            : 'Service notes updated!'
        );
        setSelectedTicket(null);
        setProofFiles([]);
        loadTickets();
      } else {
        toast.error('Failed to submit report.');
      }
    } catch {
      toast.error('Error submitting report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = tickets.filter((t) => {
    if (filterTab === 'open' && t.status === 'RESOLVED') return false;
    if (filterTab === 'resolved' && t.status !== 'RESOLVED') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const num = (t.ticketNo || '').toLowerCase();
      const cust = (t.inquiry?.customerName || '').toLowerCase();
      const issue = (t.issueType || '').toLowerCase();
      return num.includes(q) || cust.includes(q) || issue.includes(q);
    }
    return true;
  });

  const openTicketsCount = tickets.filter((t) => t.status !== 'RESOLVED').length;
  const resolvedCount = tickets.filter((t) => t.status === 'RESOLVED').length;

  return (
    <div className="min-h-screen bg-typhoon-sand pb-8">
      {/* 1. Standard Header & Tiles (Mobile only) */}
      <div className="lg:hidden">
        <Header
          role={user?.role || 'SERVICE_TECH'}
          initials={theme.tag}
          roleTitle="Service & Maintenance"
          subtitle="Customer Complaints & Rooftop Support"
        />

        {/* 2. Floating Overlap Summary Tiles */}
        <SummaryTiles
          role={user?.role || 'SERVICE_TECH'}
          tiles={[
            {
              icon: <Wrench className="w-4 h-4 text-emerald-600" />,
              value: String(openTicketsCount),
              label: 'Open Queries',
            },
            {
              icon: <CheckCircle2 className="w-4 h-4 text-typhoon-gold" />,
              value: String(resolvedCount),
              label: 'Resolved Today',
            },
          ]}
        />

        {/* 3. Priority Service Card */}
        {(() => {
          const priorityTicket = tickets.find((t) => t.status !== 'RESOLVED' && t.isUrgent) || tickets.find((t) => t.status !== 'RESOLVED');
          if (!priorityTicket) return null;
          return (
            <PriorityCard
              role={user?.role || 'SERVICE_TECH'}
              icon={<AlertCircle className="w-5 h-5 text-rose-600" />}
              title={`${priorityTicket.isUrgent ? 'Urgent' : 'Active'} Ticket · ${priorityTicket.ticketNo}`}
              subtitle={`${priorityTicket.inquiry?.customerName || 'Customer'} · ${priorityTicket.issueType || 'Service Request'}`}
              badgeText={priorityTicket.isUrgent ? 'Urgent' : 'Open'}
              onClick={() => openResolution(priorityTicket)}
            />
          );
        })()}
      </div>

      <div className="max-w-4xl mx-auto px-4 lg:px-0 mt-3 lg:mt-0 space-y-3">
        {/* Search & New After-Service Inquiry */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-typhoon-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ticket no, customer or error..."
              className="w-full pl-10 pr-4 py-3 bg-white rounded-2xl text-sm sm:text-xs font-medium text-typhoon-navy border border-typhoon-border shadow-soft focus:outline-none focus:border-typhoon-gold transition"
            />
          </div>
          <button
            onClick={() => router.push('/service/new')}
            className="px-4 py-3 rounded-2xl bg-typhoon-navy hover:bg-typhoon-navy-light text-white text-xs font-bold shadow-soft transition flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4 text-typhoon-gold" />
            <span>After-Service Inquiry</span>
          </button>
        </div>

        {/* Tab Filters */}
        <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-2xl border border-typhoon-border shadow-soft">
          <button
            onClick={() => setFilterTab('all')}
            className={`py-2 px-1 rounded-xl text-[11px] sm:text-xs font-bold transition truncate ${
              filterTab === 'all'
                ? 'bg-typhoon-navy text-white shadow-sm'
                : 'text-typhoon-muted hover:text-typhoon-navy'
            }`}
          >
            All Tickets
          </button>
          <button
            onClick={() => setFilterTab('open')}
            className={`py-2 px-1 rounded-xl text-[11px] sm:text-xs font-bold transition truncate ${
              filterTab === 'open'
                ? 'bg-typhoon-navy text-white shadow-sm'
                : 'text-typhoon-muted hover:text-typhoon-navy'
            }`}
          >
            Open ({openTicketsCount})
          </button>
          <button
            onClick={() => setFilterTab('resolved')}
            className={`py-2 px-1 rounded-xl text-[11px] sm:text-xs font-bold transition truncate ${
              filterTab === 'resolved'
                ? 'bg-typhoon-navy text-white shadow-sm'
                : 'text-typhoon-muted hover:text-typhoon-navy'
            }`}
          >
            Resolved
          </button>
        </div>

        {/* Tickets List */}
        <div className="space-y-3 pt-1">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 border border-typhoon-border shadow-soft text-center space-y-2">
              <Wrench className="w-8 h-8 text-typhoon-muted mx-auto" />
              <h3 className="text-sm font-bold text-typhoon-navy">No service tickets</h3>
              <p className="text-xs text-typhoon-muted">All customer solar plants operating nominally.</p>
            </div>
          ) : (
            filtered.map((ticket) => {
              const isResolved = ticket.status === 'RESOLVED';

              return (
                <div
                  key={ticket.id}
                  className="bg-white rounded-3xl p-4 sm:p-5 border border-typhoon-border shadow-soft space-y-3 transition hover:border-typhoon-gold"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-md bg-typhoon-sand text-typhoon-navy border border-typhoon-border shrink-0">
                          {ticket.ticketNo}
                        </span>
                        {ticket.isUrgent && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                            Urgent SLA
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-typhoon-navy mt-1.5 truncate">
                        {ticket.inquiry?.customerName || 'Customer'}
                      </h4>
                      <p className="text-xs text-typhoon-muted break-words">
                        {ticket.inquiry?.requestedKw || '6'} kW · {ticket.inquiry?.city || 'Gujarat'} · {ticket.inquiry?.customerPhone || ''}
                      </p>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 whitespace-nowrap ${
                        isResolved
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {isResolved ? 'Resolved' : 'Action Due'}
                    </span>
                  </div>

                  {/* Minimal project & query detail */}
                  <div className="p-3 bg-typhoon-sand/40 rounded-xl border border-typhoon-border/80 text-xs space-y-1">
                    <span className="text-[10px] uppercase font-bold text-typhoon-muted block">
                      Reported Issue
                    </span>
                    <p className="font-semibold text-typhoon-navy break-words">{ticket.issueType}</p>
                    {ticket.assignedTechnician?.name && (
                      <p className="text-[11px] text-emerald-700 font-semibold pt-0.5">
                        Assigned Tech: {ticket.assignedTechnician.name}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                    <a
                      href={`tel:${ticket.inquiry?.customerPhone}`}
                      className="text-xs font-bold text-typhoon-navy hover:text-typhoon-gold flex items-center gap-1.5 transition"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Call Customer</span>
                    </a>

                    <div className="flex items-center gap-2 flex-wrap">
                      {(user?.role === 'ADMIN' || user?.role === 'OPS_MANAGER') && (
                        <button
                          onClick={() => router.push(`/service/assign/${ticket.ticketNo}`)}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 transition"
                        >
                          {ticket.assignedTechnicianId ? 'Reassign Tech' : 'Assign Tech'}
                        </button>
                      )}
                      <button
                        onClick={() => setIsFollowupOpen(true)}
                        className="px-2.5 py-1.5 rounded-xl bg-typhoon-sand hover:bg-typhoon-sand-dark text-typhoon-navy text-xs font-bold border border-typhoon-border transition"
                      >
                        Follow-up
                      </button>
                      <button
                        onClick={() => openResolution(ticket)}
                        className="px-3.5 py-1.5 rounded-xl bg-typhoon-navy hover:bg-typhoon-navy-light text-white text-xs font-bold shadow-soft transition flex items-center gap-1"
                      >
                        <span>Resolve</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Interactive Service Resolution Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-t-[32px] sm:rounded-[32px] max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-typhoon-border overflow-hidden animate-in slide-in-from-bottom duration-300">
            {/* Modal Header */}
            <div
              style={{ backgroundColor: 'var(--s)' }}
              className="p-5 text-white flex items-center justify-between"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/70 block">
                  Service Ticket Resolution
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  {selectedTicket.ticketNo} · {selectedTicket.inquiry?.customerName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* Minimal Project Details Box */}
              <div className="bg-typhoon-sand/40 p-3.5 rounded-2xl border border-typhoon-border/80 text-xs space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-typhoon-muted font-bold block">Capacity</span>
                    <span className="font-bold text-typhoon-navy">
                      {selectedTicket.inquiry?.requestedKw || '6.0'} kW Solar
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-typhoon-muted font-bold block">Phase</span>
                    <span className="font-bold text-typhoon-navy">
                      {selectedTicket.inquiry?.meterPhase || 'Single Phase'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-typhoon-muted font-bold block">Location</span>
                    <span className="font-bold text-typhoon-navy">
                      {selectedTicket.inquiry?.city || 'Gujarat'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-typhoon-muted font-bold block">Warranty</span>
                    <span className="font-bold text-emerald-700">Active (5 Yrs Inverter)</span>
                  </div>
                </div>
              </div>

              {/* What Customer Told */}
              <div>
                <label className="text-xs font-bold text-typhoon-navy block mb-1">
                  Customer Statement (What Customer Told)
                </label>
                <textarea
                  rows={2}
                  value={customerRemark}
                  onChange={(e) => setCustomerRemark(e.target.value)}
                  placeholder="Customer remarks on phone or site visit..."
                  className="w-full p-3 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs text-typhoon-navy focus:outline-none focus:border-typhoon-gold font-medium"
                />
              </div>

              {/* Technician Query & Solution */}
              <div>
                <label className="text-xs font-bold text-typhoon-navy block mb-1">
                  Technician Query Finding & Action Taken
                </label>
                <textarea
                  rows={2}
                  value={techQueryNotes}
                  onChange={(e) => setTechQueryNotes(e.target.value)}
                  placeholder="Root cause found, connections tightened, firmware reset..."
                  className="w-full p-3 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs text-typhoon-navy focus:outline-none focus:border-typhoon-gold font-medium"
                />
              </div>

              {/* Cost of Query / Parts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-typhoon-navy block mb-1">
                    Repair / Replacement Cost (₹)
                  </label>
                  <div className="relative">
                    <IndianRupee className="w-3.5 h-3.5 text-typhoon-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      value={partsCost}
                      onChange={(e) => setPartsCost(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-sm sm:text-xs text-typhoon-navy font-bold focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-typhoon-navy block mb-1">
                    Billing Status
                  </label>
                  <select
                    value={isChargeable ? 'chargeable' : 'warranty'}
                    onChange={(e) => setIsChargeable(e.target.value === 'chargeable')}
                    className="w-full px-3 py-2 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-sm sm:text-xs text-typhoon-navy font-medium focus:outline-none"
                  >
                    <option value="warranty">Free under Warranty</option>
                    <option value="chargeable">Chargeable to Customer</option>
                  </select>
                </div>
              </div>

              {/* Upload Proof */}
              <div>
                <label className="text-xs font-bold text-typhoon-navy block mb-1">
                  Upload Repair Proof Photos
                </label>
                <div className="border border-dashed border-typhoon-border rounded-xl p-3 text-center bg-typhoon-sand/30 overflow-hidden">
                  <Camera className="w-6 h-6 text-typhoon-gold mx-auto mb-1" />
                  <span className="text-[11px] font-semibold text-typhoon-navy block">
                    Upload technician proof photo
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setProofPhotos((prev) => [...prev, e.target.files![0].name]);
                        toast.success('Proof photo attached!');
                      }
                    }}
                    className="mt-1 w-full max-w-full text-[10px] text-typhoon-muted"
                  />
                </div>
                {proofPhotos.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {proofPhotos.map((p, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-medium bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg border border-emerald-200 max-w-full truncate"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 bg-typhoon-sand/30 border-t border-typhoon-border flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => handleResolveTicket('DRAFT')}
                disabled={isSubmitting}
                className="flex-1 py-3 px-4 rounded-xl bg-white hover:bg-typhoon-sand text-typhoon-navy font-bold text-xs border border-typhoon-border transition whitespace-nowrap"
              >
                Save Notes
              </button>

              <button
                type="button"
                onClick={() => handleResolveTicket('RESOLVED')}
                disabled={isSubmitting}
                style={{
                  backgroundColor: theme.hex.accentBg,
                  color: theme.hex.accentTextColor,
                }}
                className="flex-1 py-3 px-4 rounded-xl font-bold text-xs shadow-soft transition flex items-center justify-center gap-1.5 hover:opacity-90 whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSubmitting ? 'Updating...' : 'Query Resolved'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Universal Follow-up Modal */}
      <FollowUpModal
        isOpen={isFollowupOpen}
        onClose={() => setIsFollowupOpen(false)}
        inquiryId={selectedTicket?.inquiry?.followupId || selectedTicket?.inquiry?.id}
        onSuccess={() => {
          setIsFollowupOpen(false);
          loadTickets();
        }}
      />
    </div>
  );
}
