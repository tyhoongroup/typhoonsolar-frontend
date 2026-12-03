'use client';

import React from 'react';
import { X, Printer, FileText } from 'lucide-react';

interface ModelAgreementModalProps {
  isOpen: boolean;
  onClose: () => void;
  inquiry: any;
  projectId: string;
}

export function ModelAgreementModal({
  isOpen,
  onClose,
  inquiry,
  projectId,
}: ModelAgreementModalProps) {
  if (!isOpen || !inquiry) return null;

  const q = inquiry.quotation || {};
  const kw = Number(q.plantCapacityKw || inquiry.requestedKw || 6);
  const panelBrand = q.panelBrand || 'Waaree';
  const panelWattage = q.panelWattage || 580;
  const panelQty = q.panelQuantity || Math.round((kw * 1000) / panelWattage);
  const inverterBrand = q.inverterBrand || 'Growatt';
  const inverterKw = q.inverterCapacityKw || kw;
  const dealAmount = Number(inquiry.dealAmount || q.grossCost || 0);
  const dateStr = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Bar */}
        <div className="no-print flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-typhoon-navy shrink-0" />
            <h3 className="text-sm font-bold text-typhoon-navy truncate">
              Model Agreement · {projectId}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl bg-typhoon-navy hover:bg-typhoon-navy-light text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-typhoon-navy cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Model Agreement Body */}
        <div className="p-5 sm:p-8 overflow-y-auto space-y-4 text-xs sm:text-[13px] text-slate-800 leading-relaxed bg-white">
          <div className="text-center border-b-2 border-slate-800 pb-3 space-y-1">
            <h2 className="text-base sm:text-lg font-serif font-bold uppercase tracking-wide text-slate-900">
              MODEL AGREEMENT FOR ROOFTOP SOLAR INSTALLATION
            </h2>
            <p className="text-[11px] font-semibold text-slate-600">
              Under PM Surya Ghar: Muft Bijli Yojana · Project {projectId} ({inquiry.followupId})
            </p>
          </div>

          <p>
            This Agreement is executed on <strong>{dateStr}</strong> between:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-[10px] font-bold uppercase text-slate-500">1. Applicant / Consumer</p>
              <p className="font-bold text-slate-900">{inquiry.customerName}</p>
              <p className="text-[11px] text-slate-600">Phone: +91 {inquiry.customerPhone}</p>
              <p className="text-[11px] text-slate-600">
                Address: {inquiry.address || 'Gujarat'}, {inquiry.city || 'Vadodara'}
              </p>
              {inquiry.portalApplication?.srNumber && (
                <p className="text-[11px] font-semibold text-emerald-700">
                  DISCOM SR No: {inquiry.portalApplication.srNumber}
                </p>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-[10px] font-bold uppercase text-slate-500">2. Empaneled Vendor</p>
              <p className="font-bold text-slate-900">Typhoon Solar System</p>
              <p className="text-[11px] text-slate-600">GSTIN: 24AAVFT9193Q1ZT</p>
              <p className="text-[11px] text-slate-600">Vadodara, Gujarat · +91 98989 50959</p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-800 text-white px-3 py-1.5 font-bold text-xs">
              System &amp; Commercial Particulars
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-600">Proposed Solar Rooftop Capacity</span>
                <span className="font-bold">{kw} kWp ({inquiry.meterPhase || 'Single Phase'})</span>
              </div>
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-600">PV Modules</span>
                <span className="font-bold">{panelQty} Nos × {panelWattage} Wp ({panelBrand})</span>
              </div>
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-600">Grid-Tie Inverter</span>
                <span className="font-bold">{inverterKw} kW ({inverterBrand})</span>
              </div>
              <div className="flex justify-between px-3 py-2 bg-amber-50/60">
                <span className="font-semibold text-slate-800">Agreed Total Project Value</span>
                <span className="font-bold text-slate-900">
                  {dealAmount > 0 ? `₹ ${dealAmount.toLocaleString('en-IN')}.00` : 'As per approved quotation'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-[11px] sm:text-xs text-slate-700">
            <p><strong>1. Scope &amp; Standards:</strong> The Vendor agrees to supply, install, test, and commission the grid-connected rooftop solar PV system conforming to MNRE / CEA / DISCOM technical standards with DCR compliant solar modules.</p>
            <p><strong>2. Net Metering &amp; Portal Liaison:</strong> The Vendor shall assist the Consumer with Surya Gujarat portal filing, CEI safety inspection, and DISCOM net-meter commissioning.</p>
            <p><strong>3. Warranty &amp; O&amp;M:</strong> Solar PV modules carry a 25-year performance warranty, inverter carries manufacturer warranty, and workmanship/mounting structure carries a 5-year warranty.</p>
            <p><strong>4. Subsidy:</strong> Applicable PM Surya Ghar subsidy shall be disbursed directly to the Consumer&apos;s bank account by the Government / REC post successful commissioning.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-6 border-t border-slate-200 text-xs">
            <div>
              <div className="h-10 border-b border-slate-400 mb-1" />
              <p className="font-bold text-slate-900">Consumer Signature</p>
              <p className="text-[11px] text-slate-500">{inquiry.customerName}</p>
            </div>
            <div className="text-right">
              <div className="h-10 border-b border-slate-400 mb-1" />
              <p className="font-bold text-slate-900">For Typhoon Solar System</p>
              <p className="text-[11px] text-slate-500">Authorized Signatory &amp; Stamp</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
