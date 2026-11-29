'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Phone,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  ExternalLink,
} from 'lucide-react';
import { useCurrentUser } from '@/lib/use-current-user';
import { fetchWithAuth } from '@/lib/api';
import { FollowUpModal } from '@/components/FollowUpModal';

export default function TeamMemberDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { theme } = useCurrentUser();
  const memberId = String(params?.id || '');

  const [member, setMember] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');
  const [followupTarget, setFollowupTarget] = useState<{ inquiryId: string; stage: string } | null>(null);

  const loadMember = async () => {
    if (!memberId) return;
    setLoading(true);
    try {
      const res = await fetchWithAuth(`/api/v1/team/member/${memberId}`);
      if (res.ok) {
        const json = await res.json();
        setMember(json?.data || json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMember();
  }, [memberId]);

  const activeProjects: any[] = member?.activeProjects || [];
  const completedProjects: any[] = member?.completedProjects || [];
  const displayedProjects = activeTab === 'active' ? activeProjects : completedProjects;

  const renderStageStatusBadge = (status: string) => {
    if (status === 'COMPLETED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="w-3 h-3" /> Completed
        </span>
      );
    }
    if (status === 'DUE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
          <AlertTriangle className="w-3 h-3" /> Due / Overdue
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
        <Clock className="w-3 h-3" /> Pending
      </span>
    );
  };

  return (
    <div className="min-h-screen pb-24 lg:pb-8">
      {/* Header */}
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
              onClick={() => router.push('/team')}
              className="p-2 rounded-xl bg-white/70 hover:bg-white text-typhoon-navy transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-lg lg:text-2xl font-serif font-bold">
                {member?.fullName || 'Team Member'}
              </h1>
              <p className="text-xs opacity-75">
                {member?.role || 'STAFF'} {member?.phone ? `· +91 ${member.phone}` : ''}
              </p>
            </div>
          </div>

          {member?.phone && (
            <a
              href={`tel:${member.phone}`}
              className="px-3.5 py-2 rounded-xl bg-white text-typhoon-navy text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
            >
              <Phone className="w-3.5 h-3.5" /> Call
            </a>
          )}
        </div>
      </div>

      {/* 2 Toggle Buttons: Active Projects | Completed Projects */}
      <div className="px-4 lg:px-0 mt-4 lg:mt-0 mb-5 flex gap-3">
        <button
          onClick={() => setActiveTab('active')}
          style={
            activeTab === 'active'
              ? { backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }
              : undefined
          }
          className={`flex-1 sm:flex-none px-5 py-2.5 rounded-2xl text-xs font-bold border transition ${
            activeTab === 'active'
              ? 'border-transparent shadow-sm'
              : 'bg-white text-typhoon-navy border-typhoon-border'
          }`}
        >
          Active Projects ({activeProjects.length})
        </button>

        <button
          onClick={() => setActiveTab('completed')}
          style={
            activeTab === 'completed'
              ? { backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }
              : undefined
          }
          className={`flex-1 sm:flex-none px-5 py-2.5 rounded-2xl text-xs font-bold border transition ${
            activeTab === 'completed'
              ? 'border-transparent shadow-sm'
              : 'bg-white text-typhoon-navy border-typhoon-border'
          }`}
        >
          Completed Projects ({completedProjects.length})
        </button>
      </div>

      {/* Projects List */}
      <div className="px-4 lg:px-0 space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-typhoon-muted border border-typhoon-border">
            Loading member projects...
          </div>
        ) : displayedProjects.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-typhoon-muted border border-typhoon-border">
            No {activeTab === 'active' ? 'active' : 'completed'} projects found for this team member.
          </div>
        ) : (
          displayedProjects.map((proj) => (
            <div
              key={proj.followupId}
              className="bg-white rounded-2xl p-4 lg:p-5 border border-typhoon-border shadow-xs space-y-3"
            >
              {/* Project Top Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-typhoon-sand text-typhoon-navy">
                      {proj.followupId}
                    </span>
                    <h3 className="text-sm font-bold text-typhoon-navy">{proj.customerName}</h3>
                    {renderStageStatusBadge(proj.stageStatus)}
                  </div>
                  <p className="text-xs text-typhoon-muted mt-1">
                    {proj.requestedKw} kW · {proj.city} · Member Stage:{' '}
                    <span className="font-semibold text-typhoon-navy">{proj.memberStage}</span> · Overall:{' '}
                    <span className="font-semibold text-typhoon-navy">{proj.currentStage}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      setFollowupTarget({
                        inquiryId: proj.followupId,
                        stage: proj.currentStage || 'INQUIRY_RECEIVED',
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-typhoon-sand hover:bg-gray-200 text-typhoon-navy text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Follow-up
                  </button>
                  <button
                    onClick={() => router.push(`/projects/${proj.followupId}`)}
                    className="px-3 py-1.5 rounded-xl bg-typhoon-navy text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Follow-up History for this Project */}
              <div className="bg-typhoon-sand/50 rounded-xl p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-typhoon-muted">
                  Follow-ups ({(proj.followups || []).length})
                </p>
                {(proj.followups || []).length === 0 ? (
                  <p className="text-xs text-typhoon-muted">No follow-ups logged yet.</p>
                ) : (
                  (proj.followups || []).map((f: any) => (
                    <div
                      key={f.id}
                      className="bg-white rounded-lg p-2.5 border border-typhoon-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-typhoon-navy">{f.stage}</span>{' '}
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold">
                          {f.status}
                        </span>
                        <p className="text-typhoon-muted mt-0.5">{f.description}</p>
                      </div>
                      <span className="text-[11px] text-typhoon-muted whitespace-nowrap">
                        Due: {new Date(f.committedDate).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {followupTarget && (
        <FollowUpModal
          isOpen={true}
          onClose={() => setFollowupTarget(null)}
          inquiryId={followupTarget.inquiryId}
          stage={followupTarget.stage}
          onSuccess={() => {
            setFollowupTarget(null);
            loadMember();
          }}
        />
      )}
    </div>
  );
}

