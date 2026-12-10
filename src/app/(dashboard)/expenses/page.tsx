'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Receipt,
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  IndianRupee,
  Wallet,
  CreditCard,
  Calendar,
  Upload,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/Header';

interface ExpenseRecord {
  id: string;
  expenseCode: string;
  title: string;
  category: string;
  amount: number | string;
  paymentMode: string;
  vendorName: string | null;
  expenseDate: string;
  receiptUrl: string | null;
  notes: string | null;
  createdBy?: { id: string; fullName: string; employeeCode: string | null };
}

const EXPENSE_CATEGORIES = [
  'Office Rent',
  'Electricity & Internet',
  'Staff Salary',
  'Travel & Fuel',
  'Stationery & Printing',
  'Tea & Pantry',
  'Marketing & Ads',
  'Tools & Repair',
  'Other',
];

const PAYMENT_MODES = ['CASH', 'UPI', 'BANK', 'CARD'];

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

export default function OfficeExpensesPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [summary, setSummary] = useState({
    count: 0,
    totalAmount: 0,
    cashAmount: 0,
    digitalAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [monthFilter, setMonthFilter] = useState(getCurrentMonth());
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Office Rent',
    amount: '',
    paymentMode: 'CASH',
    vendorName: '',
    expenseDate: new Date().toISOString().slice(0, 10),
    receiptUrl: '',
    notes: '',
  });

  const fetchExpenses = useCallback(async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (monthFilter) params.set('month', monthFilter);
      if (categoryFilter !== 'ALL') params.set('category', categoryFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`/api/v1/expenses?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load expenses');
      const json = await res.json();
      const payload = json?.data || json;
      setExpenses(Array.isArray(payload?.items) ? payload.items : []);
      setSummary({
        count: Number(payload?.summary?.count || 0),
        totalAmount: Number(payload?.summary?.totalAmount || 0),
        cashAmount: Number(payload?.summary?.cashAmount || 0),
        digitalAmount: Number(payload?.summary?.digitalAmount || 0),
      });
    } catch {
      toast.error('Could not load office expenses.');
    } finally {
      setLoading(false);
    }
  }, [monthFilter, categoryFilter, search]);

  useEffect(() => {
    const raw = localStorage.getItem('user');
    if (raw) {
      try {
        setCurrentUser(JSON.parse(raw));
      } catch {
        // ignore
      }
    }
    fetchExpenses();
  }, [fetchExpenses]);

  const openCreateModal = () => {
    setEditing(null);
    setForm({
      title: '',
      category: 'Office Rent',
      amount: '',
      paymentMode: 'CASH',
      vendorName: '',
      expenseDate: new Date().toISOString().slice(0, 10),
      receiptUrl: '',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (exp: ExpenseRecord) => {
    setEditing(exp);
    setForm({
      title: exp.title || '',
      category: exp.category || 'Other',
      amount: String(exp.amount || ''),
      paymentMode: exp.paymentMode || 'CASH',
      vendorName: exp.vendorName || '',
      expenseDate: exp.expenseDate ? new Date(exp.expenseDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      receiptUrl: exp.receiptUrl || '',
      notes: exp.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleReceiptUpload = async (file: File) => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    setUploadingReceipt(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/v1/uploads', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      const url = data?.data?.url || data?.url || data?.filePath;
      if (!res.ok || !url) throw new Error('Upload failed');
      setForm((prev) => ({ ...prev, receiptUrl: url }));
      toast.success('Bill / receipt uploaded.');
    } catch {
      toast.error('Could not upload receipt file.');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.amount || Number(form.amount) <= 0) {
      toast.error('Please enter expense title and valid amount.');
      return;
    }
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    setSaving(true);
    try {
      const url = editing ? `/api/v1/expenses/${editing.id}` : '/api/v1/expenses';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: form.title.trim(),
          category: form.category,
          amount: Number(form.amount),
          paymentMode: form.paymentMode,
          vendorName: form.vendorName.trim() || undefined,
          expenseDate: form.expenseDate,
          receiptUrl: form.receiptUrl.trim() || undefined,
          notes: form.notes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || 'Failed to save expense');
      toast.success(editing ? 'Expense updated.' : 'Office expense added.');
      setIsModalOpen(false);
      fetchExpenses();
    } catch (err: any) {
      toast.error(err?.message || 'Could not save expense.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (exp: ExpenseRecord) => {
    if (!window.confirm(`Delete expense "${exp.title}" (${exp.expenseCode})?`)) return;
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/expenses/${exp.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      toast.success(`${exp.expenseCode} deleted.`);
      fetchExpenses();
    } catch {
      toast.error('Could not delete expense.');
    }
  };

  return (
    <div className="pb-28 lg:pb-8">
      {/* Mobile Header */}
      <div className="lg:hidden">
        <Header
          role={currentUser?.role || 'ADMIN'}
          initials="AD"
          roleTitle="Office Expenses"
          subtitle="Track office bills, rent, travel & daily spend"
        />
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-[#0F172A] tracking-tight">
            Office Expenses
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Record and track office rent, utilities, travel, salaries, and miscellaneous bills
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-4 py-2.5 rounded-xl text-xs transition shadow-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Admin Summary Cards */}
      <div className="px-3.5 lg:px-0 mt-3 lg:mt-0 mb-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <span className="text-lg lg:text-2xl font-serif font-bold text-[#0F172A] block leading-none">
              ₹{summary.totalAmount.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-slate-500 mt-1 block">Total Spend</span>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <span className="text-lg lg:text-2xl font-serif font-bold text-[#0F172A] block leading-none">
              ₹{summary.cashAmount.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-slate-500 mt-1 block">Cash Paid</span>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <span className="text-lg lg:text-2xl font-serif font-bold text-[#0F172A] block leading-none">
              ₹{summary.digitalAmount.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-slate-500 mt-1 block">UPI / Bank / Card</span>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <span className="text-lg lg:text-2xl font-serif font-bold text-[#0F172A] block leading-none">
              {summary.count}
            </span>
            <span className="text-[11px] text-slate-500 mt-1 block">Entries</span>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="px-3.5 lg:px-0 space-y-3 mb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by EXP ID, title, vendor, or category..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-white border border-[#E2E8F0] rounded-xl px-3 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="text-xs font-medium text-[#0F172A] focus:outline-none bg-transparent"
            />
            {monthFilter && (
              <button
                type="button"
                onClick={() => setMonthFilter('')}
                className="text-[10px] font-semibold text-[#2563EB] hover:underline ml-1 cursor-pointer"
              >
                All
              </button>
            )}
          </div>

          <button
            onClick={openCreateModal}
            className="lg:hidden bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setCategoryFilter('ALL')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap border transition cursor-pointer ${
              categoryFilter === 'ALL'
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
            }`}
          >
            All Categories
          </button>
          {EXPENSE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap border transition cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="mx-3.5 lg:mx-0 bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center text-xs text-slate-500">
          Loading office expenses...
        </div>
      ) : expenses.length === 0 ? (
        <div className="mx-3.5 lg:mx-0 bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center text-xs text-slate-500">
          No expenses recorded for this filter.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">ID</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Expense &amp; Vendor</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Mode</th>
                    <th className="py-3.5 px-4 text-right">Amount</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 text-xs">
                  {expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono text-[11px] font-bold text-[#0F172A]">
                          {exp.expenseCode}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {new Date(exp.expenseDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#0F172A]">{exp.title}</p>
                        {(exp.vendorName || exp.notes) && (
                          <p className="text-[11px] text-slate-500 truncate max-w-[260px]">
                            {[exp.vendorName, exp.notes].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">{exp.paymentMode}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-[#0F172A]">
                        ₹{Number(exp.amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {exp.receiptUrl && (
                            <a
                              href={exp.receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg border border-[#E2E8F0] text-slate-600 hover:text-[#2563EB]"
                              title="View receipt"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => openEditModal(exp)}
                            className="p-1.5 rounded-lg border border-[#E2E8F0] text-slate-600 hover:text-[#2563EB] cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(exp)}
                            className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden px-3.5 space-y-2.5">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-[#0F172A]">
                        {exp.expenseCode}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                        {exp.category}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#0F172A] mt-1.5">{exp.title}</h3>
                    <p className="text-[11px] text-slate-500">
                      {new Date(exp.expenseDate).toLocaleDateString('en-IN')} · {exp.paymentMode}
                      {exp.vendorName ? ` · ${exp.vendorName}` : ''}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#0F172A] shrink-0">
                    ₹{Number(exp.amount || 0).toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-100">
                  {exp.receiptUrl && (
                    <a
                      href={exp.receiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[11px] font-semibold text-slate-600"
                    >
                      Receipt
                    </a>
                  )}
                  <button
                    onClick={() => openEditModal(exp)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(exp)}
                    className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-[11px] font-semibold text-rose-700 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 bg-[#0F172A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-blue-400" />
                <h2 className="text-sm font-semibold">
                  {editing ? `Edit Expense (${editing.expenseCode})` : 'Add Office Expense'}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs overflow-y-auto">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Title / Purpose *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Office Electricity Bill"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#2563EB] focus:outline-none"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="e.g. 2500"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
                  <select
                    value={form.paymentMode}
                    onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#2563EB] focus:outline-none"
                  >
                    {PAYMENT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expense Date</label>
                  <input
                    type="date"
                    value={form.expenseDate}
                    onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vendor / Paid To</label>
                <input
                  type="text"
                  value={form.vendorName}
                  onChange={(e) => setForm({ ...form, vendorName: e.target.value })}
                  placeholder="e.g. MGVCL / Landlord / Petrol Pump"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bill / Receipt (optional)</label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 px-3.5 py-2.5 rounded-xl border border-dashed border-[#CBD5E1] hover:border-[#2563EB] text-slate-600 flex items-center justify-center gap-2 cursor-pointer">
                    <Upload className="w-4 h-4 text-[#2563EB]" />
                    <span>{uploadingReceipt ? 'Uploading...' : form.receiptUrl ? 'Replace Receipt' : 'Upload Bill / Photo'}</span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleReceiptUpload(file);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional remark"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingReceipt}
                  className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold transition disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
