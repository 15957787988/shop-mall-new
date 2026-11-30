/** 子图类型 → 展示标签 */
export const IMAGE_TYPE_LABELS: Record<number, string> = {
  1: "白底图",
  2: "场景图",
  3: "卖点图",
  4: "其他",
};

/** 子图状态：生成中 */
export const DETAIL_STATUS_GENERATING = 10;
/** 子图状态：成功 */
export const DETAIL_STATUS_SUCCESS = 20;
/** 子图状态：失败 */
export const DETAIL_STATUS_FAILED = 30;

export const MIN_TOTAL_IMAGES = 1;
export const MAX_TOTAL_IMAGES = 20;
export const PAGE_SIZE = 20;
export const POLL_INTERVAL = 15000;


export { platformOptions, countryOptions, languageOptions } from '@/constants/creation-options';

/** 模型列表未加载时的兜底比例（与多数模型默认一致） */
export const FALLBACK_RATIO_OPTIONS = [{ label: "1:1", value: "1:1" }];

export function defaultStructureConfig() {
  return [
    {
      key: "white",
      label: "白底图",
      desc: "白底主图，多角度展示商品细节",
      count: 1,
      min: 0,
    },
    {
      key: "scene",
      label: "场景图",
      desc: "展示真实使用场景或人物搭配",
      count: 2,
      min: 0,
    },
    {
      key: "selling",
      label: "卖点图",
      desc: "突出核心卖点与功能特性",
      count: 2,
      min: 0,
    },
    {
      key: "detail",
      label: "其他",
      desc: "功能信息、尺寸规格、细节材质等，AI 按商品资料智能匹配",
      count: 2,
      min: 0,
    },
  ];
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
