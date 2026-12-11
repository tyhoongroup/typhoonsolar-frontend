'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
  ChevronLeft,
  Package,
  Calendar,
  Clock,
  Phone,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileText,
  Send,
  Camera,
  Layers,
  Truck,
  MessageSquare,
  ShieldCheck,
  Eye,
  Search,
  Plus,
  Minus,
  Trash2,
  Download,
  Sun,
  Zap,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { fetchWithAuth, uploadMultipleFilesToServer } from '@/lib/api';
import { useCurrentUser } from '@/lib/use-current-user';
import { FollowUpModal } from '@/components/FollowUpModal';

interface BomItem {
  id: string;
  inventoryId?: string;
  category: string;
  categoryLabel: string;
  brand?: string | null;
  subcategory?: string | null;
  name: string;
  spec: string;
  unitPrice: number;
  unitLabel: string;
  stockQty: number | null;
  stockText: string;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock';
  quantity: number;
}

export default function MaterialProjectDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { theme } = useCurrentUser();
  const [inquiry, setInquiry] = useState<any>(null);
  const projectId = params.id.startsWith('TYP-') ? params.id : `TYP-2026-${params.id.replace('F-', '')}`;

  // Call & Follow-up Logger
  const [deliveryDate, setDeliveryDate] = useState(new Date().toISOString().split('T')[0]);
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [isFollowupSaved, setIsFollowupSaved] = useState(false);

  // Section Selector Tab (bom, delivery, unload, install)
  const [activeSection, setActiveSection] = useState<'bom' | 'delivery' | 'unload' | 'install'>('bom');
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  // BOM Search Filter & Stock Catalog
  const [bomSearch, setBomSearch] = useState('');
  const [inventoryList, setInventoryList] = useState<any[]>([]);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [isCartCollapsed, setIsCartCollapsed] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [replacingItemId, setReplacingItemId] = useState<string | null>(null);
  const bomPdfPage1Ref = useRef<HTMLDivElement | null>(null);
  const bomPdfPage2Ref = useRef<HTMLDivElement | null>(null);

  const [bomItems, setBomItems] = useState<BomItem[]>([]);

  const inferCategory = (name: string, rawCat?: string): { key: string; label: string } => {
    if (rawCat) {
      return { key: rawCat.toLowerCase().replace(/\s+/g, '_'), label: rawCat };
    }
    const lower = (name || '').toLowerCase();
    if (lower.includes('panel')) return { key: 'solar_panels', label: 'Solar Panels' };
    if (lower.includes('inverter')) return { key: 'inverters', label: 'Inverters' };
    if (lower.includes('pipe') && !lower.includes('pvc') && !lower.includes('flexible') || lower.includes('hook') || lower.includes('base plate') || lower.includes('grout') || lower.includes('fastener')) {
      return { key: 'mounting_structure', label: 'Mounting Structure' };
    }
    if (lower.includes('cable') || lower.includes('mc4') || lower.includes('lug') || lower.includes('tie') || lower.includes('saddle')) {
      return { key: 'cables_&_connectors', label: 'Cables & Connectors' };
    }
    if (lower.includes('earth') || lower.includes('la ') || lower.includes('lightning')) {
      return { key: 'earthing_&_protection', label: 'Earthing & Protection' };
    }
    if (lower.includes('acdb') || lower.includes('dcdb')) {
      return { key: 'distribution', label: 'Distribution' };
    }
    return { key: 'general', label: 'General Materials' };
  };

  const matchStockItem = (name: string, inv: any[]) => {
    const lower = (name || '').trim().toLowerCase();
    return (
      inv.find((i) => (i.name || '').trim().toLowerCase() === lower) ||
      inv.find((i) => lower.includes((i.name || '').trim().toLowerCase()) || (i.name || '').trim().toLowerCase().includes(lower))
    );
  };

  // Stepper & Price helpers
  const handleUpdateQuantity = (id: string, delta: number) => {
    setBomItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const nextQty = Math.max(0, item.quantity + delta);
          return { ...item, quantity: nextQty };
        }
        return item;
      })
    );
  };

  const handleUpdatePrice = (id: string, nextPrice: number) => {
    setBomItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, unitPrice: Math.max(0, Number.isFinite(nextPrice) ? nextPrice : 0) } : item
      )
    );
  };

  const handleSetInitialQty = (id: string, defaultQty: number) => {
    setBomItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: defaultQty } : item))
    );
  };

  const toggleCategory = (catKey: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [catKey]: !prev[catKey] }));
  };

  const handleReplaceItem = (oldId: string, newId: string) => {
    if (!newId || oldId === newId) {
      setReplacingItemId(null);
      return;
    }
    setBomItems((prev) => {
      const oldItem = prev.find((i) => i.id === oldId);
      const qtyToTransfer = oldItem ? Math.max(1, oldItem.quantity) : 1;
      return prev.map((item) => {
        if (item.id === oldId) return { ...item, quantity: 0 };
        if (item.id === newId) return { ...item, quantity: item.quantity > 0 ? item.quantity + qtyToTransfer : qtyToTransfer };
        return item;
      });
    });
    setReplacingItemId(null);
    toast.success('Item replaced in Staged BOM');
  };

  // Unload Proof Uploads
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [isUnloaded, setIsUnloaded] = useState(false);
  const [isMaterialPlanned, setIsMaterialPlanned] = useState(false);
  const [isInstallVerified, setIsInstallVerified] = useState(false);
  const [isFollowupOpen, setIsFollowupOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [inqRes, invRes] = await Promise.all([
          fetchWithAuth(`/api/v1/inquiries/${params.id}`),
          fetchWithAuth('/api/v1/inventory').catch(() => null),
        ]);

        let inv: any[] = [];
        if (invRes && invRes.ok) {
          const invRaw = await invRes.json();
          inv = Array.isArray(invRaw) ? invRaw : invRaw?.data || [];
          setInventoryList(inv);
        }

        if (inqRes.ok) {
          const raw = await inqRes.json();
          const data = raw?.data || raw;
          setInquiry(data);

          let bomSaved = false;
          let callSaved = false;
          let unloadedDone = false;

          if (data?.materialDispatch) {
            if (Array.isArray(data.materialDispatch.bomItems) && data.materialDispatch.bomItems.length > 0) {
              bomSaved = true;
              setIsMaterialPlanned(true);
            }
            if (data.materialDispatch.scheduledUnloadDate) {
              setDeliveryDate(data.materialDispatch.scheduledUnloadDate.split('T')[0]);
            }
            if (data.materialDispatch.actualUnloadedDate) {
              unloadedDone = true;
              setIsUnloaded(true);
            }
            if (data.materialDispatch.isInstallVerified) {
              setIsInstallVerified(true);
            }
            if (data.materialDispatch.unloadPhotos && data.materialDispatch.unloadPhotos.length > 0) {
              setUploadedPhotos(data.materialDispatch.unloadPhotos);
            }
          }

          const callLog = Array.isArray(data?.followups)
            ? data.followups.find((f: any) => f.stage === 'MATERIAL_PLANNED' && f.status === 'CALL_DONE')
            : null;
          if (callLog) {
            callSaved = true;
            setIsFollowupSaved(true);
            if (callLog.description) setDeliveryNotes(callLog.description);
          }

          const job = data?.installationJob;
          const fabUploaded = !!(
            job?.structureDone ||
            job?.fabricationCompletedAt ||
            (Array.isArray(job?.structurePhotos) && job.structurePhotos.length > 0)
          );
          const wiringUploaded = !!(
            job?.wiringDone ||
            job?.wiringCompletedAt ||
            (Array.isArray(job?.wiringPhotos) && job.wiringPhotos.length > 0)
          );

          if (!bomSaved) {
            setActiveSection('bom');
          } else if (!callSaved) {
            setActiveSection('delivery');
          } else if (!unloadedDone) {
            setActiveSection('unload');
          } else if (fabUploaded && wiringUploaded) {
            setActiveSection('install');
          } else {
            setActiveSection('unload');
          }

          // Hydrate Staged BOM: prefer saved materialDispatch.bomItems, else salesperson's quotation.bomItems
          const savedDispatchBom = Array.isArray(data?.materialDispatch?.bomItems) && data.materialDispatch.bomItems.length > 0
            ? data.materialDispatch.bomItems
            : null;
          const quoteBom = Array.isArray(data?.quotation?.bomItems) && data.quotation.bomItems.length > 0
            ? data.quotation.bomItems
            : null;

          const sourceBom = savedDispatchBom || quoteBom || [];
          const mappedBom: BomItem[] = sourceBom.map((src: any, idx: number) => {
            const itemName = src.name || src.itemName || `Item ${idx + 1}`;
            const matchedInv = matchStockItem(itemName, inv);
            const cat = inferCategory(itemName, src.categoryLabel || matchedInv?.category);
            const stockQty = matchedInv ? Number(matchedInv.stockQty) : null;
            const minStock = matchedInv ? Number(matchedInv.minStock || 5) : 5;
            const unitLabel = src.unitLabel || src.uom || matchedInv?.unit || 'No';
            const qty = Number(src.quantity ?? src.qty ?? 0);
            const price = Number(src.unitPrice ?? src.rate ?? matchedInv?.unitPrice ?? 0);

            return {
              id: src.id || `bom-${idx}-${itemName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
              inventoryId: src.inventoryId || matchedInv?.id,
              category: cat.key,
              categoryLabel: cat.label,
              brand: src.brand || matchedInv?.brand || null,
              subcategory: src.subcategory || matchedInv?.subcategory || null,
              name: itemName,
              spec: src.spec || src.remarks || matchedInv?.description || '',
              unitPrice: price,
              unitLabel,
              stockQty,
              stockText:
                stockQty === null
                  ? 'Stock not tracked'
                  : stockQty === 0
                  ? 'Out of stock (0)'
                  : stockQty <= minStock
                  ? `Low stock - ${stockQty} ${unitLabel}`
                  : `In stock - ${stockQty} ${unitLabel}`,
              stockStatus:
                stockQty === null
                  ? 'in_stock'
                  : stockQty === 0
                  ? 'out_of_stock'
                  : stockQty <= minStock
                  ? 'low_stock'
                  : 'in_stock',
              quantity: qty,
            };
          });

          // Append extra inventory items not yet in mappedBom so store lead can add them with + Add to BOM
          const existingNames = new Set(mappedBom.map((b) => b.name.toLowerCase()));
          const extraInvItems: BomItem[] = inv
            .filter((i) => !existingNames.has((i.name || '').toLowerCase()))
            .map((i) => {
              const cat = inferCategory(i.name, i.category);
              const stockQty = Number(i.stockQty || 0);
              const minStock = Number(i.minStock || 5);
              return {
                id: `inv-${i.id}`,
                inventoryId: i.id,
                category: cat.key,
                categoryLabel: cat.label,
                brand: i.brand,
                subcategory: i.subcategory,
                name: i.name,
                spec: [i.brand, i.subcategory, i.description].filter(Boolean).join(' · '),
                unitPrice: Number(i.unitPrice || 0),
                unitLabel: i.unit || 'No',
                stockQty,
                stockText:
                  stockQty === 0
                    ? 'Out of stock (0)'
                    : stockQty <= minStock
                    ? `Low stock - ${stockQty} ${i.unit || 'No'}`
                    : `In stock - ${stockQty} ${i.unit || 'No'}`,
                stockStatus:
                  stockQty === 0 ? 'out_of_stock' : stockQty <= minStock ? 'low_stock' : 'in_stock',
                quantity: 0,
              };
            });

          setBomItems([...mappedBom, ...extraInvItems]);
        }
      } catch (err) {
        // silent
      }
    }
    loadData();
  }, [params.id]);

  const [unloadFileObjs, setUnloadFileObjs] = useState<File[]>([]);
  const [actualUnloadDate, setActualUnloadDate] = useState(new Date().toISOString().split('T')[0]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      setUnloadFileObjs((prev) => [...prev, ...files]);
      setUploadedPhotos((prev) => [...prev, ...files.map((f) => f.name)]);
      toast.success(`${files.length} site unload proof photo(s) selected!`);
    }
  };

  const handleSaveDeliveryCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveryNotes.trim()) {
      toast.error('Please enter customer call remarks.');
      return;
    }
    try {
      setLoading(true);
      // 1. Plan material dispatch
      await fetchWithAuth('/api/v1/material/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: inquiry?.id || params.id,
          bomItems: activeCartItems,
          scheduledUnloadDate: new Date(deliveryDate).toISOString(),
          amountDueOnUnload: inquiry?.dealAmount ? Math.round(Number(inquiry.dealAmount) * 0.8) : 160000,
        }),
      });

      // 2. Log follow-up call
      await fetchWithAuth('/api/v1/followups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: inquiry?.id || params.id,
          stage: 'MATERIAL_PLANNED',
          status: 'CALL_DONE',
          description: deliveryNotes,
          committedDate: new Date(deliveryDate).toISOString(),
        }),
      });

      setIsFollowupSaved(true);
      toast.success('Delivery call saved! Step 3 (Unload Proofs) unlocked.');
      setActiveSection('unload');
    } catch (err: any) {
      toast.error(err.message || 'Error saving delivery details');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBOM = async () => {
    try {
      setLoading(true);
      const res = await fetchWithAuth('/api/v1/material/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: params.id,
          challanNo: `CH-${params.id}`,
          bomItems: activeCartItems,
          scheduledUnloadDate: new Date(deliveryDate).toISOString(),
          amountDueOnUnload: inquiry?.dealAmount ? Math.round(Number(inquiry.dealAmount) * 0.8) : 160000,
        }),
      });
      if (!res.ok) throw new Error('Failed to save Challan/BOM');
      toast.success('Staged BOM saved! Step 2 (Delivery Call) unlocked.');
      setIsMaterialPlanned(true);
      setActiveSection('delivery');
    } catch (err: any) {
      toast.error(err?.message || 'Error saving BOM');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadUnloadProofs = async () => {
    if (unloadFileObjs.length === 0 && uploadedPhotos.length === 0) {
      toast.error('Please select at least 1 site unload photo proof.');
      return;
    }
    try {
      setLoading(true);
      let finalPhotos = uploadedPhotos;
      if (unloadFileObjs.length > 0) {
        finalPhotos = await uploadMultipleFilesToServer(unloadFileObjs, 'material');
      }
      const res = await fetchWithAuth('/api/v1/material/unload-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: params.id,
          actualUnloadedDate: new Date(actualUnloadDate).toISOString(),
          unloadPhotos: finalPhotos,
        }),
      });

      if (!res.ok) throw new Error('Failed to record unload proof');

      setIsUnloaded(true);
      setUploadedPhotos(finalPhotos);
      toast.success(
        'Material marked UNLOADED! Accountant, Fabrication & Wiring teams notified.'
      );
    } catch (err: any) {
      toast.error(err.message || 'Error marking material unloaded');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyInstallation = async () => {
    try {
      setLoading(true);
      const res = await fetchWithAuth(`/api/v1/material/${params.id}/verify-install`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to verify installation');
      setIsInstallVerified(true);
      toast.success('Installation images verified & Ops Manager notified!');
    } catch (err: any) {
      toast.error(err?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadStagedBomPdf = async () => {
    if (activeCartItems.length === 0) {
      toast.error('No items in Staged BOM to download.');
      return;
    }
    if (!bomPdfPage1Ref.current || !bomPdfPage2Ref.current) return;
    try {
      setDownloadingPdf(true);
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const canvas1 = await html2canvas(bomPdfPage1Ref.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const img1 = canvas1.toDataURL('image/png');
      const h1 = Math.min(pageHeight, (canvas1.height * pdfWidth) / canvas1.width);
      pdf.addImage(img1, 'PNG', 0, 0, pdfWidth, h1);

      pdf.addPage();
      const canvas2 = await html2canvas(bomPdfPage2Ref.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const img2 = canvas2.toDataURL('image/png');
      const h2 = Math.min(pageHeight, (canvas2.height * pdfWidth) / canvas2.width);
      pdf.addImage(img2, 'PNG', 0, 0, pdfWidth, h2);

      pdf.save(`Staged-BOM-${projectId}.pdf`);
      toast.success('2-page Staged BOM PDF downloaded (without pricing)!');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to generate BOM PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Filtered Categories (dynamic from bomItems)
  const categories = Array.from(
    new Map(bomItems.map((i) => [i.category, { key: i.category, label: i.categoryLabel }])).values()
  );

  const activeCartItems = bomItems.filter((i) => i.quantity > 0);
  const totalCartAmount = activeCartItems.reduce((acc, curr) => acc + curr.unitPrice * curr.quantity, 0);

  const customerName = inquiry?.customerName || 'Customer';
  const customerPhone = inquiry?.customerPhone || '';
  const customerAddress = [inquiry?.address, inquiry?.city].filter(Boolean).join(', ') || 'Gujarat';
  const requestedKw = inquiry?.requestedKw || '6.0';

  const job = inquiry?.installationJob;
  const isFabUploaded = !!(
    job?.structureDone ||
    job?.fabricationCompletedAt ||
    (Array.isArray(job?.structurePhotos) && job.structurePhotos.length > 0)
  );
  const isWiringUploaded = !!(
    job?.wiringDone ||
    job?.wiringCompletedAt ||
    (Array.isArray(job?.wiringPhotos) && job.wiringPhotos.length > 0)
  );
  const isInstallReady = isUnloaded && isFabUploaded && isWiringUploaded;

  return (
    <div className="min-h-screen bg-typhoon-sand pb-28 font-sans">
      {/* Top Header with Dark Green Card & Real Logo Capsule (Matching Image 2) */}
      <div
        style={{
          background: 'linear-gradient(180deg, #2D3E24 0%, #1E2B18 100%)',
        }}
        className="text-white pt-5 pb-9 px-4 sm:px-6 rounded-b-[34px] lg:rounded-3xl shadow-soft border-b border-white/10 relative overflow-hidden"
      >
        <div className="max-w-4xl mx-auto">
          {/* Top Bar: Back Button & Real Logo Capsule */}
          <div className="flex items-center justify-between mb-3.5">
            <button
              onClick={() => router.back()}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Real Logo in White Pill */}
            <div className="bg-white px-3 py-1 rounded-full shadow-soft flex items-center justify-center shrink-0">
              <img
                src="/images/typhoon-logo.png"
                alt="Typhoon Solar System"
                className="h-6 w-auto object-contain"
              />
            </div>
          </div>

          {/* Stage 7 Badge */}
          <div className="flex items-center gap-2 mb-1.5">
            <span className="bg-[#84CC16] text-[#1E3A1A] text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              STAGE 7 · MATERIAL
            </span>
            <span className="text-xs text-white/80 font-normal">Sohail Khan (Store Lead)</span>
          </div>

          {/* Header Title Matching Shared Image 2 */}
          <h1 className="text-2xl sm:text-3xl font-serif font-normal text-white tracking-tight">
            Add materials
          </h1>
          <p className="text-xs text-white/90 font-medium mt-1">
            Project {projectId} · {customerName}
          </p>
          <p className="text-xs text-white/70 font-normal mt-0.5">
            {requestedKw} kW single phase · build the BOM
          </p>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-4xl mx-auto px-4 -mt-4 space-y-4 relative z-10">
        {/* Section Navigation Tabs (Sequential Wizard Steps) */}
        <div className="bg-white p-2 rounded-2xl border border-typhoon-border shadow-soft flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth flex-nowrap shrink-0">
          {[
            { id: 'bom', label: '1. Staged BOM', unlocked: true, done: isMaterialPlanned },
            { id: 'delivery', label: '2. Delivery Call', unlocked: isMaterialPlanned, done: isFollowupSaved },
            { id: 'unload', label: '3. Unload Proofs', unlocked: isFollowupSaved, done: isUnloaded },
            ...(isInstallReady
              ? [{ id: 'install', label: '4. Verify Install', unlocked: true, done: isInstallVerified }]
              : []),
          ].map((sec) => (
            <button
              key={sec.id}
              type="button"
              disabled={!sec.unlocked}
              onClick={() => sec.unlocked && setActiveSection(sec.id as any)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition shrink-0 inline-flex items-center gap-1.5 ${
                activeSection === sec.id
                  ? 'bg-typhoon-navy text-white shadow-soft cursor-pointer'
                  : sec.unlocked
                  ? 'bg-typhoon-sand/40 text-typhoon-navy/80 hover:bg-typhoon-sand border border-typhoon-border/60 cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
              }`}
            >
              <span>{sec.label}</span>
              {sec.done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
            </button>
          ))}
        </div>

        {/* ========================================================================= */}
        {/* SECTION 1: INTERACTIVE STAGED BOM BUILDER                                 */}
        {/* ========================================================================= */}
        {activeSection === 'bom' && (
          <div className="space-y-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-typhoon-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={bomSearch}
                onChange={(e) => setBomSearch(e.target.value)}
                placeholder="Search items, brand or size"
                className="w-full pl-10 pr-4 py-3 bg-white rounded-2xl text-xs font-medium text-typhoon-navy border border-typhoon-border shadow-soft focus:outline-none focus:border-typhoon-gold transition"
              />
            </div>

            {/* Categories & Item Cards */}
            {categories.map((cat) => {
              const items = bomItems.filter(
                (item) =>
                  item.category === cat.key &&
                  (bomSearch.trim() === '' ||
                    item.name.toLowerCase().includes(bomSearch.toLowerCase()) ||
                    item.spec.toLowerCase().includes(bomSearch.toLowerCase()))
              );

              if (items.length === 0) return null;
              const isCatCollapsed = Boolean(collapsedCategories[cat.key]) && bomSearch.trim() === '';
              const selectedCount = items.filter((i) => i.quantity > 0).length;

              return (
                <div key={cat.key} className="bg-white/60 rounded-2xl border border-typhoon-border/80 p-3 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => toggleCategory(cat.key)}
                    className="w-full flex items-center justify-between px-1 py-0.5 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className="font-serif text-base font-normal text-typhoon-navy truncate">
                        {cat.label}
                      </h3>
                      {selectedCount > 0 && (
                        <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0">
                          {selectedCount} in BOM
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] text-typhoon-muted font-normal">
                        {items.length} items
                      </span>
                      {isCatCollapsed ? (
                        <ChevronDown className="w-4 h-4 text-typhoon-muted" />
                      ) : (
                        <ChevronUp className="w-4 h-4 text-typhoon-muted" />
                      )}
                    </div>
                  </button>

                  {!isCatCollapsed && (
                  <div className="space-y-2.5">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white rounded-2xl p-4 border border-typhoon-border shadow-soft space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-xl bg-[#FAF7F2] border border-typhoon-border/60 flex items-center justify-center shrink-0 text-typhoon-navy">
                              {cat.key === 'panels' && <Sun className="w-5 h-5 text-typhoon-gold" />}
                              {cat.key === 'inverters' && <Zap className="w-5 h-5 text-emerald-600" />}
                              {cat.key === 'structure' && <Layers className="w-5 h-5 text-slate-700" />}
                              {cat.key === 'cables' && <Package className="w-5 h-5 text-amber-700" />}
                              {cat.key === 'earthing' && <ShieldCheck className="w-5 h-5 text-sky-600" />}
                              {cat.key === 'distribution' && <Package className="w-5 h-5 text-slate-600" />}
                            </div>

                            <div className="min-w-0 flex-1">
                              <h4 className="text-xs font-medium text-typhoon-navy leading-tight break-words">
                                {item.name}
                              </h4>
                              <p className="text-[11px] text-typhoon-muted font-normal mt-0.5 break-words">
                                {item.spec}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <label className="text-[9px] text-typhoon-muted block">Price ({item.unitLabel})</label>
                            <div className="flex items-center justify-end gap-1 mt-0.5">
                              <span className="text-[11px] text-typhoon-muted">₹</span>
                              <input
                                type="number"
                                min="0"
                                disabled={isMaterialPlanned}
                                value={item.unitPrice}
                                onChange={(e) => handleUpdatePrice(item.id, Number(e.target.value))}
                                className="w-20 px-2 py-1 rounded-lg border border-typhoon-border bg-[#FAF7F2] text-right text-xs font-semibold text-typhoon-navy focus:border-typhoon-gold focus:outline-none disabled:opacity-70 disabled:cursor-not-allowed"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Stock & Quantity Control Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-typhoon-border/50">
                          <span
                            className={`text-[11px] font-medium ${
                              item.stockStatus === 'out_of_stock'
                                ? 'text-rose-600'
                                : item.stockStatus === 'low_stock'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {item.stockText}
                          </span>

                          <div>
                            {item.quantity > 0 ? (
                              <div className="flex items-center gap-3">
                                {/* Stepper */}
                                <div className="flex items-center gap-2 bg-[#FAF7F2] border border-typhoon-border rounded-full px-2.5 py-1">
                                  <button
                                    type="button"
                                    disabled={isMaterialPlanned}
                                    onClick={() => handleUpdateQuantity(item.id, -1)}
                                    className="w-5 h-5 rounded-full flex items-center justify-center text-typhoon-navy hover:bg-white transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="text-xs font-medium text-typhoon-navy min-w-[18px] text-center">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isMaterialPlanned}
                                    onClick={() => handleUpdateQuantity(item.id, 1)}
                                    className="w-5 h-5 rounded-full flex items-center justify-center text-typhoon-navy hover:bg-white transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>

                                <div className="text-right">
                                  <span className="text-[9px] text-typhoon-muted block leading-none">
                                    Line total
                                  </span>
                                  <span className="text-xs font-medium text-typhoon-navy">
                                    Rs {(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                                  </span>
                                </div>

                                {!isMaterialPlanned && bomItems.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => setReplacingItemId((cur) => (cur === item.id ? null : item.id))}
                                    className="px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                                    title="Replace with another stock item"
                                  >
                                    <RefreshCw className="w-3 h-3" />
                                    <span>Replace</span>
                                  </button>
                                )}
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isMaterialPlanned}
                                onClick={() => handleSetInitialQty(item.id, 1)}
                                className="bg-[#84CC16] hover:bg-[#65A30D] text-[#1E3A1A] text-xs font-medium px-3.5 py-1.5 rounded-full transition cursor-pointer flex items-center gap-1 shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add to BOM</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {replacingItemId === item.id && !isMaterialPlanned && (
                          <div className="bg-[#FAF7F2] border border-typhoon-border rounded-xl p-2.5 space-y-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-typhoon-muted">
                              Replace from Stock ({item.categoryLabel} or any stock item):
                            </p>
                            <select
                              defaultValue=""
                              onChange={(e) => handleReplaceItem(item.id, e.target.value)}
                              className="w-full px-2.5 py-2 rounded-lg border border-typhoon-border bg-white text-xs font-medium text-typhoon-navy focus:outline-none focus:border-typhoon-gold"
                            >
                              <option value="">-- Choose replacement from stock --</option>
                              {bomItems.some((alt) => alt.category === item.category && alt.id !== item.id) && (
                                <optgroup label={`Same Category (${item.categoryLabel})`}>
                                  {bomItems
                                    .filter((alt) => alt.category === item.category && alt.id !== item.id)
                                    .map((alt) => (
                                      <option key={alt.id} value={alt.id}>
                                        {alt.name} ({alt.stockText})
                                      </option>
                                    ))}
                                </optgroup>
                              )}
                              {bomItems.some((alt) => alt.category !== item.category && alt.id !== item.id) && (
                                <optgroup label="Other Stock Items">
                                  {bomItems
                                    .filter((alt) => alt.category !== item.category && alt.id !== item.id)
                                    .map((alt) => (
                                      <option key={alt.id} value={alt.id}>
                                        [{alt.categoryLabel}] {alt.name} ({alt.stockText})
                                      </option>
                                    ))}
                                </optgroup>
                              )}
                            </select>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  )}
                </div>
              );
            })}

            {/* Cart Summary: Your BOM Cart (Collapsible) */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-typhoon-border shadow-soft space-y-3.5">
              <button
                type="button"
                onClick={() => setIsCartCollapsed((v) => !v)}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <h3 className="font-serif text-lg font-normal text-typhoon-navy">Your BOM cart</h3>
                  <span className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full font-medium">
                    {activeCartItems.length} items
                  </span>
                </div>
                {isCartCollapsed ? (
                  <ChevronDown className="w-4 h-4 text-typhoon-muted shrink-0" />
                ) : (
                  <ChevronUp className="w-4 h-4 text-typhoon-muted shrink-0" />
                )}
              </button>

              {!isCartCollapsed && (
              <>
              <div className="divide-y divide-typhoon-border/60">
                {activeCartItems.map((cItem) => {
                  const sameCatAlts = bomItems.filter(
                    (alt) => alt.category === cItem.category && alt.id !== cItem.id
                  );
                  const otherAlts = bomItems.filter(
                    (alt) => alt.category !== cItem.category && alt.id !== cItem.id
                  );
                  return (
                  <div key={cItem.id} className="py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h5 className="text-xs font-medium text-typhoon-navy truncate">
                          {cItem.name}
                        </h5>
                        <span className="text-[11px] text-typhoon-muted font-normal">
                          {cItem.quantity} {cItem.unitLabel} × Rs {cItem.unitPrice.toLocaleString('en-IN')} ·{' '}
                          <span className={cItem.stockStatus === 'out_of_stock' ? 'text-rose-600 font-medium' : 'text-emerald-700 font-medium'}>
                            {cItem.stockText}
                          </span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-medium text-typhoon-navy">
                          Rs {(cItem.unitPrice * cItem.quantity).toLocaleString('en-IN')}
                        </span>
                        {!isMaterialPlanned && bomItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setReplacingItemId((cur) => (cur === cItem.id ? null : cItem.id))}
                            className="text-sky-600 hover:text-sky-800 transition cursor-pointer p-1"
                            title="Replace with another stock item"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {!isMaterialPlanned && (
                          <button
                            type="button"
                            onClick={() => handleUpdateQuantity(cItem.id, -cItem.quantity)}
                            className="text-rose-500 hover:text-rose-700 transition cursor-pointer p-1"
                            title="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {replacingItemId === cItem.id && !isMaterialPlanned && (
                      <div className="bg-[#FAF7F2] border border-typhoon-border rounded-xl p-2.5 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-typhoon-muted">
                          Replace from Stock:
                        </p>
                        <select
                          defaultValue=""
                          onChange={(e) => handleReplaceItem(cItem.id, e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg border border-typhoon-border bg-white text-xs font-medium text-typhoon-navy focus:outline-none focus:border-typhoon-gold"
                        >
                          <option value="">-- Choose replacement from stock --</option>
                          {sameCatAlts.length > 0 && (
                            <optgroup label={`Same Category (${cItem.categoryLabel})`}>
                              {sameCatAlts.map((alt) => (
                                <option key={alt.id} value={alt.id}>
                                  {alt.name} ({alt.stockText})
                                </option>
                              ))}
                            </optgroup>
                          )}
                          {otherAlts.length > 0 && (
                            <optgroup label="Other Stock Items">
                              {otherAlts.map((alt) => (
                                <option key={alt.id} value={alt.id}>
                                  [{alt.categoryLabel}] {alt.name} ({alt.stockText})
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-typhoon-border flex items-center justify-between">
                <span className="text-xs font-medium text-typhoon-navy">Total Staged BOM Value</span>
                <span className="text-base font-serif font-normal text-typhoon-navy">
                  Rs {totalCartAmount.toLocaleString('en-IN')}
                </span>
              </div>
              </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadStagedBomPdf}
                  disabled={downloadingPdf}
                  className="px-3 py-2.5 bg-[#FAF7F2] hover:bg-typhoon-sand rounded-xl border border-typhoon-border text-xs text-typhoon-navy font-medium flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 text-typhoon-muted" />
                  <span>{downloadingPdf ? 'Generating PDF...' : 'Download Staged BOM (No Price)'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveBOM}
                  disabled={loading || isMaterialPlanned}
                  className={`px-3 py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition ${
                    isMaterialPlanned
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-[#84CC16] hover:bg-[#65A30D] text-[#1E3A1A] cursor-pointer shadow-soft'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isMaterialPlanned ? 'Staged BOM Saved' : 'Save Staged BOM'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 2: CUSTOMER DELIVERY CALL & REMARKS                                */}
        {/* ========================================================================= */}
        {activeSection === 'delivery' && (
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-typhoon-border shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-base font-normal text-typhoon-navy">
                  Customer Delivery Scheduling
                </h3>
                <p className="text-xs text-typhoon-muted">
                  Coordinate unloading date & terrace accessibility
                </p>
              </div>
              {isFollowupSaved && (
                <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Call Logged</span>
                </span>
              )}
            </div>

            <form onSubmit={handleSaveDeliveryCall} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-typhoon-navy mb-1">
                  Scheduled Unload Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-typhoon-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    value={deliveryDate}
                    disabled={isFollowupSaved}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-[#FAF7F2] rounded-xl text-xs font-medium text-typhoon-navy border border-typhoon-border focus:border-typhoon-gold focus:outline-none disabled:opacity-70 disabled:cursor-not-allowed"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-typhoon-navy mb-1">
                  Customer Call Remarks & Special Instructions
                </label>
                <textarea
                  value={deliveryNotes}
                  disabled={isFollowupSaved}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="e.g. Spoke with customer. Confirmed morning delivery. Customer requested delivery truck arrival before 11 AM."
                  rows={3}
                  className="w-full p-3 bg-[#FAF7F2] rounded-xl text-xs font-medium text-typhoon-navy border border-typhoon-border focus:border-typhoon-gold focus:outline-none leading-relaxed disabled:opacity-70 disabled:cursor-not-allowed"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading || isFollowupSaved}
                className={`w-full font-medium py-2.5 rounded-xl text-xs shadow-soft transition flex items-center justify-center gap-2 ${
                  isFollowupSaved
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                    : 'bg-[#E08A1E] hover:bg-[#C97715] text-white cursor-pointer'
                }`}
              >
                {isFollowupSaved ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <Send className="w-3.5 h-3.5 shrink-0" />}
                <span>
                  {isFollowupSaved
                    ? 'Delivery Call Saved'
                    : loading
                    ? 'Saving to Database...'
                    : 'Save Customer Delivery Call'}
                </span>
              </button>
            </form>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 3: UNLOAD PROOFS & PHOTO UPLOAD                                   */}
        {/* ========================================================================= */}
        {activeSection === 'unload' && (
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-typhoon-border shadow-soft space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="min-w-0">
                <h3 className="font-serif text-base font-normal text-typhoon-navy">
                  Upload Site Unload Proofs (4 Photos)
                </h3>
                <p className="text-xs text-typhoon-muted">
                  Photos required before release of installation team
                </p>
              </div>
              {isUnloaded && (
                <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Unload Verified</span>
                </span>
              )}
            </div>

            <div
              className={`border-2 border-dashed border-typhoon-border/80 rounded-2xl p-5 text-center bg-[#FAF7F2] transition relative ${
                isUnloaded ? 'opacity-60 cursor-not-allowed' : 'hover:border-typhoon-gold cursor-pointer'
              }`}
            >
              <input
                type="file"
                multiple
                disabled={isUnloaded}
                accept="image/*"
                onChange={handlePhotoUpload}
                className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
              />
              <Camera className="w-8 h-8 text-typhoon-muted mx-auto mb-2" />
              <span className="text-xs font-medium text-typhoon-navy block">
                Tap to take or choose rooftop unload photos
              </span>
              <span className="text-[11px] text-typhoon-muted mt-0.5 block">
                Panels on terrace, Inverter box, DC cable spool, HDG structure
              </span>
            </div>

            {uploadedPhotos.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-medium text-typhoon-navy block">
                  Selected Proof Files ({uploadedPhotos.length}):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {uploadedPhotos.map((photo, i) => (
                    <div
                      key={i}
                      className="bg-[#FAF7F2] p-2.5 rounded-xl border border-typhoon-border/60 flex items-center justify-between gap-2 text-xs min-w-0"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="truncate text-typhoon-navy">{photo}</span>
                      </div>
                      {photo.startsWith('/uploads/') && (
                        <a
                          href={photo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-semibold text-typhoon-navy hover:underline shrink-0 inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-typhoon-navy block">Actual Unload Date</label>
              <input
                type="date"
                value={actualUnloadDate}
                disabled={isUnloaded}
                onChange={(e) => setActualUnloadDate(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF7F2] rounded-xl text-xs font-medium text-typhoon-navy border border-typhoon-border disabled:opacity-70"
              />
            </div>

            <button
              type="button"
              onClick={handleUploadUnloadProofs}
              disabled={loading || uploadedPhotos.length === 0 || isUnloaded}
              className={`w-full font-semibold px-4 py-3 rounded-2xl text-xs transition flex items-center justify-center gap-2 text-center shadow-soft ${
                isUnloaded
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                  : uploadedPhotos.length > 0
                  ? 'bg-typhoon-navy text-white hover:bg-slate-800 cursor-pointer'
                  : 'bg-typhoon-sand text-typhoon-muted cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="leading-snug">
                {isUnloaded
                  ? 'Material Marked Unloaded'
                  : loading
                  ? 'Uploading Proofs...'
                  : 'Mark Material Unloaded (Notify Teams)'}
              </span>
            </button>

            {isUnloaded && !isInstallReady && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                <p className="font-semibold">Awaiting Fabrication &amp; Wiring Installation Photos</p>
                <p className="text-[11px] text-amber-800">
                  Step 4 (Verify Install) will unlock once both teams upload their rooftop photos:
                </p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${isFabUploaded ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-amber-800 border-amber-200'}`}>
                    Fabrication: {isFabUploaded ? '✓ Uploaded' : 'Pending'}
                  </span>
                  <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${isWiringUploaded ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-amber-800 border-amber-200'}`}>
                    Wiring: {isWiringUploaded ? '✓ Uploaded' : 'Pending'}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {activeSection === 'install' && isInstallReady && (
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-typhoon-border shadow-soft space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-serif text-base font-normal text-typhoon-navy">
                  Verify Installation Photos
                </h3>
                <p className="text-xs text-typhoon-muted">
                  Open &amp; inspect all uploaded photos from Fabrication and Wiring teams, then approve
                </p>
              </div>
              {isInstallVerified && (
                <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approved</span>
                </span>
              )}
            </div>

            {[
              { label: 'Fabrication (Structure Photos)', list: job?.structurePhotos || [] },
              { label: 'Wiring Photos', list: job?.wiringPhotos || [] },
              { label: 'Earthing Photos', list: job?.earthingPhotos || [] },
              { label: 'Inverter Photos', list: job?.inverterPhotos || [] },
            ]
              .filter((grp) => Array.isArray(grp.list) && grp.list.length > 0)
              .map((grp) => (
                <div key={grp.label} className="space-y-2">
                  <p className="text-xs font-semibold text-typhoon-navy">{grp.label} ({grp.list.length})</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {grp.list.map((url: string, idx: number) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPreviewPhotoUrl(url)}
                        className="group relative block rounded-xl overflow-hidden border border-typhoon-border bg-slate-100 cursor-pointer text-left"
                      >
                        <img
                          src={url}
                          alt={`${grp.label} ${idx + 1}`}
                          className="w-full h-28 object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-medium inline-flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          <span>Open</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

            <button
              type="button"
              onClick={handleVerifyInstallation}
              disabled={loading || isInstallVerified}
              className={`w-full py-3 px-4 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                isInstallVerified
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-soft'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{isInstallVerified ? '✓ Approved' : loading ? 'Approving...' : 'Approve'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Fullscreen Installation Photo Inspector */}
      {previewPhotoUrl && (
        <div
          onClick={() => setPreviewPhotoUrl(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-typhoon-border"
          >
            <div className="p-3 bg-slate-100 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={previewPhotoUrl}
                alt="Installation proof"
                className="max-w-full max-h-[70vh] object-contain rounded-xl"
              />
            </div>
            <div className="px-4 py-3 bg-white border-t border-typhoon-border flex items-center justify-between gap-2">
              <a
                href={previewPhotoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-typhoon-navy hover:underline"
              >
                Open Original
              </a>
              <button
                type="button"
                onClick={() => setPreviewPhotoUrl(null)}
                className="px-4 py-1.5 rounded-xl bg-typhoon-navy text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Follow-up Modal */}
      <FollowUpModal
        isOpen={isFollowupOpen}
        onClose={() => setIsFollowupOpen(false)}
        inquiryId={inquiry?.id || params.id}
        onSuccess={() => {
          toast.success('Follow-up recorded!');
          setIsFollowupOpen(false);
        }}
      />

      {/* Off-screen 2-Page A4 Staged BOM PDF Sheet (No Pricing, All Items Across 2 Pages) */}
      {(() => {
        const splitIndex = Math.min(14, Math.ceil(activeCartItems.length / 2));
        const page1Items = activeCartItems.slice(0, splitIndex);
        const page2Items = activeCartItems.slice(splitIndex);

        const renderBomRows = (rows: BomItem[], startIndex: number) => (
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-[#0B1E36] text-white text-left">
                <th className="py-2 px-2.5 border border-[#0B1E36] w-10">Sr.</th>
                <th className="py-2 px-2.5 border border-[#0B1E36]">Category / Brand</th>
                <th className="py-2 px-2.5 border border-[#0B1E36]">Item Name &amp; Description</th>
                <th className="py-2 px-2.5 border border-[#0B1E36] text-center w-16">Qty</th>
                <th className="py-2 px-2.5 border border-[#0B1E36] text-center w-16">Unit</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item, idx) => (
                <tr key={item.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <td className="py-1.5 px-2.5 border border-slate-200 font-medium">{startIndex + idx + 1}</td>
                  <td className="py-1.5 px-2.5 border border-slate-200">
                    <span className="font-semibold text-[#0B1E36] block">{item.categoryLabel}</span>
                    {item.brand && <span className="text-[10px] text-slate-500">{item.brand}</span>}
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-200">
                    <span className="font-semibold text-[#0B1E36] block">{item.name}</span>
                    {item.spec && <span className="text-[10px] text-slate-600">{item.spec}</span>}
                  </td>
                  <td className="py-1.5 px-2.5 border border-slate-200 text-center font-bold">{item.quantity}</td>
                  <td className="py-1.5 px-2.5 border border-slate-200 text-center">{item.unitLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

        return (
          <div className="fixed left-[-9999px] top-0 pointer-events-none">
            {/* PAGE 1 */}
            <div
              ref={bomPdfPage1Ref}
              style={{ width: '794px', minHeight: '1123px', backgroundColor: '#ffffff', color: '#0B1E36' }}
              className="p-8 font-sans flex flex-col justify-between"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b-2 border-[#0B1E36] pb-4">
                  <div className="flex items-center gap-3">
                    <img
                      src="/images/typhoon-logo.png"
                      alt="Typhoon Solar System"
                      className="h-12 w-auto object-contain"
                    />
                    <div>
                      <h2 className="text-lg font-bold text-[#0B1E36]">TYPHOON SOLAR SYSTEM</h2>
                      <p className="text-[11px] text-slate-500">Solar Rooftop EPC &amp; Material Dispatch</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#0B1E36] uppercase tracking-wider">
                      Staged Bill of Materials (BOM)
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Project: <span className="font-bold">{projectId}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Challan: {inquiry?.materialDispatch?.challanNo || `CH-${projectId}`} · Page 1 of 2
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Customer &amp; Site Address</p>
                    <p className="font-bold text-sm text-[#0B1E36]">{customerName}</p>
                    {customerPhone && <p className="text-slate-700">Phone: {customerPhone}</p>}
                    <p className="text-slate-700 leading-snug">
                      Address: <span className="font-medium">{customerAddress}</span>
                    </p>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[10px] font-bold uppercase text-slate-400">System &amp; Dispatch Details</p>
                    <p className="text-slate-700">
                      Capacity: <span className="font-bold">{requestedKw} kW</span> ({inquiry?.meterPhase || 'Single Phase'})
                    </p>
                    {inquiry?.portalApplication?.srNumber && (
                      <p className="text-slate-700">
                        DISCOM SR No: <span className="font-bold">{inquiry.portalApplication.srNumber}</span>
                      </p>
                    )}
                    <p className="text-slate-700">
                      Scheduled Delivery: <span className="font-bold">{deliveryDate}</span>
                    </p>
                  </div>
                </div>

                {renderBomRows(page1Items, 0)}
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-between text-[10px] text-slate-500">
                <span>Typhoon Solar System · Staged BOM ({projectId})</span>
                <span>Continued on Page 2 →</span>
              </div>
            </div>

            {/* PAGE 2 */}
            <div
              ref={bomPdfPage2Ref}
              style={{ width: '794px', minHeight: '1123px', backgroundColor: '#ffffff', color: '#0B1E36' }}
              className="p-8 font-sans flex flex-col justify-between"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b-2 border-[#0B1E36] pb-3">
                  <div className="flex items-center gap-3">
                    <img
                      src="/images/typhoon-logo.png"
                      alt="Typhoon Solar System"
                      className="h-10 w-auto object-contain"
                    />
                    <div>
                      <h2 className="text-base font-bold text-[#0B1E36]">TYPHOON SOLAR SYSTEM</h2>
                      <p className="text-[10px] text-slate-500">Staged Bill of Materials — Dispatch &amp; Handover</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-[#0B1E36]">
                      Project: {projectId} · {customerName}
                    </p>
                    <p className="text-[11px] text-slate-500">Page 2 of 2</p>
                  </div>
                </div>

                {page2Items.length > 0 ? (
                  renderBomRows(page2Items, splitIndex)
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                    All {activeCartItems.length} BOM line items are listed on Page 1.
                  </div>
                )}

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-1.5">
                  <p className="font-bold text-[#0B1E36]">Dispatch Summary &amp; Verification</p>
                  <p className="text-slate-700">
                    Total Line Items: <strong>{activeCartItems.length}</strong> · Total Units:{' '}
                    <strong>{activeCartItems.reduce((s, i) => s + i.quantity, 0)}</strong>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    All materials listed above have been checked against warehouse inventory prior to site dispatch.
                  </p>
                </div>
              </div>

              <div className="pt-8 flex justify-between text-[11px] text-slate-600 border-t border-slate-200">
                <div>
                  <p className="font-bold text-[#0B1E36]">Prepared By (Store / Material Lead)</p>
                  <p className="mt-6">Signature: ________________________</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#0B1E36]">Received By (Site / Customer)</p>
                  <p className="mt-6">Signature: ________________________</p>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
