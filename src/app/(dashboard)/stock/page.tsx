'use client';

import React, { useState, useEffect } from 'react';
import {
  Package,
  Plus,
  Minus,
  Search,
  Trash2,
  Edit3,
  X,
  CheckCircle2,
  AlertTriangle,
  Tag,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/Header';
import { SummaryTiles } from '@/components/SummaryTiles';
import { fetchWithAuth } from '@/lib/api';
import { useCurrentUser } from '@/lib/use-current-user';

interface InventoryItem {
  id: string;
  category: string;
  brand: string | null;
  subcategory: string | null;
  name: string;
  description: string | null;
  unit: string;
  unitPrice: number | string;
  stockQty: number;
  minStock: number;
}

export default function StockInventoryPage() {
  const { user, theme } = useCurrentUser();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedBrand, setSelectedBrand] = useState('ALL');
  const [selectedSubcategory, setSelectedSubcategory] = useState('ALL');

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState('');
  const [newCategoryMode, setNewCategoryMode] = useState(false);
  const [brand, setBrand] = useState('');
  const [newBrandMode, setNewBrandMode] = useState(false);
  const [subcategory, setSubcategory] = useState('');
  const [newSubcategoryMode, setNewSubcategoryMode] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('No');
  const [unitPrice, setUnitPrice] = useState('0');
  const [stockQty, setStockQty] = useState('0');
  const [minStock, setMinStock] = useState('5');

  const loadInventory = async () => {
    try {
      setLoading(true);
      const res = await fetchWithAuth('/api/v1/inventory');
      if (res.ok) {
        const raw = await res.json();
        const list = Array.isArray(raw) ? raw : raw?.data || [];
        setItems(list);
      }
    } catch {
      toast.error('Failed to load stock inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const categories = Array.from(new Set(items.map((i) => i.category).filter(Boolean)));
  const brands = Array.from(
    new Set(
      items
        .filter((i) => selectedCategory === 'ALL' || i.category === selectedCategory)
        .map((i) => i.brand)
        .filter((b): b is string => !!b)
    )
  );
  const subcategories = Array.from(
    new Set(
      items
        .filter(
          (i) =>
            (selectedCategory === 'ALL' || i.category === selectedCategory) &&
            (selectedBrand === 'ALL' || i.brand === selectedBrand)
        )
        .map((i) => i.subcategory)
        .filter((s): s is string => !!s)
    )
  );

  const allBrands = Array.from(new Set(items.map((i) => i.brand).filter((b): b is string => !!b)));
  const allSubcategories = Array.from(
    new Set(items.map((i) => i.subcategory).filter((s): s is string => !!s))
  );

  const openAddModal = () => {
    setEditingId(null);
    setCategory(categories[0] || 'Solar Panels');
    setNewCategoryMode(categories.length === 0);
    setBrand('');
    setNewBrandMode(false);
    setSubcategory('');
    setNewSubcategoryMode(false);
    setName('');
    setDescription('');
    setUnit('No');
    setUnitPrice('0');
    setStockQty('0');
    setMinStock('5');
    setIsModalOpen(true);
  };

  const openEditModal = (item: InventoryItem) => {
    setEditingId(item.id);
    setCategory(item.category);
    setNewCategoryMode(false);
    setBrand(item.brand || '');
    setNewBrandMode(false);
    setSubcategory(item.subcategory || '');
    setNewSubcategoryMode(false);
    setName(item.name);
    setDescription(item.description || '');
    setUnit(item.unit || 'No');
    setUnitPrice(String(Number(item.unitPrice || 0)));
    setStockQty(String(item.stockQty));
    setMinStock(String(item.minStock));
    setIsModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category.trim() || !name.trim()) {
      toast.error('Category and Item Name are required.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        category: category.trim(),
        brand: brand.trim() || undefined,
        subcategory: subcategory.trim() || undefined,
        name: name.trim(),
        description: description.trim() || undefined,
        unit: unit.trim() || 'No',
        unitPrice: Number(unitPrice) || 0,
        stockQty: Number(stockQty) || 0,
        minStock: Number(minStock) || 5,
      };

      const res = await fetchWithAuth(
        editingId ? `/api/v1/inventory/${editingId}` : '/api/v1/inventory',
        {
          method: editingId ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) throw new Error('Failed to save stock item');
      toast.success(editingId ? 'Stock item updated!' : 'New stock item added!');
      setIsModalOpen(false);
      await loadInventory();
    } catch (err: any) {
      toast.error(err?.message || 'Error saving stock item');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustStock = async (id: string, delta: number) => {
    try {
      setItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, stockQty: Math.max(0, it.stockQty + delta) } : it))
      );
      const res = await fetchWithAuth(`/api/v1/inventory/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ stockDelta: delta }),
      });
      if (!res.ok) throw new Error('Failed to update stock');
    } catch {
      toast.error('Failed to update stock');
      await loadInventory();
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetchWithAuth(`/api/v1/inventory/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast.success('Item deleted');
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch {
      toast.error('Could not delete item');
    }
  };

  const filtered = items.filter((item) => {
    if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;
    if (selectedBrand !== 'ALL' && (item.brand || '') !== selectedBrand) return false;
    if (selectedSubcategory !== 'ALL' && (item.subcategory || '') !== selectedSubcategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        (item.brand || '').toLowerCase().includes(q) ||
        (item.subcategory || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalUnits = items.reduce((acc, it) => acc + it.stockQty, 0);
  const lowStockCount = items.filter((it) => it.stockQty <= it.minStock).length;

  return (
    <div className="min-h-screen bg-typhoon-sand pb-24">
      <div className="lg:hidden">
        <Header
          role={user?.role || 'STOCK_MANAGER'}
          initials={theme.tag}
          roleTitle={theme.roleName}
          subtitle={theme.subtitle}
        />
        <SummaryTiles
          role={user?.role || 'STOCK_MANAGER'}
          tiles={[
            {
              icon: <Package className="w-4 h-4 text-orange-600" />,
              value: String(items.length),
              label: 'Total SKUs',
            },
            {
              icon: <Layers className="w-4 h-4 text-emerald-600" />,
              value: String(categories.length),
              label: 'Categories',
            },
            {
              icon: <CheckCircle2 className="w-4 h-4 text-sky-600" />,
              value: String(totalUnits),
              label: 'Total Stock Units',
            },
            {
              icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
              value: String(lowStockCount),
              label: 'Low Stock Alerts',
            },
          ]}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 lg:px-0 pt-4 lg:pt-0 space-y-4">
        {/* Top Banner */}
        <div className="bg-white rounded-2xl p-4 border border-typhoon-border shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-typhoon-navy tracking-tight">
              Warehouse Stock &amp; Inventory
            </h1>
            <p className="text-xs text-typhoon-muted mt-0.5">
              Manage stock by Category, Brand, Subcategory, Item Name &amp; Description
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            style={{
              backgroundColor: theme.hex.accentBg,
              color: theme.hex.accentTextColor,
            }}
            className="px-4 py-2.5 rounded-xl text-xs font-bold shadow-soft inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-95 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Stock Item</span>
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl p-3.5 border border-typhoon-border shadow-soft space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedBrand('ALL');
                setSelectedSubcategory('ALL');
              }}
              className="px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/40 text-xs font-medium text-typhoon-navy outline-none"
            >
              <option value="ALL">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={selectedBrand}
              onChange={(e) => {
                setSelectedBrand(e.target.value);
                setSelectedSubcategory('ALL');
              }}
              className="px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/40 text-xs font-medium text-typhoon-navy outline-none"
            >
              <option value="ALL">All Brands ({brands.length})</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <select
              value={selectedSubcategory}
              onChange={(e) => setSelectedSubcategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/40 text-xs font-medium text-typhoon-navy outline-none"
            >
              <option value="ALL">All Subcategories ({subcategories.length})</option>
              {subcategories.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-typhoon-muted absolute left-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item name, brand, category or description..."
              className="w-full pl-9 pr-3 py-2 bg-typhoon-sand/40 rounded-xl text-xs text-typhoon-navy border border-typhoon-border focus:border-typhoon-gold focus:outline-none"
            />
          </div>
        </div>

        {/* Stock List */}
        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-typhoon-muted border border-typhoon-border">
            Loading inventory...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-typhoon-muted border border-typhoon-border">
            No stock items match your filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map((item) => {
              const isLow = item.stockQty <= item.minStock;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-4 border border-typhoon-border shadow-soft flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-800 border border-orange-200">
                            {item.category}
                          </span>
                          {item.brand && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                              {item.brand}
                            </span>
                          )}
                          {item.subcategory && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-typhoon-sand text-typhoon-navy border border-typhoon-border">
                              {item.subcategory}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-typhoon-navy break-words">
                          {item.name}
                        </h3>
                        {item.description && (
                          <p className="text-[11px] text-typhoon-muted mt-0.5 break-words">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-typhoon-navy block">
                          ₹{Number(item.unitPrice || 0).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] text-typhoon-muted">per {item.unit}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-typhoon-border/60 flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                        item.stockQty === 0
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : isLow
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      Stock: {item.stockQty} {item.unit}
                    </span>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 bg-typhoon-sand/60 border border-typhoon-border rounded-full px-2 py-1">
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item.id, -1)}
                          className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-white text-typhoon-navy cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold text-typhoon-navy min-w-[24px] text-center">
                          {item.stockQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item.id, 1)}
                          className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-white text-typhoon-navy cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="p-1.5 rounded-lg border border-typhoon-border bg-white hover:bg-typhoon-sand text-typhoon-navy cursor-pointer"
                        title="Edit Item"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        title="Delete Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Stock Item Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-lg rounded-2xl p-5 shadow-floating border border-typhoon-border max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-typhoon-border">
              <h3 className="text-base font-serif font-bold text-typhoon-navy flex items-center gap-2">
                <Tag className="w-4 h-4 text-orange-500" />
                <span>{editingId ? 'Edit Stock Item' : 'Add New Stock Item'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-typhoon-sand flex items-center justify-center text-typhoon-muted hover:text-typhoon-navy cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-3 mt-4">
              {/* Category */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-typhoon-navy">Category *</label>
                  <button
                    type="button"
                    onClick={() => {
                      setNewCategoryMode(!newCategoryMode);
                      if (!newCategoryMode) setCategory('');
                    }}
                    className="text-[11px] font-bold text-orange-600 hover:underline cursor-pointer"
                  >
                    {newCategoryMode ? 'Choose Existing' : '+ Add New Category'}
                  </button>
                </div>
                {newCategoryMode ? (
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Enter new category (e.g. Solar Panels)"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                  />
                ) : (
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Brand & Subcategory */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-typhoon-navy">Brand</label>
                    <button
                      type="button"
                      onClick={() => {
                        setNewBrandMode(!newBrandMode);
                        if (!newBrandMode) setBrand('');
                      }}
                      className="text-[11px] font-bold text-orange-600 hover:underline cursor-pointer"
                    >
                      {newBrandMode ? 'Existing' : '+ Add Brand'}
                    </button>
                  </div>
                  {newBrandMode || allBrands.length === 0 ? (
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="e.g. Waaree, Growatt"
                      className="w-full px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                    />
                  ) : (
                    <select
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                    >
                      <option value="">-- Select Brand --</option>
                      {allBrands.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-typhoon-navy">Subcategory</label>
                    <button
                      type="button"
                      onClick={() => {
                        setNewSubcategoryMode(!newSubcategoryMode);
                        if (!newSubcategoryMode) setSubcategory('');
                      }}
                      className="text-[11px] font-bold text-orange-600 hover:underline cursor-pointer"
                    >
                      {newSubcategoryMode ? 'Existing' : '+ Add Subcategory'}
                    </button>
                  </div>
                  {newSubcategoryMode || allSubcategories.length === 0 ? (
                    <input
                      type="text"
                      value={subcategory}
                      onChange={(e) => setSubcategory(e.target.value)}
                      placeholder="e.g. Topcon 580W, GI Pipe"
                      className="w-full px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                    />
                  ) : (
                    <select
                      value={subcategory}
                      onChange={(e) => setSubcategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                    >
                      <option value="">-- Select Subcategory --</option>
                      {allSubcategories.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Item Name */}
              <div>
                <label className="text-xs font-semibold text-typhoon-navy block mb-1">Item Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Solar Panel 580W"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                />
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-semibold text-typhoon-navy block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specifications, model, or notes..."
                  className="w-full px-3 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none resize-none"
                />
              </div>

              {/* Unit, Unit Price, Stock Qty */}
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-typhoon-navy block mb-1">Unit</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                  >
                    <option value="No">No</option>
                    <option value="Mtr">Mtr</option>
                    <option value="Set">Set</option>
                    <option value="Kg">Kg</option>
                    <option value="Box">Box</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-typhoon-navy block mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-typhoon-navy block mb-1">Stock Qty</label>
                  <input
                    type="number"
                    min="0"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-typhoon-border bg-typhoon-sand/30 text-xs text-typhoon-navy outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-typhoon-muted hover:text-typhoon-navy cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    backgroundColor: theme.hex.accentBg,
                    color: theme.hex.accentTextColor,
                  }}
                  className="px-5 py-2 rounded-xl text-xs font-bold shadow-xs cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Item' : 'Add to Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

