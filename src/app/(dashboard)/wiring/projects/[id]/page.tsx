'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, MapPin, Phone, Upload, CheckCircle2, Clock, Plus, Camera, FileText, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser } from '@/lib/use-current-user';
import { fetchWithAuth, uploadFileToServer, uploadMultipleFilesToServer } from '@/lib/api';
import { FollowUpModal } from '@/components/FollowUpModal';

export default function WiringProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { theme } = useCurrentUser();
  const projectId = String(params?.id || '');

  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [inverterSerial, setInverterSerial] = useState('');
  const [panelSerialsText, setPanelSerialsText] = useState('');
  const [wiringFiles, setWiringFiles] = useState<File[]>([]);
  const [earthingFiles, setEarthingFiles] = useState<File[]>([]);
  const [inverterFiles, setInverterFiles] = useState<File[]>([]);
  const [gpsFiles, setGpsFiles] = useState<File[]>([]);
  const [docTitle, setDocTitle] = useState('');
  const [docDescription, setDocDescription] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [savingDoc, setSavingDoc] = useState(false);
  const [isFollowupOpen, setIsFollowupOpen] = useState(false);

  const loadJob = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth(`/api/v1/jobs/${projectId}`);
      if (res.ok) {
        const json = await res.json();
        const data = json?.data || json;
        setProject(data);
        setInverterSerial(
          data?.installationJob?.installedInverterSerial ||
          data?.materialDispatch?.inverterSerialNo ||
          '',
        );
        const serials =
          data?.installationJob?.installedPanelSerials ||
          data?.materialDispatch?.panelSerialNumbers ||
          [];
        setPanelSerialsText(Array.isArray(serials) ? serials.join(', ') : '');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) loadJob();
  }, [projectId]);

  const handleArrive = async () => {
    setSubmitting(true);
    try {
      const res = await fetchWithAuth(`/api/v1/jobs/${projectId}/arrive`, {
        method: 'POST',
        body: JSON.stringify({ type: 'wiring' }),
      });
      if (!res.ok) throw new Error('Failed to mark arrival');
      toast.success('Arrived at location recorded!');
      await loadJob();
    } catch (e: any) {
      toast.error(e?.message || 'Error marking arrival');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWorkDone = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const existingWiring: string[] = project?.installationJob?.wiringPhotos || [];
      const existingEarthing: string[] = project?.installationJob?.earthingPhotos || [];
      const existingInverter: string[] = project?.installationJob?.inverterPhotos || [];

      const newWiring =
        wiringFiles.length > 0 ? await uploadMultipleFilesToServer(wiringFiles, 'wiring') : [];
      const newEarthing =
        earthingFiles.length > 0 ? await uploadMultipleFilesToServer(earthingFiles, 'wiring') : [];
      const invAndGps = [...inverterFiles, ...gpsFiles];
      const newInverter =
        invAndGps.length > 0 ? await uploadMultipleFilesToServer(invAndGps, 'wiring') : [];

      const wiringPhotos = [...existingWiring, ...newWiring];
      const earthingPhotos = [...existingEarthing, ...newEarthing];
      const inverterPhotos = [...existingInverter, ...newInverter];

      if (wiringPhotos.length === 0 && inverterPhotos.length === 0) {
        toast.error('Please upload at least one wiring, inverter, or GPS proof photo.');
        setSubmitting(false);
        return;
      }

      const panelSerials = panelSerialsText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetchWithAuth(`/api/v1/jobs/${projectId}/proof`, {
        method: 'POST',
        body: JSON.stringify({
          type: 'wiring',
          panelsMounted: true,
          wiringDone: true,
          earthingSystemCheck: true,
          wiringPhotos,
          earthingPhotos,
          inverterPhotos,
          installedInverterSerial: inverterSerial.trim() || undefined,
          installedPanelSerials: panelSerials.length > 0 ? panelSerials : undefined,
        }),
      });
      if (!res.ok) throw new Error('Failed to submit wiring proof');
      toast.success('Wiring work marked DONE! Portal User, Material & Ops Manager notified.');
      setWiringFiles([]);
      setEarthingFiles([]);
      setInverterFiles([]);
      setGpsFiles([]);
      await loadJob();
    } catch (e: any) {
      toast.error(e?.message || 'Error saving wiring proof');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docFile) {
      toast.error('Please enter a Document Title and select/capture a file.');
      return;
    }
    try {
      setSavingDoc(true);
      const filePath = await uploadFileToServer(docFile, 'wiring');
      const res = await fetchWithAuth(`/api/v1/inquiries/${project?.id || projectId}/documents`, {
        method: 'POST',
        body: JSON.stringify({
          documents: [
            {
              docType: 'WIRING_DOC',
              title: docTitle.trim(),
              description: docDescription.trim() || undefined,
              filePath,
            },
          ],
        }),
      });
      if (!res.ok) throw new Error('Failed to save document');
      toast.success('Document uploaded & saved!');
      setDocTitle('');
      setDocDescription('');
      setDocFile(null);
      await loadJob();
    } catch (err: any) {
      toast.error(err?.message || 'Error uploading document');
    } finally {
      setSavingDoc(false);
    }
  };

  const job = project?.installationJob;
  const arrivedAt = job?.wiringArrivedAt;
  const isDone = Boolean(job?.wiringDone && job?.panelsMounted && job?.earthingSystemCheck);

  return (
    <div className="min-h-screen pb-8">
      <div
        style={{
          background: theme.hex.headerGradient || theme.hex.headerBg,
          color: theme.hex.headerTextColor || '#134E4A',
        }}
        className="px-4 sm:px-6 pt-5 pb-6 rounded-b-[32px] lg:rounded-3xl lg:mb-6 border-b lg:border border-typhoon-border"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => router.push('/wiring')}
              className="p-2.5 rounded-xl bg-white/75 hover:bg-white text-typhoon-navy shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <span className="text-[11px] font-mono font-bold opacity-75 block truncate">{project?.followupId || projectId}</span>
              <h1 className="text-lg lg:text-2xl font-serif font-bold truncate">
                {project?.customerName || 'Wiring Job'}
              </h1>
            </div>
          </div>

          <button
            onClick={() => setIsFollowupOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white text-typhoon-navy text-xs font-bold inline-flex items-center gap-1 shadow-sm shrink-0 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Follow-up
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-typhoon-muted">Loading wiring job...</div>
      ) : (
        <div className="px-4 lg:px-0 mt-4 lg:mt-0 space-y-4 max-w-3xl">
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-typhoon-border space-y-2">
            <p className="text-xs font-bold text-typhoon-navy">Site Location &amp; System</p>
            <p className="text-xs text-typhoon-muted flex items-start gap-1.5 break-words">
              <MapPin className="w-4 h-4 shrink-0 mt-0.5" /> <span>{project?.address}, {project?.city} · {project?.requestedKw} kW ({project?.meterPhase})</span>
            </p>
            {project?.customerPhone && (
              <a
                href={`tel:${project.customerPhone}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700"
              >
                <Phone className="w-3.5 h-3.5" /> +91 {project.customerPhone}
              </a>
            )}
          </div>

          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-typhoon-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-typhoon-navy">1. Arrived at Location</h3>
              <p className="text-xs text-typhoon-muted">
                {arrivedAt
                  ? `Arrived on ${new Date(arrivedAt).toLocaleString('en-IN')}`
                  : 'Tap once you reach the customer site'}
              </p>
            </div>
            {arrivedAt ? (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-100 text-teal-700 text-xs font-bold shrink-0 self-start sm:self-auto whitespace-nowrap">
                <Clock className="w-3.5 h-3.5" /> Arrived
              </span>
            ) : (
              <button
                onClick={handleArrive}
                disabled={submitting}
                className="px-4 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 disabled:opacity-50 shrink-0 whitespace-nowrap w-full sm:w-auto"
              >
                Mark Arrived
              </button>
            )}
          </div>

          <form onSubmit={handleSaveDocument} className="bg-white rounded-3xl p-4 sm:p-5 border border-typhoon-border space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-typhoon-navy flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-teal-600" />
                <span>Add Document / Site Note</span>
              </h3>
              <span className="text-[11px] text-typhoon-muted">
                {(project?.documents || []).filter((d: any) => d.docType === 'WIRING_DOC').length} saved
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Document Title *"
                className="w-full px-3 py-2 rounded-xl border border-typhoon-border text-xs bg-typhoon-sand/30"
              />
              <input
                type="text"
                value={docDescription}
                onChange={(e) => setDocDescription(e.target.value)}
                placeholder="Description (optional)"
                className="w-full px-3 py-2 rounded-xl border border-typhoon-border text-xs bg-typhoon-sand/30"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <label className="flex-1 px-3 py-2 rounded-xl border border-typhoon-border text-xs bg-typhoon-sand/30 cursor-pointer truncate flex items-center gap-2">
                <Camera className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <span className="truncate">{docFile ? docFile.name : 'Choose File or Click Photo'}</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                />
              </label>
              <button
                type="submit"
                disabled={savingDoc}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer shrink-0"
              >
                {savingDoc ? 'Saving...' : 'Upload Document'}
              </button>
            </div>

            {(() => {
              const wiringDocs = (project?.documents || []).filter((d: any) => d.docType === 'WIRING_DOC');
              return wiringDocs.length > 0 ? (
                <div className="space-y-1.5 pt-2 border-t border-typhoon-border/60">
                  {wiringDocs.map((d: any) => (
                    <div key={d.id} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-typhoon-sand/40 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-typhoon-navy truncate">{d.title || d.docType}</p>
                        {d.description && <p className="text-[11px] text-typhoon-muted truncate">{d.description}</p>}
                      </div>
                      <a
                        href={d.filePath}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-teal-700 font-semibold text-[11px] inline-flex items-center gap-1 shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </a>
                    </div>
                  ))}
                </div>
              ) : null;
            })()}
          </form>

          <form onSubmit={handleWorkDone} className="bg-white rounded-3xl p-4 sm:p-5 border border-typhoon-border space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-typhoon-navy">2. Serials, Wiring Proofs &amp; Work Done</h3>
              {isDone && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Work Done
                </span>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">Inverter Serial No</label>
              <input
                type="text"
                value={inverterSerial}
                onChange={(e) => setInverterSerial(e.target.value)}
                placeholder="e.g. GROWATT-MIN-6000TL-X"
                className="w-full px-3 py-2 rounded-xl border border-typhoon-border text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                Panel Serials (comma or newline separated)
              </label>
              <textarea
                rows={2}
                value={panelSerialsText}
                onChange={(e) => setPanelSerialsText(e.target.value)}
                placeholder="TYP-580-01, TYP-580-02..."
                className="w-full px-3 py-2 rounded-xl border border-typhoon-border text-xs"
              />
            </div>

            {(job?.wiringPhotos?.length > 0 || job?.inverterPhotos?.length > 0 || job?.earthingPhotos?.length > 0) && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[...(job?.wiringPhotos || []), ...(job?.inverterPhotos || []), ...(job?.earthingPhotos || [])].map((url: string, idx: number) => (
                  <a key={idx} href={url} target="_blank" rel="noreferrer" className="block rounded-xl overflow-hidden border border-typhoon-border">
                    <img src={url} alt={`Wiring proof ${idx + 1}`} className="w-full h-24 object-cover" />
                  </a>
                ))}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { label: 'Inverter Photos (Multiple)', files: inverterFiles, setter: setInverterFiles },
                { label: 'Inverter & Panel / Wiring Photos (Multiple)', files: wiringFiles, setter: setWiringFiles },
                { label: 'Earthing Photos (Multiple)', files: earthingFiles, setter: setEarthingFiles },
                { label: 'GPS Site Photos (Multiple)', files: gpsFiles, setter: setGpsFiles },
              ].map((slot) => (
                <label
                  key={slot.label}
                  className="block border-2 border-dashed border-typhoon-border rounded-2xl p-3.5 text-center cursor-pointer hover:border-teal-400 transition"
                >
                  <Camera className="w-5 h-5 mx-auto mb-1 text-teal-600" />
                  <span className="text-xs font-semibold text-typhoon-navy block">
                    {slot.files.length > 0 ? `${slot.label}: ${slot.files.length} selected` : slot.label}
                  </span>
                  <span className="text-[10px] text-typhoon-muted">Tap to capture or choose multiple photos</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => slot.setter((prev) => [...prev, ...Array.from(e.target.files || [])])}
                  />
                </label>
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }}
              className="w-full py-3 rounded-2xl text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? 'Uploading & Saving...' : isDone ? 'Update Wiring Proofs' : 'Upload Proof & Mark Work Done'}
            </button>
          </form>
        </div>
      )}

      <FollowUpModal
        isOpen={isFollowupOpen}
        onClose={() => setIsFollowupOpen(false)}
        inquiryId={project?.followupId || projectId}
        stage={project?.currentStage || 'MATERIAL_UNLOADED'}
        onSuccess={() => {
          setIsFollowupOpen(false);
          loadJob();
        }}
      />
    </div>
  );
}

