'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  Send,
  Check,
  FileText,
  Calculator,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  IndianRupee,
  Sparkles,
  Zap,
  Sun,
  ShieldCheck,
  Package,
  Layers,
  ArrowRight,
  Clock,
  ChevronDown,
  ChevronUp,
  Trash2,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser } from '@/lib/use-current-user';
import { QuotationPdfPreview, BomItem } from '@/components/QuotationPdfPreview';

export default function NewQuotationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialInquiryId = searchParams.get('inquiryId') || '';
  const { user, theme } = useCurrentUser();

  const [selectedInquiryId, setSelectedInquiryId] = useState(initialInquiryId);
  const [inquiriesList, setInquiriesList] = useState<any[]>([]);
  const [inquiry, setInquiry] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [savedQuote, setSavedQuote] = useState<any>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);

  // Form Inputs matching Excel 'Input Information' sheet
  const [panelMaker, setPanelMaker] = useState('Waaree');
  const [panelTech, setPanelTech] = useState<'Topcon' | 'Bi-facial' | 'Monocrystalline' | 'Polycrystalline'>('Topcon');
  const [wattage, setWattage] = useState(580); // Wp
  const [numPanels, setNumPanels] = useState(10);
  const [inverterMaker, setInverterMaker] = useState('Growatt');
  const [inverterKw, setInverterKw] = useState(6.0);
  const [meterPhase, setMeterPhase] = useState<'Single Phase' | 'Three Phase'>('Single Phase');
  const [labourCharge, setLabourCharge] = useState(15000);
  const [meterChargeInput, setMeterChargeInput] = useState(2950);
  const [isMeterManual, setIsMeterManual] = useState(false);
  const [totalProjectCostQ, setTotalProjectCostQ] = useState(0); // Column Q
  const [isCostManual, setIsCostManual] = useState(true);
  const [stateSubsidy, setStateSubsidy] = useState(0); // State Government Additional Subsidy
  const [showStep1Gst, setShowStep1Gst] = useState(false);
  const [showPaymentTerms, setShowPaymentTerms] = useState(true);
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [isPaymentTermsManual, setIsPaymentTermsManual] = useState(false);
  const [paymentTerms, setPaymentTerms] = useState<Array<{ id: string; label: string; trigger: string; amount: number }>>([
    { id: '1', label: '1st Payment (80%)', trigger: 'Upon Dispatching Materials to the site', amount: 0 },
    { id: '2', label: 'Final Payment (20%)', trigger: 'After Installation when meter installed', amount: 0 },
  ]);

  // Remarks / Description
  const [description, setDescription] = useState('Quotation prepared with standard 580W Topcon modules and Typhoon Solar standard BOM.');

  // Step 2: 29 Standard BOM Items
  const [bomList, setBomList] = useState<BomItem[]>([
    { srNo: 1, name: 'Solar Panel', qty: 10, uom: 'No', rate: 12000, remarks: 'Waaree Topcon 580W' },
    { srNo: 2, name: 'Inverter', qty: 1, uom: 'No', rate: 35000, remarks: 'Growatt 6.0 kW On-Grid' },
    { srNo: 3, name: 'GI Pipe 40/40', qty: 5, uom: 'No', rate: 950, remarks: 'Galvanised Iron 2mm' },
    { srNo: 4, name: 'GI Pipe 50/40', qty: 5, uom: 'No', rate: 1150, remarks: 'Heavy leg column' },
    { srNo: 5, name: 'GI Pipe 25/25', qty: 3, uom: 'No', rate: 650, remarks: 'Cross purlin bar' },
    { srNo: 6, name: 'MC4 Connector', qty: 5, uom: 'No', rate: 80, remarks: 'IP67 waterproof pair' },
    { srNo: 7, name: 'PVC Pipe', qty: 25, uom: 'No', rate: 120, remarks: '25mm rigid conduit' },
    { srNo: 8, name: 'PVC Elbow', qty: 35, uom: 'No', rate: 25, remarks: 'Conduit corner bend' },
    { srNo: 9, name: 'PVC T', qty: 5, uom: 'No', rate: 30, remarks: 'Tee junction' },
    { srNo: 10, name: 'Saddle (Cable Clip) 25 sqmm white', qty: 1, uom: 'No', rate: 150, remarks: 'Pack of 100 clips' },
    { srNo: 11, name: 'J Hook M8X40X40', qty: 28, uom: 'No', rate: 45, remarks: 'SS 304 roof hook' },
    { srNo: 12, name: 'Polycab 2.5 Green Earthing Cable', qty: 30, uom: 'Mtr', rate: 42, remarks: 'Copper earthing' },
    { srNo: 13, name: 'Polycab 4sqmm Black AC Cable', qty: 25, uom: 'Mtr', rate: 55, remarks: 'AC neutral' },
    { srNo: 14, name: 'Polycab 4sqmm Red AC Cable', qty: 25, uom: 'Mtr', rate: 55, remarks: 'AC phase' },
    { srNo: 15, name: 'UV Cable Tie', qty: 1, uom: 'No', rate: 180, remarks: 'Virgin nylon pack' },
    { srNo: 16, name: 'Polycab 4sqmm Black DC Cable', qty: 30, uom: 'Mtr', rate: 68, remarks: 'Solar negative string' },
    { srNo: 17, name: 'Polycab 4sqmm Red DC Cable', qty: 30, uom: 'Mtr', rate: 68, remarks: 'Solar positive string' },
    { srNo: 18, name: 'LA Cable', qty: 15, uom: 'Mtr', rate: 48, remarks: 'Lightning arrester' },
    { srNo: 19, name: 'ACDB-DCDB Box', qty: 2, uom: 'No', rate: 3200, remarks: 'IP65 dual box' },
    { srNo: 20, name: '400 ML Color Zinc Spray', qty: 1, uom: 'No', rate: 320, remarks: 'Anti-corrosion spray' },
    { srNo: 21, name: 'MS Base Plate', qty: 4, uom: 'No', rate: 280, remarks: 'Anchor base foot' },
    { srNo: 22, name: 'Earthing Chemical Bag', qty: 1, uom: 'No', rate: 450, remarks: 'BFC chemical compound' },
    { srNo: 23, name: 'Earthing Kit 1 Mtr', qty: 2, uom: 'No', rate: 1200, remarks: 'Pure copper-bonded rod' },
    { srNo: 24, name: '4sqmm Copper Lug', qty: 12, uom: 'No', rate: 15, remarks: 'Tinned copper' },
    { srNo: 25, name: '2.5 Copper Lug', qty: 10, uom: 'No', rate: 12, remarks: 'Terminal crimp' },
    { srNo: 26, name: 'Polycab 4Cx2.50sqmm AC Cable', qty: 20, uom: 'Mtr', rate: 85, remarks: 'Main grid feeder' },
    { srNo: 27, name: 'Flexible Pipe (PICA PIPE)', qty: 5, uom: 'Mtr', rate: 60, remarks: 'Inverter flexible run' },
    { srNo: 28, name: 'Nails / Fasteners', qty: 50, uom: 'No', rate: 8, remarks: 'Expansion anchor bolts' },
    { srNo: 29, name: 'Grouting (Foundation) Ready Mix', qty: 4, uom: 'No', rate: 350, remarks: 'Non-shrink grout bag' },
  ]);

  // Auto-sync meter charge with phase unless manually overridden
  useEffect(() => {
    if (!isMeterManual) {
      setMeterChargeInput(meterPhase === 'Single Phase' ? 2950 : 4950);
    }
  }, [meterPhase, isMeterManual]);

  // Update BOM item when panel quantity changes
  useEffect(() => {
    setBomList((prev) =>
      prev.map((item) => {
        if (item.srNo === 1) return { ...item, qty: numPanels, remarks: `${panelMaker} ${panelTech} ${wattage}W` };
        if (item.srNo === 2) return { ...item, remarks: `${inverterMaker} ${inverterKw} kW` };
        return item;
      })
    );
  }, [numPanels, panelMaker, panelTech, wattage, inverterMaker, inverterKw]);

  // Live BOM & Excel Formula Calculations
  const capacityKw = Number(((wattage * numPanels) / 1000).toFixed(3));
  const isCommercialQuote =
    Boolean(inquiry?.structureType?.toLowerCase().includes('commercial')) || capacityKw > 10;
  const meterChargeT = Number(meterChargeInput || 0);
  const gedaFee = isCommercialQuote ? 15463 : 0;

  const panelsCostBase = bomList.filter((i) => i.srNo === 1).reduce((s, i) => s + i.qty * i.rate, 0);
  const inverterCostBase = bomList.filter((i) => i.srNo === 2).reduce((s, i) => s + i.qty * i.rate, 0);
  const bosCostBase = bomList.filter((i) => i.srNo > 2).reduce((s, i) => s + i.qty * i.rate, 0);
  const bomMaterialTotal = panelsCostBase + inverterCostBase + bosCostBase;
  const bomPlusLabourTotal = bomMaterialTotal + Number(labourCharge || 0);

  const bomPanelsGst = Math.round((panelsCostBase * 5) / 100);
  const bomInverterGst = Math.round((inverterCostBase * 5) / 100);
  const bomBosAndLabourGst = Math.round(((bosCostBase + Number(labourCharge || 0)) * 18) / 100);
  const bomTotalGstAmount = bomPanelsGst + bomInverterGst + bomBosAndLabourGst;

  const autoSystemCostR = bomPlusLabourTotal + bomTotalGstAmount;
  const autoTotalProjectCost = autoSystemCostR + gedaFee + meterChargeT;

  useEffect(() => {
    if (!isCostManual) {
      setTotalProjectCostQ(autoTotalProjectCost);
    }
  }, [autoTotalProjectCost, isCostManual]);

  const systemCostR = isCostManual
    ? Math.max(0, totalProjectCostQ - meterChargeT - gedaFee)
    : autoSystemCostR;

  // GST Breakdown (proportional from Direct Quote Total when manual, or exact from BOM)
  const panelsIncl = Math.round(systemCostR * 0.58);
  const inverterIncl = Math.round(systemCostR * 0.22);
  const bosIncl = Math.max(0, systemCostR - panelsIncl - inverterIncl);

  const panelsTaxable = isCostManual ? Math.round(panelsIncl / 1.05) : panelsCostBase;
  const inverterTaxable = isCostManual ? Math.round(inverterIncl / 1.05) : inverterCostBase;
  const bosTaxable = isCostManual ? Math.round(bosIncl / 1.18) : bosCostBase + Number(labourCharge || 0);

  const panelsGst = isCostManual ? panelsIncl - panelsTaxable : bomPanelsGst;
  const inverterGst = isCostManual ? inverterIncl - inverterTaxable : bomInverterGst;
  const bosAndLabourGst = isCostManual ? bosIncl - bosTaxable : bomBosAndLabourGst;
  const totalGstAmount = panelsGst + inverterGst + bosAndLabourGst;

  // Load Inquiries list & selected Inquiry data
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/');
      return;
    }

    fetch('/api/v1/inquiries?type=inquiry', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const rawList = Array.isArray(data) ? data : data?.data || [];
        const eligibleList = rawList.filter((inq: any) => {
          const isSiteVisit = inq.currentStage === 'SITE_VISIT_PLANNED';
          const isCallDone = inq.followups?.[0]?.status === 'CALL_DONE';
          const isPreselected =
            Boolean(initialInquiryId) &&
            (inq.followupId === initialInquiryId || inq.id === initialInquiryId);
          return isSiteVisit || isCallDone || isPreselected;
        });
        setInquiriesList(eligibleList);
        if (!selectedInquiryId && eligibleList.length > 0) {
          setSelectedInquiryId(eligibleList[0].followupId || eligibleList[0].id);
        }
      })
      .catch(() => { });
  }, [router]);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token || !selectedInquiryId) {
      setInquiry(null);
      return;
    }

    fetch(`/api/v1/inquiries/${encodeURIComponent(selectedInquiryId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const item = data?.data || data;
        if (item) {
          setInquiry(item);
          if (item.meterPhase) {
            setMeterPhase(item.meterPhase.toLowerCase().includes('three') ? 'Three Phase' : 'Single Phase');
          }
          if (item.requestedKw) {
            const reqKw = Number(item.requestedKw);
            const panels = Math.round((reqKw * 1000) / 580);
            setNumPanels(panels > 0 ? panels : 10);
            setInverterKw(reqKw <= 3 ? 3.3 : reqKw <= 5 ? 5.0 : 6.0);
          }
          if (item.quotation?.grossCost) {
            setTotalProjectCostQ(Math.round(Number(item.quotation.grossCost)));
          }
        } else {
          setInquiry(null);
        }
      })
      .catch(() => setInquiry(null));
  }, [selectedInquiryId]);

  // Live Formula Calculations matching Excel sheet:
  const ratePerKwS = capacityKw > 0 ? Number((systemCostR / capacityKw).toFixed(2)) : 0;
  const subsidyU = isCommercialQuote
    ? 0
    : capacityKw <= 2
      ? Math.round(capacityKw * 30000)
      : 60000;
  const subsidyV =
    isCommercialQuote || capacityKw <= 2
      ? 0
      : capacityKw > 3
        ? 18000
        : Math.round((capacityKw - 2) * 18000);
  const stateSubsidyAmt = isCommercialQuote ? 0 : Math.max(0, Number(stateSubsidy || 0));
  const totalSubsidyW = isCommercialQuote ? 0 : Math.min(78000, subsidyU + subsidyV) + stateSubsidyAmt;
  const costAfterSubsidyX = Math.max(0, totalProjectCostQ - totalSubsidyW);
  const firstPayment80Y = Math.round(totalProjectCostQ * 0.8);
  const finalPayment20Z = totalProjectCostQ - firstPayment80Y;

  useEffect(() => {
    if (!isPaymentTermsManual) {
      setPaymentTerms([
        { id: '1', label: '1st Payment (80%)', trigger: 'Upon Dispatching Materials to the site', amount: firstPayment80Y },
        { id: '2', label: 'Final Payment (20%)', trigger: 'After Installation when meter installed', amount: finalPayment20Z },
      ]);
    }
  }, [firstPayment80Y, finalPayment20Z, isPaymentTermsManual]);

  const paymentTermsSum = paymentTerms.reduce((s, t) => s + Number(t.amount || 0), 0);

  const sunHours =
    panelTech === 'Topcon' || panelTech === 'Bi-facial'
      ? 4.5
      : panelTech === 'Monocrystalline'
        ? 4.2
        : 3.8;
  const annualGenerationKwhAA = Math.round(capacityKw * sunHours * 365);
  const annualSavingsRsAC = Math.round(annualGenerationKwhAA * 7.5);
  const paybackYearsAD = annualSavingsRsAC > 0 ? Number((costAfterSubsidyX / annualSavingsRsAC).toFixed(2)) : 0;
  const co2TonnesAF = Number(((annualGenerationKwhAA * 0.85) / 1000).toFixed(2));
  const treesSavedAE = Math.round((co2TonnesAF * 1000) / 21.77);

  // Save Quotation to Backend
  const handleSaveQuotation = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      toast.error('Session expired. Please sign in again.');
      router.push('/');
      return;
    }

    if (!inquiry?.id && !selectedInquiryId) {
      toast.error('Please select a customer inquiry before saving.');
      return null;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/v1/quotations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          inquiryId: inquiry?.id || selectedInquiryId,
          panelBrand: panelMaker,
          panelTech,
          panelWattage: wattage,
          panelQuantity: numPanels,
          inverterBrand: inverterMaker,
          inverterCapacityKw: inverterKw,
          grossCost: totalProjectCostQ,
          meterCharges: meterChargeT,
          labourCharges: Number(labourCharge || 0),
          stateSubsidy: stateSubsidyAmt,
          bomItems: bomList,
          description,
        }),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.message || 'Failed to save quotation.');
      }

      setSavedQuote(resData);
      toast.success('Quotation saved successfully & stage updated to Quotation Sent!');
      return resData;
    } catch (err: any) {
      toast.error(err.message || 'Error saving quotation.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  // WhatsApp Send Action
  const handleSendWhatsApp = async () => {
    let quote = savedQuote;
    if (!quote) {
      quote = await handleSaveQuotation();
    }

    const custPhone = inquiry?.customerPhone?.replace(/\D/g, '') || '';
    if (!custPhone) {
      toast.error('Please select an inquiry with a valid phone number.');
      return;
    }
    const custName = inquiry?.customerName || 'Customer';
    const quoteNo = quote?.quotationNo || `TSS/2627/${inquiry?.followupId || selectedInquiryId || 'DRAFT'}`;

    const paymentLines = paymentTerms
      .map((t) => `• ${t.label} (${t.trigger}): ₹${Number(t.amount || 0).toLocaleString('en-IN')}`)
      .join('\n');

    const messageText = `Namaste ${custName},\n\nGreetings from *Typhoon Solar*!\n\nHere is your official Rooftop Solar Quotation (${quoteNo}):\n• System Capacity: *${capacityKw} kWp* (${numPanels} x ${wattage}W ${panelMaker} ${panelTech})\n• Inverter: *${inverterKw} kW ${inverterMaker}*\n• Grid Phase: *${meterPhase}*\n• Total Project Cost: *₹${totalProjectCostQ.toLocaleString('en-IN')}*\n• Central Subsidy (PM Surya Ghar): *₹${totalSubsidyW.toLocaleString('en-IN')}*\n• Net Investment after Subsidy: *₹${costAfterSubsidyX.toLocaleString('en-IN')}*\n\n*Payment Terms:*\n${paymentLines}\n\n*Savings & Payback:*\n• Annual Generation: *${annualGenerationKwhAA.toLocaleString('en-IN')} Units/year*\n• Annual Savings: *₹${annualSavingsRsAC.toLocaleString('en-IN')}/year*\n• Estimated Payback: *${paybackYearsAD} Years*\n\n*Typhoon Solar - Clean Energy, Smarter Savings*`;

    const encodedMsg = encodeURIComponent(messageText);
    const waUrl = `https://wa.me/91${custPhone}?text=${encodedMsg}`;

    toast.success('Opening WhatsApp with prefilled quotation breakdown...');
    window.open(waUrl, '_blank');
  };

  const handleUpdateBomItem = (srNo: number, field: 'qty' | 'rate' | 'remarks', val: any) => {
    setBomList((prev) =>
      prev.map((item) => (item.srNo === srNo ? { ...item, [field]: val } : item))
    );
  };

  const handleRemoveBomItem = (srNo: number) => {
    setBomList((prev) =>
      prev
        .filter((item) => item.srNo !== srNo)
        .map((item, idx) => ({ ...item, srNo: idx + 1 }))
    );
  };

  const headerBg = theme.hex.headerGradient || theme.hex.headerBg || '#0B1E36';
  const headerTextColor = theme.hex.headerTextColor || '#ffffff';
  const headerSubtextColor = theme.hex.headerSubtextColor || 'rgba(255, 255, 255, 0.7)';
  const isLightHeader = headerTextColor !== '#ffffff';
  const accentColor = theme.hex.accentBg || '#F59E0B';
  const accentTextColor = theme.hex.accentTextColor || '#0B1E36';

  return (
    <div className="min-h-screen bg-[#FBF8F3] pb-28">
      {/* 1. Top Header */}
      <div
        style={{
          background: headerBg,
          color: headerTextColor,
        }}
        className="pt-6 pb-8 px-5 rounded-b-[32px] shadow-soft relative overflow-hidden transition-colors duration-300"
      >
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => router.back()}
              style={{
                backgroundColor: isLightHeader ? 'rgba(0, 0, 0, 0.07)' : 'rgba(255, 255, 255, 0.1)',
                color: headerTextColor,
              }}
              className="w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer hover:opacity-80"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <img
              src="/images/typhoon-logo.png"
              alt="Typhoon Solar"
              className="h-7 w-auto object-contain"
            />
          </div>

          <h1 style={{ color: headerTextColor }} className="text-3xl font-serif font-bold tracking-tight">
            Quotation engine
          </h1>
          <p style={{ color: headerSubtextColor }} className="text-xs mt-1 font-medium">
            {inquiry ? `${inquiry.followupId} · ${inquiry.customerName}` : 'Select an Inquiry'} · PM Surya Ghar Subsidy
          </p>

          {/* 3-Step Nav Switcher */}
          <div
            style={{
              backgroundColor: isLightHeader ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.1)',
            }}
            className="grid grid-cols-3 gap-1.5 mt-4 p-1 rounded-2xl"
          >
            <button
              type="button"
              onClick={() => setActiveStep(1)}
              style={
                activeStep === 1
                  ? { backgroundColor: accentColor, color: accentTextColor }
                  : { color: headerTextColor }
              }
              className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap min-w-0 ${activeStep === 1 ? 'shadow-sm' : 'opacity-70 hover:opacity-100'
                }`}
            >
              <Sun className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">1. Config</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStep(2)}
              style={
                activeStep === 2
                  ? { backgroundColor: accentColor, color: accentTextColor }
                  : { color: headerTextColor }
              }
              className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap min-w-0 ${activeStep === 2 ? 'shadow-sm' : 'opacity-70 hover:opacity-100'
                }`}
            >
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">2. Dynamic BOM</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStep(3)}
              style={
                activeStep === 3
                  ? { backgroundColor: accentColor, color: accentTextColor }
                  : { color: headerTextColor }
              }
              className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap min-w-0 ${activeStep === 3 ? 'shadow-sm' : 'opacity-70 hover:opacity-100'
                }`}
            >
              <Calculator className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">3. Formula &amp; Quote</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Main Content Container */}
      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Customer Header Card */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-soft space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase block">
                QUOTATION FOR
              </span>
              <h3 className="text-base font-bold text-[#0B1E36] truncate">
                {inquiry ? inquiry.customerName : 'No Inquiry Selected'}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {inquiry
                  ? `${inquiry.followupId} · +91 ${inquiry.customerPhone || '—'} · ${inquiry.city || '—'}`
                  : inquiriesList.length === 0
                    ? 'No Call Done or Site Visit inquiries available yet.'
                    : 'Choose an inquiry below to load customer details.'}
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full shrink-0">
              {(inquiry?.currentStage || inquiry?.stage)
                ? (inquiry.currentStage || inquiry.stage).replace(/_/g, ' ')
                : 'Stage 3: Quotation'}
            </span>
          </div>

          {inquiriesList.length > 0 ? (
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Select Customer / Inquiry (Call Done / Site Visit)
              </label>
              <select
                value={selectedInquiryId}
                onChange={(e) => setSelectedInquiryId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-[#0B1E36] focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="">-- Select an inquiry --</option>
                {inquiriesList.map((inq) => {
                  const statusLabel =
                    inq.followups?.[0]?.status === 'CALL_DONE'
                      ? 'Call Done'
                      : inq.currentStage === 'SITE_VISIT_PLANNED'
                        ? 'Site Visit'
                        : (inq.currentStage || '').replace(/_/g, ' ');
                  return (
                    <option key={inq.id} value={inq.followupId || inq.id}>
                      {inq.followupId} · {inq.customerName} ({statusLabel} · {inq.requestedKw || 0} kW)
                    </option>
                  );
                })}
              </select>
            </div>
          ) : !inquiry ? (
            <button
              type="button"
              onClick={() => router.push('/inquiries/new')}
              className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition cursor-pointer"
            >
              + Create New Inquiry First
            </button>
          ) : null}
        </div>

        {/* STEP 1: SYSTEM INPUTS & PRICING */}
        {activeStep === 1 && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-xs font-bold tracking-widest text-[#0B1E36] uppercase flex items-center gap-2">
                  <Sun className="w-4 h-4 text-amber-600" />
                  <span>SYSTEM CONFIGURATION &amp; INPUTS</span>
                </h3>
                <span className="text-[10px] text-slate-400 font-mono">TSS Excel Engine</span>
              </div>

              {/* Panel Maker & Technology */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#0B1E36] block mb-1">
                    Panel Brand / Maker
                  </label>
                  <select
                    value={panelMaker}
                    onChange={(e) => setPanelMaker(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Waaree">Waaree</option>
                    <option value="Adani">Adani</option>
                    <option value="Tata">Tata Power</option>
                    <option value="Goldi">Goldi Solar</option>
                    <option value="Rayzon">Rayzon Solar</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#0B1E36] block mb-1">
                    Cell Technology
                  </label>
                  <select
                    value={panelTech}
                    onChange={(e) => setPanelTech(e.target.value as any)}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Topcon">Topcon (4.5 sun-hrs)</option>
                    <option value="Bi-facial">Bi-facial (4.5 sun-hrs)</option>
                    <option value="Monocrystalline">Monocrystalline (4.2 hrs)</option>
                    <option value="Polycrystalline">Polycrystalline (3.8 hrs)</option>
                  </select>
                </div>
              </div>

              {/* Wattage & Number of Panels */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#0B1E36] block mb-1">
                    Panel Wattage (Wp)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="5"
                      min={100}
                      value={wattage || ''}
                      onChange={(e) => setWattage(e.target.value === '' ? 0 : Number(e.target.value))}
                      placeholder="e.g. 580, 610, 705"
                      className="w-full p-3 pr-11 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">
                      Wp
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#0B1E36] block mb-1">
                    Number of Panels
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={numPanels}
                    onChange={(e) => setNumPanels(Number(e.target.value))}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Inverter Maker & Size */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#0B1E36] block mb-1">
                    Inverter Maker
                  </label>
                  <select
                    value={inverterMaker}
                    onChange={(e) => setInverterMaker(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Growatt">Growatt</option>
                    <option value="Solis">Solis</option>
                    <option value="Sungrow">Sungrow</option>
                    <option value="Deye">Deye</option>
                    <option value="Polycab">Polycab</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#0B1E36] block mb-1">
                    Inverter Size (kW)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      min={0.5}
                      value={inverterKw || ''}
                      onChange={(e) => setInverterKw(e.target.value === '' ? 0 : Number(e.target.value))}
                      placeholder="e.g. 4.2"
                      className="w-full p-3 pr-11 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">
                      kW
                    </span>
                  </div>
                </div>
              </div>

              {/* Meter Phase, Custom Meter Charge & Custom Labour Charge */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="text-xs font-bold text-[#0B1E36] block mb-1">
                    Meter Phase (T)
                  </label>
                  <select
                    value={meterPhase}
                    onChange={(e) => {
                      setIsMeterManual(false);
                      setMeterPhase(e.target.value as any);
                    }}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Single Phase">Single Phase</option>
                    <option value="Three Phase">Three Phase</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-[#0B1E36]">
                      Meter Charge (₹)
                    </label>
                    {isMeterManual && (
                      <button
                        type="button"
                        onClick={() => setIsMeterManual(false)}
                        className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={meterChargeInput}
                    onChange={(e) => {
                      setIsMeterManual(true);
                      setMeterChargeInput(Number(e.target.value));
                    }}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-white font-bold text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="2950"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#0B1E36] block mb-1">
                    Labour Charge (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={labourCharge}
                    onChange={(e) => setLabourCharge(Number(e.target.value))}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-white font-bold text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="15000"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-900">Calculated System Capacity:</span>
                <span className="font-bold text-[#0B1E36] text-sm">{capacityKw} kWp ({numPanels} × {wattage}W)</span>
              </div>

              {/* Direct Total Project Cost Input (Optional Fast Quote) */}
              <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#0B1E36]">
                    Total Project Cost (₹) — Direct Quote Amount
                  </label>
                  {!isCostManual && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      BOM Auto Active
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  min={0}
                  value={totalProjectCostQ || ''}
                  placeholder="Enter total quote amount (e.g. 125000)"
                  onChange={(e) => {
                    setIsCostManual(true);
                    setTotalProjectCostQ(e.target.value === '' ? 0 : Number(e.target.value));
                  }}
                  className="w-full p-3 rounded-xl border border-amber-200 bg-white font-bold text-sm text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                />
                <p className="text-[11px] text-slate-600">
                  Includes GST &amp; Labour. Enter total quote amount directly, or edit BOM in Step 2.
                </p>
              </div>

              {/* Collapsible GST Calculation & Total Summary */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowStep1Gst((v) => !v)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      GST &amp; TOTAL BREAKDOWN
                    </span>
                    <span className="text-xs font-bold text-[#0B1E36]">
                      GST Included: ₹{totalGstAmount.toLocaleString('en-IN')} · Total: ₹{totalProjectCostQ.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {showStep1Gst ? (
                    <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>

                {showStep1Gst && (
                  <div className="px-4 pb-3.5 pt-2 border-t border-slate-200 space-y-1.5 text-xs bg-white">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Solar Panels (5% GST on ₹{panelsTaxable.toLocaleString('en-IN')})</span>
                      <span className="font-semibold text-[#0B1E36]">₹{panelsGst.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Inverter &amp; Control (5% GST on ₹{inverterTaxable.toLocaleString('en-IN')})</span>
                      <span className="font-semibold text-[#0B1E36]">₹{inverterGst.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>BOS, Wiring &amp; Labour (18% GST on ₹{bosTaxable.toLocaleString('en-IN')})</span>
                      <span className="font-semibold text-[#0B1E36]">₹{bosAndLabourGst.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 font-bold text-[#0B1E36]">
                      <span>Total GST Included</span>
                      <span className="text-amber-700">₹{totalGstAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>System Cost (Incl. GST)</span>
                      <span className="font-semibold text-[#0B1E36]">₹{systemCostR.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Meter Charges{gedaFee > 0 ? ' + GEDA Fees' : ''}</span>
                      <span className="font-semibold text-[#0B1E36]">₹{(meterChargeT + gedaFee).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-200 font-bold text-sm text-[#0B1E36]">
                      <span>Total Project Cost</span>
                      <span>₹{totalProjectCostQ.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveStep(3)}
                  className="py-3.5 px-4 rounded-xl bg-[#F59E0B] hover:bg-amber-500 text-[#0B1E36] font-bold text-xs shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <span>Skip BOM &amp; Go to Quote</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStep(2)}
                  className="py-3.5 px-4 rounded-xl bg-[#0B1E36] hover:bg-[#132f52] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <span>Edit Standard BOM (Optional)</span>
                  <ArrowRight className="w-4 h-4 text-[#F59E0B]" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: DYNAMIC BOM (READ-ONLY RATES + TOTAL COST) */}
        {activeStep === 2 && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-soft space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 gap-2">
                <div>
                  <h3 className="text-xs font-bold tracking-widest text-[#0B1E36] uppercase flex items-center gap-2">
                    <Package className="w-4 h-4 text-amber-600" />
                    <span>2. DYNAMIC BOM WITH RATES ({bomList.length} ITEMS)</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Standard unit rates are locked. Quantities auto-sync with system size.</p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 bg-slate-100 text-[#0B1E36] rounded-lg shrink-0">
                  {bomList.length} Items
                </span>
              </div>

              {/* Responsive BOM Table (Rates Read-Only) */}
              <div className="border border-slate-200 rounded-xl max-h-[420px] overflow-x-auto overflow-y-auto">
                <table className="w-full min-w-[460px] text-xs text-left">
                  <thead className="bg-[#0B1E36] text-white sticky top-0 font-bold text-[11px]">
                    <tr>
                      <th className="py-2 px-2 text-center w-9">Sr</th>
                      <th className="py-2 px-2">Material</th>
                      <th className="py-2 px-2 text-center w-16">Qty</th>
                      <th className="py-2 px-2 text-center w-12">UOM</th>
                      <th className="py-2 px-2 text-right w-20">Rate (₹)</th>
                      <th className="py-2 px-2 text-right w-24">Amount (₹)</th>
                      <th className="py-2 px-2 text-center w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {bomList.map((item) => (
                      <tr key={item.srNo} className="hover:bg-slate-50">
                        <td className="py-2 px-2 text-center font-bold text-slate-400 text-[11px]">
                          {item.srNo}
                        </td>
                        <td className="py-2 px-2">
                          <span className="font-bold text-[#0B1E36] block text-xs">{item.name}</span>
                          <span className="text-[10px] text-slate-400 block truncate max-w-[160px]">{item.remarks}</span>
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="number"
                            min={0}
                            value={item.qty}
                            onChange={(e) => handleUpdateBomItem(item.srNo, 'qty', Number(e.target.value))}
                            className="w-14 py-1 px-1.5 text-center border border-slate-200 rounded-lg font-bold text-xs text-[#0B1E36] bg-slate-50 focus:bg-white outline-none"
                          />
                        </td>
                        <td className="py-2 px-2 text-center text-slate-500 font-medium text-[11px]">
                          {item.uom}
                        </td>
                        <td className="py-2 px-2 text-right font-semibold text-slate-600 text-xs">
                          ₹{item.rate.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-2 text-right font-bold text-[#0B1E36] text-xs">
                          ₹{(item.qty * item.rate).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveBomItem(item.srNo)}
                            className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                            title="Remove item from BOM"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* BOM Totals Summary */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>BOM Material Total (Excl. GST)</span>
                  <span className="font-bold text-[#0B1E36]">₹{bomMaterialTotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Custom Labour Charge</span>
                  <span className="font-bold text-[#0B1E36]">₹{Number(labourCharge || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#0B1E36] pt-1.5 border-t border-slate-200">
                  <span>BOM + Labour Subtotal</span>
                  <span className="text-amber-700">₹{bomPlusLabourTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Description & Remarks */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#0B1E36] block">
                  Work Description / Remarks
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="Enter detailed quotation remarks..."
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Back to Config</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStep(3)}
                  className="flex-1 py-3 px-4 rounded-xl bg-[#F59E0B] hover:bg-amber-500 text-[#0B1E36] font-bold text-xs shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <span>Proceed to Step 3: Excel Formula &amp; Preview</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: EXCEL FORMULA SUMMARY, PREVIEW, SAVE, CLOSE DEAL & SHARE */}
        {activeStep === 3 && (
          <div className="space-y-4">
            {/* Exact Solar Project Costing Summary (Matches Excel Sheet) */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-soft space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-xs font-bold tracking-widest text-[#0B1E36] uppercase">
                  3. EXCEL FORMULA &amp; COSTING SUMMARY
                </h3>
                {isCostManual && (
                  <button
                    type="button"
                    onClick={() => setIsCostManual(false)}
                    className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
                  >
                    Reset to Formula Auto
                  </button>
                )}
              </div>

              <div className="border border-slate-300 rounded-xl overflow-hidden text-xs">
                <div className="bg-[#1D5696] text-white font-bold text-sm py-2 px-3 text-center">
                  Solar Project Costing Summary
                </div>
                <div className="bg-slate-200/80 px-3 py-2 flex items-center justify-between gap-2 font-semibold border-b border-slate-300">
                  <span className="text-[#0B1E36]">Solar Rooftop Rate per kW (Including GST)</span>
                  <span className="font-bold text-[#0B1E36] whitespace-nowrap">
                    ₹ {ratePerKwS.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="bg-[#E68A1E] text-[#0B1E36] font-bold px-3 py-1.5 flex items-center justify-between border-b border-slate-300">
                  <span>Details</span>
                  <span>Costs</span>
                </div>
                <div className="divide-y divide-slate-200 bg-white">
                  <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="font-semibold text-[#0B1E36]">
                      Total System Cost - {capacityKw} kW (Including GST)
                    </span>
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      ₹ {systemCostR.toLocaleString('en-IN')}.00
                    </span>
                  </div>
                  {gedaFee > 0 && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50/70">
                      <span className="font-semibold text-[#0B1E36]">GEDA Fees</span>
                      <span className="font-semibold text-slate-900 whitespace-nowrap">
                        ₹ {gedaFee.toLocaleString('en-IN')}.00
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="font-semibold text-[#0B1E36]">
                      Meter Charges - {meterPhase} (as actual)
                    </span>
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      ₹ {meterChargeT.toLocaleString('en-IN')}.00
                    </span>
                  </div>
                </div>
                <div className="bg-[#E68A1E] text-[#0B1E36] px-3 py-2.5 flex items-center justify-between gap-2 font-bold text-sm sm:text-base border-t border-slate-300">
                  <span>Total Project Cost</span>
                  <span className="whitespace-nowrap">₹ {totalProjectCostQ.toLocaleString('en-IN')}.00</span>
                </div>
              </div>

              {/* Optional Final Project Cost Override */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Adjust Final Total Project Cost (₹) if negotiated:
                </label>
                <input
                  type="number"
                  value={totalProjectCostQ}
                  onChange={(e) => {
                    setIsCostManual(true);
                    setTotalProjectCostQ(Number(e.target.value));
                  }}
                  className="w-full sm:w-44 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs text-[#0B1E36] text-right outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {!isCommercialQuote && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <label className="text-[11px] font-semibold text-slate-600">
                    State Government Additional Subsidy (₹) (if applicable):
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={stateSubsidy}
                    onChange={(e) => setStateSubsidy(Math.max(0, Number(e.target.value)))}
                    className="w-full sm:w-44 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs text-[#0B1E36] text-right outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              )}
            </div>

            {/* COLLAPSIBLE CUSTOM PAYMENT TERMS */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
              <button
                type="button"
                onClick={() => setShowPaymentTerms((v) => !v)}
                className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 transition cursor-pointer"
              >
                <div>
                  <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase block">
                    PAYMENT SCHEDULE
                  </span>
                  <h3 className="text-xs sm:text-sm font-bold text-[#0B1E36]">
                    Payment Terms ({paymentTerms.length} Stages · Total ₹{paymentTermsSum.toLocaleString('en-IN')})
                  </h3>
                </div>
                {showPaymentTerms ? (
                  <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                )}
              </button>

              {showPaymentTerms && (
                <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-slate-100 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500">
                      Default 80% / 20% split — edit amounts or add custom stages.
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {isPaymentTermsManual && (
                        <button
                          type="button"
                          onClick={() => setIsPaymentTermsManual(false)}
                          className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
                        >
                          Reset 80/20
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setIsPaymentTermsManual(true);
                          setPaymentTerms((prev) => [
                            ...prev,
                            {
                              id: String(Date.now()),
                              label: `Stage ${prev.length + 1}`,
                              trigger: 'Booking Advance / Token',
                              amount: 0,
                            },
                          ]);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B1E36] font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Add Stage
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {paymentTerms.map((term, idx) => (
                      <div
                        key={term.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={term.label}
                            onChange={(e) => {
                              setIsPaymentTermsManual(true);
                              const val = e.target.value;
                              setPaymentTerms((prev) =>
                                prev.map((t) => (t.id === term.id ? { ...t, label: val } : t))
                              );
                            }}
                            className="font-bold text-xs text-[#0B1E36] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 flex-1 outline-none focus:ring-2 focus:ring-amber-400"
                            placeholder={`Stage ${idx + 1} Title`}
                          />
                          {paymentTerms.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsPaymentTermsManual(true);
                                setPaymentTerms((prev) => prev.filter((t) => t.id !== term.id));
                              }}
                              className="p-1.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                              title="Remove stage"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                              Amount (₹)
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={term.amount || ''}
                              onChange={(e) => {
                                setIsPaymentTermsManual(true);
                                const amt = e.target.value === '' ? 0 : Number(e.target.value);
                                setPaymentTerms((prev) =>
                                  prev.map((t) => (t.id === term.id ? { ...t, amount: amt } : t))
                                );
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-400"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                              Trigger / Condition
                            </label>
                            <input
                              type="text"
                              value={term.trigger}
                              onChange={(e) => {
                                setIsPaymentTermsManual(true);
                                const trig = e.target.value;
                                setPaymentTerms((prev) =>
                                  prev.map((t) => (t.id === term.id ? { ...t, trigger: trig } : t))
                                );
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-xs text-[#0B1E36] outline-none focus:ring-2 focus:ring-amber-400"
                              placeholder="e.g. Upon Dispatching Materials to the site"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {paymentTermsSum !== totalProjectCostQ && totalProjectCostQ > 0 && (
                    <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                      Note: Terms sum (₹{paymentTermsSum.toLocaleString('en-IN')}) differs from Total Project Cost (₹{totalProjectCostQ.toLocaleString('en-IN')}) by ₹{Math.abs(totalProjectCostQ - paymentTermsSum).toLocaleString('en-IN')}.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* LIVE PRICING & ROI BREAKDOWN (COLLAPSIBLE) */}
            <div className="bg-[#0B1E36] text-white rounded-2xl p-4 sm:p-5 shadow-soft space-y-4">
              <button
                type="button"
                onClick={() => setShowBreakdown((v) => !v)}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-bold tracking-widest text-[#F59E0B] uppercase block">
                    GST, SUBSIDY &amp; ROI BREAKDOWN
                  </span>
                  <h2 className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight break-words">
                    {capacityKw} kWp · Net ₹{costAfterSubsidyX.toLocaleString('en-IN')}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono bg-white/10 px-2.5 py-1 rounded-lg text-white/80">
                    {panelTech} ({sunHours} hrs)
                  </span>
                  {showBreakdown ? (
                    <ChevronUp className="w-4 h-4 text-white/70" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-white/70" />
                  )}
                </div>
              </button>

              {showBreakdown && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-3 border-t border-white/10">
                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                  <span className="text-[10px] text-white/60 block">GST Included (5% Panels/Inv + 18% BOS/Labour)</span>
                  <span className="font-bold text-sm text-[#F59E0B]">₹{totalGstAmount.toLocaleString('en-IN')}</span>
                </div>

                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                  <span className="text-[10px] text-white/60 block">
                    Subsidy = ₹{subsidyU.toLocaleString('en-IN')} + ₹{subsidyV.toLocaleString('en-IN')}
                    {stateSubsidyAmt > 0 ? ` + ₹${stateSubsidyAmt.toLocaleString('en-IN')} (State)` : ''}
                  </span>
                  <span className="font-bold text-sm text-emerald-400">₹{totalSubsidyW.toLocaleString('en-IN')}</span>
                </div>

                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                  <span className="text-[10px] text-white/60 block">1st Payment (Y = 80% of Q)</span>
                  <span className="font-bold text-sm text-white">₹{firstPayment80Y.toLocaleString('en-IN')}</span>
                </div>

                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                  <span className="text-[10px] text-white/60 block">Final Payment (Z = 20% of Q)</span>
                  <span className="font-bold text-sm text-white">₹{finalPayment20Z.toLocaleString('en-IN')}</span>
                </div>

                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                  <span className="text-[10px] text-white/60 block">Gen = {capacityKw} × {sunHours} × 365</span>
                  <span className="font-bold text-sm text-sky-300">{annualGenerationKwhAA.toLocaleString('en-IN')} kWh/yr</span>
                </div>

                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                  <span className="text-[10px] text-white/60 block">Savings = {annualGenerationKwhAA.toLocaleString('en-IN')} × ₹7.50</span>
                  <span className="font-bold text-sm text-emerald-400">₹{annualSavingsRsAC.toLocaleString('en-IN')}/yr</span>
                </div>

                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                  <span className="text-[10px] text-white/60 block">Payback = Net ₹ ÷ Savings</span>
                  <span className="font-bold text-sm text-[#F59E0B]">{paybackYearsAD} Years</span>
                </div>

                <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                  <span className="text-[10px] text-white/60 block">Green Impact (0.85 kg CO₂/kWh)</span>
                  <span className="font-bold text-sm text-emerald-300">{co2TonnesAF} T · {treesSavedAE} Trees</span>
                </div>
              </div>
              )}
            </div>

            {/* STAGE 3 ACTIONS: Preview, Save, Close Deal, Share */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowPdfModal(true)}
                  className="py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0B1E36] font-bold text-xs shadow-soft flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-[#0B1E36]" />
                  <span>Preview Quotation PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveQuotation}
                  disabled={loading}
                  className="py-3.5 px-4 rounded-2xl bg-[#0B1E36] hover:bg-[#132f52] text-white font-bold text-xs shadow-soft flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{loading ? 'Saving...' : 'Save Quotation'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    const target = inquiry?.followupId || selectedInquiryId;
                    if (!target) {
                      router.push('/inquiries');
                      return;
                    }
                    if (!savedQuote) {
                      await handleSaveQuotation();
                    }
                    router.push(`/inquiries/${target}/deal-closed`);
                  }}
                  className="py-3.5 px-4 rounded-2xl bg-[#F59E0B] hover:bg-amber-500 text-[#0B1E36] font-bold text-xs shadow-md flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Close Deal</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  className="py-3.5 px-4 rounded-2xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs shadow-soft flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Send className="w-4 h-4 text-white" />
                  <span>Share on WhatsApp</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className="text-xs font-bold text-slate-600 hover:text-[#0B1E36] flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to Dynamic BOM</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PDF SHEET PREVIEW MODAL */}
      {showPdfModal && (
        <QuotationPdfPreview
          data={{
            quotationNo: savedQuote?.quotationNo || (inquiry?.followupId ? `TSS/2627/${inquiry.followupId.replace(/\D/g, '') || '001'}` : 'TSS/2627/DRAFT'),
            createdByName: user?.fullName || 'Typhoon Solar Team',
            customerName: inquiry?.customerName || '—',
            contactNo: inquiry?.customerPhone ? `+91 ${inquiry.customerPhone}` : '—',
            address: inquiry?.address || inquiry?.city || '—',
            projectType: isCommercialQuote ? 'Commercial Solar Project' : 'Residential Solar Project',
            isCommercial: isCommercialQuote,
            systemSizeKw: capacityKw,
            panelWattage: wattage,
            panelBrand: panelMaker,
            panelTech: panelTech,
            numPanels: numPanels,
            inverterKw: inverterKw,
            inverterBrand: inverterMaker,
            meterPhase: meterPhase,
            ratePerKw: ratePerKwS,
            systemCost: systemCostR,
            gedaFee,
            meterCharges: meterChargeT,
            labourCharges: Number(labourCharge || 0),
            panelsGstAmount: panelsGst,
            inverterGstAmount: inverterGst,
            servicesGstAmount: bosAndLabourGst,
            totalCost: totalProjectCostQ,
            subsidyUpto2Kw: subsidyU,
            subsidy2To3Kw: subsidyV,
            stateSubsidy: stateSubsidyAmt,
            subsidyAmount: totalSubsidyW,
            netCostAfterSubsidy: costAfterSubsidyX,
            firstPaymentAmount: firstPayment80Y,
            finalPaymentAmount: finalPayment20Z,
            customPaymentTerms: paymentTerms.map((t) => ({
              label: t.label,
              trigger: t.trigger,
              amount: Number(t.amount || 0),
            })),
            annualGenerationKwh: annualGenerationKwhAA,
            annualSavingsRs: annualSavingsRsAC,
            paybackYears: paybackYearsAD,
            treesSavedAnnually: treesSavedAE,
            co2ReductionTonnes: co2TonnesAF,
            bomItems: bomList,
            inquiryId: inquiry?.followupId || selectedInquiryId || '—',
          }}
          onClose={() => setShowPdfModal(false)}
          onReturnToInquiry={() => {
            const target = inquiry?.followupId || selectedInquiryId;
            router.push(target ? `/inquiries/${target}` : '/inquiries');
          }}
          onCloseDeal={() => {
            const target = inquiry?.followupId || selectedInquiryId;
            router.push(target ? `/inquiries/${target}/deal-closed` : '/inquiries');
          }}
          onFollowup={() => {
            const target = inquiry?.followupId || selectedInquiryId;
            router.push(target ? `/inquiries/${target}` : '/inquiries');
          }}
        />
      )}
    </div>
  );
}
