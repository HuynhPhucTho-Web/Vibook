import React, { useState, useEffect, useContext } from "react";
import { Link } from "react-router-dom";
import {
  Pencil,
  Trash2,
  Package,
  MousePointerClick,
  Eye,
  ExternalLink,
} from "lucide-react";
import { collection, getDocs, query, where, deleteDoc, doc } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { toast } from "react-toastify";
import { db } from "../../components/firebase";
import { ThemeContext } from "../../context/ThemeContext";
import { confirmDialog } from "../../utils/confirmDialog";
import { getPlatformInfo, formatVND } from "../../utils/affiliate";
import PageHeaderBanner from "../../components/PageHeaderBanner";
import AddButton from "../../components/common/AddButton";
import { getOptimizedCloudinaryUrl } from "../../utils/cloudinary";

const SellerPage = () => {
  const { theme } = useContext(ThemeContext);
  const isLight = theme === "light";
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        loadSellerProducts(currentUser.uid);
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const loadSellerProducts = async (sellerId) => {
    try {
      const pQuery = query(collection(db, "Products"), where("sellerId", "==", sellerId));
      const pSnap = await getDocs(pQuery);
      setProducts(pSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.error("Error loading seller products:", error);
      toast.error("Không thể tải dữ liệu sản phẩm");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    const ok = await confirmDialog("Bạn có chắc muốn xóa sản phẩm này?", {
      confirmText: "Xóa",
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, "Products", id));
      setProducts((prev) => prev.filter((p) => p.id !== id));
      toast.success("Đã xóa sản phẩm");
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Không thể xóa sản phẩm");
    }
  };

  const totalClicks = products.reduce((sum, p) => sum + (Number(p.clickCount) || 0), 0);
  const activeCount = products.filter((p) => p.status !== "inactive" && p.status !== "hidden").length;

  const surfaceCard = isLight
    ? "bg-white border-slate-200/80 text-slate-900"
    : "bg-[#1a1b22] border-[#2e2d39] text-[#e3e1ec]";
  const subtleText = isLight ? "text-slate-500" : "text-[#a3a0b2]";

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
        backTo="/market"
        icon={Package}
        title="Kênh sản phẩm tiếp thị"
        subtitle="SELLER HUB"
        badge={`(${products.length})`}
      >
        <AddButton to="/manage-products?new=1" title="Thêm sản phẩm mới" />
      </PageHeaderBanner>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className={`rounded-xl border p-4 flex items-center gap-3.5 ${surfaceCard}`}>
          <div className="p-2.5 rounded-lg bg-[#8e54e9]/10 text-[#8e54e9]">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className={`text-xs ${subtleText}`}>Sản phẩm đã đăng</div>
            <div className={`text-2xl font-bold tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>
              {products.length}
            </div>
          </div>
        </div>

        <div className={`rounded-xl border p-4 flex items-center gap-3.5 ${surfaceCard}`}>
          <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <div className={`text-xs ${subtleText}`}>Đang hiển thị</div>
            <div className={`text-2xl font-bold tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>
              {activeCount}
            </div>
          </div>
        </div>

        <div className={`rounded-xl border p-4 flex items-center gap-3.5 ${surfaceCard}`}>
          <div className="p-2.5 rounded-lg bg-[#ee4d2d]/10 text-[#ee4d2d]">
            <MousePointerClick className="w-5 h-5" />
          </div>
          <div>
            <div className={`text-xs ${subtleText}`}>Tổng lượt click</div>
            <div className={`text-2xl font-bold tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>
              {totalClicks.toLocaleString("vi-VN")}
            </div>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCard}`}>
        <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-[#2e2d39] flex items-center justify-between">
          <h2 className={`text-sm font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
            Danh sách sản phẩm của bạn
          </h2>
          <Link
            to="/manage-products"
            className="text-xs font-medium text-[#8e54e9] hover:underline"
          >
            Mở trình quản lý đầy đủ
          </Link>
        </div>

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
                <th className="py-3 px-3">Giá (VNĐ)</th>
                <th className="py-3 px-3 text-right">Lượt click</th>
                <th className="py-3 px-3">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#2e2d39]">
              {products.length === 0 ? (
                <tr>
                  <td colSpan="6" className={`py-12 px-4 text-center text-sm ${subtleText}`}>
                    Chưa có sản phẩm nào.{" "}
                    <Link to="/manage-products?new=1" className="text-[#8e54e9] font-medium hover:underline">
                      Đăng ngay
                    </Link>
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const platform = getPlatformInfo(p.platform);
                  return (
                    <tr
                      key={p.id}
                      className={isLight ? "hover:bg-slate-50/70" : "hover:bg-[#23242e]/60"}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <img
                            src={
                              p.imageUrl
                                ? getOptimizedCloudinaryUrl(p.imageUrl, 120)
                                : "https://via.placeholder.com/80?text=No+Img"
                            }
                            alt={p.name}
                            className={`w-11 h-11 rounded-lg object-cover border flex-shrink-0 ${
                              isLight ? "border-slate-200" : "border-[#2e2d39]"
                            }`}
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/product/${p.id}`}
                              className={`text-sm font-semibold hover:text-[#8e54e9] truncate block max-w-[240px] ${
                                isLight ? "text-slate-900" : "text-white"
                              }`}
                            >
                              {p.name}
                            </Link>
                            <span className={`text-[11px] ${subtleText}`}>
                              {p.category || "Khác"}
                            </span>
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
                      <td
                        className={`py-3 px-3 text-sm font-semibold tabular-nums whitespace-nowrap ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}
                      >
                        {formatVND(p.price)}
                      </td>
                      <td className={`py-3 px-3 text-sm text-right tabular-nums whitespace-nowrap ${subtleText}`}>
                        {(Number(p.clickCount) || 0).toLocaleString("vi-VN")}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 text-[11px] font-medium rounded-full ${
                            p.status === "inactive"
                              ? isLight
                                ? "bg-slate-100 text-slate-600"
                                : "bg-[#242530] text-[#8d89a0]"
                              : isLight
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {p.status === "inactive" ? "Tạm ẩn" : "Đang hiện"}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {p.affiliateUrl && (
                            <a
                              href={p.affiliateUrl}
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
                          <Link
                            to={`/manage-products?edit=${p.id}`}
                            title="Sửa"
                            className={`p-1.5 rounded-lg transition-colors ${
                              isLight
                                ? "text-slate-500 hover:bg-purple-50 hover:text-[#8e54e9]"
                                : "text-[#a3a0b2] hover:bg-purple-500/15 hover:text-[#d5baff]"
                            }`}
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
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
    </div>
  );
};

export default SellerPage;
