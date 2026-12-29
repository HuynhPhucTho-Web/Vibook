import React, { useState, useEffect, useCallback, useMemo, useContext } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ShoppingCart,
  ShoppingBag,
  ArrowLeft,
  Star,
  ExternalLink,
  Share2,
  Package,
  Info,
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
} from "lucide-react";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
} from "firebase/firestore";
import { toast } from "react-toastify";
import { db } from "../../components/firebase";
import { useCart } from "../../context/CartContext";
import { ThemeContext } from "../../context/ThemeContext";
import SEO from "../../components/SEO";
import PageHeaderBanner from "../../components/PageHeaderBanner";
import {
  getPlatformInfo,
  formatVND,
  getDiscountPercent,
  trackAffiliateClick,
} from "../../utils/affiliate";
import { getOptimizedCloudinaryUrl } from "../../utils/cloudinary";

const ProductPage = () => {
  const { theme } = useContext(ThemeContext);
  const { id } = useParams();
  const { addToCart } = useCart();
  const isLight = theme === "light";

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const fetchProductData = useCallback(async () => {
    try {
      setLoading(true);
      const productSnap = await getDoc(doc(db, "Products", id));
      if (productSnap.exists()) {
        setProduct({ id: productSnap.id, ...productSnap.data() });
        setSelectedImageIdx(0);
        const q = query(
          collection(db, "Reviews"),
          where("productId", "==", id),
          orderBy("createdAt", "desc"),
          limit(10)
        );
        const reviewSnap = await getDocs(q);
        setReviews(reviewSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    } catch (error) {
      console.error("Error loading product:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProductData();
  }, [fetchProductData]);

  // Combine main imageUrl + imageUrls / images array without duplicates
  const galleryImages = useMemo(() => {
    if (!product) return [];
    const list = [];
    const pushUnique = (url) => {
      if (typeof url === "string" && url.trim() && !list.includes(url.trim())) {
        list.push(url.trim());
      }
    };
    pushUnique(product.imageUrl);
    if (Array.isArray(product.imageUrls)) product.imageUrls.forEach(pushUnique);
    if (Array.isArray(product.images)) product.images.forEach(pushUnique);
    return list;
  }, [product]);

  const activeImage =
    galleryImages[selectedImageIdx] ||
    galleryImages[0] ||
    "https://via.placeholder.com/600x600?text=No+Image";

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight" && galleryImages.length > 1) {
        setSelectedImageIdx((prev) => (prev + 1) % galleryImages.length);
      }
      if (e.key === "ArrowLeft" && galleryImages.length > 1) {
        setSelectedImageIdx((prev) =>
          (prev - 1 + galleryImages.length) % galleryImages.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, galleryImages.length]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return null;
    return (
      reviews.reduce((acc, item) => acc + (Number(item.rating) || 0), 0) /
      reviews.length
    ).toFixed(1);
  }, [reviews]);

  const productSchema = useMemo(() => {
    if (!product) return null;
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      image: galleryImages,
      description: product.description || "",
      offers: {
        "@type": "Offer",
        priceCurrency: "VND",
        price: product.price,
        url: product.affiliateUrl || undefined,
        availability: "https://schema.org/InStock",
      },
    };
  }, [product, galleryImages]);

  const handleAddToCart = async () => {
    await addToCart(product, 1);
    toast.success("Đã thêm sản phẩm vào giỏ hàng");
  };

  const handleAffiliateClick = (e) => {
    if (!product?.affiliateUrl) {
      e.preventDefault();
      toast.info("Sản phẩm này chưa gắn liên kết tiếp thị. Hãy cập nhật trong Quản lý sản phẩm.");
      return;
    }
    trackAffiliateClick(product.id);
    setProduct((prev) =>
      prev ? { ...prev, clickCount: (prev.clickCount || 0) + 1 } : prev
    );
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Đã sao chép liên kết sản phẩm");
    } catch {
      toast.info("Không thể sao chép liên kết");
    }
  };

  const goPrev = (e) => {
    e?.stopPropagation();
    setSelectedImageIdx((prev) =>
      (prev - 1 + galleryImages.length) % galleryImages.length
    );
  };

  const goNext = (e) => {
    e?.stopPropagation();
    setSelectedImageIdx((prev) => (prev + 1) % galleryImages.length);
  };

  const surfaceCard = isLight
    ? "bg-white border-slate-200/80 text-slate-900"
    : "bg-[#1a1b22]/90 backdrop-blur-md border-white/10 text-[#e3e1ec]";
  const subtleText = isLight ? "text-slate-500" : "text-[#a3a0b2]";

  if (loading) {
    return (
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
        <div
          className={`rounded-2xl border p-6 sm:p-8 animate-pulse grid grid-cols-1 md:grid-cols-2 gap-8 ${surfaceCard}`}
        >
          <div className="space-y-3">
            <div className={`aspect-square rounded-xl ${isLight ? "bg-slate-100" : "bg-[#242530]"}`} />
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={`aspect-square rounded-lg ${isLight ? "bg-slate-100" : "bg-[#242530]"}`} />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div className={`h-4 w-24 rounded ${isLight ? "bg-slate-100" : "bg-[#242530]"}`} />
            <div className={`h-8 w-3/4 rounded ${isLight ? "bg-slate-100" : "bg-[#242530]"}`} />
            <div className={`h-10 w-40 rounded ${isLight ? "bg-slate-100" : "bg-[#242530]"}`} />
            <div className={`h-24 w-full rounded ${isLight ? "bg-slate-100" : "bg-[#242530]"}`} />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-20 text-center">
        <Package className={`w-12 h-12 mx-auto mb-3 ${subtleText}`} />
        <h2 className={`text-lg font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
          Không tìm thấy sản phẩm
        </h2>
        <Link
          to="/market"
          className="inline-flex items-center gap-1.5 mt-4 text-sm font-medium text-[#8e54e9] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại cửa hàng
        </Link>
      </div>
    );
  }

  const platform = getPlatformInfo(product.platform);
  const discount = getDiscountPercent(product.price, product.originalPrice);

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
      <SEO
        title={product.name}
        description={product.description || `Xem thông tin ${product.name} trên ThoDev.`}
        image={galleryImages[0] || ""}
        slug={`/product/${product.id}`}
        type="product"
        schema={productSchema}
      />

      {/* Unified Page Header Banner with back arrow before icon */}
      <PageHeaderBanner
        backTo="/market"
        icon={ShoppingBag}
        title="Cửa hàng"
        subtitle="MARKET HUB"
      >
        <button
          type="button"
          onClick={handleShare}
          title="Chia sẻ liên kết"
          className={`inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${surfaceCard} ${
            isLight ? "hover:bg-slate-50" : "hover:bg-white/10"
          }`}
        >
          <Share2 className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Chia sẻ</span>
        </button>
      </PageHeaderBanner>

      {/* Main Product Card */}
      <div className={`rounded-2xl border p-4 sm:p-6 lg:p-7 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 ${surfaceCard}`}>
        {/* Gallery column */}
        <div className="space-y-3">
          {/* Main image */}
          <div
            onClick={() => setLightboxOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && setLightboxOpen(true)}
            aria-label="Phóng to hình ảnh sản phẩm"
            className={`group relative aspect-square rounded-xl overflow-hidden border cursor-zoom-in ${
              isLight
                ? "bg-slate-50 border-slate-200/70"
                : "bg-[#111218] border-white/10"
            }`}
          >
            <img
              src={
                activeImage.startsWith("http")
                  ? getOptimizedCloudinaryUrl(activeImage, 900)
                  : activeImage
              }
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />

            {/* Zoom hint */}
            <span className="absolute bottom-2.5 right-2.5 p-1.5 rounded-lg bg-black/55 text-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
              <ZoomIn className="w-4 h-4" />
            </span>

            {/* Counter badge when multiple images */}
            {galleryImages.length > 1 && (
              <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/55 text-white text-[11px] font-medium tabular-nums backdrop-blur-sm">
                {selectedImageIdx + 1} / {galleryImages.length}
              </span>
            )}

            {/* Prev/Next arrows on hover */}
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Ảnh trước"
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Ảnh tiếp theo"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail strip */}
          {galleryImages.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {galleryImages.map((imgUrl, idx) => {
                const isSelected = idx === selectedImageIdx;
                return (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`Xem ảnh ${idx + 1}`}
                    className={`relative w-16 h-16 sm:w-[72px] sm:h-[72px] flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#8e54e9] ring-2 ring-[#8e54e9]/25"
                        : isLight
                        ? "border-slate-200 hover:border-slate-300 opacity-75 hover:opacity-100"
                        : "border-white/10 hover:border-white/30 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={
                        imgUrl.startsWith("http")
                          ? getOptimizedCloudinaryUrl(imgUrl, 160)
                          : imgUrl
                      }
                      alt={`${product.name} ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Info column */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2 flex-wrap mb-3">
            <span
              className={`px-2 py-0.5 text-[11px] font-semibold rounded border leading-none ${platform.badgeClass}`}
            >
              {platform.label}
            </span>
            {product.category && (
              <span
                className={`px-2 py-0.5 text-[11px] font-medium rounded leading-none ${
                  isLight ? "bg-slate-100 text-slate-600" : "bg-white/10 text-[#cdc3d6]"
                }`}
              >
                {product.category}
              </span>
            )}
            {product.badge && (
              <span
                className={`px-2 py-0.5 text-[11px] font-medium rounded leading-none ${
                  isLight ? "bg-purple-50 text-[#7c43d6]" : "bg-purple-500/20 text-[#d5baff]"
                }`}
              >
                {product.badge}
              </span>
            )}
          </div>

          <h1
            className={`text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight leading-snug ${
              isLight ? "text-slate-900" : "text-white"
            }`}
          >
            {product.name}
          </h1>

          {/* Meta stats */}
          <div className={`flex items-center gap-3 mt-2 text-xs ${subtleText}`}>
            {averageRating && (
              <span className="inline-flex items-center gap-1 font-medium">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                {averageRating} ({reviews.length} đánh giá)
              </span>
            )}
            {typeof product.clickCount === "number" && product.clickCount > 0 && (
              <span className="tabular-nums">
                {product.clickCount.toLocaleString("vi-VN")} lượt quan tâm
              </span>
            )}
          </div>

          {/* Price block */}
          <div
            className={`mt-5 p-4 rounded-xl border ${
              isLight
                ? "bg-slate-50 border-slate-200/70"
                : "bg-white/[0.04] border-white/10"
            }`}
          >
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span
                className={`text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${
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
                <>
                  <span className={`text-sm line-through tabular-nums ${subtleText}`}>
                    {formatVND(product.originalPrice)}
                  </span>
                  <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded bg-red-600 text-white tabular-nums">
                    -{discount}%
                  </span>
                </>
              )}
            </div>
            <p className={`text-xs mt-1.5 ${subtleText}`}>
              Giá tham khảo, có thể thay đổi theo chương trình ưu đãi trên {platform.label}.
            </p>
          </div>

          {/* Description */}
          {product.description && (
            <div className="mt-5">
              <h2
                className={`text-[11px] font-semibold uppercase tracking-wider mb-1.5 ${subtleText}`}
              >
                Mô tả sản phẩm
              </h2>
              <p
                className={`text-sm leading-relaxed whitespace-pre-line ${
                  isLight ? "text-slate-700" : "text-[#cdc3d6]"
                }`}
              >
                {product.description}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="mt-auto pt-6 border-t border-slate-200/80 dark:border-white/10 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href={product.affiliateUrl || "#"}
                target={product.affiliateUrl ? "_blank" : undefined}
                rel={product.affiliateUrl ? "noopener noreferrer sponsored" : undefined}
                onClick={handleAffiliateClick}
                className={`flex-1 h-11 inline-flex items-center justify-center gap-2 px-5 rounded-xl text-sm font-semibold text-white transition-colors ${
                  product.affiliateUrl
                    ? platform.id === "shopee"
                      ? "bg-[#ee4d2d] hover:bg-[#d73d1e]"
                      : "bg-[#8e54e9] hover:bg-[#7c43d6]"
                    : "bg-[#ee4d2d]/70 hover:bg-[#ee4d2d]/85 cursor-pointer"
                }`}
              >
                <span>{platform.cta}</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <button
                type="button"
                onClick={handleAddToCart}
                className={`h-11 inline-flex items-center justify-center gap-2 px-5 rounded-xl text-sm font-semibold border transition-colors ${
                  isLight
                    ? "bg-white border-slate-300 text-slate-800 hover:bg-slate-50"
                    : "bg-white/5 border-white/15 text-[#e3e1ec] hover:bg-white/10"
                }`}
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Thêm vào giỏ</span>
              </button>
            </div>

            {!product.affiliateUrl && (
              <p className="text-xs text-amber-500">
                Sản phẩm chưa gắn link tiếp thị.{" "}
                <Link to={`/manage-products?edit=${product.id}`} className="underline font-medium">
                  Cập nhật link ngay
                </Link>
              </p>
            )}

            <div className={`flex items-start gap-2 text-xs ${subtleText}`}>
              <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
              <span>
                Đây là liên kết tiếp thị liên kết. Bạn sẽ được chuyển trực tiếp đến {platform.label} để đặt mua với đầy đủ chính sách bảo vệ người mua.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className={`mt-5 rounded-2xl border p-5 sm:p-6 ${surfaceCard}`}>
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200/80 dark:border-white/10">
          <h2 className={`text-base font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
            Đánh giá từ cộng đồng
          </h2>
          {averageRating && (
            <div className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span className="tabular-nums">{averageRating} / 5</span>
            </div>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className={`text-sm py-5 text-center ${subtleText}`}>
            Chưa có đánh giá nào cho sản phẩm này.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {reviews.map((review) => (
              <div key={review.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2.5">
                    <span className={`font-semibold text-sm ${isLight ? "text-slate-900" : "text-white"}`}>
                      {review.userName || "Thành viên"}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${
                            i < (review.rating || 0)
                              ? "text-amber-500 fill-amber-500"
                              : isLight
                              ? "text-slate-200"
                              : "text-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <span className={`text-xs ${subtleText}`}>
                    {review.createdAt?.toDate?.().toLocaleDateString("vi-VN")}
                  </span>
                </div>
                <p className={`text-sm leading-relaxed ${isLight ? "text-slate-600" : "text-[#cdc3d6]"}`}>
                  {review.comment}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[1300] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Đóng"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Ảnh trước"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Ảnh tiếp theo"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl max-h-[85vh] flex flex-col items-center gap-3"
          >
            <img
              src={
                activeImage.startsWith("http")
                  ? getOptimizedCloudinaryUrl(activeImage, 1200)
                  : activeImage
              }
              alt={product.name}
              className="max-h-[75vh] max-w-full object-contain rounded-xl"
            />
            {galleryImages.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto max-w-full px-2">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={`lb-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-12 h-12 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all ${
                      idx === selectedImageIdx
                        ? "border-[#8e54e9] opacity-100"
                        : "border-white/20 opacity-55 hover:opacity-90"
                    }`}
                  >
                    <img
                      src={
                        imgUrl.startsWith("http")
                          ? getOptimizedCloudinaryUrl(imgUrl, 120)
                          : imgUrl
                      }
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductPage;
