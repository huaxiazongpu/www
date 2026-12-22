import { reactive } from 'vue';

// 全局登录状态：登录/注册成功后写入，退出时清空
export const store = reactive({
  user: null,
  toast: null, // { text, type } 成功/错误的即时反馈
});

let toastTimer = null;

// 显示一条顶部提示，默认 4 秒后自动消失；连续调用会重置计时
export function notify(text, type = 'success') {
  store.toast = { text, type };
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { store.toast = null; }, 4000);
}

export function dismissToast() {
  if (toastTimer) clearTimeout(toastTimer);
  store.toast = null;
}

// 页面内确认框：替代 window.confirm，兼容内嵌预览环境（原生弹窗会被屏蔽）
export const confirmState = reactive({ open: false, text: '', resolve: null });

export function askConfirm(text) {
  confirmState.text = text;
  confirmState.open = true;
  return new Promise((resolve) => { confirmState.resolve = resolve; });
}

export function answerConfirm(yes) {
  confirmState.open = false;
  const done = confirmState.resolve;
  confirmState.resolve = null;
  if (done) done(yes);
}

// 复制文本到剪贴板：优先用 Clipboard API，内嵌/非安全上下文下退回 execCommand
export async function copyText(text) {
  const value = String(text ?? '');
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch (_) { /* 落到下面的兜底 */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (_) {
    return false;
  }
}

// 复制并给出顶部提示，供各处 ID 复制按钮复用
export async function copyId(text) {
  if (!text) return;
  const ok = await copyText(text);
  notify(ok ? '已复制：' + text : '复制失败，请手动选中', ok ? 'success' : 'error');
}
