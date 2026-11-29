'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  Upload,
  CheckCircle2,
  FileText,
  AlertCircle,
  Share2,
  Clock,
  Send,
  Eye,
  Trash2,
  Camera,
  UserPlus,
  Building,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { fetchWithAuth, uploadFileToServer } from '@/lib/api';
import { FollowUpModal } from '@/components/FollowUpModal';

interface DocItem {
  id: string;
  name: string;
  description: string;
  file: File | null;
  existingFilePath?: string | null;
  uploadedAt: string | null;
  status: 'Pending' | 'Uploaded';
  isCustom?: boolean;
}

export default function KycDocumentLockerPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = (searchParams.get('mode') || 'cash').toLowerCase();

  const [loading, setLoading] = useState(false);
  const [inquiry, setInquiry] = useState<any>(null);
  const [isFollowupOpen, setIsFollowupOpen] = useState(false);
  const [mode, setMode] = useState<'cash' | 'loan'>(modeParam === 'loan' ? 'loan' : 'cash');

  // Co-applicant state for Loan
  const [coApplicantName, setCoApplicantName] = useState('');
  const [coApplicantPhone, setCoApplicantPhone] = useState('');
  const [coApplicantEmail, setCoApplicantEmail] = useState('');

  const cleanNum = params.id.replace('TYP-2026-', '').replace('F-', '');
  const projectId = params.id.startsWith('TYP-') ? params.id : `TYP-2026-${cleanNum}`;

  useEffect(() => {
    async function loadInquiry() {
      try {
        const res = await fetchWithAuth(`/api/v1/inquiries/${params.id}`);
        if (res.ok) {
          const data = await res.json();
          const item = data?.data || data;
          setInquiry(item);
          if (Array.isArray(item?.documents) && item.documents.length > 0) {
            setDocs((prev) => mergeWithExisting(prev, item.documents));
          }
        }
      } catch (err) {
        // silent fallback
      }
    }
    loadInquiry();
  }, [params.id]);

  const mergeWithExisting = (baseList: DocItem[], existingDocs: any[] = []): DocItem[] => {
    const matchedIds = new Set<string>();
    const updatedBase = baseList.map((doc) => {
      const match = existingDocs.find(
        (ed: any) => (ed.docType || '').toLowerCase() === doc.id.toLowerCase()
      );
      if (match) {
        matchedIds.add(match.id);
        return {
          ...doc,
          name: match.title || doc.name,
          description: match.description || doc.description,
          existingFilePath: match.filePath || null,
          uploadedAt: match.uploadedAt
            ? new Date(match.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : null,
          status: 'Uploaded' as const,
        };
      }
      return doc;
    });

    const extraDocs: DocItem[] = existingDocs
      .filter((ed: any) => !matchedIds.has(ed.id))
      .map((ed: any) => ({
        id: (ed.docType || `custom_${ed.id}`).toLowerCase(),
        name: ed.title || ed.docType || 'Custom Document',
        description: ed.description || '',
        file: null,
        existingFilePath: ed.filePath || null,
        uploadedAt: ed.uploadedAt
          ? new Date(ed.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : null,
        status: 'Uploaded' as const,
        isCustom: true,
      }));

    return [...updatedBase, ...extraDocs];
  };

  // Conditional Documents: Cash vs Loan
  const getInitialDocs = (currentMode: 'cash' | 'loan'): DocItem[] => {
    const baseDocs: DocItem[] = [
      {
        id: 'light_bill',
        name: 'Electricity Bill (DISCOM)',
        description: 'Recent light bill showing customer consumer number, tariff & sanctioned load.',
        file: null,
        uploadedAt: null,
        status: 'Pending',
      },
      {
        id: 'aadhaar_card',
        name: 'Aadhaar Card (Front & Back)',
        description: 'Identity & permanent address proof of the rooftop property owner.',
        file: null,
        uploadedAt: null,
        status: 'Pending',
      },
    ];

    if (currentMode === 'cash') {
      return [
        ...baseDocs,
        {
          id: 'bank_details',
          name: 'Canceled Cheque / Bank Passbook',
          description: 'Bank account proof for direct DBT transfer of PM Surya Ghar subsidy.',
          file: null,
          uploadedAt: null,
          status: 'Pending',
        },
      ];
    }

    // Loan Mode requires Property Doc, GPS Terrace Photo, and Co-applicant documents
    return [
      ...baseDocs,
      {
        id: 'property_doc',
        name: 'Property Tax Receipt / Index-2',
        description: 'Proof of terrace ownership required for bank loan underwriting & Surya Gujarat portal.',
        file: null,
        uploadedAt: null,
        status: 'Pending',
      },
      {
        id: 'gps_photo',
        name: 'Site Terrace GPS Photo',
        description: 'Geotagged rooftop inspection photo showing sun access & terrace area.',
        file: null,
        uploadedAt: null,
        status: 'Pending',
      },
      {
        id: 'co_aadhaar',
        name: 'Co-Applicant Aadhaar Card',
        description: 'Government photo identification of the loan co-applicant.',
        file: null,
        uploadedAt: null,
        status: 'Pending',
      },
      {
        id: 'co_pan',
        name: 'Co-Applicant PAN Card',
        description: 'Income Tax PAN card of the co-applicant for CIBIL bank appraisal.',
        file: null,
        uploadedAt: null,
        status: 'Pending',
      },
    ];
  };

  const [docs, setDocs] = useState<DocItem[]>(() => getInitialDocs(mode));

  // Sync docs when mode changes
  const handleModeChange = (newMode: 'cash' | 'loan') => {
    setMode(newMode);
    const fresh = getInitialDocs(newMode);
    setDocs(
      Array.isArray(inquiry?.documents) && inquiry.documents.length > 0
        ? mergeWithExisting(fresh, inquiry.documents)
        : fresh
    );
  };

  const handleDocMetaChange = (id: string, field: 'name' | 'description', value: string) => {
    setDocs((prev) => prev.map((doc) => (doc.id === id ? { ...doc, [field]: value } : doc)));
  };

  const handleAddCustomDoc = () => {
    const newId = `custom_${Date.now()}`;
    setDocs((prev) => [
      ...prev,
      {
        id: newId,
        name: '',
        description: '',
        file: null,
        existingFilePath: null,
        uploadedAt: null,
        status: 'Pending',
        isCustom: true,
      },
    ]);
  };

  const handleRemoveCustomDoc = (id: string) => {
    setDocs((prev) => prev.filter((doc) => doc.id !== id));
  };

  const handleFileChange = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setDocs((prev) =>
        prev.map((doc) =>
          doc.id === id
            ? {
                ...doc,
                file: selectedFile,
                uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: 'Uploaded',
              }
            : doc
        )
      );
      toast.success(`${selectedFile.name} uploaded successfully!`);
    }
  };

  const handleSendWhatsAppRequest = () => {
    const custPhone = inquiry?.customerPhone?.replace(/\D/g, '') || '9825012345';
    const custName = inquiry?.customerName || 'Customer';

    const requiredList =
      mode === 'cash'
        ? '1. Latest Light Bill\n2. Aadhaar Card (Both Sides)\n3. Bank Passbook / Canceled Cheque'
        : '1. Latest Light Bill\n2. Aadhaar Card (Both Sides)\n3. Property Tax Receipt / Index-2\n4. Terrace Photo\n5. Co-Applicant Aadhaar & PAN';

    const msg = `Namaste *${custName}*,\n\nGreetings from *Typhoon Solar*!\n\nTo initiate your solar rooftop subsidy registration and loan approval for project *${projectId}*, please send photos of the following documents:\n\n${requiredList}\n\nYou can reply directly to this message with photos or PDF documents.\n\nThank you,\nTyphoon Solar Team`;

    const url = `https://wa.me/91${custPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
    toast.success('Opening WhatsApp document request...');
  };

  const uploadedCount = docs.filter((d) => d.status === 'Uploaded').length;
  const isComplete = uploadedCount === docs.length;

  const handleSaveAll = async () => {
    const filesToUpload = docs.filter((d) => d.file);
    if (filesToUpload.length === 0) {
      toast.error('Please upload at least one document before saving.');
      return;
    }

    const missingTitle = filesToUpload.find((d) => !d.name.trim());
    if (missingTitle) {
      toast.error('Please enter a Document Title for each uploaded document.');
      return;
    }

    setLoading(true);
    try {
      const uploadedDocs: { docType: string; title: string; description: string; filePath: string }[] = [];
      for (const d of filesToUpload) {
        if (!d.file) continue;
        const filePath = await uploadFileToServer(d.file, 'documents');
        uploadedDocs.push({
          docType: d.id.toUpperCase(),
          title: d.name.trim(),
          description: d.description.trim(),
          filePath,
        });
      }

      const res = await fetchWithAuth(`/api/v1/inquiries/${inquiry?.id || params.id}/documents`, {
        method: 'POST',
        body: JSON.stringify({ documents: uploadedDocs }),
      });
      if (!res.ok) throw new Error('Failed to save documents');

      toast.success('KYC Documents uploaded & saved! Portal User & Ops Manager notified.');
      router.push(`/projects/${params.id}`);
    } catch (err: any) {
      toast.error(err?.message || 'Error uploading documents');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF8F3] pb-28 font-sans">
      {/* 1. Curved Dark Header matching Image 9 */}
      <div className="bg-[#0B1E36] text-white pt-6 pb-8 px-5 rounded-b-[32px] shadow-soft relative overflow-hidden">
        <div className="max-w-md mx-auto">
          {/* Top Bar with Back and Stage Pill */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center transition cursor-pointer hover:bg-white/20 text-white"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <span className="text-[11px] font-bold px-3 py-1 bg-white/10 rounded-full border border-white/20 text-amber-300 uppercase tracking-wider">
              STAGE 4 OF 10 · KYC Gathering
            </span>

            <button
              onClick={() => setIsFollowupOpen(true)}
              className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center transition cursor-pointer hover:bg-white/20 text-white"
            >
              <Clock className="w-4 h-4 text-amber-400" />
            </button>
          </div>

          <h1 className="text-3xl font-serif font-bold text-white tracking-tight">
            KYC Document Locker
          </h1>
          <p className="text-xs text-white/70 mt-1 font-medium">
            Project {projectId} · {inquiry?.customerName || 'Customer'} (+91 {inquiry?.customerPhone || '98250 12345'})
          </p>

          {/* Green Send WhatsApp Doc Request Button */}
          <button
            type="button"
            onClick={handleSendWhatsAppRequest}
            className="w-full mt-4 py-3 px-4 rounded-2xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition cursor-pointer active:scale-98"
          >
            <Send className="w-4 h-4" />
            <span>Send WhatsApp Doc Request</span>
          </button>
        </div>
      </div>

      {/* 2. Main Body */}
      <div className="max-w-md mx-auto px-4 pt-4 space-y-4">
        {/* Mode Switcher (Cash vs Loan) */}
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-soft flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              PAYMENT FINANCING
            </span>
            <span className="text-xs font-bold text-[#0B1E36]">
              {mode === 'cash' ? 'Cash / Self-Financed' : 'Bank Solar Loan'}
            </span>
          </div>

          <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => handleModeChange('cash')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'cash' ? 'bg-[#0B1E36] text-[#F59E0B] shadow-xs' : 'text-slate-600 hover:text-[#0B1E36]'
              }`}
            >
              Cash
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('loan')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'loan' ? 'bg-[#0B1E36] text-[#F59E0B] shadow-xs' : 'text-slate-600 hover:text-[#0B1E36]'
              }`}
            >
              Loan
            </button>
          </div>
        </div>

        {/* Progress Card */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-soft flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-[#0B1E36] truncate">
                Documents Collected: {uploadedCount} of {docs.length}
              </h4>
              <p className="text-[11px] text-slate-500">Collect pending papers from customer or WhatsApp.</p>
            </div>
          </div>
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 whitespace-nowrap ${
            isComplete
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}>
            {isComplete ? 'Complete' : 'Pending Uploads'}
          </span>
        </div>

        {/* Loan Co-Applicant Information Card */}
        {mode === 'loan' && (
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-soft space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <UserPlus className="w-4 h-4 text-amber-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B1E36]">
                Co-Applicant Details (Bank Loan)
              </h3>
            </div>

            <div className="space-y-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                  Co-Applicant Full Name *
                </label>
                <input
                  type="text"
                  value={coApplicantName}
                  onChange={(e) => setCoApplicantName(e.target.value)}
                  placeholder="e.g. Smt. Neetaben Patel"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-[#0B1E36] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    value={coApplicantPhone}
                    onChange={(e) => setCoApplicantPhone(e.target.value)}
                    placeholder="98250 12345"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-[#0B1E36] outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={coApplicantEmail}
                    onChange={(e) => setCoApplicantEmail(e.target.value)}
                    placeholder="applicant@gmail.com"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-[#0B1E36] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Document Cards List */}
        <div className="space-y-3">
          {docs.map((doc, idx) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl p-4 border border-slate-200 shadow-soft space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-slate-100 text-[#0B1E36] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Document Title *
                      </label>
                      <input
                        type="text"
                        value={doc.name}
                        onChange={(e) => handleDocMetaChange(doc.id, 'name', e.target.value)}
                        placeholder="e.g. Electricity Bill (DISCOM)"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-xs font-bold text-[#0B1E36] outline-none focus:border-amber-400 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Document Description
                      </label>
                      <textarea
                        rows={2}
                        value={doc.description}
                        onChange={(e) => handleDocMetaChange(doc.id, 'description', e.target.value)}
                        placeholder="Brief description or notes about this document..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-[11px] text-slate-600 outline-none focus:border-amber-400 focus:bg-white resize-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      doc.status === 'Uploaded'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {doc.status}
                  </span>
                  {doc.isCustom && !doc.existingFilePath && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomDoc(doc.id)}
                      className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                      title="Remove custom document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {(doc.file || doc.existingFilePath) && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-900">
                  <span className="truncate font-medium">
                    {doc.file ? `Selected: ${doc.file.name}` : `Saved file${doc.uploadedAt ? ` (${doc.uploadedAt})` : ''}`}
                  </span>
                  {doc.existingFilePath && !doc.file && (
                    <a
                      href={doc.existingFilePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </a>
                  )}
                </div>
              )}

              {/* Upload Trigger Button */}
              <div className="pt-1">
                <label className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#0B1E36] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer active:scale-98">
                  <Upload className="w-3.5 h-3.5 text-amber-600" />
                  <span>{doc.status === 'Uploaded' ? 'Re-upload Document' : 'Upload Document'}</span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileChange(doc.id, e)}
                  />
                </label>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={handleAddCustomDoc}
            className="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-slate-300 hover:border-amber-400 hover:bg-white text-slate-600 hover:text-[#0B1E36] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-amber-600" />
            <span>+ Add Another Document (with Title &amp; Description)</span>
          </button>
        </div>

        {/* Save & Complete KYC Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={loading}
            className="w-full py-4 px-6 rounded-2xl bg-[#0B1E36] hover:bg-[#162C46] text-[#F59E0B] font-bold text-xs shadow-md flex items-center justify-center gap-2 transition cursor-pointer active:scale-98"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{loading ? 'Saving Locker...' : 'Save & Proceed to Project Detail Page'}</span>
          </button>
        </div>
      </div>

      <FollowUpModal
        isOpen={isFollowupOpen}
        onClose={() => setIsFollowupOpen(false)}
        inquiryId={projectId}
        stage="GOVT_DOCS_SUBMITTED"
      />
    </div>
  );
}
