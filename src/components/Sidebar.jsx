import React, { useContext, useEffect, useMemo, useState, useRef } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { MorphIcon } from "morphicons/react";
import {
  House,
  Users,
  UserPlus,
  BookOpen,
  FileText,
  Calendar,
  CalendarDays,
  Video,
  Film,
  Gamepad2,
  Trophy,
  MessageSquare,
  MessagesSquare,
  Settings,
  Sliders,
  Info,
  GraduationCap,
  Wrench,
  Hammer,
  ShoppingBag,
} from "lucide";

import "bootstrap/dist/css/bootstrap.min.css";
import { auth } from "../components/firebase";
import { toast } from "react-toastify";
import "../style/Sidebar.css";
import { ThemeContext } from "../context/ThemeContext";
import { LanguageContext } from "../context/LanguageContext";
import { requireLogin } from "../utils/requireLogin";

// ======= constants =======
const DEFAULT_HEADER_HEIGHT = 72; // fallback nếu không đo được

const COLLAPSED_WIDTH = 72;
const EXPANDED_WIDTH = 200;
const MOBILE_BREAKPOINT = 768;

// Guest: public items + Settings (page open; private sections gated inside page).
// Messenger locked → toast; /messenger URL still behind RequireAuth.
const MENU_GROUPS = [
  {
    id: "social",
    label: { vi: "Cộng đồng", en: "Community", ja: "コミュニティ" },
    items: [
      { path: "/feed", icon: House, activeIcon: House, labelKey: "home", requiresAuth: false },
      { path: "/friends", icon: UserPlus, activeIcon: Users, labelKey: "friends", requiresAuth: false },
      {
        path: "/messenger",
        icon: MessageSquare,
        activeIcon: MessagesSquare,
        labelKey: "messenger",
        requiresAuth: true,
        loginMessageKey: "loginToMessenger",
      },
      { path: "/events", icon: Calendar, activeIcon: CalendarDays, labelKey: "events", requiresAuth: false },
    ],
  },
  {
    id: "content",
    label: { vi: "Học tập & Nội dung", en: "Content", ja: "コンテンツ" },
    items: [
      { path: "/blog", icon: FileText, activeIcon: BookOpen, labelKey: "blog", requiresAuth: false },
      { path: "/source", icon: BookOpen, activeIcon: GraduationCap, labelKey: "source", requiresAuth: false },
      { path: "/videos", icon: Video, activeIcon: Film, labelKey: "video", requiresAuth: false },
    ],
  },
  {
    id: "utilities",
    label: { vi: "Tiện ích & Giải trí", en: "Explore", ja: "探索" },
    items: [
      { path: "/market", icon: ShoppingBag, activeIcon: ShoppingBag, labelKey: "store", requiresAuth: false },
      { path: "/tools", icon: Wrench, activeIcon: Hammer, labelKey: "tools", requiresAuth: false },
      { path: "/playgame", icon: Gamepad2, activeIcon: Trophy, labelKey: "playGame", requiresAuth: false },
    ],
  },
  {
    id: "system",
    label: { vi: "Hệ thống", en: "System", ja: "システム" },
    items: [
      { path: "/settings", icon: Settings, activeIcon: Sliders, labelKey: "settings", requiresAuth: false },
      { path: "/about", icon: Info, activeIcon: Info, labelKey: "about", requiresAuth: false },
    ],
  },
];

