'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
  ChevronLeft,
  IndianRupee,
  Phone,
  Upload,
  CheckCircle2,
  Receipt,
  Clock,
  FileText,
  Eye,
  Download,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { fetchWithAuth, uploadFileToServer } from '@/lib/api';
import { useCurrentUser } from '@/lib/use-current-user';
import { FollowUpModal } from '@/components/FollowUpModal';
import { QuotationPdfPreview } from '@/components/QuotationPdfPreview';

export default function RecordPaymentPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { theme } = useCurrentUser();
  const [ledger, setLedger] = useState<any>(null);
  const projectId = params.id.startsWith('TYP-') ? params.id : `TYP-2026-${params.id.replace('F-', '')}`;

  // Follow-up logger
  const [promisedDate, setPromisedDate] = useState('2026-11-14');
  const [followupNotes, setFollowupNotes] = useState(
    'Customer promised payment on terrace material delivery.'
  );
  const [isFollowupSaved, setIsFollowupSaved] = useState(false);

  // Payment Recording Form
  const [milestoneType, setMilestoneType] = useState<'80% Unload Milestone' | '20% Final Settlement'>('80% Unload Milestone');
  const [amount, setAmount] = useState('160000');
  const [paymentMode, setPaymentMode] = useState<'Cheque' | 'NEFT/RTGS' | 'UPI' | 'Cash'>('Cheque');
  const [refNumber, setRefNumber] = useState('CHQ-882910');
  const [paymentProofFile, setPaymentProofFile] = useState<string | null>(null);
  const [proofFileObj, setProofFileObj] = useState<File | null>(null);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [inquiry, setInquiry] = useState<any>(null);
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [showTotalPdfModal, setShowTotalPdfModal] = useState(false);
  const [savingTotalPdf, setSavingTotalPdf] = useState(false);
  const [activeTab, setActiveTab] = useState<'milestones' | 'record' | 'followup' | 'billing'>('milestones');
  const totalPdfContainerRef = useRef<HTMLDivElement | null>(null);

  const loadLedger = async () => {
    try {
      const [res, inqRes] = await Promise.all([
        fetchWithAuth(`/api/v1/payments/ledger/${params.id}`),
        fetchWithAuth(`/api/v1/inquiries/${params.id}`).catch(() => null),
      ]);
      if (inqRes && inqRes.ok) {
        const inqRaw = await inqRes.json();
        setInquiry(inqRaw?.data || inqRaw);
      }
      if (res.ok) {
        const json = await res.json();
        const data = json?.data || json;
        setLedger(data);
        const pendingM = (data?.milestones || []).find((m: any) => m.status !== 'PAID') || data?.milestones?.[0];
        if (pendingM) {
          setSelectedMilestoneId(pendingM.id);
          setMilestoneType(pendingM.title);
          const rem = Math.max(0, Number(pendingM.amount) - Number(pendingM.paidAmount || 0));
          setAmount(String(rem || pendingM.amount));
        } else if (data?.totalPending > 0) {
          setAmount(String(data.totalPending));
        }
      }
    } catch (err) {
      // silent
    }
  };

  useEffect(() => {
    loadLedger();
  }, [params.id]);

  const handleSavePaymentFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followupNotes.trim()) {
      toast.error('Please enter payment follow-up remarks.');
      return;
    }
    try {
      setLoading(true);
      await fetchWithAuth('/api/v1/followups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: params.id,
          stage: 'MATERIAL_UNLOADED',
          status: 'CALL_DONE',
          description: followupNotes,
          committedDate: new Date(promisedDate).toISOString(),
        }),
      });

      setIsFollowupSaved(true);
      toast.success('Payment follow-up remarks & promised date saved to database!');
    } catch (err: any) {
      toast.error(err.message || 'Error saving follow-up');
    } finally {
      setLoading(false);
    }
  };

  const [isFollowupOpen, setIsFollowupOpen] = useState(false);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || Number(amount) <= 0) {
      toast.error('Please enter a valid payment amount.');
      return;
    }

    const milestoneId = selectedMilestoneId || ledger?.milestones?.[0]?.id;

    try {
      setLoading(true);
      let proofFilePath: string | undefined;
      if (proofFileObj) {
        proofFilePath = await uploadFileToServer(proofFileObj, 'payments');
      }

      const res = await fetchWithAuth('/api/v1/payments/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          milestoneId: milestoneId || undefined,
          inquiryId: params.id,
          title: milestoneType,
          amount: Number(amount),
          paymentMode,
          transactionRef: refNumber,
          proofFilePath,
        }),
      });

      if (!res.ok) throw new Error('Failed to record payment in ledger');

      toast.success(
        `Payment of ₹${Number(amount).toLocaleString('en-IN')} recorded successfully in database! Receipt generated.`
      );
      router.push('/payments');
    } catch (err: any) {
      toast.error(err.message || 'Error recording payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-typhoon-sand pb-28 lg:pb-12">
      {/* Top Header with dynamic active user role theme */}
      <div
        style={{
          background: theme.hex.cardDarkGradient || theme.hex.cardDarkBg || '#3D1020',
        }}
        className="text-white pt-6 pb-8 px-4 sm:px-6 rounded-b-[32px] lg:rounded-3xl shadow-soft border-b border-white/10 transition-colors duration-300 relative overflow-hidden"
      >
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
            <button
              onClick={() => router.back()}
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <span
                style={{
                  backgroundColor: theme.hex.accentBg,
                  color: theme.hex.accentTextColor,
                }}
                className="text-[10px] font-medium px-2.5 py-0.5 rounded-full uppercase tracking-wider"
              >
                MILESTONE ACCOUNTS
              </span>
              <span className="text-xs text-white/70">Meera (Finance)</span>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-serif font-normal text-white tracking-tight">
                Record Payment & Receipt
              </h1>
              <p
                style={{ color: theme.hex.accentBg }}
                className="text-xs font-medium mt-1"
              >
                Project {ledger?.inquiry?.followupId || projectId} · {ledger?.inquiry?.customerName || inquiry?.customerName || 'Customer'}
                {(ledger?.inquiry?.customerPhone || inquiry?.customerPhone) ? ` (+91 ${ledger?.inquiry?.customerPhone || inquiry?.customerPhone})` : ''}
              </p>
            </div>

            <a
              href={`tel:+91${(ledger?.inquiry?.customerPhone || '').replace(/\D/g, '').slice(-10)}`}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition shadow-soft self-start md:self-auto"
            >
              <Phone className="w-4 h-4" />
              <span>Call Customer for Payment</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-4xl mx-auto px-4 lg:px-6 pt-4 space-y-4">
        {/* Horizontal Tab Switcher (Matches Portal / Material UI Pattern) */}
        <div className="bg-white p-1.5 rounded-2xl border border-typhoon-border shadow-soft flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth flex-nowrap">
          {[
            { id: 'milestones', label: '1. Milestones' },
            { id: 'record', label: '2. Record Payment' },
            { id: 'followup', label: '3. Follow-up' },
            { id: 'billing', label: '4. Bill Filing & PDF' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-typhoon-navy text-white shadow-sm'
                  : 'bg-typhoon-sand/40 text-typhoon-navy/80 hover:bg-typhoon-sand'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: MILESTONES & LEDGER */}
        {activeTab === 'milestones' && (
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-typhoon-navy">
                Project Milestone Breakdown
              </h3>
              <span className="text-[11px] font-semibold text-typhoon-muted">
                {ledger?.inquiry?.requestedKw || inquiry?.requestedKw || '-'} kW {ledger?.inquiry?.meterPhase || inquiry?.meterPhase || ''}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="col-span-2 sm:col-span-1 bg-typhoon-sand/40 p-3.5 rounded-2xl border border-typhoon-border/80">
                <span className="text-[10px] text-typhoon-muted font-bold uppercase block">
                  Total Closed Deal
                </span>
                <span className="text-lg font-bold text-typhoon-navy block mt-0.5">
                  ₹{Number(ledger?.totalDealAmount ?? ledger?.dealAmount ?? inquiry?.dealAmount ?? 0).toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] text-typhoon-muted">Agreed project value</span>
              </div>

              <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200">
                <span className="text-[10px] text-emerald-700 font-bold uppercase block">
                  Total Paid
                </span>
                <span className="text-base sm:text-lg font-bold text-emerald-800 block mt-0.5">
                  ₹{Number(ledger?.totalPaid || 0).toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] sm:text-[11px] text-emerald-700 font-semibold">Collected</span>
              </div>

              <div className="bg-rose-50 p-3.5 rounded-2xl border border-rose-200">
                <span className="text-[10px] text-rose-600 font-bold uppercase block">
                  Pending Balance
                </span>
                <span className="text-base sm:text-lg font-bold text-rose-700 block mt-0.5">
                  ₹{Number(ledger?.totalPending || 0).toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] sm:text-[11px] text-rose-600 font-semibold">Remaining</span>
              </div>
            </div>

            {Array.isArray(ledger?.milestones) && ledger.milestones.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-typhoon-muted">
                  Payment Terms / Milestones ({ledger.milestones.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ledger.milestones.map((m: any) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMilestoneId(m.id);
                        setMilestoneType(m.title);
                        const rem = Math.max(0, Number(m.amount) - Number(m.paidAmount || 0));
                        setAmount(String(rem || m.amount));
                      }}
                      className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                        selectedMilestoneId === m.id
                          ? 'border-typhoon-navy bg-typhoon-sand/50 shadow-xs'
                          : 'border-typhoon-border bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-typhoon-navy break-words leading-snug min-w-0 flex-1">
                          {m.title}
                        </span>
                        {(() => {
                          const stage = ledger?.currentStage || inquiry?.currentStage || '';
                          const unloadReached = [
                            'MATERIAL_UNLOADED',
                            'INSTALLATION_DONE',
                            'METER_FILE_SUBMITTED',
                            'METER_STARTED',
                            'SUBSIDY_CLAIMED',
                            'SUBSIDY_DISBURSED',
                            'SUBSIDY_RECEIVED',
                            'COMPLETED',
                          ].includes(stage);
                          const installReached = [
                            'INSTALLATION_DONE',
                            'METER_FILE_SUBMITTED',
                            'METER_STARTED',
                            'SUBSIDY_CLAIMED',
                            'SUBSIDY_DISBURSED',
                            'SUBSIDY_RECEIVED',
                            'COMPLETED',
                          ].includes(stage);
                          const isDueNow =
                            m.status === 'DUE' ||
                            (m.milestoneType === 'MATERIAL_UNLOAD' && unloadReached) ||
                            (m.milestoneType === 'INSTALLATION_METER' && installReached) ||
                            m.milestoneType === 'BOOKING_ADVANCE';
                          const badgeLabel =
                            m.status === 'PAID' ? 'PAID' : isDueNow ? 'DUE NOW' : 'UPCOMING';
                          const badgeCls =
                            m.status === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isDueNow
                              ? 'bg-rose-50 text-rose-600 border border-rose-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200';
                          return (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap ${badgeCls}`}
                            >
                              {badgeLabel}
                            </span>
                          );
                        })()}
                      </div>
                      <p className="text-[11px] text-typhoon-muted mt-1">
                        Amount: ₹{Number(m.amount).toLocaleString('en-IN')} · Paid: ₹{Number(m.paidAmount || 0).toLocaleString('en-IN')}
                      </p>
                      {m.proofFilePath && (
                        <a
                          href={m.proofFilePath}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[11px] font-semibold text-sky-700 underline mt-1.5 inline-block"
                        >
                          View Uploaded Proof
                        </a>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('record')}
              className="w-full py-3.5 px-4 rounded-2xl bg-typhoon-gold hover:bg-typhoon-gold-dark text-typhoon-navy font-bold text-xs shadow-soft transition cursor-pointer"
            >
              Record Payment for Selected Milestone →
            </button>
          </div>
        )}

        {/* TAB 3: PAYMENT FOLLOW-UP & PROMISED DATE */}
        {activeTab === 'followup' && (
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-typhoon-navy">
                  Payment Follow-Up &amp; Promised Date
                </h3>
                <p className="text-xs text-typhoon-muted mt-0.5">
                  Log customer payment promises &amp; call remarks
                </p>
              </div>
              {isFollowupSaved && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 shrink-0 whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Follow-up Saved
                </span>
              )}
            </div>

            <form onSubmit={handleSavePaymentFollowup} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                    Promised Payment Date
                  </label>
                  <input
                    type="date"
                    value={promisedDate}
                    onChange={(e) => setPromisedDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs text-typhoon-navy focus:border-typhoon-gold focus:outline-none"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                    Payment Discussion Remarks
                  </label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={followupNotes}
                      onChange={(e) => setFollowupNotes(e.target.value)}
                      placeholder="e.g. Customer promised cheque tomorrow at 11 AM..."
                      className="w-full px-3 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs text-typhoon-navy focus:border-typhoon-gold focus:outline-none"
                      required
                    />
                    <button
                      type="submit"
                      className="w-full sm:w-auto py-2.5 px-5 bg-typhoon-navy hover:bg-typhoon-navy-light text-white text-xs font-bold rounded-xl transition shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: RECORD INWARD MILESTONE COLLECTION */}
        {activeTab === 'record' && (
          <form
            onSubmit={handleRecordPayment}
            className="bg-white rounded-3xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-4"
          >
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-typhoon-gold" />
            <h3 className="text-sm font-bold text-typhoon-navy">
              Record Inward Milestone Collection
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                Milestone Stage
              </label>
              <select
                value={milestoneType}
                onChange={(e) => setMilestoneType(e.target.value as any)}
                className="w-full px-3 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs font-bold text-typhoon-navy focus:border-typhoon-gold focus:outline-none"
              >
                <option value="80% Unload Milestone">1st Milestone: 80% (Material Unloaded)</option>
                <option value="20% Final Settlement">2nd Milestone: 20% (Net Meter Live)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                Amount Received (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs font-bold text-typhoon-navy focus:border-typhoon-gold focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                Payment Mode <span className="text-rose-500">*</span>
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as any)}
                className="w-full px-3 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs font-bold text-typhoon-navy focus:border-typhoon-gold focus:outline-none"
              >
                <option value="Cheque">Bank Cheque</option>
                <option value="NEFT/RTGS">NEFT / RTGS Online Transfer</option>
                <option value="UPI">UPI / QR Code</option>
                <option value="Cash">Cash Receipt</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                Cheque / UTR / Transaction No <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={refNumber}
                onChange={(e) => setRefNumber(e.target.value)}
                placeholder="e.g. UTR-9988120489"
                className="w-full px-3 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs font-bold text-typhoon-navy focus:border-typhoon-gold focus:outline-none"
                required
              />
            </div>
          </div>

          {/* Proof Screenshot Upload */}
          <div>
            <label className="text-xs font-semibold text-typhoon-navy block mb-1">
              Payment Receipt / Transfer Proof
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="cursor-pointer px-4 py-2 bg-typhoon-sand hover:bg-typhoon-sand-dark text-typhoon-navy font-bold rounded-xl text-xs border border-typhoon-border/80 transition flex items-center gap-1.5 shrink-0">
                <Upload className="w-3.5 h-3.5 text-typhoon-gold" />
                <span>Upload Proof Screenshot</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      setProofFileObj(e.target.files[0]);
                      setPaymentProofFile(e.target.files[0].name);
                      toast.success('Payment receipt attached!');
                    }
                  }}
                  className="hidden"
                />
              </label>
              {paymentProofFile && (
                <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1 min-w-0 max-w-full">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">{paymentProofFile}</span>
                </span>
              )}
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3.5 px-4 bg-typhoon-gold hover:bg-typhoon-gold-dark text-typhoon-navy font-bold text-xs sm:text-sm rounded-2xl shadow-soft flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
            >
              <IndianRupee className="w-4 h-4 stroke-[2.5]" />
              <span>
                {loading ? 'Recording Payment...' : 'Record Payment in Ledger'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsFollowupOpen(true)}
              className="py-3.5 px-5 rounded-2xl bg-white hover:bg-typhoon-sand text-typhoon-navy font-bold text-xs border border-typhoon-border shadow-soft transition flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
            >
              <Clock className="w-4 h-4 text-typhoon-gold" />
              <span>Follow-up</span>
            </button>
          </div>
        </form>
        )}

        {/* TAB 4: BILL FILING & COMPLETE DOCUMENT PACKAGE */}
        {activeTab === 'billing' && (
        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-typhoon-border/60">
            <div>
              <h3 className="text-base font-serif font-bold text-typhoon-navy">
                Bill Filing &amp; Complete Document Package
              </h3>
              <p className="text-xs text-typhoon-muted">
                All portal documents, final quotation &amp; combined multi-page PDF for billing
              </p>
            </div>
            <span
              className={`text-[11px] font-bold px-3 py-1 rounded-full border self-start sm:self-auto ${
                inquiry?.portalApplication?.subsidyStatus === 'RECEIVED'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              Subsidy: {inquiry?.portalApplication?.subsidyStatus || 'PENDING'}
            </span>
          </div>

          {/* Final Quotation Card */}
          {inquiry?.quotation && (
            <div className="p-3.5 rounded-2xl bg-typhoon-sand/40 border border-typhoon-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-typhoon-navy">
                  Final Quotation · {inquiry.quotation.quotationNo || projectId}
                </p>
                <p className="text-[11px] text-typhoon-muted mt-0.5">
                  {inquiry.quotation.panelBrand} {inquiry.quotation.panelWattage}W × {inquiry.quotation.panelQuantity} · {inquiry.quotation.inverterBrand} {inquiry.quotation.inverterCapacityKw} kW · Gross ₹{Number(inquiry.quotation.grossCost || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuoteModal(true)}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-typhoon-sand border border-typhoon-border text-xs font-semibold text-typhoon-navy inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Final Quotation</span>
              </button>
            </div>
          )}

          {/* All Uploaded Portal & Project Documents */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-typhoon-navy">
              Uploaded Documents ({Array.isArray(inquiry?.documents) ? inquiry.documents.length : 0})
            </p>
            {Array.isArray(inquiry?.documents) && inquiry.documents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {inquiry.documents.map((doc: any) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-xl bg-typhoon-sand/30 border border-typhoon-border flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-typhoon-navy truncate">
                        {doc.title || doc.docType}
                      </p>
                      {doc.description && (
                        <p className="text-[11px] text-typhoon-muted truncate">{doc.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={doc.filePath}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white border border-typhoon-border text-[10px] font-semibold text-typhoon-navy inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" /> View
                      </a>
                      <a
                        href={doc.filePath}
                        download
                        className="px-2.5 py-1 rounded-lg bg-white border border-typhoon-border text-[10px] font-semibold text-typhoon-navy inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-typhoon-muted">No documents uploaded yet.</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowTotalPdfModal(true)}
            className="w-full py-3.5 px-4 rounded-2xl bg-typhoon-navy hover:bg-typhoon-navy-light text-white font-bold text-xs shadow-soft flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <FileText className="w-4 h-4 text-typhoon-gold shrink-0" />
            <span>Preview &amp; Save Total PDF Package</span>
          </button>
        </div>
        )}
      </div>

      {/* Final Quotation Preview Modal */}
      {showQuoteModal && inquiry?.quotation && (
        <QuotationPdfPreview
          data={{
            quotationNo: inquiry.quotation.quotationNo || `TSS/2627/${projectId}`,
            createdByName: inquiry?.assignedSalesperson?.fullName || 'Typhoon Solar',
            customerName: inquiry.customerName,
            contactNo: inquiry.customerPhone,
            address: [inquiry.address, inquiry.city].filter(Boolean).join(', '),
            projectType: Number(inquiry.requestedKw) > 10 ? 'Commercial Solar Project' : 'Residential Solar Project',
            systemSizeKw: Number(inquiry.requestedKw || 6),
            panelWattage: Number(inquiry.quotation.panelWattage || 580),
            panelBrand: inquiry.quotation.panelBrand || 'Waaree',
            panelTech: inquiry.quotation.panelTech || 'Topcon',
            numPanels: Number(inquiry.quotation.panelQuantity || 10),
            inverterKw: Number(inquiry.quotation.inverterCapacityKw || 6),
            inverterBrand: inquiry.quotation.inverterBrand || 'Growatt',
            meterPhase: inquiry.meterPhase || 'Single Phase',
            ratePerKw: Math.round(Number(inquiry.quotation.grossCost || 0) / (Number(inquiry.requestedKw) || 1)),
            systemCost: Number(inquiry.quotation.grossCost || 0),
            gedaFee: 2500,
            meterCharges: (inquiry.meterPhase || '').toLowerCase().includes('three') ? 4950 : 2950,
            totalCost: Number(inquiry.quotation.grossCost || 0),
            subsidyAmount: Number(inquiry.quotation.centralSubsidy || 78000),
            netCostAfterSubsidy: Math.max(0, Number(inquiry.quotation.grossCost || 0) - Number(inquiry.quotation.centralSubsidy || 78000)),
            firstPaymentAmount: Math.round(Number(inquiry.quotation.grossCost || 0) * 0.8),
            finalPaymentAmount: Number(inquiry.quotation.grossCost || 0) - Math.round(Number(inquiry.quotation.grossCost || 0) * 0.8),
            annualGenerationKwh: Math.round(Number(inquiry.requestedKw || 6) * 4.5 * 365),
            annualSavingsRs: Math.round(Number(inquiry.requestedKw || 6) * 4.5 * 365 * 7.5),
            paybackYears: 3.2,
            treesSavedAnnually: 120,
            co2ReductionTonnes: 5.5,
            bomItems: Array.isArray(inquiry.quotation.bomItems) ? inquiry.quotation.bomItems : [],
            inquiryId: inquiry.followupId || params.id,
          }}
          onClose={() => setShowQuoteModal(false)}
        />
      )}

      {/* Total Combined PDF Package Preview & Save Modal */}
      {showTotalPdfModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-typhoon-border">
            <div className="px-5 py-4 border-b border-typhoon-border flex items-center justify-between gap-2 bg-typhoon-sand/30">
              <div>
                <h3 className="text-sm font-bold text-typhoon-navy">
                  Total Bill Filing PDF Package · {projectId}
                </h3>
                <p className="text-[11px] text-typhoon-muted">
                  Includes Cover Summary, Final Quotation &amp; All Uploaded Portal Documents
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTotalPdfModal(false)}
                className="w-8 h-8 rounded-full bg-white border border-typhoon-border flex items-center justify-center text-typhoon-navy cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4 sm:p-6 bg-slate-100 space-y-6">
              <div ref={totalPdfContainerRef} className="space-y-6">
                {/* Page 1: Bill Filing Cover & Payment + Quotation Summary */}
                <div className="pdf-page-block bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 space-y-5">
                  <div className="flex items-center justify-between border-b-2 border-[#0B1E36] pb-4">
                    <div className="flex items-center gap-3">
                      <img src="/images/typhoon-logo.png" alt="Typhoon Solar" className="h-10 w-auto object-contain" />
                      <div>
                        <h2 className="text-base font-bold text-[#0B1E36]">TYPHOON SOLAR SYSTEM</h2>
                        <p className="text-[11px] text-slate-500">Final Bill Filing &amp; Project Dossier</p>
                      </div>
                    </div>
                    <div className="text-right text-xs">
                      <p className="font-bold text-[#0B1E36]">Project {projectId}</p>
                      <p className="text-slate-500">SR No: {inquiry?.portalApplication?.srNumber || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Customer Details</p>
                      <p className="font-bold text-[#0B1E36] text-sm">{inquiry?.customerName || ledger?.customerName}</p>
                      <p className="text-slate-700">Phone: {inquiry?.customerPhone || ledger?.customerPhone}</p>
                      <p className="text-slate-700">Address: {[inquiry?.address, inquiry?.city].filter(Boolean).join(', ')}</p>
                    </div>
                    <div className="space-y-1 sm:text-right">
                      <p className="text-[10px] font-bold uppercase text-slate-400">System &amp; Subsidy</p>
                      <p className="text-slate-700">Capacity: <strong>{inquiry?.requestedKw || 6} kW</strong> ({inquiry?.meterPhase || 'Single Phase'})</p>
                      <p className="text-slate-700">Deal Amount: <strong>₹{Number(inquiry?.dealAmount || inquiry?.quotation?.grossCost || 0).toLocaleString('en-IN')}</strong></p>
                      <p className="text-emerald-700 font-semibold">Subsidy Status: {inquiry?.portalApplication?.subsidyStatus || 'PENDING'}</p>
                    </div>
                  </div>

                  {/* Payment Milestones */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#0B1E36]">Payment Milestones Ledger</p>
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#0B1E36] text-white text-left">
                          <th className="py-2 px-3 border border-[#0B1E36]">Milestone</th>
                          <th className="py-2 px-3 border border-[#0B1E36]">Amount</th>
                          <th className="py-2 px-3 border border-[#0B1E36]">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(ledger?.milestones || inquiry?.payments || []).map((m: any, i: number) => (
                          <tr key={m.id || i} className="bg-white">
                            <td className="py-2 px-3 border border-slate-200">{m.title || m.milestoneType}</td>
                            <td className="py-2 px-3 border border-slate-200 font-semibold">₹{Number(m.amount || 0).toLocaleString('en-IN')}</td>
                            <td className="py-2 px-3 border border-slate-200">{m.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Final Quotation BOM */}
                  {Array.isArray(inquiry?.quotation?.bomItems) && inquiry.quotation.bomItems.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#0B1E36]">
                        Final Quotation BOM ({inquiry.quotation.quotationNo || projectId})
                      </p>
                      <table className="w-full text-[11px] border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-[#0B1E36] text-left">
                            <th className="py-1.5 px-2 border border-slate-200">Sr.</th>
                            <th className="py-1.5 px-2 border border-slate-200">Item</th>
                            <th className="py-1.5 px-2 border border-slate-200">Qty</th>
                            <th className="py-1.5 px-2 border border-slate-200">Remarks</th>
                          </tr>
                        </thead>
                        <tbody>
                          {inquiry.quotation.bomItems.map((b: any, idx: number) => (
                            <tr key={idx}>
                              <td className="py-1.5 px-2 border border-slate-200">{idx + 1}</td>
                              <td className="py-1.5 px-2 border border-slate-200 font-medium">{b.name}</td>
                              <td className="py-1.5 px-2 border border-slate-200">{b.qty} {b.uom}</td>
                              <td className="py-1.5 px-2 border border-slate-200 text-slate-600">{b.remarks || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Subsequent Pages: Each Uploaded Document */}
                {(inquiry?.documents || []).map((doc: any, idx: number) => (
                  <div
                    key={doc.id || idx}
                    className="pdf-page-block bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <div>
                        <p className="text-xs font-bold text-[#0B1E36]">
                          Attachment {idx + 1}: {doc.title || doc.docType}
                        </p>
                        {doc.description && (
                          <p className="text-[11px] text-slate-500">{doc.description}</p>
                        )}
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {doc.docType}
                      </span>
                    </div>
                    {doc.filePath?.toLowerCase().endsWith('.pdf') ? (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                        <span>PDF Document: {doc.filePath}</span>
                        <a href={doc.filePath} target="_blank" rel="noopener noreferrer" className="font-bold text-typhoon-navy underline">
                          Open PDF
                        </a>
                      </div>
                    ) : (
                      <div className="flex justify-center bg-slate-50 rounded-xl p-2 border border-slate-200">
                        <img
                          src={doc.filePath}
                          alt={doc.title || doc.docType}
                          className="max-h-[520px] w-auto object-contain rounded-lg"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-typhoon-border bg-white flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTotalPdfModal(false)}
                className="px-4 py-2 rounded-xl border border-typhoon-border text-xs font-semibold text-typhoon-navy cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={savingTotalPdf}
                onClick={async () => {
                  if (!totalPdfContainerRef.current) return;
                  try {
                    setSavingTotalPdf(true);
                    const blocks = Array.from(
                      totalPdfContainerRef.current.querySelectorAll('.pdf-page-block')
                    ) as HTMLElement[];
                    const pdf = new jsPDF('p', 'mm', 'a4');
                    const pdfW = pdf.internal.pageSize.getWidth();
                    const pdfH = pdf.internal.pageSize.getHeight();
                    for (let i = 0; i < blocks.length; i++) {
                      const canvas = await html2canvas(blocks[i], {
                        scale: 1.5,
                        useCORS: true,
                        backgroundColor: '#ffffff',
                      });
                      const imgData = canvas.toDataURL('image/png');
                      const imgH = Math.min(pdfH - 10, (canvas.height * (pdfW - 10)) / canvas.width);
                      if (i > 0) pdf.addPage();
                      pdf.addImage(imgData, 'PNG', 5, 5, pdfW - 10, imgH);
                    }
                    pdf.save(`Total-Bill-Filing-${projectId}.pdf`);
                    toast.success('Total Bill Filing PDF saved!');
                  } catch (err: any) {
                    toast.error(err?.message || 'Failed to save PDF');
                  } finally {
                    setSavingTotalPdf(false);
                  }
                }}
                className="px-5 py-2 rounded-xl bg-typhoon-navy hover:bg-typhoon-navy-light text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-typhoon-gold" />
                <span>{savingTotalPdf ? 'Saving Total PDF...' : 'Save Total PDF'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Universal Follow-up Modal */}
      <FollowUpModal
        isOpen={isFollowupOpen}
        onClose={() => setIsFollowupOpen(false)}
        inquiryId={params.id}
        onSuccess={() => {
          setIsFollowupOpen(false);
          toast.success('Follow-up recorded!');
        }}
      />
    </div>
  );
}
