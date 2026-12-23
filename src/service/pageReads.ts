// 仅允许可重复读取的页面数据，登录、订单同步、下载、生成及其他操作不在名单内。
const pageReads = new Set([
  '/system/banner/public-page',
  '/app-api/member/user/get',
  '/app-api/member/point/record/page',
  '/member/level/list-all-simple',
  '/system/tenant/simple-by-default',
  '/system/tenant/get-id-by-name',
  '/product/mpconfig/public-page',
  '/pay/point-packages',
  '/pay/point-orders/my-page',
  '/pay/wallet/my-transaction-page',
  '/pay/wallet/my-recharge-package-list',
  '/pay/wallet/my-page',
  '/ai/points/balance',
  '/ai/points/history',
  '/ai/point-rule/getByModelId',
  '/ai/assets',
  '/ai/tool/simple-list',
  '/ai/tool/get',
  '/ai/model/common/list',
  '/ai/image/my-page',
  '/ai/image/my-batch-page',
  '/ai/image/retouch/config',
  '/ai/image/fashion/config',
  '/ai/image/remix/config',
  '/ai/video/my-page',
  '/ai/video/replicate/tasks',
  '/ai/ppt/my-page',
  '/ai/shop/image-group/page',
  '/ai/shop/video/page',
  '/ai/wear/image/page',
  '/ai/wear/options',
  '/ai/product-film/config',
  '/ai/product-film/tasks',
  '/ai/audio/config',
  '/ai/audio/my-tasks',
  '/ai/media-parser/config',
  '/ai/video-translation/config',
  '/ai/video-translation/tasks',
  '/ai/video-local-lab/config',
  '/ai/video-local-lab/tasks',
  '/ai/video-depth/config',
  '/ai/video-depth/tasks',
  '/playbook/filters',
  '/playbook/items',
  '/canvas/templates',
  '/canvas/templates/categories',
  '/canvas/projects',
])

export function isPageRead(url: string): boolean {
  if (url === '/data/templates.json') return true
  if (!url.startsWith('/admin-api/')) return false
  const path = url.split('?')[0].slice('/admin-api'.length)
  return pageReads.has(path) ||
    /^\/(playbook\/items|canvas\/templates)\/\d+$/.test(path) ||
    /^\/canvas\/projects\/\d+(?:\/(?:generations(?:\/nodes)?|video-tasks))?$/.test(path)
}
