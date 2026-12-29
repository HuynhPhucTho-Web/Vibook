import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ThemeContext } from "../context/ThemeContext";

/**
 * Unified Page Header Banner
 * Standardized across VideoHub, ToolsPage, PlayGame, Events, SourcePage, FriendPage, BlogPages, Setting, Store
 * Pass `backTo` or `onBack` on detail/sub-pages to show a compact back arrow right before the page icon.
 */
export default function PageHeaderBanner({
  icon: Icon,
  title,
  subtitle,
  badge,
  children,
  className = "",
  onClickTitle,
  backTo,
  onBack,
  backLabel = "Quay lại",
}) {
  const { theme } = useContext(ThemeContext);
  const isDark = theme === "dark";

  const backBtnClass = `w-8 h-8 rounded-lg inline-flex items-center justify-center flex-shrink-0 transition-colors border cursor-pointer ${
    isDark
      ? "bg-white/5 border-white/10 text-[#e3e1ec] hover:bg-white/15 hover:text-white"
      : "bg-slate-100 border-slate-200/80 text-slate-700 hover:bg-slate-200 hover:text-slate-900"
  }`;

  return (
    <div
      className={`rounded-2xl px-3 sm:px-4 py-3 mb-4 flex items-center justify-between gap-3 border transition-colors backdrop-blur-xl ${
        isDark
          ? "bg-[#1a1b22]/80 border-white/10"
          : "bg-white/80 border-slate-200/80 shadow-sm"
      } ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-2.5 sm:gap-3 min-w-0">
        {/* Back Arrow + Brand / Page Title on Left */}
        <div className="flex items-center gap-2.5 select-none min-w-0 flex-shrink-0">
          {(backTo || onBack) &&
            (backTo ? (
              <Link
                to={backTo}
                title={backLabel}
                aria-label={backLabel}
                className={backBtnClass}
              >
                <ArrowLeft size={16} strokeWidth={2.2} />
              </Link>
            ) : (
              <button
                type="button"
                onClick={onBack}
                title={backLabel}
                aria-label={backLabel}
                className={backBtnClass}
              >
                <ArrowLeft size={16} strokeWidth={2.2} />
              </button>
            ))}

          <div
            className={`flex items-center gap-2.5 min-w-0 ${
              onClickTitle ? "cursor-pointer" : ""
            }`}
            onClick={onClickTitle}
          >
            {Icon && (
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#8e54e9] to-[#4776e6] flex items-center justify-center shadow-[0_0_14px_rgba(142,84,233,0.35)] text-white flex-shrink-0">
                {React.isValidElement(Icon) ? (
                  Icon
                ) : typeof Icon === "function" ? (
                  <Icon size={16} />
                ) : null}
              </div>
            )}

            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`text-base sm:text-lg font-bold leading-tight truncate ${
                    isDark ? "text-white" : "text-slate-900"
                  }`}
                >
                  {title}
                </span>
                {badge !== undefined && badge !== null && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 flex-shrink-0">
                    {badge}
                  </span>
                )}
              </div>

              {subtitle && (
                <span className="text-[10px] text-[#8e54e9] font-mono tracking-widest uppercase font-semibold mt-0.5">
                  {subtitle}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Filters, Controls & Action Buttons on Right */}
        {children && (
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end overflow-x-auto no-scrollbar flex-nowrap [&>*:not([data-add-button])]:min-w-0 [&>button:not([data-add-button])]:h-9 [&>a:not([data-add-button])]:h-9 [&>select]:h-9">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
