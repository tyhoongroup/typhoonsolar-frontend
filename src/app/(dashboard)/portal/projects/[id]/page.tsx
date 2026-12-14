'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  FileText,
  Download,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Send,
  X,
  ExternalLink,
  ShieldCheck,
  Zap,
  Clock,
  Lock,
  Wrench,
  Barcode,
  Eye,
  Camera,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { fetchWithAuth, uploadFileToServer } from '@/lib/api';
import { useCurrentUser } from '@/lib/use-current-user';
import { FollowUpModal } from '@/components/FollowUpModal';
import { ModelAgreementModal } from '@/components/ModelAgreementModal';

export default function PortalProjectProcessingPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { theme } = useCurrentUser();
  const [inquiry, setInquiry] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const projectId = params.id.startsWith('TYP-') ? params.id : `TYP-2026-${params.id.replace('F-', '')}`;

  // Form & Workflow States
  const [srNumber, setSrNumber] = useState('');
  const [isApplicationSubmitted, setIsApplicationSubmitted] = useState(false);
  const [isSrSaved, setIsSrSaved] = useState(false);
  const [meterInstallDate, setMeterInstallDate] = useState(new Date().toISOString().split('T')[0]);
  const [commissioningDate, setCommissioningDate] = useState(new Date().toISOString().split('T')[0]);
  const [meterFileDate, setMeterFileDate] = useState(new Date().toISOString().split('T')[0]);
  const [showMeterFileDatePicker, setShowMeterFileDatePicker] = useState(false);
  const [showMeterInstallPicker, setShowMeterInstallPicker] = useState(false);
  const [showCommissioningPicker, setShowCommissioningPicker] = useState(false);
  const [isMeterFileSubmitted, setIsMeterFileSubmitted] = useState(false);
  const [isCeiDocsSaved, setIsCeiDocsSaved] = useState(false);
  const [isMeterInstallSaved, setIsMeterInstallSaved] = useState(false);
  const [isCommissioningSaved, setIsCommissioningSaved] = useState(false);
  const [isSubsidyClaimed, setIsSubsidyClaimed] = useState(false);
  const [isSubsidyDisbursed, setIsSubsidyDisbursed] = useState(false);
  const [isKycDocsCollapsed, setIsKycDocsCollapsed] = useState(false);
  const [isFabOpen, setIsFabOpen] = useState(false);
  const [isWiringOpen, setIsWiringOpen] = useState(false);
  const [isStep3DocsOpen, setIsStep3DocsOpen] = useState(false);
  const [isModelAgreementOpen, setIsModelAgreementOpen] = useState(false);
  const [srReceiptFile, setSrReceiptFile] = useState<File | null>(null);
  const [subsidyClaimDate, setSubsidyClaimDate] = useState(new Date().toISOString().split('T')[0]);
  const [subsidyDisburseDate, setSubsidyDisburseDate] = useState(new Date().toISOString().split('T')[0]);
  const [subsidyReceiveDate, setSubsidyReceiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [customDocTitle, setCustomDocTitle] = useState('Meter File');
  const [customDocDesc, setCustomDocDesc] = useState('');
  const [customDocFile, setCustomDocFile] = useState<File | null>(null);
  const [claimDocTitle, setClaimDocTitle] = useState('Subsidy Claim Receipt');
  const [claimDocDesc, setClaimDocDesc] = useState('');
  const [claimDocFile, setClaimDocFile] = useState<File | null>(null);
  const [disburseDocTitle, setDisburseDocTitle] = useState('Subsidy Disbursement Proof');
  const [disburseDocDesc, setDisburseDocDesc] = useState('');
  const [disburseDocFile, setDisburseDocFile] = useState<File | null>(null);
  const [receiveDocTitle, setReceiveDocTitle] = useState('Bank Credit / Subsidy Receipt');
  const [receiveDocDesc, setReceiveDocDesc] = useState('');
  const [receiveDocFile, setReceiveDocFile] = useState<File | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    description?: string | null;
    docType: string;
    filePath: string;
    uploadedAt?: string;
  } | null>(null);

  // Document Query Modal State
  const [isQueryModalOpen, setIsQueryModalOpen] = useState(false);
  const [selectedDocForQuery, setSelectedDocForQuery] = useState('');
  const [queryText, setQueryText] = useState('');
  const [activeQuery, setActiveQuery] = useState<string | null>(null);
  const [isFollowupOpen, setIsFollowupOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<'kyc' | 'sr' | 'meter' | 'subsidy'>('kyc');
  const [postSubsidyTitle, setPostSubsidyTitle] = useState('Final Subsidy / Closure Document');
  const [postSubsidyDesc, setPostSubsidyDesc] = useState('');
  const [postSubsidyFile, setPostSubsidyFile] = useState<File | null>(null);
  const [selectedProofPhoto, setSelectedProofPhoto] = useState<{
    id: string;
    title: string;
    subtitle: string;
    desc: string;
    tag: string;
    bgGradient: string;
  } | null>(null);

  const loadData = async () => {
    try {
      const res = await fetchWithAuth(`/api/v1/inquiries/${params.id}`);
      if (res.ok) {
        const raw = await res.json();
        const data = raw?.data || raw;
        setInquiry(data);
        if (data?.portalApplication) {
          const app = data.portalApplication;
          if (app.docsUploadedAt || app.docsSubmittedDate) {
            setIsApplicationSubmitted(true);
            setIsKycDocsCollapsed(true);
          }
          if (app.srNumber) {
            setSrNumber(app.srNumber);
            setIsSrSaved(true);
          }
          if (app.gebMeterInstallDate) {
            setMeterInstallDate(app.gebMeterInstallDate.split('T')[0]);
            setIsMeterInstallSaved(true);
            setIsCeiDocsSaved(true);
          }
          if (app.meterStartDate) {
            setCommissioningDate(app.meterStartDate.split('T')[0]);
            setIsCommissioningSaved(true);
            setIsMeterInstallSaved(true);
            setIsCeiDocsSaved(true);
          }
          if (app.meterFileSubmitDate) {
            setMeterFileDate(app.meterFileSubmitDate.split('T')[0]);
            setIsMeterFileSubmitted(true);
          }
          if (['CLAIMED', 'DISBURSED', 'RECEIVED'].includes(app.subsidyStatus)) {
            setIsSubsidyClaimed(true);
          }
          if (['DISBURSED', 'RECEIVED'].includes(app.subsidyStatus)) {
            setIsSubsidyDisbursed(true);
          }
          if (app.subsidyClaimedDate) {
            setSubsidyClaimDate(app.subsidyClaimedDate.split('T')[0]);
          }
          if (app.subsidyDisbursedDate) {
            setSubsidyDisburseDate(app.subsidyDisbursedDate.split('T')[0]);
          }
          if (app.subsidyReceivedDate) {
            setSubsidyReceiveDate(app.subsidyReceivedDate.split('T')[0]);
          }
          if (app.subsidyQueryDesc) {
            setActiveQuery(app.subsidyQueryDesc);
          }

          // Auto-select the current active step (stay on Step 1 until all 3 portal docs are uploaded)
          const docsList = Array.isArray(data?.documents) ? data.documents : [];
          const allStep1PortalDocsUploaded = [
            'PORTAL_ACKNOWLEDGEMENT',
            'PORTAL_FEASIBILITY_LETTER',
            'PORTAL_SUBSIDY_ETOKEN',
          ].every((t) => docsList.some((d: any) => d.docType === t));
          const docsDone = !!(
            app.srNumber ||
            ((app.docsUploadedAt || app.docsSubmittedDate) && allStep1PortalDocsUploaded)
          );
          const srDone = !!app.srNumber;
          const meterDone = !!app.meterFileSubmitDate;
          if (!docsDone) setActiveSection('kyc');
          else if (!srDone) setActiveSection('sr');
          else if (!meterDone) setActiveSection('meter');
          else setActiveSection('subsidy');
        }
      }
    } catch (err) {
      // silent
    }
  };

  useEffect(() => {
    loadData();
  }, [params.id]);

  const customerName = inquiry?.customerName || 'Customer Project';
  const customerPhone = inquiry?.customerPhone || '';
  const requestedKw = inquiry?.requestedKw ? Number(inquiry.requestedKw) : 6.0;

  const realDocs: Array<{
    id: string;
    docType: string;
    title: string;
    description?: string | null;
    filePath: string;
    isVerified?: boolean;
    uploadedAt?: string;
  }> = Array.isArray(inquiry?.documents) ? inquiry.documents : [];

  const handleFlagQuery = (docName: string) => {
    setSelectedDocForQuery(docName);
    setQueryText('');
    setIsQueryModalOpen(true);
  };

  const handleSaveQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryText.trim()) {
      toast.error('Please enter the query remark.');
      return;
    }
    try {
      setLoading(true);
      const res = await fetchWithAuth(`/api/v1/inquiries/${params.id}/document-query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          docType: selectedDocForQuery,
          queryNotes: queryText,
        }),
      });
      if (!res.ok) throw new Error('Failed to log document query');

      setActiveQuery(`${selectedDocForQuery}: ${queryText}`);
      setIsQueryModalOpen(false);
      toast.error('Query flagged & saved to DB! Reflected on Customer Public Tracking Link.');
    } catch (err: any) {
      toast.error(err.message || 'Error flagging query');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSrNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!srNumber.trim()) {
      toast.error('Please enter the DISCOM SR Number.');
      return;
    }
    try {
      setLoading(true);
      let srReceiptPath: string | undefined;
      if (srReceiptFile) {
        srReceiptPath = await uploadFileToServer(srReceiptFile, 'portal');
      }
      const res = await fetchWithAuth('/api/v1/portal/sr-number', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: params.id,
          srNumber,
          srReceiptPath,
        }),
      });
      if (!res.ok) throw new Error('Failed to save SR Number');

      setIsSrSaved(true);
      setSrReceiptFile(null);
      toast.success(`SR Number ${srNumber} & receipt saved! Moving to Step 3: CEI & Net Meter.`);
      setActiveSection('meter');
    } catch (err: any) {
      toast.error(err.message || 'Error saving SR Number');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitMeterFileDate = async () => {
    if (!meterFileDate) {
      toast.error('Please select the Meter File date.');
      return;
    }
    try {
      setLoading(true);
      const res = await fetchWithAuth('/api/v1/portal/meter-dates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: params.id,
          meterFileSubmitDate: new Date(meterFileDate).toISOString(),
        }),
      });
      if (!res.ok) throw new Error('Failed to save meter file date');

      setIsMeterFileSubmitted(true);
      setShowMeterFileDatePicker(false);
      toast.success('Meter File date saved! Now upload Model Agreement, DCR, SC & GPS Photo.');
    } catch (err: any) {
      toast.error(err.message || 'Error submitting meter file');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMeterInstallDate = async () => {
    if (!meterInstallDate) {
      toast.error('Please select the Net Meter Install date.');
      return;
    }
    try {
      setLoading(true);
      const res = await fetchWithAuth('/api/v1/portal/meter-dates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: params.id,
          gebMeterInstallDate: new Date(meterInstallDate).toISOString(),
        }),
      });
      if (!res.ok) throw new Error('Failed to save meter install date');

      setIsMeterInstallSaved(true);
      setShowMeterInstallPicker(false);
      toast.success('Net Meter Install date saved! Now log System Commissioning date.');
    } catch (err: any) {
      toast.error(err.message || 'Error saving meter install date');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCommissioningDate = async () => {
    if (!commissioningDate) {
      toast.error('Please select the System Commissioning date.');
      return;
    }
    try {
      setLoading(true);
      const res = await fetchWithAuth('/api/v1/portal/meter-dates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: params.id,
          meterStartDate: new Date(commissioningDate).toISOString(),
        }),
      });
      if (!res.ok) throw new Error('Failed to save commissioning date');

      setIsCommissioningSaved(true);
      setShowCommissioningPicker(false);
      toast.success('System Commissioning saved! Moving to Step 4: Subsidy.');
      setActiveSection('subsidy');
    } catch (err: any) {
      toast.error(err.message || 'Error saving commissioning date');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadPortalDoc = async (
    docType: string,
    title: string,
    description: string,
    file: File | null,
    onDone: () => void
  ) => {
    if (!file) {
      toast.error('Please select a document file first.');
      return;
    }
    try {
      setLoading(true);
      const filePath = await uploadFileToServer(file, 'portal');
      const saveRes = await fetchWithAuth(`/api/v1/inquiries/${inquiry?.id || params.id}/documents`, {
        method: 'POST',
        body: JSON.stringify({
          documents: [
            {
              docType,
              title: title.trim() || 'Portal Document',
              description: description.trim() || undefined,
              filePath,
            },
          ],
        }),
      });
      if (!saveRes.ok) throw new Error('Failed to save document');
      onDone();
      await loadData();
      toast.success(`${title.trim() || 'Document'} uploaded & saved!`);
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const hasAllCeiDocs = ['CEI_MODEL_AGREEMENT', 'CEI_DCR_CERTIFICATE', 'CEI_SC_CERTIFICATE', 'CEI_GPS_PHOTO'].every((t) =>
    realDocs.some((d) => d.docType === t)
  );
  const ceiStepDocsReady = isCeiDocsSaved || isMeterInstallSaved || isCommissioningSaved || hasAllCeiDocs;

  const jobData = inquiry?.installationJob;
  const isFabUploaded = Boolean(
    jobData?.structureDone && Array.isArray(jobData?.structurePhotos) && jobData.structurePhotos.length > 0
  );
  const isWiringUploaded = Boolean(
    jobData?.wiringDone &&
      ((Array.isArray(jobData?.wiringPhotos) && jobData.wiringPhotos.length > 0) ||
        (Array.isArray(jobData?.inverterPhotos) && jobData.inverterPhotos.length > 0) ||
        (Array.isArray(jobData?.earthingPhotos) && jobData.earthingPhotos.length > 0))
  );
  const isFabAndWiringUploaded = isFabUploaded && isWiringUploaded;

  return (
    <div className="min-h-screen bg-typhoon-sand pb-36 lg:pb-16">
      {/* Top Header with dynamic active user role theme */}
      <div
        style={{
          background: theme.hex.cardDarkGradient || theme.hex.cardDarkBg || '#0C2A33',
        }}
        className="text-white pt-6 pb-8 px-4 sm:px-6 rounded-b-[32px] lg:rounded-3xl shadow-soft border-b border-white/10 transition-colors duration-300 relative overflow-hidden"
      >
        <div className="max-w-5xl mx-auto">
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
                GOVT PORTAL FILING
              </span>
              <span className="text-xs text-white/70">Rahul Bhai (Liaison)</span>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-serif font-normal text-white tracking-tight">
                Government Portal Workspace
              </h1>
              <p
                style={{ color: theme.hex.accentBg }}
                className="text-xs font-normal mt-1"
              >
                Project {projectId} · {customerName} ({requestedKw} kW {inquiry?.meterPhase || 'Single Phase'} · {inquiry?.city || 'Vadodara'})
              </p>
            </div>

            <a
              href="https://suryagujarat.guvnl.com"
              target="_blank"
              rel="noreferrer"
              className="bg-white/10 hover:bg-white/20 text-white font-medium px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition self-start md:self-auto cursor-pointer"
            >
              <span>Open DISCOM Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Form Body */}
      <div className="max-w-5xl mx-auto px-4 lg:px-6 pt-6 sm:pt-8 pb-10 space-y-5">
        {(() => {
          const isDocsUploaded =
            isApplicationSubmitted ||
            !!inquiry?.portalApplication?.docsUploadedAt ||
            !!inquiry?.portalApplication?.docsSubmittedDate ||
            !!inquiry?.portalApplication?.srNumber ||
            isSrSaved ||
            [
              'SR_NUMBER_ISSUED',
              'MATERIAL_PLANNED',
              'MATERIAL_UNLOADED',
              'INSTALLATION_DONE',
              'METER_FILE_SUBMITTED',
              'METER_STARTED',
              'SUBSIDY_CLAIMED',
              'SUBSIDY_DISBURSED',
              'SUBSIDY_RECEIVED',
              'COMPLETED',
            ].includes(inquiry?.currentStage);

          const isSrIssued =
            isSrSaved ||
            !!inquiry?.portalApplication?.srNumber ||
            [
              'SR_NUMBER_ISSUED',
              'MATERIAL_PLANNED',
              'MATERIAL_UNLOADED',
              'INSTALLATION_DONE',
              'METER_FILE_SUBMITTED',
              'METER_STARTED',
              'SUBSIDY_CLAIMED',
              'SUBSIDY_DISBURSED',
              'SUBSIDY_RECEIVED',
              'COMPLETED',
            ].includes(inquiry?.currentStage);

          const isInstallationCompleted =
            [
              'INSTALLATION_DONE',
              'METER_FILE_SUBMITTED',
              'METER_STARTED',
              'SUBSIDY_CLAIMED',
              'SUBSIDY_RECEIVED',
              'COMPLETED',
            ].includes(inquiry?.currentStage) ||
            inquiry?.installationJob?.completedAt != null ||
            inquiry?.installationJob?.structureDone === true ||
            (Array.isArray(inquiry?.installationJob?.structurePhotos) && inquiry.installationJob.structurePhotos.length > 0) ||
            activeSection === 'meter' ||
            activeSection === 'subsidy';

          return (
            <>
              {/* Section Navigation Tabs (Sequential Wizard Steps) */}
              <div className="bg-white p-2 rounded-2xl border border-typhoon-border shadow-soft flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth flex-nowrap shrink-0">
                {[
                  { id: 'kyc', label: '1. KYC & Application', unlocked: true, done: isDocsUploaded },
                  { id: 'sr', label: '2. DISCOM SR Number', unlocked: isDocsUploaded, done: isSrIssued },
                  { id: 'meter', label: '3. CEI & Net Meter', unlocked: isSrIssued, done: isCommissioningSaved },
                  { id: 'subsidy', label: '4. Subsidy', unlocked: isCommissioningSaved || isMeterFileSubmitted, done: isSubsidyDisbursed },
                ].map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    disabled={!sec.unlocked}
                    onClick={() => sec.unlocked && setActiveSection(sec.id as any)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition flex items-center gap-1.5 shrink-0 ${
                      activeSection === sec.id
                        ? 'bg-typhoon-navy text-white shadow-soft cursor-pointer'
                        : sec.unlocked
                        ? 'bg-typhoon-sand/40 text-typhoon-navy/80 hover:bg-typhoon-sand border border-typhoon-border/60 cursor-pointer'
                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    <span>{sec.label}</span>
                    {sec.done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                  </button>
                ))}
              </div>

              {/* Active Query Alert Banner */}
              {activeQuery && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-3 shadow-soft flex-wrap sm:flex-nowrap">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-medium text-rose-800 block">
                      Active Document Query (Visible on Customer Public Link):
                    </span>
                    <p className="text-xs text-rose-700 mt-0.5 break-words">{activeQuery}</p>
                  </div>
                  <button
                    onClick={() => setActiveQuery(null)}
                    className="text-xs font-medium text-rose-700 hover:text-rose-900 underline cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    Resolve Query
                  </button>
                </div>
              )}

              {/* 1. Customer KYC Document Inspection Card */}
              {activeSection === 'kyc' && (
                <div className="space-y-4">
                  {/* Collapsible KYC & Portal Docs Card */}
                  <div className="bg-white rounded-3xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-4">
                    <div
                      onClick={() => setIsKycDocsCollapsed((v) => !v)}
                      className="flex items-start justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-typhoon-navy">
                            Customer KYC &amp; Portal Documents
                          </h3>
                          {isKycDocsCollapsed ? (
                            <ChevronDown className="w-4 h-4 text-typhoon-muted shrink-0" />
                          ) : (
                            <ChevronUp className="w-4 h-4 text-typhoon-muted shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] sm:text-xs text-typhoon-muted font-normal mt-0.5 leading-snug">
                          Tap to {isKycDocsCollapsed ? 'expand' : 'collapse'} uploaded KYC documents before Surya Gujarat portal filing
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <span
                          className={`text-[10px] sm:text-xs font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap ${
                            realDocs.length > 0
                              ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                              : 'text-amber-700 bg-amber-50 border-amber-200'
                          }`}
                        >
                          {realDocs.length > 0 ? `${realDocs.length} Docs` : 'Pending'}
                        </span>
                        <button
                          type="button"
                          onClick={() => router.push(`/projects/${params.id}/documents`)}
                          className="px-2.5 py-1.5 rounded-xl bg-typhoon-navy text-white text-[11px] font-medium cursor-pointer hover:bg-typhoon-navy-light transition whitespace-nowrap"
                        >
                          {realDocs.length > 0 ? 'Edit' : 'Upload'}
                        </button>
                      </div>
                    </div>

                    {!isKycDocsCollapsed && (
                      realDocs.length === 0 ? (
                        <div className="p-5 rounded-2xl bg-typhoon-sand/30 border border-dashed border-typhoon-border text-center space-y-2">
                          <FileText className="w-7 h-7 text-typhoon-muted mx-auto" />
                          <p className="text-xs font-medium text-typhoon-navy">No documents uploaded yet</p>
                          <p className="text-[11px] text-typhoon-muted">
                            Documents uploaded from KYC Document Locker will appear here with title, description, and preview.
                          </p>
                          <button
                            type="button"
                            onClick={() => router.push(`/projects/${params.id}/documents`)}
                            className="mt-1 px-4 py-2 rounded-xl bg-typhoon-navy text-white text-xs font-medium cursor-pointer hover:bg-typhoon-navy-light transition"
                          >
                            Go to KYC Document Upload
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {realDocs.map((d) => {
                            const docTitle = d.title || d.docType || 'Uploaded Document';
                            const docDesc =
                              d.description || `Uploaded file (${d.docType || 'DOCUMENT'})`;
                            const uploadedLabel = d.uploadedAt
                              ? new Date(d.uploadedAt).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : '';
                            return (
                              <div
                                key={d.id}
                                className="p-3 bg-typhoon-sand/40 border border-typhoon-border/80 rounded-2xl flex flex-col justify-between gap-2"
                              >
                                <div className="flex items-start gap-2 min-w-0">
                                  <FileText className="w-4 h-4 text-typhoon-gold shrink-0 mt-0.5" />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-typhoon-navy break-words leading-snug">
                                      {docTitle}
                                    </p>
                                    <p className="text-[11px] text-typhoon-muted mt-0.5 leading-snug break-words">
                                      {docDesc}
                                    </p>
                                    {uploadedLabel && (
                                      <p className="text-[10px] text-slate-400 mt-0.5">
                                        {uploadedLabel}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-typhoon-border/50 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewDoc({
                                        title: docTitle,
                                        description: d.description,
                                        docType: d.docType,
                                        filePath: d.filePath,
                                        uploadedAt: d.uploadedAt,
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-typhoon-sand text-typhoon-navy border border-typhoon-border text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>View</span>
                                  </button>
                                  <a
                                    href={d.filePath}
                                    download
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-typhoon-sand text-typhoon-navy border border-typhoon-border text-[10px] font-medium inline-flex items-center gap-1"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>Save</span>
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleFlagQuery(docTitle)}
                                    className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-medium border border-rose-200 cursor-pointer"
                                  >
                                    Flag Query
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )
                    )}

                    {/* Prepared Model Agreement (Shown once Deal Closed / KYC Collected) */}
                    {(realDocs.length > 0 || inquiry?.closedAt) && (
                      <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-emerald-900">
                            Prepared Model Agreement (Ready for Portal)
                          </p>
                          <p className="text-[11px] text-emerald-800 mt-0.5">
                            Auto-filled with {customerName}&apos;s kW, system specs &amp; project details
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsModelAgreementOpen(true)}
                          className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>View / Print Agreement</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Post-Application Portal Documents (Unlocked once Application Done is clicked) */}
                  {isDocsUploaded && (
                    <div className="bg-white rounded-3xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-3">
                      <div>
                        <h4 className="text-sm font-semibold text-typhoon-navy">
                          Portal Application Documents
                        </h4>
                        <p className="text-[11px] text-typhoon-muted mt-0.5">
                          Upload Acknowledgement, Feasibility Letter &amp; Subsidy E-Token documents, then proceed to Step 2
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[
                          { docType: 'PORTAL_ACKNOWLEDGEMENT', title: 'Acknowledgement Document' },
                          { docType: 'PORTAL_FEASIBILITY_LETTER', title: 'Feasibility Letter Document' },
                          { docType: 'PORTAL_SUBSIDY_ETOKEN', title: 'Subsidy E-Token Document' },
                        ].map((slot) => {
                          const existing = realDocs.find((d) => d.docType === slot.docType);
                          return (
                            <div
                              key={slot.docType}
                              className="p-3 rounded-2xl bg-typhoon-sand/40 border border-typhoon-border space-y-2 flex flex-col justify-between"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1.5">
                                  <p className="text-xs font-semibold text-typhoon-navy">{slot.title}</p>
                                  {existing && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                      Uploaded
                                    </span>
                                  )}
                                </div>
                                {existing && (
                                  <div className="flex items-center gap-2 mt-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewDoc({
                                          title: existing.title || slot.title,
                                          description: existing.description,
                                          docType: existing.docType,
                                          filePath: existing.filePath,
                                          uploadedAt: existing.uploadedAt,
                                        })
                                      }
                                      className="text-[11px] font-semibold text-typhoon-navy hover:underline inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Eye className="w-3 h-3" /> View
                                    </button>
                                    <a
                                      href={existing.filePath}
                                      download
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[11px] font-semibold text-typhoon-navy hover:underline inline-flex items-center gap-1"
                                    >
                                      <Download className="w-3 h-3" /> Download
                                    </a>
                                  </div>
                                )}
                              </div>

                              <label className="w-full py-2 px-3 rounded-xl bg-white hover:bg-typhoon-sand border border-typhoon-border text-[11px] font-semibold text-typhoon-navy text-center cursor-pointer transition">
                                <span>{existing ? 'Re-upload File' : 'Upload Document'}</span>
                                <input
                                  type="file"
                                  accept="image/*,application/pdf"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) {
                                      handleUploadPortalDoc(slot.docType, slot.title, `Uploaded in Step 1 (${slot.title})`, f, () => {});
                                    }
                                  }}
                                />
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Sticky Bottom Action Bar above Mobile Menu */}
                  {!isDocsUploaded && (!Array.isArray(inquiry?.documents) || inquiry.documents.length === 0) && (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-amber-900">KYC Documents Not Uploaded</p>
                        <p className="text-[11px] text-amber-700">
                          Upload customer KYC documents first before marking Portal Application Done.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => router.push(`/projects/${inquiry?.followupId || params.id}/documents`)}
                        className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                      >
                        Upload KYC →
                      </button>
                    </div>
                  )}

                  <div className="fixed bottom-[76px] left-0 right-0 z-30 px-4 lg:static lg:px-0 lg:z-auto">
                    <div className="max-w-5xl mx-auto bg-white/95 backdrop-blur-md p-2.5 rounded-2xl border border-typhoon-border shadow-lg lg:shadow-none lg:bg-transparent lg:border-0 lg:p-0 flex gap-2">
                      {!isDocsUploaded ? (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                setLoading(true);
                                const res = await fetchWithAuth(`/api/v1/portal/${inquiry?.id || params.id}/docs-uploaded`, {
                                  method: 'PATCH',
                                });
                                if (!res.ok) throw new Error('Failed to update stage in database');
                                setIsApplicationSubmitted(true);
                                setIsKycDocsCollapsed(true);
                                toast.success('Application Done! Upload Acknowledgement, Feasibility Letter & Subsidy E-Token.');
                              } catch (err: any) {
                                toast.error(err.message || 'Error updating status');
                              } finally {
                                setLoading(false);
                              }
                            }}
                            disabled={loading || !Array.isArray(inquiry?.documents) || inquiry.documents.length === 0}
                            className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                          >
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>Application Done</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsFollowupOpen(true)}
                            className="py-3 px-3.5 rounded-xl bg-typhoon-sand hover:bg-typhoon-sand-dark text-typhoon-navy font-semibold text-xs border border-typhoon-border transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <Clock className="w-4 h-4 text-typhoon-gold" />
                            <span>Follow-up</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveSection('sr')}
                          className="w-full py-3.5 px-4 rounded-xl bg-typhoon-gold hover:bg-typhoon-gold-dark text-typhoon-navy font-bold text-xs shadow-md transition cursor-pointer"
                        >
                          Proceed to Step 2: DISCOM SR Number →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 2. DISCOM Service Request (SR) Number Generation */}
              {activeSection === 'sr' && (
                <div className="space-y-4">
                  <div className="bg-white rounded-3xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-3.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-full bg-typhoon-sand text-typhoon-navy text-[11px] font-bold flex items-center justify-center shrink-0">
                          2
                        </span>
                        <h3 className="text-sm font-semibold text-typhoon-navy leading-snug">
                          DISCOM Service Request (SR) Number
                        </h3>
                      </div>
                      {isSrIssued && (
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>SR Verified</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-typhoon-muted font-normal leading-relaxed">
                      Enter the approved SR number issued by DISCOM after technical feasibility verification
                    </p>

                    <form id="sr-number-form" onSubmit={handleSaveSrNumber} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-semibold text-typhoon-navy block mb-1">
                            SR Number
                          </label>
                          <input
                            type="text"
                            value={srNumber}
                            disabled={loading || isSrIssued}
                            onChange={(e) => setSrNumber(e.target.value)}
                            placeholder="e.g. SR-GUJ-2026-98124"
                            className="w-full px-3.5 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs font-medium text-typhoon-navy focus:border-typhoon-gold focus:outline-none disabled:opacity-70 disabled:cursor-not-allowed"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-typhoon-navy block mb-1">
                            SR Receipt (Optional)
                          </label>
                          <label
                            className={`w-full px-3.5 py-2.5 bg-typhoon-sand/60 border border-typhoon-border rounded-xl text-xs font-medium text-typhoon-navy transition flex items-center justify-between gap-2 min-w-0 ${
                              isSrIssued
                                ? 'opacity-70 cursor-not-allowed'
                                : 'cursor-pointer hover:bg-typhoon-sand'
                            }`}
                          >
                            <span className="truncate">
                              {srReceiptFile
                                ? srReceiptFile.name
                                : inquiry?.portalApplication?.srReceiptPath
                                ? 'SR Receipt Uploaded'
                                : 'Upload SR Receipt'}
                            </span>
                            <input
                              type="file"
                              accept="image/*,application/pdf"
                              disabled={loading || isSrIssued}
                              className="hidden"
                              onChange={(e) => setSrReceiptFile(e.target.files?.[0] || null)}
                            />
                          </label>
                        </div>
                      </div>

                      {inquiry?.portalApplication?.srReceiptPath && (
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-typhoon-sand/40 border border-typhoon-border/70 text-[11px]">
                          <span className="text-typhoon-muted font-medium">Saved SR Receipt</span>
                          <a
                            href={inquiry.portalApplication.srReceiptPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-typhoon-navy font-semibold hover:underline inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Receipt</span>
                          </a>
                        </div>
                      )}
                    </form>

                    {isSrIssued && (
                      <p className="text-[11px] text-emerald-700 font-medium flex items-start gap-2 bg-emerald-50 p-3 rounded-xl border border-emerald-200 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>SR Number {srNumber || 'recorded'} verified. Sohail Bhai (Material Manager) is notified for BOM staging &amp; dispatch.</span>
                      </p>
                    )}
                  </div>

                  {/* Sticky Bottom Action Bar above Mobile Menu */}
                  <div className="fixed bottom-[76px] left-0 right-0 z-30 px-4 lg:static lg:px-0 lg:z-auto">
                    <div className="max-w-5xl mx-auto bg-white/95 backdrop-blur-md p-2.5 rounded-2xl border border-typhoon-border shadow-lg lg:shadow-none lg:bg-transparent lg:border-0 lg:p-0">
                      {!isSrIssued ? (
                        <button
                          type="submit"
                          form="sr-number-form"
                          disabled={loading}
                          className="w-full bg-typhoon-gold hover:bg-typhoon-gold-dark text-typhoon-navy font-bold px-5 py-3.5 rounded-xl text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Send className="w-4 h-4 shrink-0" />
                          <span>Save SR Number &amp; Notify Material Team</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveSection('meter')}
                          className="w-full bg-typhoon-navy hover:bg-typhoon-navy-light text-white font-bold px-5 py-3.5 rounded-xl text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>Proceed to Step 3: CEI &amp; Net Meter →</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 3. Rooftop Installation Verified Proof Photos & CEI Meter File */}
              {activeSection === 'meter' && (
                isInstallationCompleted ? (
                  <div className="space-y-4">
                    {/* 3A. Installation Team Proof Photos & Quality Verification Card */}
                    <div className="bg-white rounded-2xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-typhoon-border/60">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium flex items-center justify-center border border-emerald-200 shrink-0 mt-0.5">
                            ✓
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-sm font-medium text-typhoon-navy leading-snug">
                              Rooftop Installation Site Proofs &amp; Hardware Verification
                            </h3>
                            <p className="text-xs text-typhoon-muted font-normal mt-0.5 leading-snug">
                              Verified on-site by Installation Teams · Ready for CEI Net-Metering File
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 self-start sm:self-auto inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>
                            {(() => {
                              const j = inquiry?.installationJob;
                              const count =
                                (j?.structurePhotos?.length || 0) +
                                (j?.wiringPhotos?.length || 0) +
                                (j?.earthingPhotos?.length || 0) +
                                (j?.inverterPhotos?.length || 0);
                              return `${count} Proof Photo${count === 1 ? '' : 's'} Uploaded`;
                            })()}
                          </span>
                        </span>
                      </div>

                      {/* Hardware & Serials Logged by Tech Lead */}
                      <div className="p-3 bg-typhoon-sand/40 border border-typhoon-border/80 rounded-xl space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Barcode className="w-4 h-4 text-typhoon-gold" />
                            <span className="text-xs font-medium text-typhoon-navy">
                              Inverter Serial:
                            </span>
                            <span className="text-xs font-mono bg-white px-2 py-0.5 rounded border border-typhoon-border text-typhoon-navy font-medium">
                              {inquiry?.installationJob?.installedInverterSerial || 'Pending Serial'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-typhoon-muted">
                            <span>Panel Barcodes:</span>
                            <span className="font-medium text-typhoon-navy">
                              {Array.isArray(inquiry?.installationJob?.installedPanelSerials) && inquiry.installationJob.installedPanelSerials.length > 0
                                ? `${inquiry.installationJob.installedPanelSerials.length} Panels (${inquiry.installationJob.installedPanelSerials.slice(0, 3).join(', ')}${inquiry.installationJob.installedPanelSerials.length > 3 ? '...' : ''})`
                                : 'Pending Panel Serials'}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                          <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Structure: {inquiry?.installationJob?.structureDone ? 'Done' : 'Pending'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Panels: {inquiry?.installationJob?.panelsMounted ? 'Mounted' : 'Pending'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Wiring: {inquiry?.installationJob?.wiringDone ? 'Done' : 'Pending'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Earthing: {inquiry?.installationJob?.earthingSystemCheck ? 'OK' : 'Pending'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Separate Collapsible Fabrication & Wiring Proofs */}
                      {(() => {
                        const j = inquiry?.installationJob;
                        const fabPhotos = (j?.structurePhotos || []).map((url: string, i: number) => ({
                          url,
                          label: `Fabrication Photo ${i + 1}`,
                          category: 'Fabrication',
                        }));
                        const wiringPhotos = [
                          ...(j?.wiringPhotos || []).map((url: string, i: number) => ({
                            url,
                            label: `Wiring Photo ${i + 1}`,
                            category: 'Wiring',
                          })),
                          ...(j?.earthingPhotos || []).map((url: string, i: number) => ({
                            url,
                            label: `Earthing Photo ${i + 1}`,
                            category: 'Earthing',
                          })),
                          ...(j?.inverterPhotos || []).map((url: string, i: number) => ({
                            url,
                            label: `Inverter Photo ${i + 1}`,
                            category: 'Inverter',
                          })),
                        ];

                        return (
                          <div className="space-y-2.5">
                            {/* Collapsible Fabrication Photos */}
                            <div className="border border-typhoon-border rounded-2xl overflow-hidden bg-typhoon-sand/20">
                              <button
                                type="button"
                                onClick={() => setIsFabOpen((v) => !v)}
                                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-typhoon-sand/40 transition"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-xs font-semibold text-typhoon-navy">
                                    Fabrication Team Proofs ({fabPhotos.length})
                                  </span>
                                  {j?.noOfBlocks != null && (
                                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white border border-typhoon-border text-typhoon-navy">
                                      {j.noOfBlocks} Blocks
                                    </span>
                                  )}
                                </div>
                                {isFabOpen ? <ChevronUp className="w-4 h-4 text-typhoon-muted shrink-0" /> : <ChevronDown className="w-4 h-4 text-typhoon-muted shrink-0" />}
                              </button>
                              {isFabOpen && (
                                <div className="p-3 pt-0">
                                  {fabPhotos.length === 0 ? (
                                    <p className="text-xs text-typhoon-muted py-2">No fabrication photos uploaded yet.</p>
                                  ) : (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                      {fabPhotos.map((photo: any, idx: number) => (
                                        <div
                                          key={`fab-${idx}`}
                                          onClick={() =>
                                            setPreviewDoc({
                                              title: photo.label,
                                              description: 'Uploaded by Fabrication Team',
                                              docType: 'FABRICATION',
                                              filePath: photo.url,
                                            })
                                          }
                                          className="group relative rounded-xl border border-typhoon-border overflow-hidden bg-white cursor-pointer flex flex-col"
                                        >
                                          <div className="h-24 bg-slate-100 relative overflow-hidden flex items-center justify-center">
                                            <img
                                              src={photo.url}
                                              alt=""
                                              onError={(e) => {
                                                e.currentTarget.style.display = 'none';
                                              }}
                                              className="w-full h-full object-cover"
                                            />
                                            <Camera className="w-5 h-5 text-slate-300 absolute pointer-events-none" />
                                            <span className="absolute bottom-1.5 right-1.5 text-[9px] font-medium text-typhoon-navy bg-white/90 px-1.5 py-0.5 rounded flex items-center gap-1 z-10">
                                              <Eye className="w-3 h-3" /> View
                                            </span>
                                          </div>
                                          <div className="p-1.5 bg-white">
                                            <p className="text-[11px] font-medium text-typhoon-navy truncate">{photo.label}</p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Collapsible Wiring Photos */}
                            <div className="border border-typhoon-border rounded-2xl overflow-hidden bg-typhoon-sand/20">
                              <button
                                type="button"
                                onClick={() => setIsWiringOpen((v) => !v)}
                                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-typhoon-sand/40 transition"
                              >
                                <span className="text-xs font-semibold text-typhoon-navy">
                                  Wiring Team Proofs ({wiringPhotos.length})
                                </span>
                                {isWiringOpen ? <ChevronUp className="w-4 h-4 text-typhoon-muted shrink-0" /> : <ChevronDown className="w-4 h-4 text-typhoon-muted shrink-0" />}
                              </button>
                              {isWiringOpen && (
                                <div className="p-3 pt-0">
                                  {wiringPhotos.length === 0 ? (
                                    <p className="text-xs text-typhoon-muted py-2">No wiring photos uploaded yet.</p>
                                  ) : (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                      {wiringPhotos.map((photo: any, idx: number) => (
                                        <div
                                          key={`wire-${idx}`}
                                          onClick={() =>
                                            setPreviewDoc({
                                              title: photo.label,
                                              description: `Uploaded by ${photo.category} Team`,
                                              docType: photo.category.toUpperCase(),
                                              filePath: photo.url,
                                            })
                                          }
                                          className="group relative rounded-xl border border-typhoon-border overflow-hidden bg-white cursor-pointer flex flex-col"
                                        >
                                          <div className="h-24 bg-slate-100 relative overflow-hidden flex items-center justify-center">
                                            <img
                                              src={photo.url}
                                              alt=""
                                              onError={(e) => {
                                                e.currentTarget.style.display = 'none';
                                              }}
                                              className="w-full h-full object-cover"
                                            />
                                            <Camera className="w-5 h-5 text-slate-300 absolute pointer-events-none" />
                                            <span className="absolute top-1.5 left-1.5 text-[9px] font-medium bg-black/65 text-white px-1.5 py-0.5 rounded z-10">
                                              {photo.category}
                                            </span>
                                            <span className="absolute bottom-1.5 right-1.5 text-[9px] font-medium text-typhoon-navy bg-white/90 px-1.5 py-0.5 rounded flex items-center gap-1 z-10">
                                              <Eye className="w-3 h-3" /> View
                                            </span>
                                          </div>
                                          <div className="p-1.5 bg-white">
                                            <p className="text-[11px] font-medium text-typhoon-navy truncate">{photo.label}</p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* 3B. CEI Net Meter File Submission Card */}
                    <div className="bg-white rounded-2xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <span className="w-5 h-5 rounded-full bg-typhoon-sand text-typhoon-navy text-[11px] font-medium flex items-center justify-center shrink-0 mt-0.5">
                            3
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-sm font-medium text-typhoon-navy leading-snug">
                              CEI Meter File &amp; Net Meter Commissioning
                            </h3>
                            <p className="text-xs text-typhoon-muted font-normal mt-0.5 leading-snug">
                              Complete Meter File, upload CEI documents, and log Meter Install &amp; System Start dates
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-typhoon-navy bg-typhoon-sand px-3 py-1 rounded-full border border-typhoon-border self-start shrink-0 whitespace-nowrap">
                          MGVCL Sub-Division
                        </span>
                      </div>

                      {/* Collapsible Uploaded Portal & Project Documents */}
                      {realDocs.length > 0 && (
                        <div className="border border-typhoon-border rounded-2xl overflow-hidden bg-typhoon-sand/20">
                          <button
                            type="button"
                            onClick={() => setIsStep3DocsOpen((v) => !v)}
                            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-typhoon-sand/40 transition"
                          >
                            <span className="text-xs font-semibold text-typhoon-navy">
                              Uploaded Portal &amp; Project Documents ({realDocs.length})
                            </span>
                            {isStep3DocsOpen ? <ChevronUp className="w-4 h-4 text-typhoon-muted shrink-0" /> : <ChevronDown className="w-4 h-4 text-typhoon-muted shrink-0" />}
                          </button>
                          {isStep3DocsOpen && (
                            <div className="p-3 pt-0 grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {realDocs.map((d) => (
                                <div
                                  key={`step3-${d.id}`}
                                  className="p-2.5 rounded-xl bg-white border border-typhoon-border flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-typhoon-navy truncate">
                                      {d.title || d.docType}
                                    </p>
                                    {d.description && (
                                      <p className="text-[10px] text-typhoon-muted truncate">{d.description}</p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewDoc({
                                          title: d.title || d.docType,
                                          description: d.description,
                                          docType: d.docType,
                                          filePath: d.filePath,
                                          uploadedAt: d.uploadedAt,
                                        })
                                      }
                                      className="px-2 py-1 rounded-lg bg-typhoon-sand/60 text-typhoon-navy text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Eye className="w-3 h-3" /> View
                                    </button>
                                    <a
                                      href={d.filePath}
                                      download
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-2 py-1 rounded-lg bg-typhoon-sand/60 text-typhoon-navy text-[10px] font-medium inline-flex items-center gap-1"
                                    >
                                      <Download className="w-3 h-3" />
                                    </a>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Status Badges for Saved Dates */}
                      {(isMeterFileSubmitted || isMeterInstallSaved || isCommissioningSaved) && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                          {isMeterFileSubmitted && (
                            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
                              ✓ Meter File: {meterFileDate}
                            </div>
                          )}
                          {isMeterInstallSaved && (
                            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
                              ✓ Net Meter Install: {meterInstallDate}
                            </div>
                          )}
                          {isCommissioningSaved && (
                            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
                              ✓ System Start: {commissioningDate}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Sub-step 3.1: Meter File Date Picker (when Meter File Done clicked) */}
                      {!isMeterFileSubmitted && showMeterFileDatePicker && (
                        <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                          <label className="text-xs font-bold text-typhoon-navy block">
                            Select Meter File Submission Date
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="date"
                              value={meterFileDate}
                              onChange={(e) => setMeterFileDate(e.target.value)}
                              className="flex-1 px-3 py-2 bg-white border border-typhoon-border rounded-xl text-xs text-typhoon-navy"
                            />
                            <button
                              type="button"
                              disabled={loading}
                              onClick={handleSubmitMeterFileDate}
                              className="px-4 py-2 rounded-xl bg-typhoon-navy text-white text-xs font-semibold cursor-pointer"
                            >
                              {loading ? 'Saving...' : 'Confirm & Save Date'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Sub-step 3.2: Upload CEI Documents (Model Agreement, DCR, SC, GPS Photo) */}
                      {isMeterFileSubmitted && !ceiStepDocsReady && (
                        <div className="pt-2 border-t border-typhoon-border/60 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <h4 className="text-xs font-bold text-typhoon-navy">
                                Upload CEI &amp; Net Meter Documents
                              </h4>
                              <p className="text-[11px] text-typhoon-muted">
                                Upload Model Agreement, DCR Certificate, SC Certificate &amp; GPS Photo
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsModelAgreementOpen(true)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer self-start"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Prepared Model Agreement</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {[
                              { docType: 'CEI_MODEL_AGREEMENT', title: 'Model Agreement' },
                              { docType: 'CEI_DCR_CERTIFICATE', title: 'DCR Certificate' },
                              { docType: 'CEI_SC_CERTIFICATE', title: 'SC Certificate' },
                              { docType: 'CEI_GPS_PHOTO', title: 'GPS Photo' },
                            ].map((slot) => {
                              const existing = realDocs.find((d) => d.docType === slot.docType);
                              return (
                                <div
                                  key={slot.docType}
                                  className="p-3 rounded-2xl bg-typhoon-sand/40 border border-typhoon-border space-y-2 flex flex-col justify-between"
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-1.5">
                                      <p className="text-xs font-semibold text-typhoon-navy">{slot.title}</p>
                                      {existing && (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                          Uploaded
                                        </span>
                                      )}
                                    </div>
                                    {existing && (
                                      <div className="flex items-center gap-2 mt-1.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPreviewDoc({
                                              title: existing.title || slot.title,
                                              description: existing.description,
                                              docType: existing.docType,
                                              filePath: existing.filePath,
                                              uploadedAt: existing.uploadedAt,
                                            })
                                          }
                                          className="text-[11px] font-semibold text-typhoon-navy hover:underline inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <Eye className="w-3 h-3" /> View
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  <label className="w-full py-2 px-3 rounded-xl bg-white hover:bg-typhoon-sand border border-typhoon-border text-[11px] font-semibold text-typhoon-navy text-center cursor-pointer transition">
                                    <span>{existing ? 'Re-upload File' : 'Upload Document'}</span>
                                    <input
                                      type="file"
                                      accept="image/*,application/pdf"
                                      className="hidden"
                                      onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) {
                                          handleUploadPortalDoc(slot.docType, slot.title, `Uploaded in Step 3 (${slot.title})`, f, () => {});
                                        }
                                      }}
                                    />
                                  </label>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Sub-step 3.3: Meter Install Date Picker */}
                      {isMeterFileSubmitted && ceiStepDocsReady && !isMeterInstallSaved && showMeterInstallPicker && (
                        <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                          <label className="text-xs font-bold text-typhoon-navy block">
                            Select DISCOM Net Meter Install Date
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="date"
                              value={meterInstallDate}
                              onChange={(e) => setMeterInstallDate(e.target.value)}
                              className="flex-1 px-3 py-2 bg-white border border-typhoon-border rounded-xl text-xs text-typhoon-navy"
                            />
                            <button
                              type="button"
                              disabled={loading}
                              onClick={handleSaveMeterInstallDate}
                              className="px-4 py-2 rounded-xl bg-typhoon-navy text-white text-xs font-semibold cursor-pointer"
                            >
                              {loading ? 'Saving...' : 'Save Meter Install Date'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Sub-step 3.4: System Commissioning Date Picker */}
                      {isMeterInstallSaved && !isCommissioningSaved && showCommissioningPicker && (
                        <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                          <label className="text-xs font-bold text-typhoon-navy block">
                            Select System Commissioning / Start Date
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="date"
                              value={commissioningDate}
                              onChange={(e) => setCommissioningDate(e.target.value)}
                              className="flex-1 px-3 py-2 bg-white border border-typhoon-border rounded-xl text-xs text-typhoon-navy"
                            />
                            <button
                              type="button"
                              disabled={loading}
                              onClick={handleSaveCommissioningDate}
                              className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              {loading ? 'Saving...' : 'Save & Go to Step 4: Subsidy →'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Sticky Bottom Action Bar above Mobile Menu for Step 3 */}
                    <div className="fixed bottom-[76px] left-0 right-0 z-30 px-4 lg:static lg:px-0 lg:z-auto">
                      <div className="max-w-5xl mx-auto bg-white/95 backdrop-blur-md p-2.5 rounded-2xl border border-typhoon-border shadow-lg lg:shadow-none lg:bg-transparent lg:border-0 lg:p-0 space-y-2">
                        {!isMeterFileSubmitted ? (
                          showMeterFileDatePicker ? (
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="date"
                                value={meterFileDate}
                                onChange={(e) => setMeterFileDate(e.target.value)}
                                className="flex-1 px-3 py-2.5 bg-white border border-typhoon-border rounded-xl text-xs text-typhoon-navy"
                              />
                              <button
                                type="button"
                                disabled={loading}
                                onClick={handleSubmitMeterFileDate}
                                className="px-4 py-2.5 rounded-xl bg-typhoon-navy text-white text-xs font-bold cursor-pointer"
                              >
                                {loading ? 'Saving...' : 'Save Meter File Date'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!isFabAndWiringUploaded}
                              onClick={() => isFabAndWiringUploaded && setShowMeterFileDatePicker(true)}
                              className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 ${
                                isFabAndWiringUploaded
                                  ? 'bg-typhoon-navy hover:bg-typhoon-navy-light text-white shadow-md cursor-pointer'
                                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              <Send className="w-4 h-4 shrink-0" />
                              <span>
                                {isFabAndWiringUploaded
                                  ? 'Meter File Done'
                                  : 'Meter File Done (Awaiting Fab & Wiring Proofs)'}
                              </span>
                            </button>
                          )
                        ) : !ceiStepDocsReady ? (
                          <button
                            type="button"
                            onClick={() => {
                              setIsCeiDocsSaved(true);
                              toast.success('CEI documents saved! Now log Meter Install Date or Follow-up.');
                            }}
                            className="w-full py-3.5 px-4 rounded-xl bg-typhoon-gold hover:bg-typhoon-gold-dark text-typhoon-navy font-bold text-xs shadow-md transition cursor-pointer"
                          >
                            Upload Documents &amp; Continue →
                          </button>
                        ) : !isMeterInstallSaved ? (
                          showMeterInstallPicker ? (
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="date"
                                value={meterInstallDate}
                                onChange={(e) => setMeterInstallDate(e.target.value)}
                                className="flex-1 px-3 py-2.5 bg-white border border-typhoon-border rounded-xl text-xs text-typhoon-navy"
                              />
                              <button
                                type="button"
                                disabled={loading}
                                onClick={handleSaveMeterInstallDate}
                                className="px-4 py-2.5 rounded-xl bg-typhoon-navy text-white text-xs font-bold cursor-pointer"
                              >
                                {loading ? 'Saving...' : 'Save Meter Install Date'}
                              </button>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setShowMeterInstallPicker(true)}
                                className="flex-1 py-3 px-4 rounded-xl bg-typhoon-navy hover:bg-typhoon-navy-light text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <Calendar className="w-4 h-4 shrink-0" />
                                <span>Install Meter Date</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsFollowupOpen(true)}
                                className="py-3 px-3.5 rounded-xl bg-typhoon-sand hover:bg-typhoon-sand-dark text-typhoon-navy font-semibold text-xs border border-typhoon-border transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                              >
                                <Clock className="w-4 h-4 text-typhoon-gold" />
                                <span>Follow-up</span>
                              </button>
                            </div>
                          )
                        ) : !isCommissioningSaved ? (
                          showCommissioningPicker ? (
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="date"
                                value={commissioningDate}
                                onChange={(e) => setCommissioningDate(e.target.value)}
                                className="flex-1 px-3 py-2.5 bg-white border border-typhoon-border rounded-xl text-xs text-typhoon-navy"
                              />
                              <button
                                type="button"
                                disabled={loading}
                                onClick={handleSaveCommissioningDate}
                                className="px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                              >
                                {loading ? 'Saving...' : 'Save & Move to Step 4: Subsidy →'}
                              </button>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setShowCommissioningPicker(true)}
                                className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <Zap className="w-4 h-4 shrink-0" />
                                <span>System Start Date</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsFollowupOpen(true)}
                                className="py-3 px-3.5 rounded-xl bg-typhoon-sand hover:bg-typhoon-sand-dark text-typhoon-navy font-semibold text-xs border border-typhoon-border transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                              >
                                <Clock className="w-4 h-4 text-typhoon-gold" />
                                <span>Follow-up</span>
                              </button>
                            </div>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveSection('subsidy')}
                            className="w-full py-3.5 px-4 rounded-xl bg-typhoon-gold hover:bg-typhoon-gold-dark text-typhoon-navy font-bold text-xs shadow-md transition cursor-pointer"
                          >
                            Proceed to Step 4: Subsidy →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white/70 rounded-2xl p-5 border border-dashed border-typhoon-border text-center space-y-2 opacity-80">
                    <div className="w-9 h-9 rounded-full bg-blue-50 text-sky-600 flex items-center justify-center mx-auto">
                      <Wrench className="w-4 h-4" />
                    </div>
                    <h4 className="text-xs font-medium text-typhoon-navy">
                      Step 3: CEI &amp; Net Meter Locked
                    </h4>
                    <p className="text-[11px] text-typhoon-muted max-w-md mx-auto">
                      Rooftop installation &amp; wiring is currently in progress. Once completed, this section will unlock so you can file the CEI Meter inspection.
                    </p>
                  </div>
                )
              )}

              {/* 4. Dedicated Step 4: PM Surya Ghar Subsidy Claim & Disbursed (2 steps only) */}
              {activeSection === 'subsidy' && (
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-typhoon-border shadow-soft space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span className="w-5 h-5 rounded-full bg-typhoon-sand text-typhoon-navy text-[11px] font-medium flex items-center justify-center shrink-0 mt-0.5">
                        4
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-medium text-typhoon-navy leading-snug">
                          PM Surya Ghar Subsidy Claim &amp; Disbursement
                        </h3>
                        <p className="text-xs text-typhoon-muted font-normal mt-0.5 leading-snug">
                          Track Subsidy Claimed and Subsidy Disbursed dates and upload supporting documents
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 self-start shrink-0 whitespace-nowrap">
                      {isSubsidyDisbursed ? 'Subsidy Disbursed' : isSubsidyClaimed ? 'Claimed' : 'Pending Claim'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {/* 4.1 Subsidy Claimed */}
                    <div className="p-3.5 rounded-2xl bg-typhoon-sand/40 border border-typhoon-border space-y-2.5 flex flex-col justify-between">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-typhoon-navy block">1. Subsidy Claimed Date</label>
                        <input
                          type="date"
                          value={subsidyClaimDate}
                          disabled={isSubsidyClaimed}
                          onChange={(e) => setSubsidyClaimDate(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border border-typhoon-border text-xs bg-white disabled:opacity-70"
                        />
                        <div className="pt-1.5 border-t border-typhoon-border/60 space-y-1.5">
                          <p className="text-[10px] font-bold uppercase text-typhoon-muted">Upload Claim Document</p>
                          <input
                            type="text"
                            value={claimDocTitle}
                            onChange={(e) => setClaimDocTitle(e.target.value)}
                            placeholder="Document Title"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-typhoon-border text-[11px] bg-white"
                          />
                          <input
                            type="text"
                            value={claimDocDesc}
                            onChange={(e) => setClaimDocDesc(e.target.value)}
                            placeholder="Description (optional)"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-typhoon-border text-[11px] bg-white"
                          />
                          <div className="flex gap-1.5">
                            <label className="flex-1 px-2.5 py-1.5 rounded-lg border border-typhoon-border text-[11px] bg-white cursor-pointer truncate">
                              {claimDocFile ? claimDocFile.name : 'Choose File'}
                              <input
                                type="file"
                                accept="image/*,application/pdf"
                                className="hidden"
                                onChange={(e) => setClaimDocFile(e.target.files?.[0] || null)}
                              />
                            </label>
                            <button
                              type="button"
                              disabled={loading || !claimDocFile}
                              onClick={() =>
                                handleUploadPortalDoc('SUBSIDY_CLAIM_DOC', claimDocTitle, claimDocDesc, claimDocFile, () => {
                                  setClaimDocFile(null);
                                  setClaimDocDesc('');
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-typhoon-navy text-white text-[10px] font-semibold disabled:opacity-50 cursor-pointer shrink-0"
                            >
                              Upload
                            </button>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            setLoading(true);
                            await fetchWithAuth('/api/v1/portal/subsidy', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                inquiryId: inquiry?.id || params.id,
                                subsidyStatus: 'CLAIMED',
                                subsidyClaimedDate: new Date(subsidyClaimDate).toISOString(),
                              }),
                            });
                            setIsSubsidyClaimed(true);
                            toast.success('Subsidy Claimed date saved!');
                          } catch (err: any) {
                            toast.error(err.message || 'Error');
                          } finally {
                            setLoading(false);
                          }
                        }}
                        disabled={loading || isSubsidyClaimed}
                        className={`w-full py-2.5 px-3 rounded-xl text-xs font-semibold transition ${
                          isSubsidyClaimed
                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            : 'bg-typhoon-navy text-white cursor-pointer'
                        }`}
                      >
                        {isSubsidyClaimed ? '✓ Subsidy Claimed' : 'Mark Subsidy Claimed'}
                      </button>
                    </div>

                    {/* 4.2 Subsidy Disbursed */}
                    <div className="p-3.5 rounded-2xl bg-typhoon-sand/40 border border-typhoon-border space-y-2.5 flex flex-col justify-between">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-typhoon-navy block">2. Subsidy Disbursed Date</label>
                        <input
                          type="date"
                          value={subsidyDisburseDate}
                          disabled={isSubsidyDisbursed}
                          onChange={(e) => setSubsidyDisburseDate(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border border-typhoon-border text-xs bg-white disabled:opacity-70"
                        />
                        <div className="pt-1.5 border-t border-typhoon-border/60 space-y-1.5">
                          <p className="text-[10px] font-bold uppercase text-typhoon-muted">Upload Disbursement Doc</p>
                          <input
                            type="text"
                            value={disburseDocTitle}
                            onChange={(e) => setDisburseDocTitle(e.target.value)}
                            placeholder="Document Title"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-typhoon-border text-[11px] bg-white"
                          />
                          <input
                            type="text"
                            value={disburseDocDesc}
                            onChange={(e) => setDisburseDocDesc(e.target.value)}
                            placeholder="Description (optional)"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-typhoon-border text-[11px] bg-white"
                          />
                          <div className="flex gap-1.5">
                            <label className="flex-1 px-2.5 py-1.5 rounded-lg border border-typhoon-border text-[11px] bg-white cursor-pointer truncate">
                              {disburseDocFile ? disburseDocFile.name : 'Choose File'}
                              <input
                                type="file"
                                accept="image/*,application/pdf"
                                className="hidden"
                                onChange={(e) => setDisburseDocFile(e.target.files?.[0] || null)}
                              />
                            </label>
                            <button
                              type="button"
                              disabled={loading || !disburseDocFile}
                              onClick={() =>
                                handleUploadPortalDoc('SUBSIDY_DISBURSED_DOC', disburseDocTitle, disburseDocDesc, disburseDocFile, () => {
                                  setDisburseDocFile(null);
                                  setDisburseDocDesc('');
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-amber-600 text-white text-[10px] font-semibold disabled:opacity-50 cursor-pointer shrink-0"
                            >
                              Upload
                            </button>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            setLoading(true);
                            await fetchWithAuth('/api/v1/portal/subsidy', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                inquiryId: inquiry?.id || params.id,
                                subsidyStatus: 'DISBURSED',
                                subsidyDisbursedDate: new Date(subsidyDisburseDate).toISOString(),
                              }),
                            });
                            setIsSubsidyDisbursed(true);
                            toast.success('Subsidy Disbursed saved! Accountant (Meera) notified for Bill Filing.');
                          } catch (err: any) {
                            toast.error(err.message || 'Error');
                          } finally {
                            setLoading(false);
                          }
                        }}
                        disabled={loading || isSubsidyDisbursed}
                        className={`w-full py-2.5 px-3 rounded-xl text-xs font-semibold transition ${
                          isSubsidyDisbursed
                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            : 'bg-amber-600 text-white cursor-pointer'
                        }`}
                      >
                        {isSubsidyDisbursed ? '✓ Subsidy Disbursed' : 'Mark Subsidy Disbursed'}
                      </button>
                    </div>
                  </div>

                  {/* Optional Upload & Bill Filing Notification After Subsidy Disbursed */}
                  {isSubsidyDisbursed && (
                    <div className="pt-3 border-t border-typhoon-border/60 space-y-3">
                      <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold">Subsidy Disbursed · Bill Filing Active</p>
                          <p className="text-[11px] text-emerald-800 mt-0.5">
                            Accountant (Meera) has been notified with all uploaded documents and the final quotation to preview &amp; save the total PDF package.
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-typhoon-sand/30 border border-typhoon-border space-y-2">
                        <p className="text-xs font-bold text-typhoon-navy">Optional Upload (Post-Subsidy Document)</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={postSubsidyTitle}
                            onChange={(e) => setPostSubsidyTitle(e.target.value)}
                            placeholder="Document Title"
                            className="px-3 py-2 rounded-xl border border-typhoon-border text-xs bg-white"
                          />
                          <input
                            type="text"
                            value={postSubsidyDesc}
                            onChange={(e) => setPostSubsidyDesc(e.target.value)}
                            placeholder="Description (optional)"
                            className="px-3 py-2 rounded-xl border border-typhoon-border text-xs bg-white"
                          />
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <label className="flex-1 px-3 py-2 rounded-xl border border-typhoon-border text-xs bg-white cursor-pointer truncate flex items-center">
                            <span className="truncate">{postSubsidyFile ? postSubsidyFile.name : 'Choose File'}</span>
                            <input
                              type="file"
                              accept="image/*,application/pdf"
                              className="hidden"
                              onChange={(e) => setPostSubsidyFile(e.target.files?.[0] || null)}
                            />
                          </label>
                          <button
                            type="button"
                            disabled={loading || !postSubsidyFile}
                            onClick={() =>
                              handleUploadPortalDoc('POST_SUBSIDY_DOC', postSubsidyTitle, postSubsidyDesc, postSubsidyFile, () => {
                                setPostSubsidyFile(null);
                                setPostSubsidyDesc('');
                              })
                            }
                            className="px-4 py-2 rounded-xl bg-typhoon-navy text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                          >
                            Upload Optional Doc
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Uploaded Subsidy Documents List */}
                  {(() => {
                    const subsidyDocs = realDocs.filter((d) =>
                      (d.docType || '').startsWith('SUBSIDY_')
                    );
                    return subsidyDocs.length > 0 ? (
                      <div className="pt-3 border-t border-typhoon-border/60 space-y-2">
                        <p className="text-xs font-semibold text-typhoon-navy">
                          Uploaded Subsidy Documents ({subsidyDocs.length})
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {subsidyDocs.map((d) => (
                            <div
                              key={`subdoc-${d.id}`}
                              className="p-3 rounded-xl bg-typhoon-sand/30 border border-typhoon-border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-typhoon-navy break-words">
                                  {d.title || d.docType}
                                </p>
                                {d.description && (
                                  <p className="text-[11px] text-typhoon-muted mt-0.5 break-words">
                                    {d.description}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center justify-end gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewDoc({
                                      title: d.title || d.docType,
                                      description: d.description,
                                      docType: d.docType,
                                      filePath: d.filePath,
                                      uploadedAt: d.uploadedAt,
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-typhoon-sand text-typhoon-navy border border-typhoon-border text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>View</span>
                                </button>
                                <a
                                  href={d.filePath}
                                  download
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-typhoon-sand text-typhoon-navy border border-typhoon-border text-[10px] font-medium inline-flex items-center gap-1"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>Download</span>
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null;
                  })()}
                </div>
              )}
            </>
          );
        })()}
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

      {/* Query Modal */}
      {isQueryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-floating border border-typhoon-border">
            <div className="flex justify-between items-center pb-3 border-b border-typhoon-border">
              <div>
                <h3 className="text-base font-serif font-bold text-typhoon-navy">
                  Flag Problem on Document
                </h3>
                <p className="text-xs text-rose-600 font-medium">{selectedDocForQuery}</p>
              </div>
              <button
                onClick={() => setIsQueryModalOpen(false)}
                className="w-8 h-8 rounded-full bg-typhoon-sand flex items-center justify-center text-typhoon-muted hover:text-typhoon-navy"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuery} className="space-y-4 mt-4">
              <div>
                <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                  Query Reason (Visible on Customer Public Link)
                </label>
                <textarea
                  rows={3}
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="e.g. Name mismatch on electricity bill vs Aadhaar. Please provide Index-2 or correct bill..."
                  className="w-full p-3 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs text-typhoon-navy focus:border-typhoon-gold focus:outline-none"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsQueryModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-typhoon-muted hover:text-typhoon-navy"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-5 py-2 rounded-xl text-xs shadow-xs"
                >
                  Flag Query to Public Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-floating border border-typhoon-border flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-start gap-3 px-6 py-4 border-b border-typhoon-border bg-typhoon-sand/30">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    {previewDoc.docType}
                  </span>
                  <h3 className="text-sm font-semibold text-typhoon-navy break-words">
                    {previewDoc.title}
                  </h3>
                </div>
                {previewDoc.description && (
                  <p className="text-xs text-typhoon-muted mt-1 break-words">
                    {previewDoc.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="w-8 h-8 rounded-full bg-typhoon-sand hover:bg-typhoon-sand-dark flex items-center justify-center text-typhoon-muted hover:text-typhoon-navy transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center min-h-[300px]">
              {previewDoc.filePath.toLowerCase().endsWith('.pdf') ? (
                <iframe
                  src={previewDoc.filePath}
                  title={previewDoc.title}
                  className="w-full h-[60vh] rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <img
                  src={previewDoc.filePath}
                  alt={previewDoc.title}
                  className="max-w-full max-h-[65vh] rounded-xl object-contain shadow-sm"
                />
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-typhoon-border bg-white flex items-center justify-between gap-2 flex-wrap">
              <a
                href={previewDoc.filePath}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-typhoon-navy hover:underline inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open in New Tab</span>
              </a>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.filePath}
                  download
                  className="px-4 py-2 rounded-xl bg-typhoon-sand hover:bg-typhoon-sand-dark text-typhoon-navy text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="px-4 py-2 rounded-xl bg-typhoon-navy hover:bg-typhoon-navy-light text-white text-xs font-medium cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Prepared Model Agreement Modal */}
      <ModelAgreementModal
        isOpen={isModelAgreementOpen}
        onClose={() => setIsModelAgreementOpen(false)}
        inquiry={inquiry}
        projectId={projectId}
      />

      {/* Proof Photo Fullscreen Inspector Modal */}
      {selectedProofPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-floating border border-typhoon-border flex flex-col">
            <div className="flex justify-between items-center px-6 py-4 border-b border-typhoon-border bg-typhoon-sand/30">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {selectedProofPhoto.tag}
                </span>
                <h3 className="text-sm font-medium text-typhoon-navy">
                  {selectedProofPhoto.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedProofPhoto(null)}
                className="w-8 h-8 rounded-full bg-typhoon-sand hover:bg-typhoon-sand-dark flex items-center justify-center text-typhoon-muted hover:text-typhoon-navy transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`h-64 sm:h-72 bg-gradient-to-br ${selectedProofPhoto.bgGradient} flex flex-col items-center justify-center p-6 relative`}>
              <div className="w-20 h-20 rounded-2xl bg-white/90 shadow-md flex items-center justify-center text-typhoon-navy">
                <Camera className="w-10 h-10 text-typhoon-navy" />
              </div>
              <span className="mt-3 text-xs font-medium text-typhoon-navy bg-white/90 px-3 py-1 rounded-full shadow-2xs">
                Verified Rooftop Quality Proof · On-Site Capture
              </span>
              <span className="absolute bottom-3 left-4 text-[10px] text-white/90 bg-black/60 px-2 py-0.5 rounded backdrop-blur-xs font-mono">
                Project {projectId} · Irfan (Installation Lead)
              </span>
            </div>

            <div className="p-5 space-y-3">
              <div>
                <span className="text-xs font-medium text-typhoon-navy block">
                  Installation Inspection Notes:
                </span>
                <p className="text-xs text-typhoon-muted mt-1 leading-relaxed">
                  {selectedProofPhoto.desc}
                </p>
              </div>

              <div className="p-3 bg-typhoon-sand/40 rounded-xl border border-typhoon-border/60 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>CEI Compliance Standard: PASSED</span>
                </div>
                <span className="text-[11px] text-typhoon-muted">GPS Geo-Tagged</span>
              </div>

              <div className="pt-1 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedProofPhoto(null)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-typhoon-navy hover:bg-typhoon-navy-light text-white text-xs font-medium transition cursor-pointer"
                >
                  Close Inspection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

