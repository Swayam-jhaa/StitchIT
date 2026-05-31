"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { OrderStatus, PaymentStatus, OrderType, PricingType, DeliveryRuleType, ProductStatus, MeasurementUnit, MeasurementFieldType, PaymentMethod } from "@/generated/prisma";
import AdminAlterationsTab from "./AdminAlterationsTab";
import AdminCustomDesignsTab from "./AdminCustomDesignsTab";
import AdminReferralsTab from "./AdminReferralsTab";

interface UserSnapshot {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
}

interface OrderItemMeasurement {
  id: string;
  fieldKey: string;
  fieldLabel: string;
  valueText: string | null;
  valueNumber: number | null;
  unit: MeasurementUnit | null;
}

interface OrderItemInfo {
  id: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  selectedColorSnapshot: string | null;
  selectedVariantSnapshot: any | null;
  product: {
    id: string;
    name: string;
    slug: string;
  };
  variant: {
    id: string;
    name: string;
    colorName: string | null;
    colorHex: string | null;
  } | null;
  measurementValues: OrderItemMeasurement[];
}

interface OrderServicePhoto {
  id: string;
  mediaAsset: {
    id: string;
    url: string;
    altText: string | null;
  };
}

interface OrderServiceInfo {
  id: string;
  serviceType: OrderType;
  itemType: string;
  issueType: string;
  description: string;
  clientAccepted: boolean;
  clientQuoteAmount: number | null;
  clientQuoteNotes: string | null;
  quoteSharedAt: string | null;
  quoteApprovedAt: string | null;
  quoteRejectedAt: string | null;
  photos: OrderServicePhoto[];
}

interface OrderStatusHistoryInfo {
  id: string;
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  changeReason: string | null;
  createdAt: string;
  changedByUser: {
    id: string;
    fullName: string;
  } | null;
}

interface PaymentInfo {
  id: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  createdAt: string;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  userId: string;
  orderType: OrderType;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  customerNameSnapshot: string;
  customerPhoneSnapshot: string;
  customerAddressSnapshot: any;
  subtotalAmount: number;
  totalAmount: number;
  currency: string;
  pickupScheduledAt: string | null;
  stitchingStartedAt: string | null;
  outForDeliveryAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  notes: string | null;
  createdAt: string;
  user: UserSnapshot;
  items: OrderItemInfo[];
  serviceRequest: OrderServiceInfo | null;
  customDesignRequest: any | null;
  payments: PaymentInfo[];
  statusHistory: OrderStatusHistoryInfo[];
}

interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  categoryId: string | null;
  templateId: string | null;
  shortDescription: string | null;
  description: string | null;
  pricingType: PricingType;
  basePrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  deliveryRuleType: DeliveryRuleType;
  deliveryDaysMin: number | null;
  deliveryDaysMax: number | null;
  budgetMin: number | null;
  budgetMax: number | null;
  isFeatured: boolean;
  sortOrder: number;
  status: ProductStatus;
  category: { id: string; name: string } | null;
  template: { id: string; name: string } | null;
  images: { id: string; url: string; altText: string | null; sortOrder: number }[];
  variantCount: number;
}

interface MeasurementTemplateField {
  id?: string;
  fieldKey: string;
  fieldLabel: string;
  fieldType: MeasurementFieldType;
  unit: MeasurementUnit | null;
  isRequired: boolean;
  minValue: number | null;
  maxValue: number | null;
  helpText: string | null;
  sortOrder: number;
}

interface AdminMeasurementTemplate {
  id: string;
  name: string;
  slug: string;
  categoryId: string | null;
  unit: MeasurementUnit;
  description: string | null;
  isActive: boolean;
  category: { id: string; name: string } | null;
  fields: MeasurementTemplateField[];
}

interface AdminActivityLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadataJson: any;
  createdAt: string;
  actorUser: {
    fullName: string;
    email: string | null;
  } | null;
}

interface AdminDashboardClientProps {
  initialOrders: any[];
  initialProducts: any[];
  initialTemplates: any[];
  initialActivityLogs: any[];
  categories: { id: string; name: string }[];
}

type TabType = "orders" | "products" | "templates" | "logs" | "alterations" | "custom_designs" | "referrals";

function generateTempId() {
  return Math.random().toString();
}

function getNowIsoString() {
  return new Date().toISOString();
}