export default function Sidebar() {
  const { theme } = useContext(ThemeContext);
  const { t, language } = useContext(LanguageContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(auth.currentUser),
  );

  const [isMobile, setIsMobile] = useState(
    () => window.innerWidth <= MOBILE_BREAKPOINT,
  );

  useEffect(() => {
    return auth.onAuthStateChanged((user) => setIsAuthenticated(Boolean(user)));
  }, []);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem("sidebar_collapsed");
    return saved === "true";
  });

  const [headerHeight, setHeaderHeight] = useState(DEFAULT_HEADER_HEIGHT);

  // ---- VỊ TRÍ NÚT FLOATING (MOBILE) ----
  const [fabPosition, setFabPosition] = useState(() => {
    try {
      const saved = localStorage.getItem("sidebar_fab_position");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          typeof parsed.top === "number" && !isNaN(parsed.top) &&
          typeof parsed.left === "number" && !isNaN(parsed.left)
        ) {
          return parsed;
        }
      }
    } catch {
      // Silently ignore parsing errors for stored position
    }
    return { top: 16, left: 16 }; // vị trí mặc định
  });
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const [isDraggingFab, setIsDraggingFab] = useState(false);
  const dragMovedRef = useRef(false);
  const _autoCloseTimerRef = useRef(null);

  useEffect(() => {
    const updateHeaderHeight = () => {
      const header = document.querySelector("[data-app-header]");
      if (header) {
        setHeaderHeight(header.offsetHeight);
      } else {
        setHeaderHeight(DEFAULT_HEADER_HEIGHT);
      }
    };
    updateHeaderHeight();
    const header = document.querySelector("[data-app-header]");
    const observer = header ? new ResizeObserver(updateHeaderHeight) : null;
    if (header) observer.observe(header);
    window.addEventListener("resize", updateHeaderHeight);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateHeaderHeight);
    };
  }, []);

  // ======= responsive =======
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
    const onChange = (e) => {
      setIsMobile(e.matches);
      if (e.matches) {
        setIsCollapsed(false); // mobile luôn full width
      }
    };
    onChange(mq);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Đóng menu mobile khi đổi route
  useEffect(() => {
    if (isMobile) setIsMobileOpen(false);
  }, [location.pathname, isMobile]);

  // Listen for toggleSidebar and closeSidebar events
  useEffect(() => {
    const handleToggleSidebar = () => {
      if (isMobile) {
        setIsMobileOpen((prev) => !prev);
      } else {
        setIsCollapsed((prev) => !prev);
      }
    };
    const handleCloseSidebar = () => {
      if (isMobile) setIsMobileOpen(false);
    };

    window.addEventListener("toggleSidebar", handleToggleSidebar);
    window.addEventListener("closeSidebar", handleCloseSidebar);

    return () => {
      window.removeEventListener("toggleSidebar", handleToggleSidebar);
      window.removeEventListener("closeSidebar", handleCloseSidebar);
    };
  }, [isMobile]);


  // Đồng bộ trạng thái mở/đóng Sidebar với Header
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("sidebarStateChange", {
        detail: { isOpen: isMobile ? isMobileOpen : !isCollapsed },
      })
    );
  }, [isMobile, isMobileOpen, isCollapsed]);

  // Persist trạng thái thu gọn (chỉ desktop)
  useEffect(() => {
    if (!isMobile)
      localStorage.setItem("sidebar_collapsed", String(isCollapsed));
  }, [isCollapsed, isMobile]);

  // Lưu vị trí vào localStorage
  useEffect(() => {
    localStorage.setItem("sidebar_fab_position", JSON.stringify(fabPosition));
  }, [fabPosition]);

  // Hàm handle drag (chuột + cảm ứng)
  const startDrag = (clientX, clientY) => {
    dragOffsetRef.current = {
      x: clientX - fabPosition.left,
      y: clientY - fabPosition.top,
    };
    dragMovedRef.current = false;
    setIsDraggingFab(true);
  };

  const _handleFabMouseDown = (e) => {
    e.preventDefault();
    startDrag(e.clientX, e.clientY);
  };

  const _handleFabTouchStart = (e) => {
    const touch = e.touches[0];
    if (!touch) return;
    startDrag(touch.clientX, touch.clientY);
  };

  useEffect(() => {
    if (!isDraggingFab) return;

    const handleMove = (e) => {
      const point = e.touches ? e.touches[0] : e;
      const clientX = point.clientX;
      const clientY = point.clientY;

      const newLeft = clientX - dragOffsetRef.current.x;
      const newTop = clientY - dragOffsetRef.current.y;

      // giới hạn trong màn hình
      const margin = 8;
      const size = 56; // ~ kích thước nút
      const maxLeft = window.innerWidth - size - margin;
      const minTop = headerHeight + margin;
      const maxTop = Math.max(minTop, window.innerHeight - size - margin);

      const clampedLeft = Math.min(Math.max(margin, newLeft), maxLeft);
      const clampedTop = Math.min(Math.max(minTop, newTop), maxTop);

      setFabPosition({ left: clampedLeft, top: clampedTop });

      // nếu kéo đi xa một chút thì coi như drag, không tính click
      if (
        Math.abs(clampedLeft - fabPosition.left) > 3 ||
        Math.abs(clampedTop - fabPosition.top) > 3
      ) {
        dragMovedRef.current = true;
      }
    };

    const handleUp = () => {
      setIsDraggingFab(false);
      // nếu không thực sự kéo (chỉ chạm), coi như click để mở menu
      if (!dragMovedRef.current) {
        toggleSidebar();
      }
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    window.addEventListener("touchmove", handleMove, { passive: false });
    window.addEventListener("touchend", handleUp);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleUp);
    };
  }, [isDraggingFab, fabPosition]); // toggleSidebar là function stable ở trên

  const sidebarWidth = useMemo(
    () => (isCollapsed && !isMobile ? COLLAPSED_WIDTH : EXPANDED_WIDTH),
    [isCollapsed, isMobile],
  );

  // ======= actions =======
  const toggleSidebar = () => {
    if (isMobile) setIsMobileOpen((v) => !v);
    else setIsCollapsed((v) => !v);
  };

  const loginMessageFor = (item) => {
    if (item.loginMessageKey) return t(item.loginMessageKey);
    return t("loginToContinue");
  };

  const _handleLogout = async () => {
    try {
      await auth.signOut();
      toast.success("Logged out successfully");
    } catch (e) {
      toast.error(`Failed to log out: ${e.message}`, {
        });
    }
  };

  // ======= render =======
  return (
    <>
      {/* Mobile backdrop (bắt đầu từ dưới header) */}
      {isMobile && isMobileOpen && (
        <button
          className="sidebar__backdrop"
          style={{ top: "calc(var(--app-header-height, 72px) - 1px)" }}
          aria-label={t("closeMenu")}
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        role="navigation"
        aria-label="Main"
        className={[
          "sidebar",
          `sidebar--${theme === "light" ? "light" : "dark"}`,
          isMobile ? "is-mobile" : "",
          isMobileOpen ? "is-open" : "",
          isCollapsed && !isMobile ? "is-collapsed" : "",
        ]
          .join(" ")
          .replace(/\s+/g, " ")
          .trim()}
        style={{
          top: "calc(var(--app-header-height, 72px) - 1px)",
          height: "calc(100dvh - var(--app-header-height, 72px) + 1px)",
          width: sidebarWidth,
          zIndex: 1000,
        }}
      >
        {/* Menu */}
        <nav id="sidebar-menu" className="sidebar__menu" aria-label="Primary">
          {MENU_GROUPS.map((group, groupIdx) => {
            const groupTitle = group.label[language] || group.label.vi;
            const showExpanded = !isCollapsed || isMobile;
            return (
              <div
                key={group.id}
                className={`sidebar__group${groupIdx > 0 ? " has-divider" : ""}`}
              >
                {showExpanded ? (
                  <div className="sidebar__group-label">{groupTitle}</div>
                ) : (
                  groupIdx > 0 && <div className="sidebar__group-divider" />
                )}

                <ul>
                  {group.items.map((item) => {
                    const { path, icon: DefaultIcon, activeIcon: ActiveIcon, labelKey, requiresAuth } = item;
                    return (
                      <li key={path}>
                        <NavLink
                          to={path}
                          className={({ isActive }) =>
                            "sidebar__link" +
                            (isActive ? " is-active" : "") +
                            (isCollapsed && !isMobile ? " is-icon" : "") +
                            (requiresAuth && !isAuthenticated ? " is-locked" : "")
                          }
                          title={
                            isCollapsed && !isMobile
                              ? t(labelKey)
                              : requiresAuth && !isAuthenticated
                                ? loginMessageFor(item)
                                : undefined
                          }
                          onClick={(e) => {
                            if (requiresAuth && !auth.currentUser) {
                              e.preventDefault();
                              // BR §4/§14: toast + Login — không redirect thẳng từ sidebar
                              requireLogin({
                                navigate,
                                title: t("loginToastTitle"),
                                message: loginMessageFor(item),
                                from: path,
                                loginLabel: t("login"),
                              });
                            }
                          }}
                        >
                          {({ isActive }) => (
                            <>
                              <MorphIcon
                                icon={isActive ? (ActiveIcon || DefaultIcon) : DefaultIcon}
                                size={20}
                                strokeWidth={isActive ? 2.3 : 1.9}
                                className="sidebar__icon"
                              />
                              {showExpanded && (
                                <span className="sidebar__label">{t(labelKey)}</span>
                              )}
                            </>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}

          {/* BR §4: Logout hidden for guest */}
          {/* {isAuthenticated && (
            <button
              className={
                "sidebar__logout" + (isCollapsed && !isMobile ? " is-icon" : "")
              }
              onClick={handleLogout}
              title={isCollapsed && !isMobile ? t("logout") : undefined}
            >
              <FaSignOutAlt className="sidebar__icon" />
              {(!isCollapsed || isMobile) && (
                <span className="sidebar__label">{t("logout")}</span>
              )}
            </button>
          )} */}
        </nav>
      </aside>

      {/* Spacer giữ layout desktop */}
      {!isMobile && (
        <div
          style={{
            width: sidebarWidth,
            transition: "width .25s ease",
            flexShrink: 0,
          }}
        />
      )}
    </>
  );
}
