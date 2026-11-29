'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Zap, MapPin, CheckCircle2, Clock, ChevronRight, Search } from 'lucide-react';
import { Header } from '@/components/Header';
import { SummaryTiles } from '@/components/SummaryTiles';
import { useCurrentUser } from '@/lib/use-current-user';
import { fetchWithAuth } from '@/lib/api';

export default function WiringQueuePage() {
  const router = useRouter();
  const { user, theme } = useCurrentUser();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'pending' | 'arrived' | 'done'>('pending');
  const [search, setSearch] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetchWithAuth('/api/v1/jobs/today');
        if (res.ok) {
          const json = await res.json();
          const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
          setJobs(list);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const categorized = jobs.map((j) => {
    const job = j.installationJob || {};
    const status =
      job.wiringDone && job.panelsMounted && job.earthingSystemCheck
        ? 'done'
        : job.wiringArrivedAt
        ? 'arrived'
        : 'pending';
    return { ...j, wireStatus: status };
  });

  const pendingCount = categorized.filter((j) => j.wireStatus === 'pending').length;
  const arrivedCount = categorized.filter((j) => j.wireStatus === 'arrived').length;
  const doneCount = categorized.filter((j) => j.wireStatus === 'done').length;

  const filtered = categorized.filter((j) => {
    if (j.wireStatus !== tab) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      j.customerName?.toLowerCase().includes(q) ||
      j.followupId?.toLowerCase().includes(q) ||
      j.city?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen pb-8">
      <div className="lg:hidden">
        <Header
          role={user?.role || 'WIRING_TEAM'}
          initials="WR"
          roleTitle="Wiring Team"
          subtitle="Panels, Inverter & Earthing"
        />
        <SummaryTiles
          role={user?.role || 'WIRING_TEAM'}
          tiles={[
            { icon: <Clock className="w-4 h-4" />, label: 'Pending', value: String(pendingCount) },
            { icon: <MapPin className="w-4 h-4" />, label: 'Arrived', value: String(arrivedCount) },
            { icon: <CheckCircle2 className="w-4 h-4" />, label: 'Done', value: String(doneCount) },
          ]}
        />
      </div>

      <div className="hidden lg:flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-serif font-bold text-typhoon-navy">Wiring Installation Jobs</h1>
          <p className="text-xs text-typhoon-muted mt-0.5">
            Mark arrived at location, upload wiring/earthing/inverter proofs, and mark work done.
          </p>
        </div>
        <div className="flex gap-3 text-xs font-semibold">
          <span className="bg-white border border-typhoon-border rounded-xl px-4 py-2">{pendingCount} Pending</span>
          <span className="bg-white border border-typhoon-border rounded-xl px-4 py-2 text-teal-700">{arrivedCount} Arrived</span>
          <span className="bg-white border border-typhoon-border rounded-xl px-4 py-2 text-emerald-700">{doneCount} Done</span>
        </div>
      </div>

      <div className="px-4 lg:px-0 mt-4 lg:mt-0 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'pending', label: `Pending (${pendingCount})` },
              { id: 'arrived', label: `Arrived (${arrivedCount})` },
              { id: 'done', label: `Done (${doneCount})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                style={
                  tab === t.id
                    ? { backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }
                    : undefined
                }
                className={`px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold border transition whitespace-nowrap ${
                  tab === t.id ? 'border-transparent shadow-sm' : 'bg-white text-typhoon-navy border-typhoon-border'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-typhoon-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, ID, city..."
              className="w-full pl-9 pr-4 py-2.5 sm:py-2 bg-white border border-typhoon-border rounded-xl text-sm sm:text-xs"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-8 text-center text-xs text-typhoon-muted border border-typhoon-border">
            Loading wiring jobs...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center text-xs text-typhoon-muted border border-typhoon-border">
            <Zap className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No wiring jobs in this tab.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((job) => (
              <div
                key={job.id}
                onClick={() => router.push(`/wiring/projects/${job.followupId}`)}
                className="bg-white rounded-3xl p-4 sm:p-5 border border-typhoon-border shadow-sm hover:border-teal-400 transition cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-typhoon-sand text-typhoon-navy shrink-0">
                      {job.followupId}
                    </span>
                    <h3 className="text-sm font-bold text-typhoon-navy truncate">{job.customerName}</h3>
                    {job.wireStatus === 'done' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-3 h-3" /> Done
                      </span>
                    )}
                    {job.wireStatus === 'arrived' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-700 shrink-0">
                        <Clock className="w-3 h-3" /> Arrived
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-typhoon-muted mt-1 flex items-center gap-1.5 min-w-0">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{job.address}, {job.city} · {job.requestedKw} kW</span>
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-typhoon-muted shrink-0" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