export default function AdminDashboardClient({
  initialOrders,
  initialProducts,
  initialTemplates,
  initialActivityLogs,
  categories,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("orders");

  // Local lists states
  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);
  const [products, setProducts] = useState<AdminProduct[]>(initialProducts);
  const [templates, setTemplates] = useState<AdminMeasurementTemplate[]>(initialTemplates);
  const [activityLogs] = useState<AdminActivityLog[]>(initialActivityLogs);

  // Search & Filter state for Orders
  const [orderSearch, setOrderSearch] = useState("");
  const [orderTypeFilter, setOrderTypeFilter] = useState<"all" | OrderType>("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState<"all" | OrderStatus>("all");

  // Selected details drawer states
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Status update processing state
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");

  // Quote sharing state
  const [quoteAmount, setQuoteAmount] = useState<number | "">("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [submittingQuote, setSubmittingQuote] = useState(false);

  // Product modal states
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [productForm, setProductForm] = useState<{
    name: string;
    slug: string;
    categoryId: string;
    templateId: string;
    pricingType: PricingType;
    basePrice: number;
    minPrice: number;
    maxPrice: number;
    deliveryRuleType: DeliveryRuleType;
    deliveryDaysMin: number;
    deliveryDaysMax: number;
    budgetMin: number;
    budgetMax: number;
    isFeatured: boolean;
    sortOrder: number;
    status: ProductStatus;
    imageUrls: string;
    shortDescription: string;
    description: string;
  }>({
    name: "",
    slug: "",
    categoryId: "",
    templateId: "",
    pricingType: PricingType.fixed,
    basePrice: 0,
    minPrice: 0,
    maxPrice: 0,
    deliveryRuleType: DeliveryRuleType.fixed_days,
    deliveryDaysMin: 7,
    deliveryDaysMax: 14,
    budgetMin: 0,
    budgetMax: 0,
    isFeatured: false,
    sortOrder: 0,
    status: ProductStatus.draft,
    imageUrls: "",
    shortDescription: "",
    description: "",
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageInputVal, setImageInputVal] = useState("");

  // Template Modal states
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<AdminMeasurementTemplate | null>(null);
  const [templateForm, setTemplateForm] = useState<{
    name: string;
    slug: string;
    categoryId: string;
    unit: MeasurementUnit;
    description: string;
    isActive: boolean;
    fields: MeasurementTemplateField[];
  }>({
    name: "",
    slug: "",
    categoryId: "",
    unit: MeasurementUnit.inch,
    description: "",
    isActive: true,
    fields: [],
  });
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Filtered orders list
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesSearch =
        o.orderNumber.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.customerNameSnapshot.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.customerPhoneSnapshot.includes(orderSearch);

      const matchesType = orderTypeFilter === "all" || o.orderType === orderTypeFilter;
      const matchesStatus = orderStatusFilter === "all" || o.status === orderStatusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [orders, orderSearch, orderTypeFilter, orderStatusFilter]);

  // Order Details Action Handlers
  const handleUpdateStatus = async (status: OrderStatus) => {
    if (!selectedOrder) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/v1/admin/orders/${selectedOrder.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reason: status === OrderStatus.cancelled ? cancellationReason : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Order status updated to ${status}`);
        // Update local state
        const updated = {
          ...selectedOrder,
          status,
          cancelledAt: status === OrderStatus.cancelled ? getNowIsoString() : selectedOrder.cancelledAt,
          cancellationReason: status === OrderStatus.cancelled ? cancellationReason : selectedOrder.cancellationReason,
          statusHistory: [
            {
              id: generateTempId(),
              previousStatus: selectedOrder.status,
              newStatus: status,
              changeReason: status === OrderStatus.cancelled ? cancellationReason : `Status updated to ${status}`,
              createdAt: getNowIsoString(),
              changedByUser: { id: "admin", fullName: "You (Admin)" },
            },
            ...selectedOrder.statusHistory,
          ],
        };
        setSelectedOrder(updated);
        setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? { ...o, ...updated } : o)));
        setCancellationReason("");
        refreshLogs();
      } else {
        toast.error(data.error?.message || "Failed to update status");
      }
    } catch {
      toast.error("Network error updating status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleShareQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !quoteAmount || Number(quoteAmount) <= 0) {
      toast.error("Please enter a valid quote amount");
      return;
    }
    setSubmittingQuote(true);
    try {
      const res = await fetch(`/api/v1/admin/orders/${selectedOrder.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteAmount: Number(quoteAmount),
          notes: quoteNotes || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Alteration quote shared with customer!");
        
        // Update local state
        const updatedServiceRequest = selectedOrder.serviceRequest
          ? {
              ...selectedOrder.serviceRequest,
              clientQuoteAmount: Number(quoteAmount),
              clientQuoteNotes: quoteNotes,
              quoteSharedAt: getNowIsoString(),
            }
          : null;

        const updated = {
          ...selectedOrder,
          status: OrderStatus.quote_shared,
          subtotalAmount: Number(quoteAmount),
          totalAmount: Number(quoteAmount),
          serviceRequest: updatedServiceRequest,
          statusHistory: [
            {
              id: generateTempId(),
              previousStatus: selectedOrder.status,
              newStatus: OrderStatus.quote_shared,
              changeReason: `Alteration quote shared: INR ${quoteAmount}`,
              createdAt: getNowIsoString(),
              changedByUser: { id: "admin", fullName: "You (Admin)" },
            },
            ...selectedOrder.statusHistory,
          ],
        };
        setSelectedOrder(updated);
        setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? { ...o, ...updated } : o)));
        setQuoteAmount("");
        setQuoteNotes("");
        refreshLogs();
      } else {
        toast.error(data.error?.message || "Failed to share quote");
      }
    } catch {
      toast.error("Network error sharing quote");
    } finally {
      setSubmittingQuote(false);
    }
  };

  const refreshLogs = async () => {
    try {
      await fetch("/api/v1/admin/products"); // products just as test, or direct fetch if we want logs. Let's keep it simple by fetching logs route or page reload
      router.refresh();
    } catch {}
  };

  // Product modal operations
  const openProductCreate = () => {
    setEditingProduct(null);
    setProductForm({
      name: "",
      slug: "",
      categoryId: categories[0]?.id || "",
      templateId: templates[0]?.id || "",
      pricingType: PricingType.fixed,
      basePrice: 0,
      minPrice: 0,
      maxPrice: 0,
      deliveryRuleType: DeliveryRuleType.fixed_days,
      deliveryDaysMin: 7,
      deliveryDaysMax: 14,
      budgetMin: 0,
      budgetMax: 0,
      isFeatured: false,
      sortOrder: 0,
      status: ProductStatus.draft,
      imageUrls: "",
      shortDescription: "",
      description: "",
    });
    setUploadingImage(false);
    setImageInputVal("");
    setIsProductModalOpen(true);
  };

  const openProductEdit = (prod: AdminProduct) => {
    setEditingProduct(prod);
    setProductForm({
      name: prod.name,
      slug: prod.slug,
      categoryId: prod.categoryId || "",
      templateId: prod.templateId || "",
      pricingType: prod.pricingType,
      basePrice: prod.basePrice ?? 0,
      minPrice: prod.minPrice ?? 0,
      maxPrice: prod.maxPrice ?? 0,
      deliveryRuleType: prod.deliveryRuleType,
      deliveryDaysMin: prod.deliveryDaysMin ?? 7,
      deliveryDaysMax: prod.deliveryDaysMax ?? 14,
      budgetMin: prod.budgetMin ?? 0,
      budgetMax: prod.budgetMax ?? 0,
      isFeatured: prod.isFeatured,
      sortOrder: prod.sortOrder,
      status: prod.status,
      imageUrls: prod.images.map((img) => img.url).join(", "),
      shortDescription: prod.shortDescription ?? "",
      description: prod.description ?? "",
    });
    setUploadingImage(false);
    setImageInputVal("");
    setIsProductModalOpen(true);
  };

  const handleProductImageUpload = async (file: File) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Only JPEG, PNG, WEBP, and GIF images are allowed.");
      return;
    }

    setUploadingImage(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/v1/upload", {
        method: "POST",
        body: formData,
      });

      const result = await res.json();
      if (res.ok && result.success) {
        toast.success(`Uploaded ${file.name} successfully!`);
        setProductForm((prev) => {
          const currentUrls = prev.imageUrls
            .split(",")
            .map((url) => url.trim())
            .filter((url) => url.length > 0);
          currentUrls.push(result.data.publicUrl);
          return {
            ...prev,
            imageUrls: currentUrls.join(", "),
          };
        });
      } else {
        toast.error(result.error?.message || `Failed to upload ${file.name}`);
      }
    } catch {
      toast.error(`Network error uploading ${file.name}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddImageUrl = () => {
    if (!imageInputVal.trim()) return;
    setProductForm((prev) => {
      const currentUrls = prev.imageUrls
        .split(",")
        .map((url) => url.trim())
        .filter((url) => url.length > 0);
      currentUrls.push(imageInputVal.trim());
      return {
        ...prev,
        imageUrls: currentUrls.join(", "),
      };
    });
    setImageInputVal("");
    toast.success("Image URL added to list!");
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setProductForm((prev) => {
      const currentUrls = prev.imageUrls
        .split(",")
        .map((url) => url.trim())
        .filter((url) => url.length > 0);
      const filtered = currentUrls.filter((_, idx) => idx !== indexToRemove);
      return {
        ...prev,
        imageUrls: filtered.join(", "),
      };
    });
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name || !productForm.slug) {
      toast.error("Name and slug are required");
      return;
    }
    setSavingProduct(true);

    const imageUrlsArray = productForm.imageUrls
      .split(",")
      .map((url) => url.trim())
      .filter((url) => url.length > 0)
      .map((url, index) => ({
        url,
        altText: `${productForm.name} Image ${index + 1}`,
        sortOrder: index,
      }));

    const payload = {
      name: productForm.name,
      slug: productForm.slug,
      categoryId: productForm.categoryId || null,
      templateId: productForm.templateId || null,
      pricingType: productForm.pricingType,
      basePrice: productForm.pricingType === PricingType.fixed ? Number(productForm.basePrice) : null,
      minPrice: productForm.pricingType === PricingType.range ? Number(productForm.minPrice) : null,
      maxPrice: productForm.pricingType === PricingType.range ? Number(productForm.maxPrice) : null,
      deliveryRuleType: productForm.deliveryRuleType,
      deliveryDaysMin: Number(productForm.deliveryDaysMin),
      deliveryDaysMax: Number(productForm.deliveryDaysMax),
      budgetMin: productForm.budgetMin ? Number(productForm.budgetMin) : null,
      budgetMax: productForm.budgetMax ? Number(productForm.budgetMax) : null,
      isFeatured: productForm.isFeatured,
      sortOrder: Number(productForm.sortOrder),
      status: productForm.status,
      shortDescription: productForm.shortDescription || null,
      description: productForm.description || null,
      images: imageUrlsArray,
    };

    const url = editingProduct 
      ? `/api/v1/admin/products/${editingProduct.id}` 
      : `/api/v1/admin/products`;
    
    const method = editingProduct ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(editingProduct ? "Product updated successfully!" : "Product created successfully!");
        setIsProductModalOpen(false);
        // Refresh product list
        const refreshedRes = await fetch("/api/v1/admin/products");
        const refreshedData = await refreshedRes.json();
        if (refreshedData.success) {
          setProducts(refreshedData.data);
        }
        router.refresh();
      } else {
        toast.error(data.error?.message || "Failed to save product");
      }
    } catch {
      toast.error("Network error saving product");
    } finally {
      setSavingProduct(false);
    }
  };

  // Template Modal operations
  const openTemplateEditFields = (tmpl: AdminMeasurementTemplate) => {
    setEditingTemplate(tmpl);
    setTemplateForm({
      name: tmpl.name,
      slug: tmpl.slug,
      categoryId: tmpl.categoryId || "",
      unit: tmpl.unit,
      description: tmpl.description || "",
      isActive: tmpl.isActive,
      fields: [...tmpl.fields],
    });
    setIsTemplateModalOpen(true);
  };

  const handleAddField = () => {
    const sortOrder = templateForm.fields.length;
    const newField: MeasurementTemplateField = {
      fieldKey: `field_${Date.now().toString(36)}`,
      fieldLabel: "New Measurement",
      fieldType: MeasurementFieldType.number,
      unit: templateForm.unit,
      isRequired: true,
      minValue: null,
      maxValue: null,
      helpText: null,
      sortOrder,
    };
    setTemplateForm((prev) => ({
      ...prev,
      fields: [...prev.fields, newField],
    }));
  };

  const handleRemoveField = (index: number) => {
    setTemplateForm((prev) => ({
      ...prev,
      fields: prev.fields.filter((_, idx) => idx !== index),
    }));
  };

  const handleFieldChange = (index: number, key: keyof MeasurementTemplateField, value: any) => {
    setTemplateForm((prev) => {
      const updatedFields = [...prev.fields];
      updatedFields[index] = {
        ...updatedFields[index],
        [key]: value,
      };
      return { ...prev, fields: updatedFields };
    });
  };

  const handleTemplateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate) return;
    setSavingTemplate(true);

    const payload = {
      name: templateForm.name,
      slug: templateForm.slug,
      categoryId: templateForm.categoryId || null,
      unit: templateForm.unit,
      description: templateForm.description || null,
      isActive: templateForm.isActive,
      fields: templateForm.fields.map((f, index) => ({
        fieldKey: f.fieldKey,
        fieldLabel: f.fieldLabel,
        fieldType: f.fieldType,
        unit: f.unit || templateForm.unit,
        isRequired: f.isRequired,
        minValue: f.minValue ? Number(f.minValue) : null,
        maxValue: f.maxValue ? Number(f.maxValue) : null,
        helpText: f.helpText,
        sortOrder: index,
      })),
    };

    try {
      const res = await fetch(`/api/v1/admin/measurement-templates/${editingTemplate.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Measurement template fields updated!");
        setIsTemplateModalOpen(false);
        // Refresh template list
        const refreshedRes = await fetch("/api/v1/admin/measurement-templates");
        const refreshedData = await refreshedRes.json();
        if (refreshedData.success) {
          setTemplates(refreshedData.data);
        }
        router.refresh();
      } else {
        toast.error(data.error?.message || "Failed to save template fields");
      }
    } catch {
      toast.error("Network error saving template fields");
    } finally {
      setSavingTemplate(false);
    }
  };

  // Status badge style helper
  const getStatusBadgeStyle = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.placed:
        return "bg-blue-500/10 text-blue-400 border border-blue-500/20";
      case OrderStatus.pickup_scheduled:
      case OrderStatus.quote_approved:
        return "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20";
      case OrderStatus.quote_pending:
        return "bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse";
      case OrderStatus.quote_shared:
        return "bg-neutral-500/10 text-neutral-400 border border-neutral-800";
      case OrderStatus.under_stitching:
        return "bg-purple-500/10 text-purple-400 border border-purple-500/20";
      case OrderStatus.out_for_delivery:
        return "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20";
      case OrderStatus.delivered:
        return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
      case OrderStatus.cancelled:
        return "bg-rose-500/10 text-rose-400 border border-rose-500/20";
      default:
        return "bg-neutral-800 text-neutral-400";
    }
  };

  // Order type badge helper
  const getOrderTypeLabel = (type: OrderType) => {
    switch (type) {
      case OrderType.ready_made:
        return "👚 Ready-Made";
      case OrderType.alteration:
        return "✂️ Alteration";
      case OrderType.repair:
        return "🩹 Repair";
      default:
        return type;
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Tab Navigation */}
      <div className="flex border-b border-neutral-900 overflow-x-auto pb-px">
        {(["orders", "products", "templates", "logs", "alterations", "custom_designs", "referrals"] as TabType[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 border-b-2 text-sm font-medium tracking-wide transition-all uppercase whitespace-nowrap ${
              activeTab === tab
                ? "border-amber-500 text-amber-400 font-semibold"
                : "border-transparent text-neutral-400 hover:text-neutral-200 hover:border-neutral-800"
            }`}
          >
            {tab === "logs"
              ? "Audit Logs"
              : tab === "custom_designs"
              ? "Custom Designs"
              : tab === "referrals"
              ? "Referrals"
              : tab}
          </button>
        ))}
      </div>

      {/* Tab Contents */}

      {/* 1. ORDERS TAB */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-neutral-950 p-4 rounded-xl border border-neutral-900">
            <div className="md:col-span-2">
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search orders by number, customer name, or phone..."
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2 text-sm text-neutral-200 focus:outline-none focus:border-amber-500/50"
              />
            </div>
            <div>
              <select
                value={orderTypeFilter}
                onChange={(e) => setOrderTypeFilter(e.target.value as any)}
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2 text-sm text-neutral-200 focus:outline-none"
              >
                <option value="all">All Service Types</option>
                <option value={OrderType.ready_made}>Ready-Made Only</option>
                <option value={OrderType.alteration}>Alteration Only</option>
                <option value={OrderType.repair}>Repair Only</option>
              </select>
            </div>
            <div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value as any)}
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2 text-sm text-neutral-200 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                {Object.values(OrderStatus).map((status) => (
                  <option key={status} value={status}>
                    {status.replace(/_/g, " ").toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Orders Table */}
          <div className="bg-neutral-900/40 border border-neutral-900 rounded-xl overflow-hidden backdrop-blur-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-neutral-300">
                <thead className="bg-neutral-950/80 text-xs font-semibold text-neutral-400 uppercase tracking-wider border-b border-neutral-900">
                  <tr>
                    <th className="px-6 py-4">Order Details</th>
                    <th className="px-6 py-4">Customer</th>
                    <th className="px-6 py-4">Service</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Payment</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-950">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-10 text-center text-neutral-500">
                        No orders match the current filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((o) => (
                      <tr
                        key={o.id}
                        onClick={() => setSelectedOrder(o)}
                        className="hover:bg-neutral-900/30 transition-colors cursor-pointer group"
                      >
                        <td className="px-6 py-4">
                          <p className="font-semibold text-neutral-200 group-hover:text-amber-400 transition-colors">
                            {o.orderNumber}
                          </p>
                          <p className="text-xs text-neutral-500">
                            {new Date(o.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-neutral-200">{o.customerNameSnapshot}</p>
                          <p className="text-xs text-neutral-500">{o.customerPhoneSnapshot}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs font-medium">{getOrderTypeLabel(o.orderType)}</span>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-neutral-200">
                            ₹{o.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                              o.paymentStatus === PaymentStatus.paid
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-yellow-500/10 text-yellow-400"
                            }`}
                          >
                            {o.paymentStatus.toUpperCase()} ({o.paymentMethod.toUpperCase()})
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${getStatusBadgeStyle(o.status)}`}>
                            {o.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedOrder(o);
                            }}
                            className="text-xs px-3 py-1.5 rounded-lg border border-neutral-800 group-hover:border-neutral-700 bg-neutral-900 group-hover:bg-neutral-800 text-neutral-300 transition-all"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. PRODUCTS TAB */}
      {activeTab === "products" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-neutral-200">Products Catalog</h2>
            <button
              onClick={openProductCreate}
              className="bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-500 hover:to-amber-700 text-neutral-950 text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-lg"
            >
              Add New Product
            </button>
          </div>

          <div className="bg-neutral-900/40 border border-neutral-900 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-neutral-300">
                <thead className="bg-neutral-950/80 text-xs font-semibold text-neutral-400 uppercase tracking-wider border-b border-neutral-900">
                  <tr>
                    <th className="px-6 py-4">Product details</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Pricing Type</th>
                    <th className="px-6 py-4">Price / Estimate</th>
                    <th className="px-6 py-4">Delivery</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-950">
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-10 text-center text-neutral-500">
                        No products available in the catalog.
                      </td>
                    </tr>
                  ) : (
                    products.map((p) => (
                      <tr key={p.id} className="hover:bg-neutral-900/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            {p.images[0]?.url ? (
                              <img
                                src={p.images[0].url}
                                alt={p.name}
                                className="w-10 h-10 object-cover rounded-lg border border-neutral-800"
                              />
                            ) : (
                              <div className="w-10 h-10 bg-neutral-950 rounded-lg flex items-center justify-center border border-neutral-800 text-neutral-600 text-xs">
                                N/A
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-neutral-200">{p.name}</p>
                              <p className="text-xs text-neutral-500 font-mono">slug: {p.slug}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs px-2 py-0.5 rounded bg-neutral-950 text-neutral-400">
                            {p.category?.name || "Uncategorized"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs uppercase">{p.pricingType}</span>
                        </td>
                        <td className="px-6 py-4">
                          {p.pricingType === PricingType.fixed ? (
                            <span className="font-medium text-neutral-200">₹{p.basePrice?.toLocaleString()}</span>
                          ) : p.pricingType === PricingType.range ? (
                            <span className="font-medium text-neutral-200">
                              ₹{p.minPrice?.toLocaleString()} - ₹{p.maxPrice?.toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-xs text-neutral-500">Custom Quote Required</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs">
                            {p.deliveryDaysMin}-{p.deliveryDaysMax} Days
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              p.status === ProductStatus.active
                                ? "bg-emerald-500/10 text-emerald-400"
                                : p.status === ProductStatus.draft
                                ? "bg-neutral-700 text-neutral-400"
                                : "bg-rose-500/10 text-rose-400"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => openProductEdit(p)}
                            className="text-xs px-3 py-1.5 rounded-lg border border-neutral-800 hover:bg-neutral-850 hover:border-neutral-700 text-neutral-300 transition-all"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. TEMPLATES TAB */}
      {activeTab === "templates" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-neutral-200">Measurement Templates</h2>
            <p className="text-xs text-neutral-500">
              Templates define the fields customers fill out for custom stitching measurements.
            </p>
          </div>

          <div className="bg-neutral-900/40 border border-neutral-900 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-neutral-300">
                <thead className="bg-neutral-950/80 text-xs font-semibold text-neutral-400 uppercase tracking-wider border-b border-neutral-900">
                  <tr>
                    <th className="px-6 py-4">Template name</th>
                    <th className="px-6 py-4">Slug</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Unit</th>
                    <th className="px-6 py-4">Fields Count</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-950">
                  {templates.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-neutral-500">
                        No measurement templates found.
                      </td>
                    </tr>
                  ) : (
                    templates.map((t) => (
                      <tr key={t.id} className="hover:bg-neutral-900/30 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-neutral-200">{t.name}</p>
                          <p className="text-xs text-neutral-500">{t.description || "No description"}</p>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs">{t.slug}</td>
                        <td className="px-6 py-4">
                          <span className="text-xs px-2 py-0.5 rounded bg-neutral-950 text-neutral-400">
                            {t.category?.name || "Uncategorized"}
                          </span>
                        </td>
                        <td className="px-6 py-4 uppercase text-xs">{t.unit}</td>
                        <td className="px-6 py-4">
                          <span className="font-medium text-neutral-300">{t.fields.length} Fields</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => openTemplateEditFields(t)}
                            className="text-xs px-3 py-1.5 rounded-lg border border-neutral-800 hover:bg-neutral-850 hover:border-neutral-700 text-neutral-300 transition-all"
                          >
                            Manage Fields
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. AUDIT LOGS TAB */}
      {activeTab === "logs" && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-neutral-200">Administrative Activity Logs</h2>
          <div className="bg-neutral-900/40 border border-neutral-900 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-neutral-300">
                <thead className="bg-neutral-950/80 text-xs font-semibold text-neutral-400 uppercase tracking-wider border-b border-neutral-900">
                  <tr>
                    <th className="px-6 py-4">Date / Time</th>
                    <th className="px-6 py-4">Administrator</th>
                    <th className="px-6 py-4">Action</th>
                    <th className="px-6 py-4">Entity</th>
                    <th className="px-6 py-4">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-950 font-mono text-xs">
                  {activityLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-neutral-500 font-sans">
                        No activity logs recorded.
                      </td>
                    </tr>
                  ) : (
                    activityLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-neutral-900/30 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-neutral-400">
                          {new Date(log.createdAt).toLocaleString("en-IN")}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold text-neutral-300">{log.actorUser?.fullName || "System/Dev"}</span>
                          <p className="text-[10px] text-neutral-500">{log.actorUser?.email || ""}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2 py-0.5 rounded bg-neutral-950 text-amber-500 font-bold">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-neutral-300">
                          {log.entityType} ({log.entityId?.slice(0, 8)})
                        </td>
                        <td className="px-6 py-4 max-w-xs truncate text-[11px] text-neutral-400" title={JSON.stringify(log.metadataJson)}>
                          {JSON.stringify(log.metadataJson)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* ORDER DRAWER (RIGHT PANEL SLIDEOUT) */}
      {/* ========================================== */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-250">
          {/* Backdrop Click Dismiss */}
          <div className="flex-1" onClick={() => setSelectedOrder(null)} />

          {/* Drawer content */}
          <div className="w-full max-w-2xl bg-neutral-950 border-l border-neutral-900 shadow-2xl h-full flex flex-col overflow-y-auto animate-in slide-in-from-right duration-250">
            {/* Drawer Header */}
            <div className="sticky top-0 z-10 bg-neutral-950/90 backdrop-blur border-b border-neutral-900 p-6 flex items-center justify-between">
              <div>
                <span className="text-xs text-neutral-500">Order details</span>
                <h3 className="text-xl font-bold text-neutral-100 flex items-center gap-3 mt-1">
                  {selectedOrder.orderNumber}
                  <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${getStatusBadgeStyle(selectedOrder.status)}`}>
                    {selectedOrder.status.replace(/_/g, " ")}
                  </span>
                </h3>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-neutral-400 hover:text-neutral-200 text-xl font-light p-2 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Drawer Body */}
            <div className="p-6 space-y-8 flex-1">
              {/* Customer Details */}
              <div className="space-y-3 bg-neutral-900/40 p-4 rounded-xl border border-neutral-900">
                <h4 className="text-xs uppercase font-bold tracking-wider text-amber-500">Customer Info</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-neutral-500 text-xs block">Name</span>
                    <span className="text-neutral-200 font-medium">{selectedOrder.customerNameSnapshot}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 text-xs block">Phone</span>
                    <span className="text-neutral-200 font-medium">{selectedOrder.customerPhoneSnapshot}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-neutral-500 text-xs block">Delivery Address</span>
                    <span className="text-neutral-300 text-xs leading-normal">
                      {selectedOrder.customerAddressSnapshot?.recipientName} - {selectedOrder.customerAddressSnapshot?.phone}
                      <br />
                      {selectedOrder.customerAddressSnapshot?.line1}
                      {selectedOrder.customerAddressSnapshot?.line2 && `, ${selectedOrder.customerAddressSnapshot?.line2}`}
                      <br />
                      {selectedOrder.customerAddressSnapshot?.city}, {selectedOrder.customerAddressSnapshot?.state} - {selectedOrder.customerAddressSnapshot?.pincode}
                    </span>
                  </div>
                </div>
              </div>

              {/* Ready Made Products or Alteration Request Details */}
              {selectedOrder.orderType === OrderType.ready_made ? (
                <div className="space-y-4">
                  <h4 className="text-xs uppercase font-bold tracking-wider text-amber-500">Items Ordered</h4>
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="p-4 rounded-xl border border-neutral-900 bg-neutral-900/20 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-neutral-200">{item.product.name}</p>
                          {item.variant && (
                            <p className="text-xs text-neutral-500">
                              Variant: {item.variant.name} {item.variant.colorName ? `(${item.variant.colorName})` : ""}
                            </p>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-neutral-300">
                          ₹{item.unitPrice.toLocaleString()} × {item.quantity}
                        </p>
                      </div>

                      {/* Custom Measurements capture (if attached to item) */}
                      {item.measurementValues.length > 0 && (
                        <div className="pt-2 border-t border-neutral-900/50">
                          <p className="text-[11px] font-bold text-amber-500/80 mb-2 uppercase">Custom Sizes Submitted</p>
                          <div className="grid grid-cols-3 gap-2">
                            {item.measurementValues.map((mv) => (
                              <div key={mv.id} className="bg-neutral-950 p-2 rounded border border-neutral-900/80 text-xs">
                                <span className="text-neutral-500 block truncate" title={mv.fieldLabel}>{mv.fieldLabel}</span>
                                <span className="font-semibold text-neutral-200">
                                  {mv.valueNumber ?? mv.valueText} {mv.unit || ""}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                /* Alteration / Repair Custom Details */
                selectedOrder.serviceRequest && (
                  <div className="space-y-5">
                    <h4 className="text-xs uppercase font-bold tracking-wider text-amber-500">Alteration Details</h4>
                    <div className="p-5 rounded-xl border border-neutral-900 bg-neutral-900/20 space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="text-neutral-500 block">Garment Type</span>
                          <span className="font-semibold text-neutral-200 text-sm">{selectedOrder.serviceRequest.itemType}</span>
                        </div>
                        <div>
                          <span className="text-neutral-500 block">Specific Issue</span>
                          <span className="font-semibold text-neutral-200 text-sm">{selectedOrder.serviceRequest.issueType}</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-neutral-500 block mb-1">Detailed Description</span>
                          <p className="text-neutral-300 text-sm leading-relaxed p-3 rounded-lg bg-neutral-950 border border-neutral-900">
                            {selectedOrder.serviceRequest.description}
                          </p>
                        </div>
                      </div>

                      {/* Photos List */}
                      {selectedOrder.serviceRequest.photos.length > 0 && (
                        <div>
                          <span className="text-neutral-500 text-xs block mb-2">Uploaded Images</span>
                          <div className="flex flex-wrap gap-3">
                            {selectedOrder.serviceRequest.photos.map((photo) => (
                              <div
                                key={photo.id}
                                onClick={() => setLightboxImage(photo.mediaAsset.url)}
                                className="w-20 h-20 rounded-lg overflow-hidden border border-neutral-800 hover:border-amber-500/50 transition-all cursor-pointer bg-neutral-950 group relative"
                              >
                                <img
                                  src={photo.mediaAsset.url}
                                  alt={photo.mediaAsset.altText || "Alteration garment"}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Pricing Quote Sharing Form */}
                    {selectedOrder.status === OrderStatus.quote_pending && (
                      <form onSubmit={handleShareQuote} className="border border-amber-500/20 bg-amber-500/5 p-5 rounded-xl space-y-4">
                        <h4 className="text-xs uppercase font-bold tracking-wider text-amber-500 flex items-center gap-2">
                          💸 Estimate Price Quote
                        </h4>
                        <p className="text-xs text-neutral-400 leading-normal">
                          This request is pending a pricing quote. Enter the total alteration cost and notes to share with the customer.
                        </p>

                        <div className="grid grid-cols-3 gap-4">
                          <div className="col-span-1">
                            <label className="block text-xs text-neutral-400 mb-1">Quote Price (INR)</label>
                            <input
                              type="number"
                              required
                              min="1"
                              placeholder="1200"
                              value={quoteAmount}
                              onChange={(e) => setQuoteAmount(e.target.value === "" ? "" : Number(e.target.value))}
                              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-xs text-neutral-400 mb-1">Tailoring / Delivery Notes</label>
                            <input
                              type="text"
                              placeholder="Includes zipper swap and stitch alignment. Done in 3 days."
                              value={quoteNotes}
                              onChange={(e) => setQuoteNotes(e.target.value)}
                              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={submittingQuote}
                          className="w-full bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-2"
                        >
                          {submittingQuote ? "Sharing Quote..." : "Send Price Quote"}
                        </button>
                      </form>
                    )}
                  </div>
                )
              )}

              {/* Administrative Action / State Transition Selector */}
              <div className="space-y-4 border-t border-neutral-900 pt-6">
                <h4 className="text-xs uppercase font-bold tracking-wider text-amber-500">Update Order State</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Transition Status</label>
                    <select
                      value={selectedOrder.status}
                      disabled={updatingStatus}
                      onChange={(e) => handleUpdateStatus(e.target.value as OrderStatus)}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                    >
                      {Object.values(OrderStatus).map((status) => (
                        <option key={status} value={status}>
                          {status.replace(/_/g, " ").toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Cancellation Reason input */}
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Cancellation Reason (if Cancelled)</label>
                    <input
                      type="text"
                      placeholder="Garment damage too severe / out of area"
                      value={cancellationReason}
                      onChange={(e) => setCancellationReason(e.target.value)}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none disabled:opacity-50"
                      disabled={selectedOrder.status !== OrderStatus.cancelled}
                    />
                  </div>
                </div>
              </div>

              {/* Status Timeline History */}
              <div className="space-y-4 border-t border-neutral-900 pt-6">
                <h4 className="text-xs uppercase font-bold tracking-wider text-amber-500">Status History Timeline</h4>
                <div className="space-y-4">
                  {selectedOrder.statusHistory.map((history) => (
                    <div key={history.id} className="flex space-x-3 text-xs leading-normal">
                      <div className="flex flex-col items-center">
                        <div className="w-2.5 h-2.5 rounded-full bg-amber-500/70 border border-amber-500/40" />
                        <div className="w-px flex-1 bg-neutral-800 my-1" />
                      </div>
                      <div className="pb-2">
                        <p className="font-semibold text-neutral-200">
                          {history.newStatus.replace(/_/g, " ").toUpperCase()}
                        </p>
                        <p className="text-[10px] text-neutral-500">
                          {new Date(history.createdAt).toLocaleString("en-IN")} by {history.changedByUser?.fullName || "System"}
                        </p>
                        {history.changeReason && (
                          <p className="text-neutral-400 mt-1 italic">Reason: {history.changeReason}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* LIGHTBOX OVERLAY */}
      {/* ========================================== */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 animate-in fade-in duration-150 cursor-zoom-out"
        >
          <img src={lightboxImage} alt="Garment closeup" className="max-w-full max-h-[90vh] object-contain rounded-lg" />
        </div>
      )}

      {/* ========================================== */}
      {/* PRODUCT CREATION/EDIT MODAL */}
      {/* ========================================== */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="w-full max-w-3xl bg-neutral-950 border border-neutral-900 p-6 rounded-2xl shadow-2xl space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-neutral-900 pb-3">
              <h3 className="text-lg font-bold text-neutral-100">
                {editingProduct ? `Edit Product: ${editingProduct.name}` : "Create Catalog Product"}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-200 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                      setProductForm((prev) => ({ ...prev, name, slug: editingProduct ? prev.slug : slug }));
                    }}
                    placeholder="e.g. Slim Fit Linen Trousers"
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">URL Slug</label>
                  <input
                    type="text"
                    required
                    value={productForm.slug}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, slug: e.target.value }))}
                    placeholder="slim-fit-linen-trousers"
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Category</label>
                  <select
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, categoryId: e.target.value }))}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                  >
                    <option value="">No Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Measurement Template</label>
                  <select
                    value={productForm.templateId}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, templateId: e.target.value }))}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                  >
                    <option value="">No Template</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Pricing Type</label>
                  <select
                    value={productForm.pricingType}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, pricingType: e.target.value as any }))}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                  >
                    <option value={PricingType.fixed}>Fixed Price</option>
                    <option value={PricingType.range}>Range Estimate</option>
                    <option value={PricingType.quote_required}>Custom Quote Required</option>
                  </select>
                </div>

                {/* Conditional Pricing fields */}
                {productForm.pricingType === PricingType.fixed && (
                  <div>
                    <label className="block text-xs text-neutral-400 mb-1">Base Price (₹)</label>
                    <input
                      type="number"
                      required
                      value={productForm.basePrice}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, basePrice: Number(e.target.value) }))}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                    />
                  </div>
                )}

                {productForm.pricingType === PricingType.range && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-neutral-400 mb-1">Min Price (₹)</label>
                      <input
                        type="number"
                        required
                        value={productForm.minPrice}
                        onChange={(e) => setProductForm((prev) => ({ ...prev, minPrice: Number(e.target.value) }))}
                        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-neutral-400 mb-1">Max Price (₹)</label>
                      <input
                        type="number"
                        required
                        value={productForm.maxPrice}
                        onChange={(e) => setProductForm((prev) => ({ ...prev, maxPrice: Number(e.target.value) }))}
                        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {productForm.pricingType === PricingType.quote_required && <div />}

                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Delivery Day Estimate (Min)</label>
                  <input
                    type="number"
                    required
                    value={productForm.deliveryDaysMin}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, deliveryDaysMin: Number(e.target.value) }))}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Delivery Day Estimate (Max)</label>
                  <input
                    type="number"
                    required
                    value={productForm.deliveryDaysMax}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, deliveryDaysMax: Number(e.target.value) }))}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Status</label>
                  <select
                    value={productForm.status}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, status: e.target.value as any }))}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                  >
                    <option value={ProductStatus.draft}>Draft</option>
                    <option value={ProductStatus.active}>Active</option>
                    <option value={ProductStatus.archived}>Archived</option>
                  </select>
                </div>

                <div className="flex items-center space-x-4 pt-5">
                  <label className="flex items-center space-x-2 text-sm text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.isFeatured}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                      className="rounded border-neutral-800 bg-neutral-900 text-amber-500 focus:ring-0 w-4 h-4 cursor-pointer"
                    />
                    <span>Featured Product</span>
                  </label>

                  <div>
                    <label className="block text-[10px] text-neutral-500">Sort Order</label>
                    <input
                      type="number"
                      value={productForm.sortOrder}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) }))}
                      className="w-16 bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-1 text-xs text-neutral-200 focus:outline-none text-center"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-2 font-medium">Product Images</label>
                
                {/* Visual grid of current images */}
                {productForm.imageUrls.split(",").map(u => u.trim()).filter(Boolean).length > 0 && (
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {productForm.imageUrls
                      .split(",")
                      .map((url) => url.trim())
                      .filter((url) => url.length > 0)
                      .map((url, idx) => (
                        <div key={idx} className="relative aspect-square bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden group">
                          <img
                            src={url}
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "https://placehold.co/100x100/18181b/eab308?text=👗";
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="absolute top-1 right-1 bg-red-600/90 hover:bg-red-700 text-white rounded-full p-1 text-[10px] leading-none transition-colors shadow-md opacity-0 group-hover:opacity-100 focus:opacity-100"
                            title="Remove image"
                          >
                            ✕
                          </button>
                          <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-[9px] text-neutral-400 px-1 py-0.5 truncate text-center select-none">
                            {idx === 0 ? "Default (Cover)" : `Image ${idx + 1}`}
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {/* Upload tools */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* File Upload from PC */}
                  <div className="relative border border-dashed border-neutral-800 hover:border-amber-500/50 rounded-lg p-4 flex flex-col items-center justify-center bg-neutral-950 transition-colors cursor-pointer min-h-[90px]">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handleProductImageUpload(e.target.files[0]);
                        }
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      disabled={uploadingImage}
                    />
                    <div className="text-center space-y-1">
                      <div className="text-xl">📁</div>
                      <div className="text-xs text-neutral-300 font-medium">
                        {uploadingImage ? "Uploading..." : "Upload from PC"}
                      </div>
                      <div className="text-[9px] text-neutral-500">
                        JPEG, PNG, WEBP, GIF
                      </div>
                    </div>
                  </div>

                  {/* Add via URL */}
                  <div className="border border-neutral-800 rounded-lg p-3 bg-neutral-950 flex flex-col justify-between min-h-[90px]">
                    <span className="block text-[10px] text-neutral-500 uppercase tracking-wider mb-1 font-semibold select-none">Or Add Image by Link</span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={imageInputVal}
                        onChange={(e) => setImageInputVal(e.target.value)}
                        placeholder="https://example.com/image.jpg"
                        className="flex-1 bg-neutral-900 border border-neutral-800 rounded-md px-2 py-1 text-xs text-neutral-200 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddImageUrl}
                        className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-md px-3 py-1 text-xs font-semibold border border-neutral-700 transition-colors"
                      >
                        Add
                      </button>
                    </div>
                    <span className="block text-[9px] text-neutral-500 mt-1 leading-snug select-none">
                      Relative uploads are recommended to avoid Next.js domain loading issues.
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Short Description</label>
                <input
                  type="text"
                  value={productForm.shortDescription}
                  onChange={(e) => setProductForm((prev) => ({ ...prev, shortDescription: e.target.value }))}
                  placeholder="e.g. Crafted in lightweight linen, perfect for warm summers."
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-1">Product Description</label>
                <textarea
                  value={productForm.description}
                  onChange={(e) => setProductForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Detailed layout of fabric specs, styling fits, care guidelines, etc."
                  rows={3}
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 focus:outline-none resize-none"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-neutral-900">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 border border-neutral-800 hover:bg-neutral-900 rounded-xl text-xs text-neutral-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold px-5 py-2 rounded-xl text-xs transition-colors flex items-center justify-center gap-2"
                >
                  {savingProduct ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* MEASUREMENT TEMPLATE FIELDS MANAGER MODAL */}
      {/* ========================================== */}
      {isTemplateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="w-full max-w-4xl bg-neutral-950 border border-neutral-900 p-6 rounded-2xl shadow-2xl space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-neutral-900 pb-3">
              <h3 className="text-lg font-bold text-neutral-100">
                Fields Manager: {templateForm.name} ({templateForm.unit})
              </h3>
              <button
                onClick={() => setIsTemplateModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-200 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleTemplateSubmit} className="space-y-4">
              <p className="text-xs text-neutral-400 leading-normal">
                Define the size/measurement questions that users fill out for this template slug <code>{templateForm.slug}</code>.
              </p>

              {/* Dynamic Fields List */}
              <div className="max-h-[50vh] overflow-y-auto pr-2 space-y-3">
                {templateForm.fields.length === 0 ? (
                  <p className="text-center text-neutral-600 text-xs py-8 bg-neutral-900/10 border border-dashed border-neutral-900 rounded-xl">
                    No measurement fields defined yet. Click &quot;Add Field&quot; below to start.
                  </p>
                ) : (
                  templateForm.fields.map((field, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 bg-neutral-900/30 border border-neutral-900 rounded-xl items-center"
                    >
                      <div className="md:col-span-3">
                        <label className="block text-[10px] text-neutral-500 mb-0.5">Label (User Visible)</label>
                        <input
                          type="text"
                          required
                          value={field.fieldLabel}
                          onChange={(e) => {
                            const val = e.target.value;
                            const key = val.toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/(^-|-$)/g, "");
                            handleFieldChange(index, "fieldLabel", val);
                            handleFieldChange(index, "fieldKey", key);
                          }}
                          placeholder="e.g. Chest Size"
                          className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-[10px] text-neutral-500 mb-0.5">Key (Schema DB)</label>
                        <input
                          type="text"
                          required
                          value={field.fieldKey}
                          onChange={(e) => handleFieldChange(index, "fieldKey", e.target.value)}
                          placeholder="e.g. chest"
                          className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none font-mono"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-[10px] text-neutral-500 mb-0.5">Field Type</label>
                        <select
                          value={field.fieldType}
                          onChange={(e) => handleFieldChange(index, "fieldType", e.target.value as any)}
                          className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none"
                        >
                          <option value={MeasurementFieldType.number}>Decimal Number</option>
                          <option value={MeasurementFieldType.select}>Option Select</option>
                          <option value={MeasurementFieldType.text}>General Text</option>
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-[10px] text-neutral-500 mb-0.5">Limits (Min-Max)</label>
                        <div className="grid grid-cols-2 gap-1">
                          <input
                            type="number"
                            placeholder="Min"
                            value={field.minValue ?? ""}
                            onChange={(e) => handleFieldChange(index, "minValue", e.target.value === "" ? null : Number(e.target.value))}
                            className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-1.5 py-1.5 text-xs text-neutral-200 focus:outline-none text-center"
                          />
                          <input
                            type="number"
                            placeholder="Max"
                            value={field.maxValue ?? ""}
                            onChange={(e) => handleFieldChange(index, "maxValue", e.target.value === "" ? null : Number(e.target.value))}
                            className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-1.5 py-1.5 text-xs text-neutral-200 focus:outline-none text-center"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-2 flex items-center space-x-2 pt-4 justify-around">
                        <label className="flex items-center space-x-1 text-xs text-neutral-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={field.isRequired}
                            onChange={(e) => handleFieldChange(index, "isRequired", e.target.checked)}
                            className="rounded border-neutral-850 bg-neutral-950 text-amber-500 w-3.5 h-3.5 cursor-pointer"
                          />
                          <span>Required</span>
                        </label>
                      </div>

                      <div className="md:col-span-1 text-right pt-4">
                        <button
                          type="button"
                          onClick={() => handleRemoveField(index)}
                          className="text-rose-500 hover:text-rose-400 text-xs font-semibold p-1 cursor-pointer"
                          title="Remove Field"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-neutral-900">
                <button
                  type="button"
                  onClick={handleAddField}
                  className="border border-neutral-800 hover:bg-neutral-900 text-neutral-300 font-semibold px-4 py-2 rounded-xl text-xs transition-colors flex items-center gap-1.5"
                >
                  ➕ Add Field
                </button>

                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={() => setIsTemplateModalOpen(false)}
                    className="px-4 py-2 border border-neutral-800 hover:bg-neutral-900 rounded-xl text-xs text-neutral-300 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingTemplate}
                    className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold px-5 py-2 rounded-xl text-xs transition-colors flex items-center justify-center gap-2"
                  >
                    {savingTemplate ? "Saving..." : "Save Template Fields"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      {activeTab === "alterations" && (
        <AdminAlterationsTab 
          orders={orders} 
          onUpdateOrder={(updatedOrder) => {
            setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
            refreshLogs();
          }} 
        />
      )}
      {activeTab === "custom_designs" && (
        <AdminCustomDesignsTab 
          orders={orders} 
          onUpdateOrder={(updatedOrder) => {
            setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
            refreshLogs();
          }} 
        />
      )}
      {activeTab === "referrals" && (
        <AdminReferralsTab />
      )}
    </div>
  );
}
