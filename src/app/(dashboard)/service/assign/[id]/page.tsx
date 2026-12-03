'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ChevronLeft, User, Send, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { fetchWithAuth } from '@/lib/api';
import { useCurrentUser } from '@/lib/use-current-user';

export default function AssignServiceTechnicianPage() {
  const router = useRouter();
  const params = useParams();
  const ticketId = String(params?.id || '');
  const { theme } = useCurrentUser();

  const [ticket, setTicket] = useState<any>(null);
  const [technicians, setTechnicians] = useState<Array<{ id: string; fullName: string; phone: string }>>([
    { id: '9000000009', fullName: 'Zakir (Service Technician)', phone: '9000000009' },
  ]);
  const [selectedTechId, setSelectedTechId] = useState('9000000009');
  const [daysToResolve, setDaysToResolve] = useState(1);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchWithAuth(`/api/v1/service/tickets/${ticketId}`).catch(() => null),
      fetchWithAuth('/api/v1/service/technicians').catch(() => null),
    ])
      .then(async ([tRes, techRes]) => {
        if (tRes && tRes.ok) {
          const raw = await tRes.json();
          const data = raw?.data || raw;
          setTicket(data);
          if (data?.assignedTechnicianId) setSelectedTechId(data.assignedTechnicianId);
          if (data?.daysToResolve) setDaysToResolve(data.daysToResolve);
        }
        if (techRes && techRes.ok) {
          const raw = await techRes.json();
          const list = Array.isArray(raw) ? raw : raw?.data || [];
          if (list.length > 0) {
            setTechnicians(list);
            setSelectedTechId((prev) => (list.some((t: any) => t.id === prev) ? prev : list[0].id));
          }
        }
      })
      .finally(() => setFetching(false));
  }, [ticketId]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await fetchWithAuth(`/api/v1/service/tickets/${ticketId}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({
          technicianId: selectedTechId,
          daysToResolve: Number(daysToResolve) || 1,
        }),
      });
      if (!res.ok) throw new Error('Failed to assign service technician');
      toast.success('Service technician assigned & notified!');
      router.push('/service');
    } catch (err: any) {
      toast.error(err?.message || 'Error assigning technician');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-typhoon-sand pb-24 font-sans">
      <div
        style={{ background: theme.hex.cardDarkGradient || theme.hex.cardDarkBg || '#0E2038' }}
        className="text-white pt-6 pb-8 px-5 rounded-b-[32px] shadow-soft"
      >
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span
              style={{ backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }}
              className="text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider"
            >
              Assign Service Team
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight">
            Assign Service Technician
          </h1>
          <p className="text-xs text-white/75 mt-1">
            Ticket {ticket?.ticketNo || ticketId} · {ticket?.inquiry?.customerName || 'Customer'}
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-5 space-y-4">
        {fetching ? (
          <div className="bg-white rounded-3xl p-8 text-center text-xs text-typhoon-muted border border-typhoon-border">
            Loading ticket details...
          </div>
        ) : (
          <form onSubmit={handleAssign} className="bg-white rounded-3xl p-5 sm:p-6 border border-typhoon-border shadow-soft space-y-4">
            <div className="p-3.5 rounded-2xl bg-typhoon-sand/40 border border-typhoon-border space-y-1">
              <p className="text-xs font-bold text-typhoon-navy flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-typhoon-gold" />
                <span>{ticket?.issueType || 'Service Issue'}</span>
              </p>
              <p className="text-xs text-typhoon-muted">
                {ticket?.inquiry?.customerName} ({ticket?.inquiry?.customerPhone}) · {ticket?.inquiry?.city}
              </p>
              {ticket?.description && (
                <p className="text-[11px] text-typhoon-navy/80 pt-1">{ticket.description}</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-typhoon-navy block">
                Select Service Technician *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {technicians.map((tech) => {
                  const selected = selectedTechId === tech.id;
                  return (
                    <button
                      key={tech.id}
                      type="button"
                      onClick={() => setSelectedTechId(tech.id)}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition cursor-pointer ${
                        selected
                          ? 'border-typhoon-gold bg-amber-50/60 shadow-xs'
                          : 'border-typhoon-border bg-white hover:bg-typhoon-sand/30'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-full bg-typhoon-navy text-white flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-typhoon-navy truncate">{tech.fullName}</p>
                        <p className="text-[11px] text-typhoon-muted">+91 {tech.phone}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-typhoon-navy block mb-1">
                Target Resolution Days
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={daysToResolve}
                onChange={(e) => setDaysToResolve(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ backgroundColor: theme.hex.accentBg, color: theme.hex.accentTextColor }}
              className="w-full py-3.5 px-5 rounded-2xl text-xs font-bold shadow-soft flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{loading ? 'Assigning...' : 'Assign Service Technician & Notify'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
