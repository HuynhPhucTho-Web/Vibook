import React, { useState, useEffect, useContext } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Pencil,
  Trash2,
  Upload,
  ExternalLink,
  X,
  MousePointerClick,
  Package,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
} from "lucide-react";
import {
  collection,
  getDocs,
  query,
  where,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { toast } from "react-toastify";
import { db } from "../firebase";
import { ThemeContext } from "../../context/ThemeContext";
import { confirmDialog } from "../../utils/confirmDialog";
import {
  AFFILIATE_PLATFORMS,
  PRODUCT_CATEGORIES,
  getPlatformInfo,
  formatVND,
  isValidHttpUrl,
} from "../../utils/affiliate";
import { getOptimizedCloudinaryUrl } from "../../utils/cloudinary";
import PageHeaderBanner from "../PageHeaderBanner";
import AddButton from "../common/AddButton";

const EMPTY_FORM = {
  name: "",
  description: "",
  price: "",
  originalPrice: "",
  category: "Sách",
  platform: "shopee",
  affiliateUrl: "",
  badge: "",
  imageUrl: "",
  imageUrls: [],
  status: "active",
};

const ManageProducts = () => {
  const { theme } = useContext(ThemeContext);
  const isLight = theme === "light";
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [user, setUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [previewLightboxIdx, setPreviewLightboxIdx] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        loadProducts(currentUser.uid);
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (searchParams.get("new") === "1" && user) {
      resetForm();
      setShowForm(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, user, setSearchParams]);

  useEffect(() => {
    const editId = searchParams.get("edit");
    if (editId && user && products.length > 0) {
      const target = products.find((p) => p.id === editId);
      if (target) {
        handleEdit(target);
        setSearchParams({}, { replace: true });
      }
    }
  }, [searchParams, user, products, setSearchParams]);

  const loadProducts = async (sellerId) => {
    try {
      const q = query(collection(db, "Products"), where("sellerId", "==", sellerId));
      const snapshot = await getDocs(q);
      const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setProducts(list);
    } catch (error) {
      console.error("Error loading products:", error);
      toast.error("Không thể tải danh sách sản phẩm");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (previewLightboxIdx === null) return;
    const list = formData.imageUrls || [];
    const onKeyDown = (e) => {
      if (e.key === "Escape") setPreviewLightboxIdx(null);
      if (e.key === "ArrowRight" && list.length > 1) {
        setPreviewLightboxIdx((prev) => (prev + 1) % list.length);
      }
      if (e.key === "ArrowLeft" && list.length > 1) {
        setPreviewLightboxIdx((prev) => (prev - 1 + list.length) % list.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewLightboxIdx, formData.imageUrls]);

  const uploadToCloudinary = async (file) => {
    setUploadingImage(true);
    try {
      const cloudName = import.meta.env.VITE_REACT_APP_CLOUDINARY_CLOUD_NAME;
      const uploadPreset = import.meta.env.VITE_REACT_APP_CLOUDINARY_UPLOAD_PRESET;
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", uploadPreset);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: fd }
      );
      if (!response.ok) throw new Error("Upload failed");
      const data = await response.json();
      return data.secure_url;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFilesSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const validFiles = files.filter((f) => f.size <= 5 * 1024 * 1024);
    if (validFiles.length < files.length) {
      toast.warning("Một số ảnh vượt quá 5MB đã được bỏ qua");
    }
    try {
      const uploaded = [];
      for (const file of validFiles) {
        const url = await uploadToCloudinary(file);
        if (url) uploaded.push(url);
      }
      if (uploaded.length > 0) {
        setFormData((prev) => {
          const nextUrls = [...(prev.imageUrls || []), ...uploaded].slice(0, 15);
          return {
            ...prev,
            imageUrls: nextUrls,
            imageUrl: nextUrls[0] || "",
          };
        });
        toast.success(`Đã tải ${uploaded.length} ảnh`);
      }
    } catch {
      toast.error("Không thể tải ảnh lên");
    } finally {
      e.target.value = "";
    }
  };

  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    if (!isValidHttpUrl(url)) {
      toast.error("Vui lòng nhập URL ảnh hợp lệ (https://...)");
      return;
    }
    setFormData((prev) => {
      const current = Array.isArray(prev.imageUrls) ? prev.imageUrls : [];
      if (current.includes(url)) {
        toast.info("Ảnh này đã có trong danh sách");
        return prev;
      }
      if (current.length >= 15) {
        toast.warning("Tối đa 15 ảnh cho mỗi sản phẩm");
        return prev;
      }
      const nextUrls = [...current, url];
      return {
        ...prev,
        imageUrls: nextUrls,
        imageUrl: nextUrls[0] || "",
      };
    });
    setImageUrlInput("");
  };

  const handleRemoveImage = (idx) => {
    setFormData((prev) => {
      const nextUrls = (prev.imageUrls || []).filter((_, i) => i !== idx);
      return {
        ...prev,
        imageUrls: nextUrls,
        imageUrl: nextUrls[0] || "",
      };
    });
    setPreviewLightboxIdx(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setImageUrlInput("");
    setPreviewLightboxIdx(null);
    setEditingProduct(null);
  };

  const handleEdit = (product) => {
    const existingList = [];
    if (product.imageUrl) existingList.push(product.imageUrl);
    if (Array.isArray(product.imageUrls)) {
      product.imageUrls.forEach((u) => {
        if (u && !existingList.includes(u)) existingList.push(u);
      });
    }
    setEditingProduct(product);
    setFormData({
      name: product.name || "",
      description: product.description || "",
      price: product.price?.toString() || "",
      originalPrice: product.originalPrice?.toString() || "",
      category: product.category || "Sách",
      platform: product.platform || "shopee",
      affiliateUrl: product.affiliateUrl || "",
      badge: product.badge || "",
      imageUrl: existingList[0] || "",
      imageUrls: existingList,
      status: product.status || "active",
    });
    setImageUrlInput("");
    setPreviewLightboxIdx(null);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;

    if (!isValidHttpUrl(formData.affiliateUrl)) {
      toast.error("Vui lòng nhập liên kết sản phẩm hợp lệ (bắt đầu bằng https://)");
      return;
    }

    const priceNum = Number(formData.price);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      toast.error("Vui lòng nhập giá bán hợp lệ (VNĐ)");
      return;
    }

    const origNum = formData.originalPrice ? Number(formData.originalPrice) : 0;

    setSaving(true);
    try {
      const gallerySet = [];
      (formData.imageUrls || []).forEach((u) => {
        if (u && !gallerySet.includes(u)) gallerySet.push(u);
      });
      const imageUrl = gallerySet[0] || "";

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: Math.round(priceNum),
        originalPrice: Number.isFinite(origNum) && origNum > priceNum ? Math.round(origNum) : 0,
        category: formData.category || "Khác",
        platform: formData.platform || "shopee",
        affiliateUrl: formData.affiliateUrl.trim(),
        badge: formData.badge.trim(),
        imageUrl,
        imageUrls: gallerySet,
        status: formData.status || "active",
        productType: "affiliate",
        sellerId: user.uid,
        updatedAt: new Date(),
      };

      if (editingProduct) {
        await updateDoc(doc(db, "Products", editingProduct.id), payload);
        setProducts((prev) =>
          prev.map((p) => (p.id === editingProduct.id ? { ...p, ...payload } : p))
        );
        toast.success("Đã cập nhật sản phẩm");
      } else {
        payload.createdAt = new Date();
        payload.clickCount = 0;
        const docRef = await addDoc(collection(db, "Products"), payload);
        setProducts((prev) => [{ id: docRef.id, ...payload }, ...prev]);
        toast.success("Đã đăng sản phẩm tiếp thị liên kết");
      }

      setShowForm(false);
      resetForm();
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Không thể lưu sản phẩm, vui lòng thử lại");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (productId) => {
    const ok = await confirmDialog("Bạn có chắc chắn muốn xóa sản phẩm này?", {
      confirmText: "Xóa",
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, "Products", productId));
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      toast.success("Đã xóa sản phẩm");
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Không thể xóa sản phẩm");
    }
  };

  const totalClicks = products.reduce((sum, p) => sum + (Number(p.clickCount) || 0), 0);

  const surfaceCard = isLight
    ? "bg-white border-slate-200/80 text-slate-900"
    : "bg-[#1a1b22] border-[#2e2d39] text-[#e3e1ec]";
  const subtleText = isLight ? "text-slate-500" : "text-[#a3a0b2]";
  const inputClass = isLight
    ? "w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#8e54e9]"
    : "w-full px-3 py-2 text-sm rounded-lg border border-[#34343c] bg-[#12131a] text-[#e3e1ec] placeholder:text-[#7e7a8f] focus:outline-none focus:border-[#8e54e9]";
  const labelClass = `block text-xs font-medium mb-1.5 ${
    isLight ? "text-slate-700" : "text-[#cdc3d6]"
  }`;

  if (loading) {
    return (
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16 text-center">
        <p className={`text-sm ${subtleText}`}>Đang tải dữ liệu...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Unified Page Header Banner */}
      <PageHeaderBanner
        backTo="/seller-dashboard"
        icon={Package}
        title="Quản lý sản phẩm"
        subtitle="AFFILIATE MANAGER"
        badge={`(${products.length})`}
      >
        <AddButton
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          title="Thêm sản phẩm mới"
        />
      </PageHeaderBanner>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6 max-w-md">
        <div className={`rounded-xl border p-4 flex items-center gap-3 ${surfaceCard}`}>
          <div className="p-2.5 rounded-lg bg-[#8e54e9]/10 text-[#8e54e9]">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className={`text-xs ${subtleText}`}>Sản phẩm đã đăng</div>
            <div className={`text-xl font-bold tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>
              {products.length}
            </div>
          </div>
        </div>

        <div className={`rounded-xl border p-4 flex items-center gap-3 ${surfaceCard}`}>
          <div className="p-2.5 rounded-lg bg-[#ee4d2d]/10 text-[#ee4d2d]">
            <MousePointerClick className="w-5 h-5" />
          </div>
          <div>
            <div className={`text-xs ${subtleText}`}>Tổng lượt click</div>
            <div className={`text-xl font-bold tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>
              {totalClicks.toLocaleString("vi-VN")}
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCard}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className={`text-[11px] font-semibold uppercase tracking-wider border-b ${
                  isLight
                    ? "bg-slate-50 text-slate-500 border-slate-200/80"
                    : "bg-[#12131a] text-[#8d89a0] border-[#2e2d39]"
                }`}
              >
                <th className="py-3 px-4">Sản phẩm</th>
                <th className="py-3 px-3">Sàn</th>
                <th className="py-3 px-3">Danh mục</th>
                <th className="py-3 px-3">Giá (VNĐ)</th>
                <th className="py-3 px-3 text-right">Lượt click</th>
                <th className="py-3 px-3">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#2e2d39]">
              {products.length === 0 ? (
                <tr>
                  <td colSpan="7" className={`py-12 px-4 text-center text-sm ${subtleText}`}>
                    Bạn chưa đăng sản phẩm nào. Nhấn <strong>Thêm sản phẩm mới</strong> để bắt đầu.
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const platform = getPlatformInfo(product.platform);
                  return (
                    <tr
                      key={product.id}
                      className={isLight ? "hover:bg-slate-50/70" : "hover:bg-[#23242e]/60"}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <img
                            src={
                              product.imageUrl
                                ? getOptimizedCloudinaryUrl(product.imageUrl, 120)
                                : "https://via.placeholder.com/80?text=No+Img"
                            }
                            alt={product.name}
                            className={`w-11 h-11 rounded-lg object-cover border flex-shrink-0 ${
                              isLight ? "border-slate-200" : "border-[#2e2d39]"
                            }`}
                          />
                          <div className="min-w-0">
                            <div
                              className={`text-sm font-semibold truncate max-w-[240px] ${
                                isLight ? "text-slate-900" : "text-white"
                              }`}
                            >
                              {product.name}
                            </div>
                            <div className={`text-xs truncate max-w-[240px] ${subtleText}`}>
                              {product.affiliateUrl || "Chưa gắn link"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 text-[11px] font-medium rounded border ${platform.badgeClass}`}
                        >
                          {platform.label}
                        </span>
                      </td>
                      <td className={`py-3 px-3 text-xs whitespace-nowrap ${subtleText}`}>
                        {product.category || "Khác"}
                      </td>
                      <td
                        className={`py-3 px-3 text-sm font-semibold tabular-nums whitespace-nowrap ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}
                      >
                        {formatVND(product.price)}
                      </td>
                      <td
                        className={`py-3 px-3 text-sm text-right tabular-nums whitespace-nowrap ${subtleText}`}
                      >
                        {(Number(product.clickCount) || 0).toLocaleString("vi-VN")}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 text-[11px] font-medium rounded-full ${
                            product.status === "inactive"
                              ? isLight
                                ? "bg-slate-100 text-slate-600"
                                : "bg-[#242530] text-[#8d89a0]"
                              : isLight
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {product.status === "inactive" ? "Tạm ẩn" : "Đang hiện"}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {product.affiliateUrl && (
                            <a
                              href={product.affiliateUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Mở liên kết"
                              className={`p-1.5 rounded-lg transition-colors ${
                                isLight
                                  ? "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                  : "text-[#a3a0b2] hover:bg-[#2a2b37] hover:text-white"
                              }`}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleEdit(product)}
                            title="Sửa"
                            className={`p-1.5 rounded-lg transition-colors ${
                              isLight
                                ? "text-slate-500 hover:bg-purple-50 hover:text-[#8e54e9]"
                                : "text-[#a3a0b2] hover:bg-purple-500/15 hover:text-[#d5baff]"
                            }`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product.id)}
                            title="Xóa"
                            className={`p-1.5 rounded-lg transition-colors ${
                              isLight
                                ? "text-slate-500 hover:bg-red-50 hover:text-red-600"
                                : "text-[#a3a0b2] hover:bg-red-500/15 hover:text-red-400"
                            }`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form */}
      {showForm && (
        <div
          className="fixed inset-0 z-[1150] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => !saving && setShowForm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl rounded-xl border shadow-2xl flex flex-col max-h-[90vh] overflow-hidden ${surfaceCard}`}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/80 dark:border-[#2e2d39]">
              <div>
                <h2
                  className={`text-base font-bold ${
                    isLight ? "text-slate-900" : "text-white"
                  }`}
                >
                  {editingProduct ? "Cập nhật sản phẩm" : "Thêm sản phẩm tiếp thị"}
                </h2>
                <p className={`text-xs ${subtleText}`}>
                  Điền thông tin và dán link Shopee hoặc sàn thương mại điện tử
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className={`p-1.5 rounded-lg transition-colors ${
                  isLight ? "hover:bg-slate-100 text-slate-500" : "hover:bg-[#23242e] text-[#a3a0b2]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 space-y-4 overflow-y-auto">
                <div>
                  <label className={labelClass}>Tên sản phẩm *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Ví dụ: Sách Nhà Giả Kim - Bản tái bản mới"
                    className={inputClass}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-1">
                    <label className={labelClass}>Nền tảng *</label>
                    <select
                      name="platform"
                      value={formData.platform}
                      onChange={handleInputChange}
                      className={inputClass}
                    >
                      {AFFILIATE_PLATFORMS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass}>Link tiếp thị liên kết *</label>
                    <input
                      type="url"
                      name="affiliateUrl"
                      value={formData.affiliateUrl}
                      onChange={handleInputChange}
                      placeholder="https://s.shopee.vn/..."
                      className={inputClass}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Giá bán (VNĐ) *</label>
                    <input
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleInputChange}
                      placeholder="79000"
                      min="1"
                      className={inputClass}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Giá gốc (tùy chọn)</label>
                    <input
                      type="number"
                      name="originalPrice"
                      value={formData.originalPrice}
                      onChange={handleInputChange}
                      placeholder="109000"
                      min="0"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={labelClass}>Danh mục</label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className={inputClass}
                    >
                      {PRODUCT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Nhãn (tùy chọn)</label>
                    <input
                      type="text"
                      name="badge"
                      value={formData.badge}
                      onChange={handleInputChange}
                      placeholder="Deal hời, Đề xuất..."
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Trạng thái</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className={inputClass}
                    >
                      <option value="active">Đang hiện</option>
                      <option value="inactive">Tạm ẩn</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Mô tả ngắn</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows="3"
                    placeholder="Lý do bạn đề xuất sản phẩm này, điểm nổi bật..."
                    className={inputClass}
                  />
                </div>

                {/* Unified product images list */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className={`${labelClass} mb-0`}>
                      Hình ảnh sản phẩm ({(formData.imageUrls || []).length}/15)
                    </label>
                    <input
                      type="file"
                      id="product-images-upload"
                      hidden
                      multiple
                      accept="image/*"
                      onChange={handleFilesSelect}
                    />
                    <label
                      htmlFor="product-images-upload"
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                        isLight
                          ? "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                          : "bg-white/5 border-white/15 text-[#e3e1ec] hover:bg-white/10"
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingImage ? "Đang tải..." : "Tải ảnh lên"}
                    </label>
                  </div>

                  {/* Paste image URL */}
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                      placeholder="Dán link ảnh (https://...) rồi bấm Thêm"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#8e54e9] hover:bg-[#7c43d6] text-white whitespace-nowrap flex-shrink-0 cursor-pointer"
                    >
                      Thêm
                    </button>
                  </div>

                  {/* Preview grid — click any image to zoom */}
                  {(formData.imageUrls || []).length > 0 ? (
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 pt-1">
                      {(formData.imageUrls || []).map((url, idx) => (
                        <div key={`${url}-${idx}`} className="relative group aspect-square">
                          <button
                            type="button"
                            onClick={() => setPreviewLightboxIdx(idx)}
                            title="Nhấn để xem lớn"
                            className={`w-full h-full rounded-lg overflow-hidden border block cursor-zoom-in ${
                              isLight
                                ? "border-slate-200 hover:border-[#8e54e9]"
                                : "border-white/15 hover:border-[#8e54e9]"
                            }`}
                          >
                            <img
                              src={url}
                              alt={`Ảnh ${idx + 1}`}
                              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                            <span className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white pointer-events-none">
                              <ZoomIn className="w-4 h-4" />
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveImage(idx);
                            }}
                            aria-label="Xóa ảnh"
                            title="Xóa ảnh"
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-sm cursor-pointer z-10"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className={`text-xs ${subtleText}`}>
                      Chưa có ảnh nào. Bạn có thể chọn nhiều ảnh từ máy hoặc dán URL ảnh.
                    </p>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200/80 dark:border-[#2e2d39]">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isLight
                      ? "text-slate-600 hover:bg-slate-100"
                      : "text-[#a3a0b2] hover:bg-[#23242e]"
                  }`}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#8e54e9] hover:bg-[#7c43d6] text-white transition-colors disabled:opacity-60"
                >
                  {saving
                    ? "Đang lưu..."
                    : editingProduct
                    ? "Lưu thay đổi"
                    : "Đăng sản phẩm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Lightbox preview for product images */}
      {previewLightboxIdx !== null && formData.imageUrls?.[previewLightboxIdx] && (
        <div
          className="fixed inset-0 z-[1300] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewLightboxIdx(null)}
            aria-label="Đóng xem ảnh"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {formData.imageUrls.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPreviewLightboxIdx(
                    (prev) => (prev - 1 + formData.imageUrls.length) % formData.imageUrls.length
                  );
                }}
                aria-label="Ảnh trước"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPreviewLightboxIdx((prev) => (prev + 1) % formData.imageUrls.length);
                }}
                aria-label="Ảnh tiếp theo"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl max-h-[85vh] flex flex-col items-center gap-2"
          >
            <img
              src={formData.imageUrls[previewLightboxIdx]}
              alt={`Xem lớn ảnh ${previewLightboxIdx + 1}`}
              className="max-h-[78vh] max-w-full object-contain rounded-xl"
            />
            <span className="text-xs text-white/80 tabular-nums">
              {previewLightboxIdx + 1} / {formData.imageUrls.length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageProducts;
