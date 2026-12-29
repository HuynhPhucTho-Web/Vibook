import React from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";

/**
 * Nút thêm (+) hình tròn đơn giản, đồng bộ kích thước (36x36px) trên toàn hệ thống.
 * Không kèm text, dùng `title` và `aria-label` để hỗ trợ accessibility.
 */
export default function AddButton({
  to,
  onClick,
  title = "Thêm mới",
  ariaLabel,
  className = "",
  size = "md",
  disabled = false,
}) {
  const sizeClass =
    size === "sm"
      ? "w-8 h-8"
      : size === "lg"
      ? "w-11 h-11"
      : "w-9 h-9";

  const iconSize = size === "sm" ? 16 : size === "lg" ? 20 : 18;

  const baseClass = `inline-flex items-center justify-center rounded-full bg-[#8e54e9] hover:bg-[#7c43d6] active:scale-95 text-white transition-all shadow-sm flex-none shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClass} ${className}`;

  if (to) {
    return (
      <Link
        to={to}
        data-add-button="true"
        title={title}
        aria-label={ariaLabel || title}
        className={baseClass}
      >
        <Plus size={iconSize} strokeWidth={2.25} />
      </Link>
    );
  }

  return (
    <button
      type="button"
      data-add-button="true"
      onClick={onClick}
      title={title}
      aria-label={ariaLabel || title}
      disabled={disabled}
      className={baseClass}
    >
      <Plus size={iconSize} strokeWidth={2.25} />
    </button>
  );
}
