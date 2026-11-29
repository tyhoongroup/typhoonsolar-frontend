'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Search,
  Filter,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { SummaryTiles } from '@/components/SummaryTiles';
import { useCurrentUser } from '@/lib/use-current-user';

interface PortalProjectItem {
  id: string;
  inquiryCode: string;
  customerName: string;
  phone: string;
  capacityKw: number;
  city: string;
  consumerNo: string;
  stage: 'DOCS_UPLOADED' | 'SR_PENDING' | 'METER_FILE_DUE' | 'SUBSIDY_CLAIM';
  stageLabel: string;
  stageBadgeStyle: string;
  docsCount: string;
  srNumber?: string;
  queryPending?: boolean;
}

export default function PortalQueuePage() {
  const router = useRouter();
  const { user, theme } = useCurrentUser();
  const [activeTab, setActiveTab] = useState<'all' | 'docs' | 'sr' | 'meter' | 'subsidy'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Sync tab with URL query parameter (e.g. /portal?tab=meter)
  useEffect(() => {
    const handleUrlChange = () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        if (tab === 'meter' || tab === 'subsidy' || tab === 'sr' || tab === 'docs' || tab === 'all') {
          setActiveTab(tab as any);
        }
      }
    };
    handleUrlChange();
    window.addEventListener('popstate', handleUrlChange);
    return () => window.removeEventListener('popstate', handleUrlChange);
  }, []);

  const [projects, setProjects] = useState<PortalProjectItem[]>([]);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    fetch('/api/v1/portal/applications', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const list = Array.isArray(data) ? data : (data?.data || []);
        if (Array.isArray(list)) {
          setProjects(
            list.map((inq: any) => {
              let stage: PortalProjectItem['stage'] = 'DOCS_UPLOADED';
              let stageLabel = 'Docs Ready for Portal';
              let stageBadgeStyle = 'bg-amber-50 text-amber-700 border-amber-200';

              if (inq.currentStage === 'SR_NUMBER_ISSUED') {
                stage = 'SR_PENDING';
                stageLabel = 'SR Number Issued';
                stageBadgeStyle = 'bg-blue-50 text-blue-700 border-blue-200';
              } else if (inq.currentStage === 'INSTALLATION_DONE') {
                stage = 'METER_FILE_DUE';
                stageLabel = 'Installation Done · Prepare Meter File';
                stageBadgeStyle = 'bg-emerald-50 text-emerald-800 border-emerald-300 font-medium';
              } else if (inq.currentStage === 'METER_FILE_SUBMITTED') {
                stage = 'METER_FILE_DUE';
                stageLabel = 'Meter File Submitted';
                stageBadgeStyle = 'bg-purple-50 text-purple-700 border-purple-200';
              } else if (inq.currentStage === 'SUBSIDY_CLAIMED' || inq.currentStage === 'SUBSIDY_RECEIVED') {
                stage = 'SUBSIDY_CLAIM';
                stageLabel = inq.currentStage === 'SUBSIDY_RECEIVED' ? 'Subsidy Received' : 'Subsidy Claimed';
                stageBadgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200';
              }

              return {
                id: inq.id.startsWith('TYP-') ? inq.id : `TYP-2026-${(inq.followupId || inq.id).replace('F-', '')}`,
                inquiryCode: inq.followupId || inq.id,
                customerName: inq.customerName,
                phone: inq.customerPhone,
                capacityKw: Number(inq.requestedKw) || 6,
                city: inq.city || 'Gujarat',
                consumerNo: inq.portalApplication?.consumerNumber || 'MGVCL-88491029',
                stage,
                stageLabel,
                stageBadgeStyle,
                docsCount: inq.documents ? `${inq.documents.length} Uploaded` : '4/4 Collected',
                srNumber: inq.portalApplication?.srNumber,
                queryPending: inq.portalApplication?.subsidyStatus === 'QUERY',
              };
            })
          );
        }
      })
      .catch(() => {
        setProjects([]);
      });
  }, []);

  const docsReadyCount = projects.filter((p) => p.stage === 'DOCS_UPLOADED').length;
  const srPendingCount = projects.filter((p) => p.stage === 'SR_PENDING').length;
  const meterFilesCount = projects.filter((p) => p.stage === 'METER_FILE_DUE').length;
  const subsidyClaimsCount = projects.filter((p) => p.stage === 'SUBSIDY_CLAIM').length;

  const filtered = projects.filter((p) => {
    const matchesSearch =
      p.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.city.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (activeTab === 'docs') return p.stage === 'DOCS_UPLOADED';
    if (activeTab === 'sr') return p.stage === 'SR_PENDING';
    if (activeTab === 'meter') return p.stage === 'METER_FILE_DUE';
    if (activeTab === 'subsidy') return p.stage === 'SUBSIDY_CLAIM';
    return true;
  });

  return (
    <div className="min-h-screen bg-typhoon-sand pb-8">
      {/* 1. Unified Responsive Header matching Home (Mobile only) */}
      <div className="lg:hidden">
        <Header
          role={user?.role || 'PORTAL_USER'}
          initials={theme.tag}
          roleTitle="Control tower"
          subtitle="Surya Gujarat & National DISCOM Portal Liaison"
        />
        <SummaryTiles
          role={user?.role || 'PORTAL_USER'}
          tiles={[
            {
              icon: <FileText className="w-4 h-4 text-typhoon-gold" />,
              value: String(docsReadyCount),
              label: 'Docs ready for portal',
            },
            {
              icon: <Clock className="w-4 h-4 text-amber-600" />,
              value: String(srPendingCount),
              label: 'SR pending approval',
            },
            {
              icon: <Wrench className="w-4 h-4 text-sky-600" />,
              value: String(meterFilesCount),
              label: 'Meter file required',
            },
            {
              icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
              value: String(subsidyClaimsCount),
              label: 'Subsidy claim queue',
            },
          ]}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 lg:px-0 pt-4 lg:pt-0 space-y-4">

        {/* Title and Portal link banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-typhoon-border shadow-soft">
          <div>
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-typhoon-navy tracking-tight">
              Surya Gujarat & PM Surya Ghar Queue
            </h1>
            <p className="text-xs text-typhoon-muted mt-0.5">
              Manage KYC approvals, SR generation, CEI meter files & direct DBT subsidy claims
            </p>
          </div>

          <a
            href="https://suryagujarat.guvnl.com"
            target="_blank"
            rel="noreferrer"
            className="self-start sm:self-auto bg-typhoon-sand hover:bg-typhoon-sand-dark text-typhoon-navy font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 border border-typhoon-border transition"
          >
            <span>Surya Gujarat Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
        {/* Filter Chips & Search Bar */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-typhoon-border shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs overflow-x-auto no-scrollbar flex-nowrap pb-0.5">
            {[
              { id: 'all', label: `All (${projects.length})` },
              { id: 'docs', label: `Docs (${docsReadyCount})` },
              { id: 'sr', label: `SR (${srPendingCount})` },
              { id: 'meter', label: `Meter (${meterFilesCount})` },
              { id: 'subsidy', label: `Subsidy (${subsidyClaimsCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-typhoon-navy text-white shadow-sm'
                    : 'bg-typhoon-sand/60 text-typhoon-navy hover:bg-typhoon-sand'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex items-center w-full md:w-72">
            <Search className="w-4 h-4 text-typhoon-muted absolute left-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer or project ID..."
              className="w-full pl-9 pr-3 py-2 bg-typhoon-sand/40 rounded-xl text-xs text-typhoon-navy border border-typhoon-border focus:border-typhoon-gold focus:outline-none"
            />
          </div>
        </div>

        {/* Project Queue List */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 border border-typhoon-border shadow-soft text-center text-xs text-typhoon-muted">
              No projects found matching this filter.
            </div>
          ) : (
            filtered.map((proj) => (
              <div
                key={proj.id}
                onClick={() => router.push(`/portal/projects/${proj.inquiryCode}`)}
                className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-typhoon-border shadow-soft hover:border-typhoon-gold transition cursor-pointer flex flex-col gap-3 group"
              >
                {/* Top row: Icon + Title + Badges */}
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-typhoon-sand flex items-center justify-center text-typhoon-navy shrink-0">
                    <FileText className="w-5 h-5 text-typhoon-gold" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-bold text-typhoon-navy group-hover:text-typhoon-gold transition-colors break-words">
                        {proj.id} · {proj.customerName}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${proj.stageBadgeStyle}`}>
                        {proj.stageLabel}
                      </span>
                      {proj.srNumber && (
                        <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                          SR: {proj.srNumber}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Middle metadata */}
                <p className="text-xs text-typhoon-muted leading-relaxed break-words">
                  {proj.capacityKw} kW · {proj.city} · Consumer: {proj.consumerNo} · {proj.phone}
                </p>

                {/* Footer row: KYC + Open Filing */}
                <div className="pt-2.5 border-t border-typhoon-border/60 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-typhoon-navy/80">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>KYC: {proj.docsCount}</span>
                  </span>

                  <span className="text-xs font-bold text-typhoon-gold group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1 shrink-0">
                    <span>Open Filing</span>
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

