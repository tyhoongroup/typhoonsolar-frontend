'use client';

import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Sun,
  Zap,
  Clock,
  Leaf,
  QrCode,
  X,
  IndianRupee,
  Calculator,
  Building2,
  Home,
  Factory,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';

export interface BomItem {
  srNo: number;
  name: string;
  qty: number;
  uom: string;
  rate: number;
  remarks?: string;
}

export interface QuotationData {
  quotationNo: string;
  dateStr?: string;
  createdByName?: string;
  customerName: string;
  contactNo: string;
  address: string;
  projectType?: string; // 'Commercial Solar Project' | 'Residential Solar Project'
  isCommercial?: boolean;
  systemSizeKw: number;

  // Technical Specs
  panelWattage: number;
  panelBrand: string;
  panelTech: string;
  numPanels: number;
  inverterKw: number;
  inverterBrand: string;
  meterPhase: string;

  // Costs
  ratePerKw?: number;
  systemCost?: number;
  gedaFee?: number;
  meterCharges?: number;
  labourCharges?: number;
  totalCost: number;
  subsidyUpto2Kw?: number;
  subsidy2To3Kw?: number;
  stateSubsidy?: number;
  subsidyAmount?: number;
  netCostAfterSubsidy?: number;

  // GST Split
  panelsGstAmount?: number;
  inverterGstAmount?: number;
  servicesGstAmount?: number;

  // Payment Terms
  firstPaymentPercent?: number;
  firstPaymentAmount?: number;
  finalPaymentPercent?: number;
  finalPaymentAmount?: number;
  customPaymentTerms?: Array<{ label: string; trigger: string; amount: number }>;

  // Environmental & ROI
  annualGenerationKwh: number;
  annualSavingsRs: number;
  paybackYears: number;
  treesSavedAnnually: number;
  co2ReductionTonnes: number;

  // Standard BOM items
  bomItems?: BomItem[];
  inquiryId?: string;
}

interface QuotationPdfPreviewProps {
  data: QuotationData;
  onClose: () => void;
  onReturnToInquiry?: () => void;
  onCloseDeal?: () => void;
  onFollowup?: () => void;
}

