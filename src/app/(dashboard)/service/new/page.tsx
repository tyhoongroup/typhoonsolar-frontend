'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Wrench, Send, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { fetchWithAuth } from '@/lib/api';
import { useCurrentUser } from '@/lib/use-current-user';

export default function AfterServicePublicInquiryPage() {
  const router = useRouter();
  const { theme } = useCurrentUser();

  const [inquiries, setInquiries] = useState<any[]>([]);
  const [selectedInquiryId, setSelectedInquiryId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [requestedKw, setRequestedKw] = useState('5');
  const [issueType, setIssueType] = useState('Inverter Error / Fault');
  const [description, setDescription] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [createdTicket, setCreatedTicket] = useState<any>(null);

  useEffect(() => {
    fetchWithAuth('/api/v1/inquiries')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.data || [];
        if (Array.isArray(list)) setInquiries(list);
      })
      .catch(() => {});
  }, []);

  const handleSelectProject = (inqId: string) => {
    setSelectedInquiryId(inqId);
    const found = inquiries.find((i) => i.id === inqId);
    if (found) {
      setCustomerName(found.customerName || '');
      setCustomerPhone(found.customerPhone || '');
      setCity(found.city || '');
      setAddress(found.address || '');
      setRequestedKw(String(found.requestedKw || 5));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInquiryId && (!customerName.trim() || !customerPhone.trim())) {
      toast.error('Please select an existing project or enter Customer Name and Phone.');
      return;
    }

    try {
      setLoading(true);
      const res = await fetchWithAuth('/api/v1/service/tickets', {
        method: 'POST',
        body: JSON.stringify({
          inquiryId: selectedInquiryId || undefined,
          customerName: customerName.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
          city: city.trim() || undefined,
          address: address.trim() || undefined,
          requestedKw: Number(requestedKw) || 5,
          issueType,
          description: description.trim() || undefined,
          isUrgent,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || 'Failed to submit after-service inquiry');
      const ticket = json?.data || json;
      setCreatedTicket(ticket);
      toast.success(`After-Service Ticket ${ticket.ticketNo} created! Ops Manager notified.`);
    } catch (err: any) {
      toast.error(err?.message || 'Error creating after-service inquiry');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-typhoon-sand pb-24 font-sans">
      <div
        style={{ background: theme.hex.cardDarkGradient || theme.hex.cardDarkBg || '#0E2038' }}
        className="text-white pt-6 pb-8 px-5 rounded-b-[32px] shadow-soft"
      >
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span
              style={{ backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }}
              className="text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider"
            >
              After-Service Support
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight">
            After-Service Public Inquiry
          </h1>
          <p className="text-xs text-white/75 mt-1">
            Log a post-installation service or maintenance request. Ops Manager will be notified to assign the service team.
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-5 space-y-4">
        {createdTicket ? (
          <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-soft text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-serif font-bold text-typhoon-navy">
              Service Ticket Created: {createdTicket.ticketNo}
            </h2>
            <p className="text-xs text-typhoon-muted">
              Operations Manager has been notified to assign the After-Service Technician (Zakir).
            </p>
            <div className="flex flex-col sm:flex-row gap-2 pt-2 justify-center">
              <button
                type="button"
                onClick={() => {
                  setCreatedTicket(null);
                  setDescription('');
                  setSelectedInquiryId('');
                  setCustomerName('');
                  setCustomerPhone('');
                }}
                className="px-5 py-2.5 rounded-xl bg-typhoon-sand border border-typhoon-border text-xs font-bold text-typhoon-navy cursor-pointer"
              >
                Log Another Service Inquiry
              </button>
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="px-5 py-2.5 rounded-xl bg-typhoon-navy text-white text-xs font-bold cursor-pointer"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-5 sm:p-6 border border-typhoon-border shadow-soft space-y-4">
            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                Link Existing Customer Project (Optional)
              </label>
              <select
                value={selectedInquiryId}
                onChange={(e) => handleSelectProject(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
              >
                <option value="">-- New / Walk-in Service Customer --</option>
                {inquiries.map((inq) => (
                  <option key={inq.id} value={inq.id}>
                    {inq.followupId} · {inq.customerName} ({inq.customerPhone}) - {inq.city}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-typhoon-navy block mb-1">Customer Name *</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ramesh Patel"
                  required={!selectedInquiryId}
                  className="w-full px-3 py-2.5 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-typhoon-navy block mb-1">Phone Number *</label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 9825012345"
                  required={!selectedInquiryId}
                  className="w-full px-3 py-2.5 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-typhoon-navy block mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Vadodara"
                  className="w-full px-3 py-2.5 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-typhoon-navy block mb-1">Site Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Full site address..."
                  className="w-full px-3 py-2.5 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-typhoon-navy block mb-1">Issue Category *</label>
                <select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                >
                  <option value="Inverter Error / Fault">Inverter Error / Fault</option>
                  <option value="Generation Low">Generation Low</option>
                  <option value="MCB / ACDB / Wiring Fault">MCB / ACDB / Wiring Fault</option>
                  <option value="Net Meter / DISCOM Issue">Net Meter / DISCOM Issue</option>
                  <option value="Panel Cleaning / Maintenance">Panel Cleaning / Maintenance</option>
                  <option value="Other Service Issue">Other Service Issue</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-typhoon-navy block mb-1">System Size (kW)</label>
                <input
                  type="number"
                  step="0.5"
                  value={requestedKw}
                  onChange={(e) => setRequestedKw(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">Problem Description *</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the customer's issue, error code, or service requirement..."
                required
                className="w-full p-3 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none resize-none"
              />
            </div>

            <label className="flex items-center gap-2 p-3 rounded-xl bg-rose-50/70 border border-rose-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="w-4 h-4 accent-rose-600"
              />
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="text-xs font-semibold text-rose-800">Mark as Urgent Breakdown (Zero Generation)</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              style={{ backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }}
              className="w-full py-3.5 px-5 rounded-2xl text-xs font-bold shadow-soft flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{loading ? 'Submitting Inquiry...' : 'Submit After-Service Inquiry (Notify Ops Manager)'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
