import { doc, updateDoc, increment } from "firebase/firestore";
import { db } from "../components/firebase";

export const AFFILIATE_PLATFORMS = [
  {
    id: "shopee",
    label: "Shopee",
    cta: "Mua trên Shopee",
    badgeClass: "bg-white/95 text-[#ee4d2d] border-black/5 shadow-sm",
    dotColor: "#ee4d2d",
  },
  {
    id: "tiktok",
    label: "TikTok Shop",
    cta: "Mua trên TikTok Shop",
    badgeClass: "bg-slate-950/90 text-white border-white/15 shadow-sm",
    dotColor: "#111827",
  },
  {
    id: "lazada",
    label: "Lazada",
    cta: "Mua trên Lazada",
    badgeClass: "bg-white/95 text-[#0f146d] border-black/5 shadow-sm",
    dotColor: "#0f146d",
  },
  {
    id: "tiki",
    label: "Tiki",
    cta: "Mua trên Tiki",
    badgeClass: "bg-white/95 text-[#0b74e5] border-black/5 shadow-sm",
    dotColor: "#1a94ff",
  },
  {
    id: "amazon",
    label: "Amazon",
    cta: "Mua trên Amazon",
    badgeClass: "bg-white/95 text-amber-700 border-black/5 shadow-sm",
    dotColor: "#d97706",
  },
  {
    id: "other",
    label: "Khác",
    cta: "Đi đến nơi bán",
    badgeClass: "bg-white/95 text-[#7c43d6] border-black/5 shadow-sm",
    dotColor: "#8e54e9",
  },
];

export const PRODUCT_CATEGORIES = [
  "Sách",
  "Văn phòng phẩm",
  "Công nghệ",
  "Học tập",
  "Thời trang",
  "Gia dụng",
  "Khác",
];

export const getPlatformInfo = (platformId) => {
  const key = (platformId || "shopee").toLowerCase();
  return (
    AFFILIATE_PLATFORMS.find((p) => p.id === key) ||
    AFFILIATE_PLATFORMS[0]
  );
};

export const formatVND = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return "Liên hệ";
  return `${Math.round(num).toLocaleString("vi-VN")}₫`;
};

export const getDiscountPercent = (price, originalPrice) => {
  const p = Number(price);
  const o = Number(originalPrice);
  if (!Number.isFinite(p) || !Number.isFinite(o) || p <= 0 || o <= p) {
    return 0;
  }
  return Math.round(((o - p) / o) * 100);
};

export const isValidHttpUrl = (raw) => {
  if (!raw || typeof raw !== "string") return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

export const trackAffiliateClick = async (productId) => {
  if (!productId) return;
  try {
    await updateDoc(doc(db, "Products", productId), {
      clickCount: increment(1),
    });
  } catch (err) {
    // Non-blocking: never prevent user from opening the product link
    console.warn("Could not record affiliate click:", err);
  }
};