const fmtCurrency = (val: number, decimals = 2) =>
  `₹ ${val.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

export const QuotationPdfPreview: React.FC<QuotationPdfPreviewProps> = ({
  data,
  onClose,
  onReturnToInquiry,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const totalPages = 6;

  const dateFormatted =
    data.dateStr ||
    new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date());

  const isCommercial =
    data.isCommercial ??
    (Boolean(data.projectType?.toLowerCase().includes('commercial')) || data.systemSizeKw > 10);

  const meterCharge =
    data.meterCharges ?? (data.meterPhase.toLowerCase().includes('three') ? 4950 : 2950);

  // Per official TSS Excel: Residential has no GEDA fee line; Commercial includes GEDA fee
  const gedaFee = isCommercial ? (data.gedaFee ?? 15463) : 0;

  const systemCost =
    data.systemCost ?? Math.max(0, data.totalCost - meterCharge - gedaFee);

  const ratePerKw =
    data.ratePerKw ?? (data.systemSizeKw > 0 ? Number((systemCost / data.systemSizeKw).toFixed(2)) : 0);

  // Subsidy math matching TSS Excel (0 for Commercial)
  const calcUpto2 =
    isCommercial || data.systemSizeKw <= 0
      ? 0
      : data.systemSizeKw <= 2
      ? Math.round(data.systemSizeKw * 30000)
      : 60000;
  const calc2To3 =
    isCommercial || data.systemSizeKw <= 2
      ? 0
      : data.systemSizeKw > 3
      ? 18000
      : Math.round((data.systemSizeKw - 2) * 18000);

  const subsidyUpto2 = data.subsidyUpto2Kw ?? (isCommercial ? 0 : calcUpto2);
  const subsidy2To3 = data.subsidy2To3Kw ?? (isCommercial ? 0 : calc2To3);
  const stateSubsidy = isCommercial ? 0 : (data.stateSubsidy ?? 0);
  const totalSubsidy =
    data.subsidyAmount !== undefined
      ? data.subsidyAmount
      : isCommercial
      ? 0
      : Math.min(78000, subsidyUpto2 + subsidy2To3) + stateSubsidy;

  const netCostAfterSubsidy =
    data.netCostAfterSubsidy !== undefined
      ? data.netCostAfterSubsidy
      : Math.max(0, data.totalCost - totalSubsidy);

  const firstPayAmount = data.firstPaymentAmount ?? Math.round(data.totalCost * 0.8);
  const finalPayAmount = data.finalPaymentAmount ?? (data.totalCost - firstPayAmount);

  const benefitsSystemCost = isCommercial ? data.totalCost : netCostAfterSubsidy;

  const handleDownload = async () => {
    if (isExporting) return;
    setIsExporting(true);
    const toastId = toast.loading('Generating 6-page PDF...');

    let clone: HTMLElement | null = null;
    try {
      const card = document.getElementById('quotation-sheet-card');
      if (!card) throw new Error('Quotation card not found');

      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ]);

      clone = card.cloneNode(true) as HTMLElement;
      clone.id = 'quotation-sheet-export-clone';
      clone.classList.add('pdf-export-mode');
      clone.style.position = 'fixed';
      clone.style.left = '-9999px';
      clone.style.top = '0';
      clone.style.width = '794px';
      clone.style.maxWidth = '794px';
      clone.style.backgroundColor = '#ffffff';
      clone.style.zIndex = '-1';

      const clonedPages = Array.from(clone.querySelectorAll('.quotation-page')) as HTMLElement[];
      clonedPages.forEach((p) => {
        p.classList.remove('hidden');
        p.classList.add('flex');
        p.style.display = 'flex';
        p.style.width = '794px';
        p.style.minHeight = '1060px';
        p.style.padding = '32px';
      });

      document.body.appendChild(clone);
      await new Promise((r) => setTimeout(r, 250));

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      for (let i = 0; i < clonedPages.length; i++) {
        const canvas = await html2canvas(clonedPages[i], {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          windowWidth: 794,
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        const ratio = Math.min(pageWidth / canvas.width, pageHeight / canvas.height);
        const imgW = canvas.width * ratio;
        const imgH = canvas.height * ratio;
        const x = (pageWidth - imgW) / 2;
        const y = 0;

        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', x, y, imgW, imgH);
      }

      const safeNo = (data.quotationNo || 'Quotation').replace(/[^a-zA-Z0-9_-]/g, '-');
      const safeName = (data.customerName || 'Customer').replace(/[^a-zA-Z0-9_-]/g, '_');
      pdf.save(`${safeNo}_${safeName}.pdf`);
      toast.success('6-page PDF downloaded!', { id: toastId });
    } catch (err) {
      console.error('PDF export error:', err);
      toast.error('Direct PDF failed, opening print view...', { id: toastId });
      window.print();
    } finally {
      if (clone && clone.parentNode) {
        clone.parentNode.removeChild(clone);
      }
      setIsExporting(false);
    }
  };

  const renderPageHeader = () => (
    <div className="flex flex-wrap justify-between items-center gap-2 pb-2.5 border-b border-slate-200">
      <div className="text-[11px] sm:text-xs font-bold italic text-[#D97706] leading-snug">
        <div>Solar Rooftop Solution</div>
        <div>EPC Services &amp; Installation</div>
      </div>
      <img
        src="/images/typhoon-logo.png"
        alt="Typhoon Solar System"
        className="h-8 sm:h-9 w-auto object-contain shrink-0"
      />
    </div>
  );

  return (
    <div className="quotation-preview-container fixed inset-0 z-[120] overflow-y-auto overflow-x-hidden bg-[#0B1E36]/95 backdrop-blur-md pb-10">
      {/* 1. TOP ACTION BAR */}
      <div className="no-print pt-3 sm:pt-4 pb-2 px-3 sm:px-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-9 h-9 shrink-0 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition cursor-pointer text-white"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <span className="text-xs font-serif text-white/90 font-medium truncate min-w-0 text-center">
            {data.quotationNo} · {data.customerName}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              disabled={isExporting}
              aria-label="Download 6-Page PDF"
              title="Download 6-Page PDF"
              className="px-3 py-2 rounded-full bg-[#F59E0B] hover:bg-amber-500 disabled:opacity-50 flex items-center gap-1.5 text-[#0B1E36] font-bold text-xs transition cursor-pointer"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span className="hidden sm:inline">Download PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. MAIN 6-PAGE DOCUMENT SHEET */}
      <div className="max-w-3xl mx-auto px-3 sm:px-4 mt-2">
        <div
          id="quotation-sheet-card"
          className="quotation-sheet-card bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden text-slate-800 w-full"
        >
          {/* =============================================================== */}
          {/* PAGE 1: COVER PAGE                                              */}
          {/* =============================================================== */}
          <div
            className={`quotation-page ${
              currentPage === 1 ? 'flex' : 'hidden print:flex'
            } p-4 sm:p-8 flex-col justify-between min-h-[540px] sm:min-h-[760px]`}
          >
            <div>
              {/* Logo + Tagline */}
              <div className="text-center pt-1 flex flex-col items-center">
                <img
                  src="/images/typhoon-logo.png"
                  alt="Typhoon Solar System"
                  className="h-11 sm:h-14 w-auto object-contain mb-2"
                />
                <div className="text-[11px] sm:text-xs font-bold italic text-[#D97706] tracking-wide">
                  Solar Rooftop Solution EPC Services &amp; Installation
                </div>
              </div>

              {/* Cover Hero Image */}
              <div className="my-4 rounded-2xl overflow-hidden shadow-md border border-slate-200 bg-slate-50">
                <img
                  src="/images/quotation-pdf-image.jpeg"
                  alt="Typhoon Solar Rooftop Installation"
                  className="w-full h-44 sm:h-60 object-cover"
                />
              </div>

              {/* Title + Customer Info + QR */}
              <div className="space-y-3 min-w-0">
                <div className="border-b-2 border-[#1D5696] pb-1.5">
                  <h3 className="text-xl sm:text-3xl font-serif font-bold text-[#1D5696]">
                    Solar Rooftop Quotation
                  </h3>
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#0B1E36]">
                  {data.projectType || (isCommercial ? 'Commercial Solar Project' : 'Residential Solar Project')}
                </p>

                <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 items-start">
                  <div className="sm:col-span-2 space-y-1.5 text-xs text-slate-700 min-w-0">
                    <div className="flex gap-2 min-w-0">
                      <span className="w-28 shrink-0 text-[#1D5696] font-semibold">Created By:</span>
                      <span className="font-bold text-[#0B1E36] break-words">
                        {data.createdByName || 'Typhoon Solar Team'}
                      </span>
                    </div>
                    <div className="flex gap-2 min-w-0 pt-1">
                      <span className="w-28 shrink-0 text-[#1D5696] font-semibold">Customer Name:</span>
                      <span className="font-bold text-[#0B1E36] uppercase break-words">{data.customerName}</span>
                    </div>
                    <div className="flex gap-2 min-w-0">
                      <span className="w-28 shrink-0 text-[#1D5696] font-semibold">Contact No:</span>
                      <span className="font-bold text-[#0B1E36] break-words">{data.contactNo}</span>
                    </div>
                    <div className="flex gap-2 min-w-0">
                      <span className="w-28 shrink-0 text-[#1D5696] font-semibold">Address:</span>
                      <span className="font-bold text-[#0B1E36] uppercase break-words">{data.address}</span>
                    </div>
                    <div className="flex gap-2 min-w-0">
                      <span className="w-28 shrink-0 text-[#1D5696] font-semibold">System Size:</span>
                      <span className="font-bold text-[#0B1E36]">{data.systemSizeKw} kW</span>
                    </div>
                    <div className="flex gap-2 min-w-0 pt-2">
                      <span className="w-28 shrink-0 text-[#1D5696] font-semibold">Quotation No:</span>
                      <span className="font-bold text-[#0B1E36]">{data.quotationNo}</span>
                    </div>
                    <div className="flex gap-2 min-w-0">
                      <span className="w-28 shrink-0 text-[#1D5696] font-semibold">Date:</span>
                      <span className="font-bold text-[#0B1E36]">{dateFormatted}</span>
                    </div>
                  </div>

                  {/* QR Box */}
                  <div className="border border-slate-300 rounded-xl p-3 flex flex-col items-center justify-center text-center bg-slate-50/70 max-w-[160px] mx-auto sm:mx-0 w-full">
                    <div className="w-16 h-16 bg-white border border-slate-200 rounded-lg flex items-center justify-center mb-1.5 shadow-2xs">
                      <QrCode className="w-11 h-11 text-[#0B1E36]" />
                    </div>
                    <span className="text-[9px] font-bold text-[#0B1E36] tracking-wider uppercase">
                      FIND US ON
                    </span>
                    <span className="text-xs font-bold text-[#1D5696]">Google</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Cover Footer */}
            <div className="mt-6 pt-3 border-t border-slate-200 flex flex-wrap justify-between items-center gap-2 text-[10px] sm:text-[11px] font-semibold text-[#1D5696]">
              <span>GSTIN: 24AAVFT9193Q1ZT</span>
              <span>www.typhoonsolarsystem.in</span>
              <span>Contact: +919898952959</span>
            </div>
          </div>

          {/* =============================================================== */}
          {/* PAGE 2: SYSTEM SUMMARY, COSTING, SUBSIDY & PAYMENT TERMS        */}
          {/* =============================================================== */}
          <div
            className={`quotation-page ${
              currentPage === 2 ? 'flex' : 'hidden print:flex'
            } p-4 sm:p-8 flex-col justify-between min-h-[540px] sm:min-h-[760px]`}
          >
            <div className="space-y-3.5 text-xs">
              {renderPageHeader()}

              {/* 1. Solar Rooftop System Summary */}
              <div className="border border-slate-300 rounded-xl overflow-hidden">
                <div className="bg-[#1D5696] text-white font-bold text-xs py-2 px-3 text-center tracking-wide">
                  Solar Rooftop System Summary
                </div>
                <div className="pdf-grid-2 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 text-[11px] bg-white">
                  <div className="divide-y divide-slate-200">
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="font-semibold text-[#0B1E36]">Total System Capacity, kW</span>
                      <span className="font-bold text-slate-900">{data.systemSizeKw}</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5 bg-slate-50/60">
                      <span className="font-semibold text-[#0B1E36]">Inverter Capacity, kW</span>
                      <span className="font-bold text-slate-900">{data.inverterKw}</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="font-semibold text-[#0B1E36]">Total Number of Panels, Nos</span>
                      <span className="font-bold text-slate-900">{data.numPanels}</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5 bg-slate-50/60">
                      <span className="font-semibold text-[#0B1E36]">Meter Phase</span>
                      <span className="font-bold text-slate-900">{data.meterPhase}</span>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-200">
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="font-semibold text-[#0B1E36]">Solar Panel Wattage, Wp</span>
                      <span className="font-bold text-slate-900">{data.panelWattage}</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5 bg-slate-50/60">
                      <span className="font-semibold text-[#0B1E36]">Solar Panel Manufacturer</span>
                      <span className="font-bold text-slate-900">{data.panelBrand}</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="font-semibold text-[#0B1E36]">Solar Panel Technology</span>
                      <span className="font-bold text-slate-900">{data.panelTech}</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5 bg-slate-50/60">
                      <span className="font-semibold text-[#0B1E36]">Inverter Manufacturer</span>
                      <span className="font-bold text-slate-900">{data.inverterBrand}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Solar System Costing Summary + PM Surya Ghar Subsidy */}
              <div className="border border-slate-300 rounded-xl overflow-hidden text-[11px]">
                <div className="bg-[#1D5696] text-white font-bold text-xs py-2 px-3 text-center tracking-wide">
                  Solar System Costing Summary
                </div>
                <div className="divide-y divide-slate-200 bg-white">
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-50">
                    <span className="font-semibold text-[#0B1E36]">Solar Rooftop Rate per kW (Including GST)</span>
                    <span className="font-bold text-[#0B1E36] whitespace-nowrap">{fmtCurrency(ratePerKw)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                    <span className="font-semibold text-[#0B1E36]">Total System Cost (Including GST)</span>
                    <span className="font-semibold text-slate-900 whitespace-nowrap">{fmtCurrency(systemCost)}</span>
                  </div>
                  {isCommercial && gedaFee > 0 && (
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-50/70">
                      <span className="font-semibold text-[#0B1E36]">GEDA Fees</span>
                      <span className="font-semibold text-slate-900 whitespace-nowrap">{fmtCurrency(gedaFee)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                    <span className="font-semibold text-[#0B1E36]">Meter Charges - {data.meterPhase}</span>
                    <span className="font-semibold text-slate-900 whitespace-nowrap">{fmtCurrency(meterCharge)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-100 font-bold text-xs">
                    <span className="text-[#0B1E36]">Total Amount to be Paid</span>
                    <span className="text-[#0B1E36] whitespace-nowrap">{fmtCurrency(data.totalCost)}</span>
                  </div>
                </div>

                {!isCommercial && (
                  <>
                    <div className="bg-slate-200/80 text-[#0B1E36] font-bold px-3 py-1.5 border-y border-slate-300">
                      PM Surya Ghar Residential Subsidy
                    </div>
                    <div className="divide-y divide-slate-200 bg-white">
                      <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                        <span className="font-semibold text-[#0B1E36]">Rs 30,000/- per kW upto 2kW</span>
                        <span className="font-semibold text-slate-900 whitespace-nowrap">{fmtCurrency(subsidyUpto2)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-50/70">
                        <span className="font-semibold text-[#0B1E36]">Rs 18,000/- per kW between 2kW to 3kW</span>
                        <span className="font-semibold text-slate-900 whitespace-nowrap">{fmtCurrency(subsidy2To3)}</span>
                      </div>
                      {stateSubsidy > 0 && (
                        <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                          <span className="font-semibold text-[#0B1E36]">State Government Additional Subsidy</span>
                          <span className="font-semibold text-slate-900 whitespace-nowrap">{fmtCurrency(stateSubsidy)}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 px-3 py-1.5 font-bold">
                        <span className="text-[#0B1E36]">Total Subsidy to be Claimed</span>
                        <span className="text-[#0B1E36] whitespace-nowrap">{fmtCurrency(totalSubsidy)}</span>
                      </div>
                    </div>
                  </>
                )}

                <div className="bg-[#E68A1E] text-[#0B1E36] px-3 py-2.5 flex items-center justify-between gap-2 font-bold text-xs sm:text-sm border-t border-slate-300">
                  <span>{isCommercial ? 'Final Total Project Cost' : 'Total System Cost After Subsidy'}</span>
                  <span className="whitespace-nowrap">{fmtCurrency(netCostAfterSubsidy)}</span>
                </div>
              </div>

              {/* 3. Payment Terms */}
              <div className="border border-slate-300 rounded-xl overflow-hidden text-[11px]">
                <div className="bg-slate-200/80 text-[#0B1E36] font-bold py-1.5 px-3 text-center border-b border-slate-300">
                  Payment Terms
                </div>
                <div className="divide-y divide-slate-200 bg-white">
                  {Array.isArray(data.customPaymentTerms) && data.customPaymentTerms.length > 0 ? (
                    data.customPaymentTerms.map((term, idx) => (
                      <div
                        key={idx}
                        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 ${
                          idx % 2 === 1 ? 'bg-slate-50/70' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-[#0B1E36]">{term.label}</span>
                          <span className="text-slate-600 ml-2">{term.trigger}</span>
                        </div>
                        <span className="font-bold text-slate-900 whitespace-nowrap">{fmtCurrency(term.amount)}</span>
                      </div>
                    ))
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
                        <div className="min-w-0">
                          <span className="font-bold text-[#0B1E36]">1st Payment (80%)</span>
                          <span className="text-slate-600 ml-2">Upon Dispatching Materials to the site</span>
                        </div>
                        <span className="font-bold text-slate-900 whitespace-nowrap">{fmtCurrency(firstPayAmount)}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-slate-50/70">
                        <div className="min-w-0">
                          <span className="font-bold text-[#0B1E36]">Final Payment (20%)</span>
                          <span className="text-slate-600 ml-2">After Installation when meter installed</span>
                        </div>
                        <span className="font-bold text-slate-900 whitespace-nowrap">{fmtCurrency(finalPayAmount)}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* 4. Additional Note & Signature */}
              <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
                <div className="sm:col-span-2 bg-[#1D5696] text-white rounded-xl p-3 text-[10px] leading-relaxed">
                  <div className="font-bold mb-1">Additional Note:</div>
                  <p>&gt; No Hidden Cost/Additional Charge.</p>
                  {!isCommercial && (
                    <p>&gt; Subsidy payment will be received in customer bank account.</p>
                  )}
                  {!isCommercial && stateSubsidy > 0 && (
                    <p>&gt; State Government Subsidy is calculated for General Category. For SC/ST Category, the subsidy amount will be higher.</p>
                  )}
                </div>
                <div className="border border-slate-300 rounded-xl p-3 text-[10px] flex flex-col justify-between items-center text-center bg-white">
                  <div className="font-bold text-[#1D5696]">Authorized Signature</div>
                  <div className="w-14 h-14 rounded-full border-2 border-dashed border-[#1D5696]/50 flex items-center justify-center text-[8px] font-bold text-[#1D5696] my-1">
                    TYPHOON<br />SOLAR
                  </div>
                  <div className="text-slate-500 font-medium">Typhoon Solar System</div>
                </div>
              </div>
            </div>

            <div className="pt-2 mt-3 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-medium">
              <span>Quotation No. {data.quotationNo}</span>
              <span>Page 2 of {totalPages}</span>
            </div>
          </div>

          {/* =============================================================== */}
          {/* PAGE 3: SOLAR PLANT INSTALLATION BENEFITS (6-BOX GRID)          */}
          {/* =============================================================== */}
          <div
            className={`quotation-page ${
              currentPage === 3 ? 'flex' : 'hidden print:flex'
            } p-4 sm:p-8 flex-col justify-between min-h-[540px] sm:min-h-[760px]`}
          >
            <div className="space-y-4 text-xs">
              {renderPageHeader()}

              <div className="bg-[#1D5696] text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl text-center tracking-wide">
                Solar Plant Installation Benefits
              </div>

              <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 border border-slate-300 rounded-2xl overflow-hidden bg-white">
                {/* 1. Annual Solar Generation */}
                <div className="border-b sm:border-r border-slate-200 p-4 flex flex-col items-center text-center justify-between gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#1D5696] flex items-center justify-center">
                    <Sun className="w-6 h-6" />
                  </div>
                  <div className="w-full bg-[#1D5696] text-white text-[11px] font-bold py-1 px-2 rounded">
                    Annual Solar Generation
                  </div>
                  <div className="text-base font-bold text-[#D97706]">
                    {data.annualGenerationKwh.toLocaleString('en-IN')} kWh
                  </div>
                </div>

                {/* 2. Total System Cost */}
                <div className="border-b sm:border-r border-slate-200 p-4 flex flex-col items-center text-center justify-between gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center">
                    <Calculator className="w-6 h-6" />
                  </div>
                  <div className="w-full bg-[#1D5696] text-white text-[11px] font-bold py-1 px-2 rounded">
                    {isCommercial ? 'Total System Cost' : 'Net System Cost'}
                  </div>
                  <div className="text-base font-bold text-[#D97706]">
                    ₹ {benefitsSystemCost.toLocaleString('en-IN')}
                  </div>
                </div>

                {/* 3. Payback Period */}
                <div className="border-b border-slate-200 p-4 flex flex-col items-center text-center justify-between gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div className="w-full bg-[#1D5696] text-white text-[11px] font-bold py-1 px-2 rounded">
                    Payback Period
                  </div>
                  <div className="text-base font-bold text-[#D97706]">
                    {data.paybackYears} Years
                  </div>
                </div>

                {/* 4. Annual Savings */}
                <div className="border-b sm:border-b-0 sm:border-r border-slate-200 p-4 flex flex-col items-center text-center justify-between gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <IndianRupee className="w-6 h-6" />
                  </div>
                  <div className="w-full bg-[#1D5696] text-white text-[11px] font-bold py-1 px-2 rounded">
                    Annual Savings
                  </div>
                  <div className="text-base font-bold text-[#D97706]">
                    {fmtCurrency(data.annualSavingsRs)}
                  </div>
                </div>

                {/* 5. Annual Trees Saved */}
                <div className="border-b sm:border-b-0 sm:border-r border-slate-200 p-4 flex flex-col items-center text-center justify-between gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                    <Leaf className="w-6 h-6" />
                  </div>
                  <div className="w-full bg-[#1D5696] text-white text-[11px] font-bold py-1 px-2 rounded">
                    Annual Trees Saved*
                  </div>
                  <div className="text-base font-bold text-[#D97706]">
                    {data.treesSavedAnnually.toLocaleString('en-IN')}
                  </div>
                </div>

                {/* 6. Annual CO2 Reduction */}
                <div className="p-4 flex flex-col items-center text-center justify-between gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-lime-50 text-lime-700 flex items-center justify-center">
                    <Zap className="w-6 h-6" />
                  </div>
                  <div className="w-full bg-[#1D5696] text-white text-[11px] font-bold py-1 px-2 rounded">
                    Annual CO₂ Reduction**
                  </div>
                  <div className="text-base font-bold text-[#D97706]">
                    {data.co2ReductionTonnes} Tonnes
                  </div>
                </div>
              </div>

              <div className="text-center text-[10px] text-slate-600 space-y-0.5 pt-1">
                <p>*The provided values is calculated based on the average emission factor of Indian electricity grid.</p>
                <p>**This value varies by region and tree type, but 21.77 kg/year is widely used in sustainability reports.</p>
              </div>
            </div>

            <div className="pt-2 mt-3 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-medium">
              <span>Calculated @ ₹7.50 / kWh tariff</span>
              <span>Page 3 of {totalPages}</span>
            </div>
          </div>

          {/* =============================================================== */}
          {/* PAGE 4: MATERIALS SPECIFICATION                                 */}
          {/* =============================================================== */}
          <div
            className={`quotation-page ${
              currentPage === 4 ? 'flex' : 'hidden print:flex'
            } p-4 sm:p-8 flex-col justify-between min-h-[540px] sm:min-h-[760px]`}
          >
            <div className="space-y-4 text-xs">
              {renderPageHeader()}

              <div className="border border-slate-300 rounded-xl overflow-hidden">
                <div className="bg-[#1D5696] text-white font-bold text-xs sm:text-sm py-2.5 px-4 text-center tracking-wide">
                  Materials Specification
                </div>

                <div className="divide-y divide-slate-200 text-[11px] bg-white">
                  <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 p-3 gap-2 items-center">
                    <span className="font-bold text-[#1D5696]">Solar Panels - {data.panelTech}</span>
                    <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                      {['WAAREE', 'Adani Solar', 'RAYZON SOLAR', 'TATA POWER SOLAR'].map((b) => (
                        <span key={b} className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-semibold text-[#0B1E36] text-[10px]">
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 p-3 gap-2 items-center bg-slate-50/60">
                    <span className="font-bold text-[#1D5696]">Grid Tie Inverter</span>
                    <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                      {['WAAREE', 'POLYCAB', 'Sunways', 'TATA POWER SOLAR'].map((b) => (
                        <span key={b} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-semibold text-[#0B1E36] text-[10px]">
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 p-3 gap-2">
                    <span className="font-bold text-[#1D5696]">Structure</span>
                    <div className="sm:col-span-2 font-medium text-slate-800 space-y-0.5">
                      <div>80 x 40 Hot Dip Galvanised Iron</div>
                      <div>40 x 40 Hot Dip Galvanised Iron</div>
                      <div>2mm Thickness</div>
                    </div>
                  </div>

                  <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 p-3 gap-2 bg-slate-50/60">
                    <span className="font-bold text-[#1D5696]">DC Cable &amp; Pipe / AC Cable &amp; Pipe</span>
                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 font-medium text-slate-800">
                      <span>As per requirement</span>
                      <span className="px-2.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[10px]">
                        POLYCAB
                      </span>
                    </div>
                  </div>

                  <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 p-3 gap-2">
                    <span className="font-bold text-[#1D5696]">DC/AC Distribution Board · MCB &amp; SPD</span>
                    <div className="sm:col-span-2 font-medium text-slate-800 space-y-0.5">
                      <div>Waterproof and Dustproof (Transparent)</div>
                      <div>Polycab / Havells MCB · Phoenix / Elmex SPD</div>
                    </div>
                  </div>

                  <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 p-3 gap-2 bg-slate-50/60">
                    <span className="font-bold text-[#1D5696]">Earthing Kit</span>
                    <div className="sm:col-span-2 font-medium text-slate-800 space-y-0.5">
                      <div>150 - 250 Micron x3 Earthing Rod</div>
                      <div>15 KG Highly Conductive Chemical · Copper Coated</div>
                    </div>
                  </div>

                  <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 p-3 gap-2">
                    <span className="font-bold text-[#1D5696]">Lightning Arrester</span>
                    <div className="sm:col-span-2 font-medium text-slate-800">Copper Coated</div>
                  </div>

                  <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 p-3 gap-2 bg-slate-50/60">
                    <span className="font-bold text-[#1D5696]">J-Bolt · Cable Tie · Elbow/T/Clamp</span>
                    <div className="sm:col-span-2 font-medium text-slate-800 space-y-0.5">
                      <div>8mm S.S 304 Grade</div>
                      <div>Virgin Plastic · ISI Reputed Brand</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 mt-3 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-medium">
              <span>Standard EPC Bill of Materials Specification</span>
              <span>Page 4 of {totalPages}</span>
            </div>
          </div>

          {/* =============================================================== */}
          {/* PAGE 5: DOCUMENTS, BANK DETAILS, WARRANTY & TERMS               */}
          {/* =============================================================== */}
          <div
            className={`quotation-page ${
              currentPage === 5 ? 'flex' : 'hidden print:flex'
            } p-4 sm:p-8 flex-col justify-between min-h-[540px] sm:min-h-[760px]`}
          >
            <div className="space-y-3.5 text-xs">
              {renderPageHeader()}

              {/* Documents Required & Bank Details */}
              <div className="pdf-grid-2 grid grid-cols-1 sm:grid-cols-2 border border-slate-300 rounded-xl overflow-hidden text-[11px]">
                <div className="border-b sm:border-b-0 sm:border-r border-slate-300">
                  <div className="bg-[#1D5696] text-white font-bold py-2 px-3 text-center">
                    Documents Required
                  </div>
                  <div className="divide-y divide-slate-200 bg-white">
                    <div className="px-3 py-1.5 font-medium text-slate-800">Latest Electricity Bill</div>
                    <div className="px-3 py-1.5 font-medium text-slate-800 bg-slate-50/60">Passport Size Photo</div>
                    <div className="px-3 py-1.5 font-medium text-slate-800">Bank Details / Cancel Cheque</div>
                    <div className="px-3 py-1.5 font-medium text-slate-800 bg-slate-50/60">Aadhar Card</div>
                    <div className="px-3 py-1.5 font-medium text-slate-800">Index-2 Copy / Property Card / House Tax (Vera) Receipt</div>
                  </div>
                </div>

                <div>
                  <div className="bg-[#1D5696] text-white font-bold py-2 px-3 text-center">
                    Bank Details
                  </div>
                  <div className="divide-y divide-slate-200 bg-white">
                    <div className="flex justify-between gap-2 px-3 py-1.5">
                      <span className="font-semibold text-[#0B1E36]">Account Name:</span>
                      <span className="font-bold text-slate-900 text-right">TYPHOON SOLAR SYSTEM</span>
                    </div>
                    <div className="flex justify-between gap-2 px-3 py-1.5 bg-slate-50/60">
                      <span className="font-semibold text-[#0B1E36]">Account Number:</span>
                      <span className="font-bold text-slate-900">60488577916</span>
                    </div>
                    <div className="flex justify-between gap-2 px-3 py-1.5">
                      <span className="font-semibold text-[#0B1E36]">IFSC Code:</span>
                      <span className="font-bold text-slate-900">MAHB0000977</span>
                    </div>
                    <div className="flex justify-between gap-2 px-3 py-1.5 bg-slate-50/60">
                      <span className="font-semibold text-[#0B1E36]">Bank Name:</span>
                      <span className="font-bold text-slate-900 text-right">BANK OF MAHARASHTRA</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Warranty Information */}
              <div className="border border-slate-300 rounded-xl overflow-hidden text-[11px]">
                <div className="bg-[#1D5696] text-white font-bold py-2 px-3 text-center">
                  Warranty Information
                </div>
                <div className="divide-y divide-slate-200 bg-white">
                  <div className="flex justify-between gap-2 px-3 py-1.5">
                    <span className="font-semibold text-[#0B1E36]">Free Operational &amp; Maintenance for complete system</span>
                    <span className="font-bold text-slate-900 shrink-0">5 Years</span>
                  </div>
                  <div className="flex justify-between gap-2 px-3 py-1.5 bg-slate-50/60">
                    <span className="font-semibold text-[#0B1E36]">Solar Modules (Manufacturing Defects)</span>
                    <span className="font-bold text-slate-900 shrink-0">10 Years</span>
                  </div>
                  <div className="flex justify-between gap-2 px-3 py-1.5">
                    <span className="font-semibold text-[#0B1E36]">Solar Modules (Performance Warranty)</span>
                    <span className="font-bold text-slate-900 shrink-0">30 Years</span>
                  </div>
                  <div className="flex justify-between gap-2 px-3 py-1.5 bg-slate-50/60">
                    <span className="font-semibold text-[#0B1E36]">Inverter (Manufacturing Defect)</span>
                    <span className="font-bold text-slate-900 shrink-0">10 Years</span>
                  </div>
                </div>
              </div>

              {/* Terms and Conditions */}
              <div className="border border-slate-300 rounded-xl overflow-hidden text-[10.5px]">
                <div className="bg-[#1D5696] text-white font-bold text-xs py-2 px-3 text-center">
                  Terms and Conditions
                </div>
                <div className="p-3 bg-slate-50/70 space-y-1.5 text-slate-700 leading-relaxed">
                  <p>1. Warranty as per manufacturer&apos;s norms.</p>
                  <p>2. If any liability occurs due to sudden change in any government policy, fees or taxation it will be solely in Buyer&apos;s scope.</p>
                  <p>3. Charges for ELCB on meter side is not included.</p>
                  <p>4. Validity period for this quotation <strong>10 days</strong> and project time line will be <strong>25 to 30 days</strong> generally. Subject to Vadodara jurisdiction.</p>
                  <p>5. It is customer&apos;s responsibility to provide the appropriate place for earthing pit, which has no obstacles like pipelines, concrete layer, etc.</p>
                  <p>6. If customer deny to execute project after DISCOM application, the registration will only be cancelled with <strong>Rs. 10,000 penalty charges</strong>.</p>
                </div>
              </div>
            </div>

            <div className="pt-2 mt-3 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-medium">
              <span>Quotation No. {data.quotationNo}</span>
              <span>Page 5 of {totalPages}</span>
            </div>
          </div>

          {/* =============================================================== */}
          {/* PAGE 6: ABOUT TYPHOON SOLAR & CONTACT                           */}
          {/* =============================================================== */}
          <div
            className={`quotation-page ${
              currentPage === 6 ? 'flex' : 'hidden print:flex'
            } p-4 sm:p-8 flex-col justify-between min-h-[540px] sm:min-h-[760px]`}
          >
            <div className="space-y-4 text-xs">
              {renderPageHeader()}

              <div className="text-center space-y-2.5">
                <h3 className="text-lg sm:text-xl font-serif font-bold text-[#1D5696]">
                  About Typhoon Solar
                </h3>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  Founded in 2019, Typhoon Solar System was built on a simple yet powerful vision: to make solar energy a mainstream solution for every roof in Gujarat. From initial design to installation, maintenance, and repairs, we ensure every customer&apos;s journey toward sustainable energy is smooth and hassle-free.
                </p>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  We work with various local grid providers to connect your solar rooftop systems with the grid and register your solar on the government portal. Till now, we have done 5MW+ solar rooftop installations throughout Gujarat.
                </p>
              </div>

              {/* Segments */}
              <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/70">
                  <Home className="w-6 h-6 text-[#1D5696] mx-auto mb-1" />
                  <span className="font-bold text-[#1D5696] text-[11px]">Residential</span>
                </div>
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/70">
                  <Building2 className="w-6 h-6 text-[#1D5696] mx-auto mb-1" />
                  <span className="font-bold text-[#1D5696] text-[11px]">Common Apartments</span>
                </div>
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/70">
                  <Factory className="w-6 h-6 text-[#1D5696] mx-auto mb-1" />
                  <span className="font-bold text-[#1D5696] text-[11px]">Commercial &amp; Industrial</span>
                </div>
              </div>

              {/* Har Masjid Solar Initiative */}
              <div className="border border-emerald-200 bg-emerald-50/40 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-center sm:text-left">
                  <h4 className="text-sm sm:text-base font-bold text-[#1D5696]">
                    Our initiative towards energy bills free mosques &amp; communities
                  </h4>
                  <p className="text-[11px] text-emerald-800 font-semibold mt-1">
                    Har Masjid Solar · Community Clean Energy Drive
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-700 font-bold text-xs shrink-0">
                  <ShieldCheck className="w-4 h-4" /> Har Masjid Solar
                </span>
              </div>

              {/* Trust Metrics */}
              <div className="pdf-grid-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl border border-slate-200 bg-white">
                  <div className="text-lg font-bold text-[#1D5696]">1000+</div>
                  <div className="text-[11px] font-semibold text-[#D97706]">Happy Customers</div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-white">
                  <div className="text-lg font-bold text-[#1D5696]">8+ MW</div>
                  <div className="text-[11px] font-semibold text-[#D97706]">Solar Installations</div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-white">
                  <div className="text-lg font-bold text-[#1D5696]">4.6 / 5</div>
                  <div className="text-[11px] font-semibold text-[#D97706]">Google Reviews</div>
                </div>
              </div>

              {/* Contact Footer Banner */}
              <div className="bg-[#1D5696] text-white rounded-2xl p-4 text-[11px] space-y-1.5">
                <div className="font-bold text-xs text-amber-300 mb-1">
                  Ready to Go Solar? Contact Typhoon Solar Today!!
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <span><strong>Sales Contact:</strong> +91 98989 52959</span>
                  <span><strong>Office Contact:</strong> +91 98989 50959</span>
                </div>
                <div><strong>Email:</strong> info.typhoonsolarsystem@gmail.com · <strong>Website:</strong> www.typhoonsolarsystem.in</div>
                <div><strong>Address:</strong> TF-330 Ananta Signature, Near Dena Crossing, Harni, Vadodara, Gujarat 390022</div>
              </div>
            </div>

            <div className="pt-2 mt-3 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500 font-medium">
              <span>@typhoonsolarsystem</span>
              <span>Page 6 of {totalPages}</span>
            </div>
          </div>
        </div>

        {/* 3. PAGINATION & CLOSE CONTROL */}
        <div className="no-print mt-4 space-y-3">
          <div className="flex items-center justify-between px-1 text-white text-xs font-medium">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 cursor-pointer flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4 text-white" />
              <span>Prev</span>
            </button>

            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCurrentPage(i + 1)}
                  className={`transition-all rounded-full cursor-pointer ${
                    currentPage === i + 1 ? 'w-5 h-2 bg-[#F59E0B]' : 'w-2 h-2 bg-white/40'
                  }`}
                />
              ))}
              <span className="text-white/80 ml-1 text-[11px]">
                {currentPage}/{totalPages}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 cursor-pointer flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4 text-white" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (onReturnToInquiry) {
                onReturnToInquiry();
              } else {
                onClose();
              }
            }}
            className="w-full py-3.5 px-6 rounded-2xl bg-white hover:bg-slate-100 text-[#0B1E36] font-bold text-xs shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>
      </div>

      {/* Print & PDF Export CSS Rules */}
      <style jsx global>{`
        .pdf-export-mode .pdf-grid-2 {
          display: grid !important;
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        }
        .pdf-export-mode .pdf-grid-3 {
          display: grid !important;
          grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
        }
        @media print {
          body {
            background: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .quotation-preview-container {
            position: static !important;
            background: #ffffff !important;
            padding: 0 !important;
          }
          .quotation-sheet-card {
            border: none !important;
            box-shadow: none !important;
            max-width: 100% !important;
            border-radius: 0 !important;
          }
          .quotation-page {
            page-break-after: always !important;
            break-after: page !important;
            height: 100vh !important;
            max-height: 100vh !important;
            padding: 20mm 15mm !important;
            box-sizing: border-box !important;
          }
        }
      `}</style>
    </div>
  );
};
