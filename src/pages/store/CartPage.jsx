import React, { useContext } from "react";
import { Link } from "react-router-dom";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ShoppingCart,
  ExternalLink,
  Info,
} from "lucide-react";
import { useCart } from "../../context/CartContext";
import { ThemeContext } from "../../context/ThemeContext";
import { confirmDialog } from "../../utils/confirmDialog";
import PageHeaderBanner from "../../components/PageHeaderBanner";
import {
  getPlatformInfo,
  formatVND,
  trackAffiliateClick,
} from "../../utils/affiliate";
import { getOptimizedCloudinaryUrl } from "../../utils/cloudinary";

const CartPage = () => {
  const { theme } = useContext(ThemeContext);
  const { cart, updateQuantity, removeFromCart, getTotalPrice, loading } =
    useCart();
  const isLight = theme === "light";

  const cartItems = cart || [];
  const subtotal = getTotalPrice ? getTotalPrice() : 0;

  const surfaceCard = isLight
    ? "bg-white border-slate-200/80 text-slate-900"
    : "bg-[#1a1b22] border-[#2e2d39] text-[#e3e1ec]";
  const subtleText = isLight ? "text-slate-500" : "text-[#a3a0b2]";

  const handleRemoveItem = async (id) => {
    const ok = await confirmDialog("Xóa sản phẩm này khỏi giỏ hàng?", {
      confirmText: "Xóa",
    });
    if (ok) {
      removeFromCart(id);
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16 text-center">
        <p className={`text-sm ${subtleText}`}>Đang tải giỏ hàng...</p>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div
          className={`max-w-md mx-auto rounded-xl border p-10 text-center ${surfaceCard}`}
        >
          <div
            className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 ${
              isLight ? "bg-slate-100 text-slate-400" : "bg-[#242530] text-[#8d89a0]"
            }`}
          >
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h2
            className={`text-lg font-bold mb-1.5 ${
              isLight ? "text-slate-900" : "text-white"
            }`}
          >
            Giỏ hàng đang trống
          </h2>
          <p className={`text-sm mb-6 ${subtleText}`}>
            Lưu các sản phẩm bạn quan tâm để dễ so sánh và mở mua sau.
          </p>
          <Link
            to="/market"
            className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-lg text-sm font-semibold bg-[#8e54e9] hover:bg-[#7c43d6] text-white transition-colors"
          >
            Khám phá cửa hàng
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Unified Page Header Banner with back arrow before icon */}
      <PageHeaderBanner
        backTo="/market"
        icon={ShoppingCart}
        title="Giỏ hàng"
        subtitle="MARKET HUB"
        badge={`(${cartItems.length})`}
      />

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Cart items */}
        <div className="flex-1 space-y-3">
          {cartItems.map((item) => {
            const platform = getPlatformInfo(item.platform);
            const hasAffiliateUrl = Boolean(item.affiliateUrl);

            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 flex gap-4 transition-colors ${surfaceCard}`}
              >
                <Link
                  to={`/product/${item.id}`}
                  className={`w-24 h-24 rounded-lg overflow-hidden flex-shrink-0 border ${
                    isLight
                      ? "bg-slate-50 border-slate-100"
                      : "bg-[#12131a] border-[#2e2d39]"
                  }`}
                >
                  <img
                    src={
                      item.imageUrl
                        ? getOptimizedCloudinaryUrl(item.imageUrl, 240)
                        : "https://via.placeholder.com/200?text=No+Image"
                    }
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`px-2 py-0.5 text-[10.5px] font-medium rounded border ${platform.badgeClass}`}
                        >
                          {platform.label}
                        </span>
                        {item.category && (
                          <span className={`text-[11px] ${subtleText}`}>
                            {item.category}
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/product/${item.id}`}
                        className={`text-sm sm:text-base font-semibold line-clamp-1 hover:text-[#8e54e9] transition-colors ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}
                      >
                        {item.name}
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={`Xóa ${item.name}`}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isLight
                          ? "text-slate-400 hover:text-red-600 hover:bg-red-50"
                          : "text-[#8d89a0] hover:text-red-400 hover:bg-red-500/10"
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-base font-bold tabular-nums ${
                          platform.id === "shopee"
                            ? "text-[#ee4d2d]"
                            : isLight
                            ? "text-slate-900"
                            : "text-white"
                        }`}
                      >
                        {formatVND(item.price)}
                      </span>

                      <div
                        className={`inline-flex items-center rounded-lg border ${
                          isLight
                            ? "bg-slate-50 border-slate-200"
                            : "bg-[#12131a] border-[#2e2d39]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          className="p-1.5 disabled:opacity-30 hover:text-[#8e54e9]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-1.5 hover:text-[#8e54e9]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {hasAffiliateUrl && (
                      <a
                        href={item.affiliateUrl}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        onClick={() => trackAffiliateClick(item.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors ${
                          platform.id === "shopee"
                            ? "bg-[#ee4d2d] hover:bg-[#d73d1e]"
                            : "bg-[#8e54e9] hover:bg-[#7c43d6]"
                        }`}
                      >
                        <span>{platform.cta}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <Link
            to="/market"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8e54e9] hover:underline pt-2"
          >
            <Plus className="w-4 h-4" />
            Tiếp tục chọn sản phẩm
          </Link>
        </div>

        {/* Summary */}
        <aside className="lg:w-[340px] flex-shrink-0">
          <div className={`rounded-xl border p-5 sticky top-24 ${surfaceCard}`}>
            <h2
              className={`text-base font-bold mb-4 ${
                isLight ? "text-slate-900" : "text-white"
              }`}
            >
              Tạm tính giỏ hàng
            </h2>

            <div className="space-y-3 text-sm pb-4 border-b border-slate-200/80 dark:border-[#2e2d39]">
              <div className={`flex justify-between ${subtleText}`}>
                <span>Số lượng sản phẩm</span>
                <span className={`font-medium tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>
                  {cartItems.length}
                </span>
              </div>
              <div className={`flex justify-between ${subtleText}`}>
                <span>Giá tham khảo</span>
                <span className={`font-bold tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>
                  {formatVND(subtotal)}
                </span>
              </div>
            </div>

            <div
              className={`flex items-start gap-2 text-xs mt-4 p-3 rounded-lg border ${
                isLight
                  ? "bg-slate-50 border-slate-100 text-slate-600"
                  : "bg-[#12131a] border-[#2e2d39] text-[#a3a0b2]"
              }`}
            >
              <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-[#8e54e9]" />
              <span>
                Bấm nút <strong>Mua trên Shopee</strong> (hoặc sàn tương ứng) trên từng sản phẩm để thanh toán trực tiếp tại nơi bán.
              </span>
            </div>

            <Link
              to="/market"
              className="block w-full text-center mt-4 py-2.5 px-4 rounded-lg text-sm font-semibold bg-[#8e54e9] hover:bg-[#7c43d6] text-white transition-colors"
            >
              Xem thêm sản phẩm
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CartPage;
