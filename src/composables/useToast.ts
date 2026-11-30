import { message } from 'ant-design-vue'

type ToastType = 'success' | 'error' | 'info'

export function showErrorToast(content: string, duration?: number) {
  // 公共请求层与页面 catch 使用相同 key，避免同一错误弹出两条。
  return message.error({ content, key: `error:${content}`, duration })
}

export function useToast() {
  const addToast = (msg: string, type: ToastType = 'info') => {
    if (type === 'success') message.success(msg)
    else if (type === 'error') showErrorToast(msg)
    else message.info(msg)
  }

  return { addToast }
}
