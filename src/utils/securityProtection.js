import { toast } from "react-toastify";

const OVERLAY_ID = "thodev-inspect-guard";
const DEVTOOLS_WIDTH_THRESHOLD = 200;
const DEVTOOLS_HEIGHT_THRESHOLD = 220;
let initialized = false;
let lastWarningToastAt = 0;

const isEditableElement = (target) => {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    target.isContentEditable ||
    Boolean(target.closest('[contenteditable="true"]'))
  );
};

const isMobileOrTablet = () => {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
};

const showBlockedToast = (message) => {
  const now = Date.now();
  if (now - lastWarningToastAt < 1800) return;
  lastWarningToastAt = now;
  toast.error(message, {
    toastId: "thodev-inspect-warning",
    autoClose: 2800,
  });
};

/**
 * In cảnh báo bảo mật kiểu Facebook (Self-XSS warning) vào DevTools Console.
 */
export function printConsoleSecurityWarning() {
  if (typeof console === "undefined" || typeof console.log !== "function") return;
  const log = console.log.bind(console);

  log(
    "%cDỪNG LẠI!",
    "color:#ef4444;font-size:48px;font-weight:900;text-shadow:0 2px 0 #7f1d1d;-webkit-text-stroke:1px #111827;"
  );
  log(
    "%cĐây là tính năng trình duyệt dành cho nhà phát triển. Nếu ai đó bảo bạn sao chép-dán bất kỳ nội dung nào vào đây để bật tính năng của ThoDev hoặc \"hack\" tài khoản người khác, đó là hành vi lừa đảo (Self-XSS) và có thể khiến tài khoản của bạn bị chiếm đoạt.",
    "color:#f8fafc;background:#1e1b4b;font-size:15px;font-weight:600;padding:12px 16px;border-left:4px solid #ef4444;border-radius:6px;line-height:1.6;"
  );
  log(
    "%cSTOP! This is a browser feature intended for developers. Do NOT paste unknown code here. All sensitive user data and access controls are protected server-side.",
    "color:#94a3b8;font-size:13px;font-weight:500;padding-top:4px;"
  );
}

const createOverlay = () => {
  if (document.getElementById(OVERLAY_ID)) return document.getElementById(OVERLAY_ID);

  const overlay = document.createElement("div");
  overlay.id = OVERLAY_ID;
  overlay.setAttribute("role", "alertdialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", `${OVERLAY_ID}-title`);
  overlay.style.cssText = [
    "position:fixed",
    "inset:0",
    "z-index:2147483647",
    "display:none",
    "align-items:center",
    "justify-content:center",
    "padding:24px",
    "background:rgba(9,11,20,0.96)",
    "backdrop-filter:blur(14px)",
    "-webkit-backdrop-filter:blur(14px)",
    "font-family:'Hanken Grotesk',system-ui,-apple-system,sans-serif",
    "color:#f8fafc",
  ].join(";");

  overlay.innerHTML = `
    <div style="max-width:480px;width:100%;background:linear-gradient(180deg,#16192c 0%,#0f1221 100%);border:1px solid rgba(239,68,68,0.45);border-radius:20px;padding:32px 28px;text-align:center;box-shadow:0 24px 64px rgba(0,0,0,0.65);">
      <div style="width:68px;height:68px;margin:0 auto 18px;border-radius:50%;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.45);display:flex;align-items:center;justify-content:center;">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
      </div>
      <h2 id="${OVERLAY_ID}-title" style="margin:0 0 8px;font-size:28px;font-weight:900;letter-spacing:0.04em;color:#ef4444;">
        DỪNG LẠI!
      </h2>
      <p style="margin:0 0 14px;font-size:16px;font-weight:700;color:#f1f5f9;">
        Quyền truy cập Inspect / DevTools đã bị chặn
      </p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#cbd5e1;">
        Để bảo vệ thông tin người dùng và ngăn chặn tấn công Self-XSS, ThoDev hạn chế mở công cụ kiểm tra trên trình duyệt. Nếu ai đó yêu cầu bạn dán mã vào đây, đó có thể là hành vi lừa đảo chiếm đoạt tài khoản.
      </p>
      <div style="display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;background:rgba(99,102,241,0.16);border:1px solid rgba(99,102,241,0.35);font-size:13px;font-weight:600;color:#c7d2fe;">
        Vui lòng đóng cửa sổ DevTools (F12) để tiếp tục sử dụng.
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  return overlay;
};

const isDevToolsOpen = () => {
  if (typeof window === "undefined" || isMobileOrTablet()) return false;
  const widthDiff = Math.abs(window.outerWidth - window.innerWidth);
  const heightDiff = Math.abs(window.outerHeight - window.innerHeight);
  return widthDiff > DEVTOOLS_WIDTH_THRESHOLD || heightDiff > DEVTOOLS_HEIGHT_THRESHOLD;
};

/**
 * Khởi tạo cảnh báo bảo mật Console + chặn Inspect trên production.
 * Có thể bật ở môi trường dev bằng VITE_ENABLE_INSPECT_GUARD=true.
 */
export function initSecurityProtection() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  // Luôn hiển thị cảnh báo kiểu Facebook trong Console
  printConsoleSecurityWarning();

  const shouldBlockInspect =
    import.meta.env.PROD || import.meta.env.VITE_ENABLE_INSPECT_GUARD === "true";

  if (!shouldBlockInspect) return;

  // 1. Chặn chuột phải ngoài ô nhập liệu
  const handleContextMenu = (e) => {
    if (isEditableElement(e.target)) return;
    e.preventDefault();
    showBlockedToast("Dừng lại! Quyền kiểm tra (Inspect) đã bị chặn để bảo vệ dữ liệu.");
  };

  // 2. Chặn các phím tắt mở DevTools / Xem mã nguồn
  const handleKeyDown = (e) => {
    const key = (e.key || "").toLowerCase();
    const isCtrlOrCmd = e.ctrlKey || e.metaKey;
    const isShiftOrAlt = e.shiftKey || e.altKey;

    const isF12 = key === "f12" || e.keyCode === 123;
    const isDevToolsShortcut =
      isCtrlOrCmd && isShiftOrAlt && (key === "i" || key === "j" || key === "c");
    const isViewSource = isCtrlOrCmd && !e.shiftKey && !e.altKey && key === "u";

    if (isF12 || isDevToolsShortcut || isViewSource) {
      e.preventDefault();
      e.stopPropagation();
      printConsoleSecurityWarning();
      showBlockedToast("Dừng lại! Không được phép mở Inspect / Xem mã nguồn.");
    }
  };

  document.addEventListener("contextmenu", handleContextMenu, true);
  document.addEventListener("keydown", handleKeyDown, true);

  // 3. Phát hiện khi DevTools đang mở dạng docked và hiển thị màn hình chặn
  let wasOpen = false;
  const checkDevTools = () => {
    if (!document.body) return;
    const overlay = createOverlay();
    const open = isDevToolsOpen();
    if (open) {
      overlay.style.display = "flex";
      document.body.style.overflow = "hidden";
      if (!wasOpen) {
        printConsoleSecurityWarning();
      }
      wasOpen = true;
    } else if (wasOpen) {
      overlay.style.display = "none";
      document.body.style.overflow = "";
      wasOpen = false;
    }
  };

  checkDevTools();
  window.addEventListener("resize", checkDevTools);
  window.setInterval(checkDevTools, 1200);
}
