'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, MapPin, Phone, Upload, CheckCircle2, Clock, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser } from '@/lib/use-current-user';
import { fetchWithAuth, uploadMultipleFilesToServer } from '@/lib/api';
import { FollowUpModal } from '@/components/FollowUpModal';

export default function FabricationProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { theme } = useCurrentUser();
  const projectId = String(params?.id || '');

  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isFollowupOpen, setIsFollowupOpen] = useState(false);

  const loadJob = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth(`/api/v1/jobs/${projectId}`);
      if (res.ok) {
        const json = await res.json();
        setProject(json?.data || json);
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
        body: JSON.stringify({ type: 'fabrication' }),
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
      const existingPhotos: string[] = project?.installationJob?.structurePhotos || [];
      let uploadedPaths = existingPhotos;
      if (selectedFiles.length > 0) {
        const newPaths = await uploadMultipleFilesToServer(selectedFiles, 'fabrication');
        uploadedPaths = [...existingPhotos, ...newPaths];
      }
      if (uploadedPaths.length === 0) {
        toast.error('Please upload at least one structure proof photo.');
        setSubmitting(false);
        return;
      }

      const res = await fetchWithAuth(`/api/v1/jobs/${projectId}/proof`, {
        method: 'POST',
        body: JSON.stringify({
          type: 'fabrication',
          structureDone: true,
          structurePhotos: uploadedPaths,
        }),
      });
      if (!res.ok) throw new Error('Failed to submit fabrication proof');
      toast.success('Fabrication work marked DONE & Ops Manager notified!');
      setSelectedFiles([]);
      await loadJob();
    } catch (e: any) {
      toast.error(e?.message || 'Error saving proof');
    } finally {
      setSubmitting(false);
    }
  };

  const job = project?.installationJob;
  const arrivedAt = job?.fabricationArrivedAt;
  const isDone = Boolean(job?.structureDone);

  return (
    <div className="min-h-screen pb-24 lg:pb-8">
      <div
        style={{
          background: theme.hex.headerGradient || theme.hex.headerBg,
          color: theme.hex.headerTextColor || '#111827',
        }}
        className="p-5 lg:rounded-3xl lg:mb-6 border-b lg:border border-typhoon-border"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/fabrication')}
              className="p-2 rounded-xl bg-white/70 hover:bg-white text-typhoon-navy"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <span className="text-[11px] font-mono font-bold opacity-75">{project?.followupId || projectId}</span>
              <h1 className="text-lg lg:text-2xl font-serif font-bold">
                {project?.customerName || 'Fabrication Job'}
              </h1>
            </div>
          </div>

          <button
            onClick={() => setIsFollowupOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white text-typhoon-navy text-xs font-bold inline-flex items-center gap-1 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Follow-up
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-typhoon-muted">Loading job details...</div>
      ) : (
        <div className="px-4 lg:px-0 mt-4 lg:mt-0 space-y-4 max-w-3xl">
          {/* Site Info */}
          <div className="bg-white rounded-2xl p-4 border border-typhoon-border space-y-2">
            <p className="text-xs font-bold text-typhoon-navy">Site Location &amp; System</p>
            <p className="text-xs text-typhoon-muted flex items-center gap-1.5">
              <MapPin className="w-4 h-4 shrink-0" /> {project?.address}, {project?.city} · {project?.requestedKw} kW ({project?.meterPhase})
            </p>
            {project?.customerPhone && (
              <a
                href={`tel:${project.customerPhone}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700"
              >
                <Phone className="w-3.5 h-3.5" /> +91 {project.customerPhone}
              </a>
            )}
          </div>

          {/* Step 1: Arrived at Location */}
          <div className="bg-white rounded-2xl p-4 border border-typhoon-border flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-typhoon-navy">1. Arrived at Location</h3>
              <p className="text-xs text-typhoon-muted">
                {arrivedAt
                  ? `Arrived on ${new Date(arrivedAt).toLocaleString('en-IN')}`
                  : 'Tap once you reach the customer terrace'}
              </p>
            </div>
            {arrivedAt ? (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-100 text-sky-700 text-xs font-bold">
                <Clock className="w-3.5 h-3.5" /> Arrived
              </span>
            ) : (
              <button
                onClick={handleArrive}
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-50"
              >
                Mark Arrived
              </button>
            )}
          </div>

          {/* Step 2 & 3: Upload Proof & Work Done */}
          <form onSubmit={handleWorkDone} className="bg-white rounded-2xl p-4 border border-typhoon-border space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-typhoon-navy">2. Structure Proof &amp; Work Done</h3>
              {isDone && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Work Done
                </span>
              )}
            </div>

            {job?.structurePhotos?.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {job.structurePhotos.map((url: string, idx: number) => (
                  <a key={idx} href={url} target="_blank" rel="noreferrer" className="block rounded-xl overflow-hidden border border-typhoon-border">
                    <img src={url} alt={`Structure proof ${idx + 1}`} className="w-full h-24 object-cover" />
                  </a>
                ))}
              </div>
            )}

            <label className="block border-2 border-dashed border-typhoon-border rounded-2xl p-4 text-center cursor-pointer hover:border-sky-400 transition">
              <Upload className="w-5 h-5 mx-auto mb-1 text-typhoon-muted" />
              <span className="text-xs font-semibold text-typhoon-navy block">
                {selectedFiles.length > 0
                  ? `${selectedFiles.length} photo(s) selected`
                  : 'Select Structure Proof Photos (JPG/PNG)'}
              </span>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }}
              className="w-full py-3 rounded-2xl text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? 'Uploading & Saving...' : isDone ? 'Update Proof Photos' : 'Upload Proof & Mark Work Done'}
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

