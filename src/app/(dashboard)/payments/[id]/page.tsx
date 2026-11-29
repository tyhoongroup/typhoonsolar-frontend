'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  IndianRupee,
  Phone,
  Upload,
  CheckCircle2,
  Receipt,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { fetchWithAuth, uploadFileToServer } from '@/lib/api';
import { useCurrentUser } from '@/lib/use-current-user';
import { FollowUpModal } from '@/components/FollowUpModal';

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

  const loadLedger = async () => {
    try {
      const res = await fetchWithAuth(`/api/v1/payments/ledger/${params.id}`);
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
    <div className="min-h-screen bg-typhoon-sand pb-8">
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
                Project {ledger?.inquiry?.followupId || projectId} · {ledger?.inquiry?.customerName || 'Customer'} ({ledger?.inquiry?.customerPhone ? `+91 ${ledger.inquiry.customerPhone}` : ''})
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
      <div className="max-w-4xl mx-auto px-4 lg:px-6 -mt-3 space-y-5">
        {/* Financial Milestone Summary Cards */}
        <div className="bg-white rounded-2xl p-6 border border-typhoon-border shadow-soft space-y-4">
          <h3 className="text-sm font-bold text-typhoon-navy">
            Project Milestone Breakdown
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-typhoon-sand/40 p-4 rounded-xl border border-typhoon-border/80">
              <span className="text-[10px] text-typhoon-muted font-bold uppercase block">
                Total Closed Deal
              </span>
              <span className="text-base font-bold text-typhoon-navy block mt-0.5">
                ₹{Number(ledger?.totalDealAmount || 0).toLocaleString('en-IN')}
              </span>
              <span className="text-[11px] text-typhoon-muted">
                {ledger?.inquiry?.requestedKw || '-'} kW {ledger?.inquiry?.meterPhase || ''}
              </span>
            </div>

            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
              <span className="text-[10px] text-emerald-700 font-bold uppercase block">
                Total Paid
              </span>
              <span className="text-base font-bold text-emerald-800 block mt-0.5">
                ₹{Number(ledger?.totalPaid || 0).toLocaleString('en-IN')}
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold">Collected across terms</span>
            </div>

            <div className="bg-rose-50 p-4 rounded-xl border border-rose-200">
              <span className="text-[10px] text-rose-600 font-bold uppercase block">
                Pending Balance
              </span>
              <span className="text-base font-bold text-rose-700 block mt-0.5">
                ₹{Number(ledger?.totalPending || 0).toLocaleString('en-IN')}
              </span>
              <span className="text-[11px] text-rose-600 font-semibold">Remaining across milestones</span>
            </div>
          </div>

          {Array.isArray(ledger?.milestones) && ledger.milestones.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-typhoon-muted">Payment Terms / Milestones</p>
              <div className="grid sm:grid-cols-2 gap-2">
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
                    className={`p-3 rounded-xl border text-left transition ${
                      selectedMilestoneId === m.id
                        ? 'border-typhoon-navy bg-typhoon-sand/50'
                        : 'border-typhoon-border bg-white hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-typhoon-navy">
                      <span>{m.title}</span>
                      <span className={m.status === 'PAID' ? 'text-emerald-700' : 'text-rose-600'}>
                        {m.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-typhoon-muted mt-0.5">
                      Amount: ₹{Number(m.amount).toLocaleString('en-IN')} · Paid: ₹{Number(m.paidAmount || 0).toLocaleString('en-IN')}
                    </p>
                    {m.proofFilePath && (
                      <a
                        href={m.proofFilePath}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[10px] font-semibold text-sky-700 underline mt-1 inline-block"
                      >
                        View Uploaded Proof
                      </a>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Payment Follow-up Logger */}
        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-typhoon-navy">
                Payment Follow-Up & Promised Date
              </h3>
              <p className="text-xs text-typhoon-muted">
                Log customer payment promises & call remarks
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
                  className="w-full px-3 py-2 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-sm sm:text-xs text-typhoon-navy focus:border-typhoon-gold focus:outline-none"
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
                    className="w-full px-3 py-2 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-sm sm:text-xs text-typhoon-navy focus:border-typhoon-gold focus:outline-none"
                    required
                  />
                  <button
                    type="submit"
                    className="py-2 px-4 bg-typhoon-navy hover:bg-typhoon-navy-light text-white text-xs font-bold rounded-xl transition shrink-0 whitespace-nowrap"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Record Payment Form */}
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
              className="flex-1 py-4 px-4 bg-typhoon-gold hover:bg-typhoon-gold-dark text-typhoon-navy font-bold text-sm rounded-2xl shadow-soft flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <IndianRupee className="w-4 h-4 stroke-[2.5]" />
              <span>
                {loading ? 'Recording Payment...' : 'Record Payment in Ledger'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsFollowupOpen(true)}
              className="py-3.5 sm:py-4 px-5 rounded-2xl bg-white hover:bg-typhoon-sand text-typhoon-navy font-bold text-xs border border-typhoon-border shadow-soft transition flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              <Clock className="w-4 h-4 text-typhoon-gold" />
              <span>Follow-up</span>
            </button>
          </div>
        </form>
      </div>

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
