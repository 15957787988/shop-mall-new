import http from '@/service/http'

export interface PointRechargePackage {
  id: number
  code: string
  name: string
  priceFen: number
  priceYuan: number
  originalPriceFen?: number | null
  originalPriceYuan?: number | null
  discountRate?: number | null
  points: number
}

export type PointRechargeOrderStatus = 'PENDING' | 'PAID' | 'CLOSED'

export interface PointRechargeOrder {
  orderNo: string
  packageId: number
  packageName: string
  amountFen: number
  amountYuan: number
  points: number
  channelCode: string
  status: PointRechargeOrderStatus
  /** 支付宝电脑网站支付 qr_pay_mode=4 嵌入式二维码地址，用 iframe 展示 */
  payUrl?: string | null
  alipayTradeNo?: string | null
  expireAt?: string | null
  paidAt?: string | null
  createdAt?: string | null
}

/** 获取上架积分包列表 */
export async function getPointPackages(): Promise<PointRechargePackage[]> {
  return http.get<PointRechargePackage[]>('/admin-api/pay/point-packages')
}

/** 创建（或复用）积分充值单并获取支付宝二维码 */
export async function createPointRechargeOrder(
  packageId: number,
  channelCode = 'alipay_qr',
): Promise<PointRechargeOrder> {
  return http.post<PointRechargeOrder>('/admin-api/pay/point-orders', {
    packageId,
    channelCode,
  })
}

/** 查询充值订单状态（sync=true 时按后端节流间隔主动同步支付宝状态） */
export async function getPointRechargeOrder(
  orderNo: string,
  sync = true,
): Promise<PointRechargeOrder> {
  return http.get<PointRechargeOrder>(`/admin-api/pay/point-orders/${encodeURIComponent(orderNo)}`, {
    sync,
  })
}
