'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { QuotationPdfPreview, QuotationData } from '@/components/QuotationPdfPreview';
import { fetchWithAuth } from '@/lib/api';
import { useCurrentUser } from '@/lib/use-current-user';

export default function QuotationPreviewStandalonePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inquiryId = searchParams.get('inquiryId') || searchParams.get('id') || 'F-1026';
  const { user } = useCurrentUser();

  const [inquiry, setInquiry] = useState<any>(null);
  const [quotation, setQuotation] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetchWithAuth(`/api/v1/inquiries/${inquiryId}`);
        if (res.ok) {
          const raw = await res.json();
          const inqData = raw?.data || raw;
          setInquiry(inqData);
          if (inqData?.quotation) {
            setQuotation(inqData.quotation);
          }
        }
      } catch (err) {
        console.error('Failed to load quotation data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [inquiryId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a1c36] flex items-center justify-center text-white text-sm">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <span>Loading official quotation document...</span>
        </div>
      </div>
    );
  }

  const capacityKw = Number(quotation?.plantCapacityKw || inquiry?.requestedKw || 0);
  const isCommercial =
    Boolean(inquiry?.structureType?.toLowerCase().includes('commercial')) || capacityKw > 10;
  const totalCost = Number(quotation?.grossCost || inquiry?.dealAmount || Math.round(capacityKw * 50000));
  const gedaFee = isCommercial ? 15463 : 0;
  const meterCharge = quotation?.meterCharges
    ? Number(quotation.meterCharges)
    : inquiry?.meterPhase?.toLowerCase().includes('three')
    ? 4950
    : 2950;
  const systemCost = Math.max(0, totalCost - gedaFee - meterCharge);
  const ratePerKw = capacityKw > 0 ? Number((systemCost / capacityKw).toFixed(2)) : 0;

  const subsidyU = isCommercial
    ? 0
    : capacityKw <= 2
    ? Math.round(capacityKw * 30000)
    : 60000;
  const subsidyV =
    isCommercial || capacityKw <= 2
      ? 0
      : capacityKw > 3
      ? 18000
      : Math.round((capacityKw - 2) * 18000);
  const stateSubsidy = isCommercial ? 0 : Number(quotation?.stateSubsidy || 0);
  const centralSubsidy = isCommercial
    ? 0
    : quotation?.centralSubsidy !== undefined
    ? Number(quotation.centralSubsidy)
    : Math.min(78000, subsidyU + subsidyV);
  const totalSubsidy = centralSubsidy + stateSubsidy;
  const netCustomerCost = quotation?.netCustomerCost !== undefined
    ? Number(quotation.netCustomerCost)
    : Math.max(0, totalCost - totalSubsidy);
  const firstPaymentAmount = Math.round(totalCost * 0.8);
  const finalPaymentAmount = totalCost - firstPaymentAmount;

  const annualGenerationKwh = Number(quotation?.annualGenerationKwh || Math.round(capacityKw * 4.5 * 365));
  const annualSavingsRs = Number(quotation?.annualSavingsRs || Math.round(annualGenerationKwh * 7.5));
  const paybackYears = Number(
    quotation?.paybackPeriodYears ||
      (annualSavingsRs > 0 ? ((isCommercial ? totalCost : netCustomerCost) / annualSavingsRs).toFixed(2) : 0)
  );
  const co2ReductionTonnes = Number(quotation?.co2ReductionTonnes || Math.round((annualGenerationKwh * 0.85) / 1000));
  const treesSavedAnnually = Number(quotation?.treesSavedAnnually || Math.round((co2ReductionTonnes * 1000) / 21.77));

  const fullAddress = [inquiry?.address, inquiry?.city, inquiry?.state, inquiry?.pincode]
    .filter(Boolean)
    .join(', ');

  const previewData: QuotationData = {
    quotationNo: quotation?.quotationNo || `TSS/2627/${(inquiry?.followupId || inquiryId).replace(/\D/g, '') || '001'}`,
    createdByName: inquiry?.assignedSalesperson?.fullName || user?.fullName || 'Typhoon Solar Team',
    customerName: inquiry?.customerName || 'Customer',
    contactNo: inquiry?.customerPhone ? `+91 ${inquiry.customerPhone}` : 'N/A',
    address: fullAddress || 'Gujarat',
    projectType: isCommercial ? 'Commercial Solar Project' : `${inquiry?.structureType || 'Residential'} Solar Project`,
    isCommercial,
    systemSizeKw: capacityKw,
    panelWattage: Number(quotation?.panelWattage || 580),
    panelBrand: quotation?.panelBrand || 'Waaree',
    panelTech: quotation?.panelTech || 'Topcon',
    numPanels: Number(quotation?.panelQuantity || (capacityKw > 0 ? Math.round((capacityKw * 1000) / Number(quotation?.panelWattage || 580)) : 0)),
    inverterKw: Number(quotation?.inverterCapacityKw || capacityKw),
    inverterBrand: quotation?.inverterBrand || 'Growatt',
    meterPhase: inquiry?.meterPhase || 'Single Phase',
    ratePerKw,
    systemCost,
    gedaFee,
    meterCharges: meterCharge,
    totalCost,
    subsidyUpto2Kw: subsidyU,
    subsidy2To3Kw: subsidyV,
    stateSubsidy,
    subsidyAmount: totalSubsidy,
    netCostAfterSubsidy: netCustomerCost,
    firstPaymentAmount,
    finalPaymentAmount,
    annualGenerationKwh,
    annualSavingsRs,
    paybackYears,
    treesSavedAnnually,
    co2ReductionTonnes,
    bomItems: Array.isArray(quotation?.bomItems) ? quotation.bomItems : undefined,
    inquiryId: inquiry?.followupId || inquiryId,
  };

  return (
    <QuotationPdfPreview
      data={previewData}
      onClose={() => router.back()}
    />
  );
}
