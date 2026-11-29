'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Phone,
  MessageSquare,
  ChevronRight,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { SummaryTiles } from '@/components/SummaryTiles';
import { useCurrentUser } from '@/lib/use-current-user';
import { fetchWithAuth } from '@/lib/api';

export default function TeamTrackerPage() {
  const router = useRouter();
  const { user, theme } = useCurrentUser();
  const [members, setMembers] = useState<any[]>([]);
  const [counts, setCounts] = useState({ overdueCount: 0, dueTodayCount: 0, onTrackCount: 0 });
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('ALL');

  const fetchTracker = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth('/api/v1/team/tracker');
      if (res.ok) {
        const json = await res.json();
        const data = json?.data || json;
        setMembers(Array.isArray(data?.members) ? data.members : []);
        setCounts({
          overdueCount: data?.overdueCount ?? 0,
          dueTodayCount: data?.dueTodayCount ?? 0,
          onTrackCount: data?.onTrackCount ?? 0,
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTracker();
  }, []);

  const filteredMembers = members.filter((m) => {
    if (roleFilter === 'ALL') return true;
    return m.role === roleFilter;
  });

  const statusBadge = (tag: string, label: string) => {
    if (tag === 'OVERDUE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
          <AlertTriangle className="w-3 h-3" /> {label}
        </span>
      );
    }
    if (tag === 'DUE_TODAY') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
          <Clock className="w-3 h-3" /> {label}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
        <CheckCircle2 className="w-3 h-3" /> {label}
      </span>
    );
  };

  const roleFilters = [
    { id: 'ALL', label: 'All Staff' },
    { id: 'SALESPERSON', label: 'Sales' },
    { id: 'PORTAL_USER', label: 'Portal' },
    { id: 'MATERIAL_MANAGER', label: 'Material' },
    { id: 'FABRICATION_TEAM', label: 'Fabrication' },
    { id: 'WIRING_TEAM', label: 'Wiring' },
    { id: 'ACCOUNTANT', label: 'Accounts' },
    { id: 'SERVICE_TECH', label: 'Service' },
  ];

  return (
    <div className="min-h-screen pb-8">
      {/* Mobile Header */}
      <div className="lg:hidden">
        <Header
          role={user?.role || 'OPS_MANAGER'}
          initials="OM"
          roleTitle="Team Tracker"
          subtitle="Team SLA & Project Tracker"
        />
        <SummaryTiles
          role={user?.role || 'OPS_MANAGER'}
          tiles={[
            { icon: <AlertTriangle className="w-4 h-4" />, label: 'Overdue SLA', value: String(counts.overdueCount) },
            { icon: <Clock className="w-4 h-4" />, label: 'Due Today', value: String(counts.dueTodayCount) },
            { icon: <CheckCircle2 className="w-4 h-4" />, label: 'On Track', value: String(counts.onTrackCount) },
          ]}
        />
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-serif font-bold text-typhoon-navy">Team Tracker &amp; Follow-ups</h1>
          <p className="text-xs text-typhoon-muted mt-0.5">
            Click any team member to inspect their active projects, completed projects, and follow-up logs.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-white border border-typhoon-border rounded-xl px-4 py-2 text-xs font-semibold text-rose-600">
            {counts.overdueCount} Overdue
          </div>
          <div className="bg-white border border-typhoon-border rounded-xl px-4 py-2 text-xs font-semibold text-amber-700">
            {counts.dueTodayCount} Due Today
          </div>
          <div className="bg-white border border-typhoon-border rounded-xl px-4 py-2 text-xs font-semibold text-emerald-700">
            {counts.onTrackCount} On Track
          </div>
        </div>
      </div>

      {/* Role Filter Chips */}
      <div className="px-4 lg:px-0 mt-4 lg:mt-0 mb-5 flex flex-wrap gap-2 pb-1">
        {roleFilters.map((f) => (
          <button
            key={f.id}
            onClick={() => setRoleFilter(f.id)}
            style={
              roleFilter === f.id
                ? { backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }
                : undefined
            }
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
              roleFilter === f.id
                ? 'border-transparent shadow-sm'
                : 'bg-white text-typhoon-navy border-typhoon-border hover:bg-gray-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Members List */}
      <div className="px-4 lg:px-0 space-y-3">
        {loading ? (
          <div className="bg-white rounded-3xl p-8 text-center text-xs text-typhoon-muted border border-typhoon-border">
            Loading team members...
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center text-xs text-typhoon-muted border border-typhoon-border">
            <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No active team members found for this filter.
          </div>
        ) : (
          filteredMembers.map((member) => (
            <div
              key={member.id}
              onClick={() => router.push(`/team/${member.id}`)}
              className="bg-white rounded-3xl p-4 sm:p-5 border border-typhoon-border shadow-sm hover:border-typhoon-navy/30 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div
                  style={{ backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }}
                  className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0"
                >
                  {(member.fullName || 'TM').slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-typhoon-navy truncate">{member.fullName}</h3>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 shrink-0">
                      {member.role}
                    </span>
                    {statusBadge(member.statusTag, member.dueLabel)}
                  </div>
                  <p className="text-xs text-typhoon-muted mt-1 break-words">{member.currentTask}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                {member.phone && (
                  <>
                    <a
                      href={`tel:${member.phone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="p-2 rounded-xl bg-typhoon-sand text-typhoon-navy hover:bg-gray-200 transition"
                      title="Call"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                    <a
                      href={`https://wa.me/91${member.phone.replace(/\D/g, '').slice(-10)}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                      title="WhatsApp"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </a>
                  </>
                )}
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-typhoon-navy pl-2">
                  View Projects <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
