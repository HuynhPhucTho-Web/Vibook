import React, { useState, useEffect, useMemo, useContext } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  ShoppingCart,
  ShoppingBag,
  ExternalLink,
  LayoutGrid,
  ArrowUpDown,
  X,
} from "lucide-react";
import { collection, getDocs } from "firebase/firestore";
import { toast } from "react-toastify";
import { db } from "../../components/firebase";
import { useCart } from "../../context/CartContext";
import { ThemeContext } from "../../context/ThemeContext";
import SEO from "../../components/SEO";
import PageHeaderBanner from "../../components/PageHeaderBanner";
import AddButton from "../../components/common/AddButton";
import {
  AFFILIATE_PLATFORMS,
  getPlatformInfo,
  formatVND,
  getDiscountPercent,
  trackAffiliateClick,
} from "../../utils/affiliate";
import { getOptimizedCloudinaryUrl } from "../../utils/cloudinary";

const Store = () => {
  const { theme } = useContext(ThemeContext);
  const { addToCart, getTotalItems } = useCart();
  const isLight = theme === "light";

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedPlatform, setSelectedPlatform] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const snapshot = await getDocs(collection(db, "Products"));
        const data = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((p) => p.status !== "inactive" && p.status !== "hidden");
        setProducts(data);
      } catch (e) {
        console.error("Error fetching products:", e);
        toast.error("Không thể tải danh sách sản phẩm");
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const categories = useMemo(() => {
    const unique = [...new Set(products.map((p) => p.category).filter(Boolean))];
    return ["all", ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchSearch =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q);
      const matchCategory =
        selectedCategory === "all" || p.category === selectedCategory;
      const itemPlatform = (p.platform || "shopee").toLowerCase();
      const matchPlatform =
        selectedPlatform === "all" || itemPlatform === selectedPlatform;
      return matchSearch && matchCategory && matchPlatform;
    });

    const getTime = (p) => {
      if (!p.createdAt) return 0;
      if (typeof p.createdAt.toMillis === "function") return p.createdAt.toMillis();
      if (p.createdAt.seconds) return p.createdAt.seconds * 1000;
      return new Date(p.createdAt).getTime() || 0;
    };

    return [...list].sort((a, b) => {
      if (sortBy === "price-asc") return (Number(a.price) || 0) - (Number(b.price) || 0);
      if (sortBy === "price-desc") return (Number(b.price) || 0) - (Number(a.price) || 0);
      if (sortBy === "popular") return (Number(b.clickCount) || 0) - (Number(a.clickCount) || 0);
      return getTime(b) - getTime(a);
    });
  }, [products, searchTerm, selectedCategory, selectedPlatform, sortBy]);

  const handleAffiliateClick = (product) => {
    trackAffiliateClick(product.id);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id ? { ...p, clickCount: (p.clickCount || 0) + 1 } : p
      )
    );
  };

  const handleAddToCart = async (e, product) => {
    e.preventDefault();
    e.stopPropagation();
    await addToCart(product, 1);
    toast.success("Đã thêm vào giỏ hàng");
  };

  const cartCount = getTotalItems();

  // Shared surface tokens matching Vibook DESIGN.md
  const surfaceCard = isLight
    ? "bg-white border-slate-200/80 text-slate-900"
    : "bg-[#1a1b22] border-[#2e2d39] text-[#e3e1ec]";
  const subtleText = isLight ? "text-slate-500" : "text-[#a3a0b2]";
  const inputSurface = isLight
    ? "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#8e54e9]"
    : "bg-[#1e1f27] border-[#34343c] text-[#e3e1ec] placeholder:text-[#7e7a8f] focus:border-[#8e54e9]";

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <SEO
        title="Cửa hàng gợi ý"
        description="Khám phá các sản phẩm chọn lọc từ Shopee, TikTok Shop, Lazada và Tiki do cộng đồng ThoDev chia sẻ."
        slug="/market"
      />

      {/* Unified Page Header Banner */}
      <PageHeaderBanner
        icon={ShoppingBag}
        title="Cửa hàng"
        subtitle="MARKET HUB"
        badge={`(${filteredProducts.length})`}
      >
        <Link
          to="/cart"
          className={`inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${surfaceCard} ${
            isLight ? "hover:bg-slate-50" : "hover:bg-[#23242e]"
          }`}
          title="Giỏ hàng"
        >
          <ShoppingCart className="w-4 h-4 flex-shrink-0" />
          <span>Giỏ hàng</span>
          {cartCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-[#8e54e9] text-white leading-none tabular-nums">
              {cartCount}
            </span>
          )}
        </Link>

        <Link
          to="/seller-dashboard"
          className={`inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${surfaceCard} ${
            isLight ? "hover:bg-slate-50" : "hover:bg-[#23242e]"
          }`}
          title="Quản lý sản phẩm"
        >
          <LayoutGrid className="w-4 h-4 flex-shrink-0" />
          <span>Quản lý</span>
        </Link>

        <AddButton to="/manage-products?new=1" title="Đăng sản phẩm mới" />
      </PageHeaderBanner>

      {/* Search & Filters */}
      <section className="py-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${subtleText}`}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên sản phẩm, danh mục..."
              className={`w-full pl-10 pr-9 py-2.5 text-sm rounded-lg border outline-none transition-colors ${inputSurface}`}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Xóa tìm kiếm"
                className={`absolute right-3 top-1/2 -translate-y-1/2 ${subtleText} hover:text-[#8e54e9]`}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="relative sm:w-48">
            <ArrowUpDown
              className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${subtleText}`}
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sắp xếp sản phẩm"
              className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border outline-none cursor-pointer transition-colors ${inputSurface}`}
            >
              <option value="newest">Mới nhất</option>
              <option value="popular">Nhiều lượt xem</option>
              <option value="price-asc">Giá thấp đến cao</option>
              <option value="price-desc">Giá cao đến thấp</option>
            </select>
          </div>
        </div>

        {/* Platform tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedPlatform("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              selectedPlatform === "all"
                ? "bg-[#8e54e9] text-white border-[#8e54e9]"
                : isLight
                ? "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                : "bg-[#1a1b22] text-[#b8b4c7] border-[#2e2d39] hover:border-[#4b4454]"
            }`}
          >
            Tất cả sàn
          </button>
          {AFFILIATE_PLATFORMS.map((platform) => (
            <button
              key={platform.id}
              type="button"
              onClick={() => setSelectedPlatform(platform.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                selectedPlatform === platform.id
                  ? "bg-[#8e54e9] text-white border-[#8e54e9]"
                  : isLight
                  ? "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  : "bg-[#1a1b22] text-[#b8b4c7] border-[#2e2d39] hover:border-[#4b4454]"
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor:
                    selectedPlatform === platform.id ? "#ffffff" : platform.dotColor,
                }}
              />
              {platform.label}
            </button>
          ))}
        </div>

        {/* Category filter strip */}
        {categories.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? isLight
                      ? "bg-slate-900 text-white"
                      : "bg-white text-slate-900"
                    : isLight
                    ? "text-slate-600 hover:bg-slate-100"
                    : "text-[#a3a0b2] hover:bg-[#23242e]"
                }`}
              >
                {cat === "all" ? "Tất cả danh mục" : cat}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Result meta */}
      {!loading && (
        <div className={`flex items-center justify-between mb-4 text-xs ${subtleText}`}>
          <span>
            Hiển thị <strong className={isLight ? "text-slate-900" : "text-white"}>{filteredProducts.length}</strong> sản phẩm
          </span>
          {(selectedCategory !== "all" || selectedPlatform !== "all" || searchTerm) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSelectedPlatform("all");
                setSearchTerm("");
              }}
              className="text-[#8e54e9] hover:underline font-medium"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className={`rounded-xl border overflow-hidden animate-pulse ${surfaceCard}`}
            >
              <div className={isLight ? "aspect-[4/3] bg-slate-100" : "aspect-[4/3] bg-[#242530]"} />
              <div className="p-3 space-y-2">
                <div className={`h-2.5 w-1/3 rounded ${isLight ? "bg-slate-100" : "bg-[#242530]"}`} />
                <div className={`h-3.5 w-full rounded ${isLight ? "bg-slate-100" : "bg-[#242530]"}`} />
                <div className={`h-4 w-1/2 rounded ${isLight ? "bg-slate-100" : "bg-[#242530]"}`} />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div
          className={`rounded-xl border py-16 px-6 text-center ${surfaceCard}`}
        >
          <p className={`text-base font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
            Chưa có sản phẩm phù hợp
          </p>
          <p className={`text-sm mt-1.5 max-w-md mx-auto ${subtleText}`}>
            Thử đổi từ khóa tìm kiếm, chọn lại bộ lọc, hoặc đăng một sản phẩm tiếp thị liên kết mới.
          </p>
          <div className="mt-5 flex justify-center">
            <AddButton to="/manage-products?new=1" title="Đăng sản phẩm đầu tiên" size="lg" />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {filteredProducts.map((product) => {
            const platform = getPlatformInfo(product.platform);
            const discount = getDiscountPercent(product.price, product.originalPrice);
            const hasAffiliateUrl = Boolean(product.affiliateUrl);

            return (
              <article
                key={product.id}
                className={`group rounded-xl border overflow-hidden flex flex-col transition-all duration-200 ${
                  isLight
                    ? "bg-white border-slate-200/80 hover:border-slate-300 shadow-sm hover:shadow-md"
                    : "bg-[#16171f]/90 backdrop-blur-md border-white/10 hover:border-white/20"
                }`}
              >
                {/* Image — compact 4:3 frame */}
                <Link
                  to={`/product/${product.id}`}
                  className={`relative aspect-[4/3] overflow-hidden block ${
                    isLight ? "bg-slate-100" : "bg-[#0f1016]"
                  }`}
                >
                  <img
                    src={
                      product.imageUrl
                        ? getOptimizedCloudinaryUrl(product.imageUrl, 480)
                        : "https://via.placeholder.com/400x300?text=No+Image"
                    }
                    alt={product.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />

                  <span
                    className={`absolute top-2 left-2 px-1.5 py-0.5 text-[10px] font-semibold rounded border leading-none ${platform.badgeClass}`}
                  >
                    {platform.label}
                  </span>

                  {discount > 0 && (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-red-600 text-white leading-none tabular-nums shadow-sm">
                      -{discount}%
                    </span>
                  )}

                  {!discount && product.badge && (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[10px] font-medium rounded bg-slate-900/85 text-white leading-none">
                      {product.badge}
                    </span>
                  )}
                </Link>

                {/* Body — tight, refined hierarchy */}
                <div className="p-2.5 sm:p-3 flex flex-col flex-1 gap-1.5">
                  <div className="min-w-0">
                    {product.category && (
                      <span
                        className={`block text-[10px] font-medium uppercase tracking-wider mb-0.5 truncate ${
                          isLight ? "text-slate-400" : "text-[#8d89a0]"
                        }`}
                      >
                        {product.category}
                      </span>
                    )}

                    <Link
                      to={`/product/${product.id}`}
                      className={`block text-[13px] font-medium leading-[1.35] line-clamp-2 min-h-[2.7em] transition-colors hover:text-[#8e54e9] ${
                        isLight ? "text-slate-900" : "text-[#f0eef6]"
                      }`}
                    >
                      {product.name}
                    </Link>
                  </div>

                  {/* Price row */}
                  <div className="flex items-baseline gap-1.5 flex-wrap pt-0.5">
                    <span
                      className={`text-[15px] font-bold tracking-tight tabular-nums ${
                        platform.id === "shopee"
                          ? isLight
                            ? "text-[#d73211]"
                            : "text-[#ff785c]"
                          : isLight
                          ? "text-slate-900"
                          : "text-white"
                      }`}
                    >
                      {formatVND(product.price)}
                    </span>
                    {discount > 0 && (
                      <span
                        className={`text-[11px] line-through tabular-nums ${
                          isLight ? "text-slate-400" : "text-[#7e7a8f]"
                        }`}
                      >
                        {formatVND(product.originalPrice)}
                      </span>
                    )}
                  </div>

                  {/* Compact single action row */}
                  <div className="flex items-center gap-1.5 mt-auto pt-1.5">
                    {hasAffiliateUrl ? (
                      <a
                        href={product.affiliateUrl}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        onClick={() => handleAffiliateClick(product)}
                        className={`flex-1 h-8 inline-flex items-center justify-center gap-1 px-2.5 rounded-lg text-[11.5px] font-semibold text-white transition-colors ${
                          platform.id === "shopee"
                            ? "bg-[#ee4d2d] hover:bg-[#d73d1e]"
                            : "bg-[#8e54e9] hover:bg-[#7c43d6]"
                        }`}
                      >
                        <span>Mua ngay</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    ) : (
                      <Link
                        to={`/product/${product.id}`}
                        className="flex-1 h-8 inline-flex items-center justify-center px-2.5 rounded-lg text-[11.5px] font-semibold bg-[#8e54e9] hover:bg-[#7c43d6] text-white transition-colors"
                      >
                        Xem chi tiết
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={(e) => handleAddToCart(e, product)}
                      title="Thêm vào giỏ hàng"
                      aria-label={`Thêm ${product.name} vào giỏ hàng`}
                      className={`w-8 h-8 flex-shrink-0 inline-flex items-center justify-center rounded-lg border transition-colors ${
                        isLight
                          ? "bg-slate-50 border-slate-200 text-slate-600 hover:border-[#8e54e9] hover:text-[#8e54e9]"
                          : "bg-white/5 border-white/15 text-[#cdc3d6] hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Affiliate disclosure */}
      <footer className={`mt-10 pt-5 border-t border-slate-200/80 dark:border-[#2e2d39] text-xs ${subtleText}`}>
        Một số liên kết trên trang này là liên kết tiếp thị liên kết (affiliate). Khi bạn mua hàng qua đường dẫn, nền tảng có thể nhận hoa hồng nhỏ và bạn không phải trả thêm bất kỳ chi phí nào.
      </footer>
    </div>
  );
};

export default Store;
