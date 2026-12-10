'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Plus,
  Search,
  Edit3,
  X,
  Phone,
  Mail,
  MapPin,
  Shield,
  CheckCircle2,
  XCircle,
  KeyRound,
  Trash2,
  Power,
} from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/Header';

interface UserRecord {
  id: string;
  employeeCode: string | null;
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
}

const ROLE_OPTIONS = [
  { value: 'ADMIN', label: 'Admin', prefix: 'ADM', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'OPS_MANAGER', label: 'Ops Manager', prefix: 'OPS', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'SALESPERSON', label: 'Salesperson', prefix: 'SLS', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  { value: 'PORTAL_USER', label: 'Portal User', prefix: 'PRT', badge: 'bg-teal-50 text-teal-700 border-teal-200' },
  { value: 'MATERIAL_MANAGER', label: 'Material Manager', prefix: 'MAT', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'STOCK_MANAGER', label: 'Stock Manager', prefix: 'STK', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'FABRICATION_TEAM', label: 'Fabrication Team', prefix: 'FAB', badge: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
  { value: 'WIRING_TEAM', label: 'Wiring Team', prefix: 'WIR', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  { value: 'INSTALLATION_TEAM', label: 'Installation Team', prefix: 'INS', badge: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'ACCOUNTANT', label: 'Accountant', prefix: 'ACC', badge: 'bg-lime-50 text-lime-800 border-lime-200' },
  { value: 'SERVICE_TECH', label: 'Service Tech', prefix: 'SVC', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
];

const getRoleMeta = (role: string) =>
  ROLE_OPTIONS.find((r) => r.value === role) || {
    value: role,
    label: role,
    prefix: 'USR',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  };

export default function UsersPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    role: 'SALESPERSON',
    password: '',
    pin: '',
    isActive: true,
  });

  const fetchUsers = useCallback(async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/v1/team/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load users');
      const json = await res.json();
      const list = Array.isArray(json) ? json : json?.data || [];
      setUsers(Array.isArray(list) ? list : []);
    } catch {
      toast.error('Could not load users from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem('user');
    if (raw) {
      try {
        setCurrentUser(JSON.parse(raw));
      } catch {
        // ignore
      }
    }
    fetchUsers();
  }, [fetchUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm({
      fullName: '',
      phone: '',
      email: '',
      address: '',
      role: 'SALESPERSON',
      password: '',
      pin: '',
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (u: UserRecord) => {
    setEditingUser(u);
    setForm({
      fullName: u.fullName || '',
      phone: u.phone || '',
      email: u.email || '',
      address: u.address || '',
      role: u.role || 'SALESPERSON',
      password: '',
      pin: '',
      isActive: u.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) {
      toast.error('Full name and phone number are required.');
      return;
    }
    if (!editingUser && form.password.trim().length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    const token = localStorage.getItem('accessToken');
    if (!token) return;

    setSaving(true);
    try {
      const url = editingUser
        ? `/api/v1/team/users/${editingUser.id}`
        : '/api/v1/team/users';
      const method = editingUser ? 'PATCH' : 'POST';
      const payload: any = {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        address: form.address.trim() || undefined,
        role: form.role,
      };
      if (editingUser) {
        payload.isActive = form.isActive;
        if (form.password.trim().length >= 6) {
          payload.password = form.password.trim();
        }
      } else {
        payload.password = form.password.trim();
      }
      if (/^\d{4}$/.test(form.pin.trim())) {
        payload.pin = form.pin.trim();
      }

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Failed to save user');
      }

      toast.success(editingUser ? 'User updated successfully.' : 'User created with permanent ID.');
      setIsModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      toast.error(err?.message || 'Could not save user.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: UserRecord) => {
    if (u.id === currentUser?.id) {
      toast.error('You cannot deactivate your own active Admin account.');
      return;
    }
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    const nextActive = !u.isActive;
    try {
      const res = await fetch(`/api/v1/team/users/${u.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || 'Failed to update status');
      toast.success(
        nextActive
          ? `${u.fullName} activated — can log in again.`
          : `${u.fullName} deactivated — login blocked.`
      );
      fetchUsers();
    } catch (err: any) {
      toast.error(err?.message || 'Could not update user status.');
    }
  };

  const handleDeleteUser = async (u: UserRecord) => {
    if (u.id === currentUser?.id) {
      toast.error('You cannot delete your own active Admin account.');
      return;
    }
    if (!window.confirm(`Delete user "${u.fullName}" (${u.employeeCode || u.phone}) permanently?`)) {
      return;
    }
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/team/users/${u.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || 'Failed to delete user');
      toast.success(`${u.fullName} deleted.`);
      fetchUsers();
    } catch (err: any) {
      toast.error(err?.message || 'Could not delete user.');
    }
  };

  const isAdmin = currentUser?.role === 'ADMIN';

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (u.employeeCode || '').toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.address || '').toLowerCase().includes(q) ||
      getRoleMeta(u.role).label.toLowerCase().includes(q)
    );
  });

  return (
    <div className="pb-28 lg:pb-8">
      {/* Mobile Header */}
      <div className="lg:hidden">
        <Header
          role={currentUser?.role || 'ADMIN'}
          initials="AD"
          roleTitle="Users & Roles"
          subtitle="Permanent IDs, staff details & access"
        />
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-[#0F172A] tracking-tight">
            Users &amp; Access Control
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage team accounts, assigned roles, contact details, and permanent role-based IDs from database
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-4 py-2.5 rounded-xl text-xs transition shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add User</span>
          </button>
        )}
      </div>

      {/* Search & Add on Mobile + Filters */}
      <div className="px-3.5 lg:px-0 space-y-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID (e.g. SLS-001), name, phone, email, or address..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] transition"
            />
          </div>
          {isAdmin && (
            <button
              onClick={openCreateModal}
              className="lg:hidden bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          )}
        </div>

        {/* Role Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setRoleFilter('ALL')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap border transition cursor-pointer ${
              roleFilter === 'ALL'
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
            }`}
          >
            All ({users.length})
          </button>
          {ROLE_OPTIONS.map((r) => {
            const count = users.filter((u) => u.role === r.value).length;
            if (count === 0) return null;
            return (
              <button
                key={r.value}
                onClick={() => setRoleFilter(r.value)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap border transition cursor-pointer ${
                  roleFilter === r.value
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
                }`}
              >
                {r.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="mx-3.5 lg:mx-0 bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center text-xs text-slate-500">
          Loading users from database...
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="mx-3.5 lg:mx-0 bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center text-xs text-slate-500">
          No users match your search.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Permanent ID</th>
                    <th className="py-3.5 px-4">User Name</th>
                    <th className="py-3.5 px-4">Phone No</th>
                    <th className="py-3.5 px-4">Email</th>
                    <th className="py-3.5 px-4">Address</th>
                    <th className="py-3.5 px-4">Assigned Role</th>
                    <th className="py-3.5 px-4">Status</th>
                    {isAdmin && <th className="py-3.5 px-4 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 text-xs">
                  {filteredUsers.map((u) => {
                    const meta = getRoleMeta(u.role);
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono text-[11px] font-bold text-[#0F172A]">
                            {u.employeeCode || `${meta.prefix}-NEW`}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#0F172A]">
                          {u.fullName}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{u.phone}</td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {u.email || <span className="text-slate-400">—</span>}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-[220px] truncate">
                          {u.address || <span className="text-slate-400">—</span>}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold border ${meta.badge}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {u.isActive ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-400 font-medium text-[11px]">
                              <XCircle className="w-3.5 h-3.5" /> Inactive
                            </span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {u.id !== currentUser?.id && (
                                <button
                                  onClick={() => handleToggleActive(u)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                                    u.isActive
                                      ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  }`}
                                  title={u.isActive ? 'Deactivate user (block login)' : 'Activate user'}
                                >
                                  <Power className="w-3.5 h-3.5" />
                                  <span>{u.isActive ? 'Deactivate' : 'Activate'}</span>
                                </button>
                              )}
                              <button
                                onClick={() => openEditModal(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:border-[#2563EB] text-slate-700 hover:text-[#2563EB] text-[11px] font-semibold transition cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              {u.id !== currentUser?.id && (
                                <button
                                  onClick={() => handleDeleteUser(u)}
                                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition cursor-pointer"
                                  title="Delete user permanently"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden px-3.5 space-y-2.5">
            {filteredUsers.map((u) => {
              const meta = getRoleMeta(u.role);
              return (
                <div
                  key={u.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-[#0F172A]">
                          {u.employeeCode || `${meta.prefix}-NEW`}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#0F172A] mt-1.5">{u.fullName}</h3>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-1.5">
                        {u.id !== currentUser?.id && (
                          <button
                            onClick={() => handleToggleActive(u)}
                            className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-semibold cursor-pointer ${
                              u.isActive
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            }`}
                            title={u.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(u)}
                          className="p-2 rounded-xl border border-[#E2E8F0] text-slate-600 hover:text-[#2563EB] cursor-pointer"
                          title="Edit user"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {u.id !== currentUser?.id && (
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"
                            title="Delete user"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{u.phone}</span>
                    </div>
                    {u.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{u.email}</span>
                      </div>
                    )}
                    {u.address && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="line-clamp-2">{u.address}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#0F172A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-400" />
                <h2 className="text-sm font-semibold">
                  {editingUser ? `Edit User (${editingUser.employeeCode || 'User'})` : 'Add New User'}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g. Amit Patel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone No *</label>
                  <input
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Role *</label>
                  <div className="relative">
                    <Shield className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <select
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                      className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#2563EB] focus:outline-none"
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label} ({r.prefix})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@typhoongroup.co.in"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="City / office or home address"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                    <span>{editingUser ? 'New Password (optional)' : 'Password * (min 6)'}</span>
                  </label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editingUser ? '••••••' : 'Enter password'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    4-Digit PIN (optional)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={form.pin}
                    onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                    placeholder="e.g. 1234"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] focus:border-[#2563EB] focus:outline-none font-mono tracking-widest"
                  />
                </div>
              </div>

              {editingUser && (
                <label className="flex items-center gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="rounded border-slate-300 text-[#2563EB]"
                  />
                  <span className="font-medium text-slate-700">Account Active (can log in)</span>
                </label>
              )}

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
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold transition disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
