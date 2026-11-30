// 创作工具统一的地区、语言与平台选项，顺序与产品界面一致。
export const MARKET_NAMES = ['美国', '中国', '英国', '日本', '德国', '法国', '西班牙', '巴西']
export const LANGUAGE_NAMES = ['英语', '中文', '日语', '韩语', '俄语', '德语', '法语', '西班牙语', '葡萄牙语', '泰语', '马来语']
export const PLATFORM_NAMES = ['亚马逊', '淘宝天猫', '1688', 'Temu', 'TikTok Shop', '拼多多', '抖音电商', 'OZON', '独立站', 'Shopee', '阿里国际站', '速卖通', 'SHEIN', '京东']
export const countryOptions = MARKET_NAMES.map(value => ({ label: value, value }))
export const languageOptions = LANGUAGE_NAMES.map(value => ({ label: value, value }))
export const platformOptions = PLATFORM_NAMES.map(value => ({ label: value, value: value === '亚马逊' ? 'amazon' : value }))
export const marketCodeOptions = [{'label': '美国', 'value': 'united-states'}, {'label': '中国', 'value': 'china'}, {'label': '英国', 'value': 'united-kingdom'}, {'label': '日本', 'value': 'japan'}, {'label': '德国', 'value': 'germany'}, {'label': '法国', 'value': 'france'}, {'label': '西班牙', 'value': 'spain'}, {'label': '巴西', 'value': 'brazil'}]
export const languageCodeOptions = [{'label': '英语', 'value': 'en'}, {'label': '中文', 'value': 'zh'}, {'label': '日语', 'value': 'ja'}, {'label': '韩语', 'value': 'ko'}, {'label': '俄语', 'value': 'ru'}, {'label': '德语', 'value': 'de'}, {'label': '法语', 'value': 'fr'}, {'label': '西班牙语', 'value': 'es'}, {'label': '葡萄牙语', 'value': 'pt'}, {'label': '泰语', 'value': 'th'}, {'label': '马来语', 'value': 'ms'}]
