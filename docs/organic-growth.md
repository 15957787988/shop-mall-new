# 电商工作室自然增长与上线验收

主查询词为「AI视频翻译」，目标是 Google 和百度的首条自然网页结果。主页面为 [/video-translation/](https://try-clothes.cn/video-translation/)，对应字幕翻译和配音。[/video-local-lab/](https://try-clothes.cn/video-local-lab/) 单独回答画面文字和批量翻译问题。商品图提示词仍可免费使用，生成图片与翻译视频沿用各自的计费规则。

国内问答平台的推荐顺序、引用来源和复测题目见[豆包、DeepSeek、千问实测记录](./geo-video-translation.md)。

## 发布前实测

2026-12-21 14:02（北京时间），桌面浏览器未登录，查询「AI视频翻译」。跳过广告、生成式摘要、相关搜索等模块，按首个自然网页结果记录。

| 搜索入口 | 首条自然网页结果 | 本站表现 |
| --- | --- | --- |
| [Google 中文界面](https://www.google.com/search?q=AI视频翻译&hl=zh-CN&pws=0)，页脚定位洛杉矶县 | VEED 视频翻译器 | 首页可见结果和 AI 概览中未见本站 |
| [百度综合](https://www.baidu.com/s?wd=AI视频翻译)，未指定地区 | 百度百科《AI翻译》 | 首页可见结果和 AI 摘要中未见本站 |

这是单次观察，不能确定首页之后的名次或推断其他地区的排名。两个平台分别留存查询时间、地区、设备、首条结果、本站名次及命中网址，生成式摘要是否引用本站另记。按相同条件在发布后第 7、14、28 天复查。访问搜索结果首页但未发现本站时记「首页未见」，无法打开时记「未测」。站长平台的平均排名与某次查询的第一名分开记录。

直接请求线上 `/` 和 `/video-translation` 均返回 HTTP 200，两份 HTML 逐字节一致，标题都是「电商工作室｜AI 商品图、详情页与带货视频制作」。旧站点地图列出了后者。作为对照，`/product-prompts` 返回 301，带斜杠的目录页返回独立标题和规范网址。两个翻译工具沿用已验证的目录方案，静态 HTML 和 Vue 共享问题、回答与应用描述。参考 [Google 生成式 AI 搜索指南](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide?hl=zh-cn)。

## 发布

在 shop-mall-new 目录构建并检查产物。

```sh
npm run build
node scripts/test-site-pages.cjs dist
```

发布整个 dist，包括 robots.txt、sitemap.xml、video-translation/、video-local-lab/、product-prompts/、_pages/ 和图标。先备份当前站点配置和上一版本产物。保留现有域名、TLS、静态资源缓存及 /admin-api/ 反向代理规则。

如果站点用 Nginx 托管 Vue history 路由，在现有 location / 内合并下面的 try_files。已有同名 location 时不要重复添加。若宝塔有全局 rewrite 将所有路径提前改写到 index.html，需要同步调整，保证静态文件优先。

```nginx
location / {
    index index.html;
    try_files $uri $uri/ /_pages$uri.html /index.html;
}
location ^~ /_pages/ {
    internal;
}
```

首页、/video-translation/、/video-translation/guide/、/video-local-lab/ 和 /product-prompts/ 有独立的 index.html。若旧地址未自动跳转，在 server 内增加下列精确匹配，保留查询参数。

```nginx
location = /video-translation { return 301 /video-translation/$is_args$args; }
location = /video-translation/guide { return 301 /video-translation/guide/$is_args$args; }
location = /video-local-lab { return 301 /video-local-lab/$is_args$args; }
```

其余公开工具例如 /image 由 /_pages/image.html 提供首屏标题、介绍和导航，前端启动后挂载原有工具。其他路由回退到 index.html。画布、作品等非公开页面不写入站点地图，前端切页后设置 noindex。权限继续由后端控制。

先用 nginx -t 验证配置，再用面板重载。刷新 CDN 中的 HTML、robots.txt、sitemap.xml 缓存。若工具直达、刷新或登录异常，恢复原配置和上一版本产物，验证后重载。参考 [Nginx try_files 说明](https://nginx.org/en/docs/http/ngx_http_core_module.html#try_files)。

## 上线后验证

```sh
set -eu
site=https://try-clothes.cn
curl -fsS "$site/robots.txt" | grep -F "Sitemap: $site/sitemap.xml"
curl -fsS "$site/sitemap.xml" | grep -F "<loc>$site/product-prompts/</loc>"
node scripts/test-site-pages.cjs "$site"
curl -fsS "$site/product-prompts/" | grep -F '<h2>使用场景图</h2>'
curl -fsS "$site/video-remix" | grep -F '<title>AI 视频复刻与分镜反推｜电商工作室</title>'
curl -fsS "$site/image" | grep -F '<title>AI 图片创作｜电商工作室</title>'
```

- 使用 Node.js 18 或更高版本执行上述验收。脚本检查公开 HTML、规范网址、结构化数据、站内链接、旧地址跳转和站点地图。它不测排名。
- 用手机和桌面无痕窗口从首页进入 AI 视频翻译，确认中文原片、英文译制版和计费说明可见。切换到画面文字翻译，再返回工作台，检查页面标题与地址同步更新。
- 用手机和桌面无痕窗口进入首页，确认图标、登录 / 注册按钮和提示词入口可见。进入工具后把咖啡机改为陶瓷杯，检查三份提示词中的商品名和细节，复制并带入图片创作。
- 查看浏览器网络面板。登录前不请求个人作品，带入后地址不含商品文本。主动注册后草稿保留，用户确认生成前没有提交生成任务。
- 在已验证的 [Google Search Console](https://search.google.com/search-console) 和 [百度搜索资源平台](https://ziyuan.baidu.com/) 按账号开放的入口提交站点地图或规范链接，优先检查两个翻译页、样片指南和首页。分开记录抓取、收录、展示和点击。提交本身不保证收录。参考 [Google 站点地图指南](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap?hl=zh-cn)。
- 新增公开页面时维护 src/lib/sitePages.ts，并从现有相关页面提供用户可见的链接。不要把用户作品、提示词参数、搜索结果或登录后数据写进公开 HTML。

## 真实注册用户口径

以服务端注册事务成功创建的账号为起点，去掉内部、演示、测试、机器批量注册和重复身份。单独报告注销和禁用。当前账号密码注册没有强制验证身份，同一人可创建多个账号。先记录有效账号数，另列经过可核验身份去重的人数及未核验数，不把账号数直接宣称为真实人数。

以下只读 SQL 给出初步基线，按库内 created_at 自然日分组，执行前确认时区。结果受当前账号状态影响，未剔除内部账号和同人多号。只在授权的只读环境执行。

```sql
SELECT COUNT(*) AS enabled_accounts
FROM mall_user
WHERE status = 1 AND is_deleted = 0;

SELECT DATE(created_at) AS register_day, COUNT(*) AS enabled_new_accounts
FROM mall_user
WHERE status = 1 AND is_deleted = 0
  AND created_at >= CURRENT_DATE - INTERVAL 28 DAY
  AND created_at < CURRENT_DATE
GROUP BY DATE(created_at)
ORDER BY register_day;
```

目标差额为 1,000,000 减已核验累计注册人数。用差额除以目标剩余天数得到日均净新增需求。举例，假定从零开始、用三年 1,095 天完成，每天平均需要约 914 名真实新用户。若每 100 位首次访问者中有 5 位成为真实注册用户，约需每天 1.83 万名首次访问者。期限和转化率均为测算假设。

## 商品图提示词的首月安排

| 时间 | 工作 | 判断依据 |
| --- | --- | --- |
| 第 1 周 | 按上文验收，按天保存站长平台点击、实际新增账号和人工排除量。优先检查手机端 | 是否能抓取，注册接口与首次生成是否有集中失败 |
| 第 2 周 | 按真实搜索词检查白底主图、使用场景、材质细节三类需求。用自有商品实拍素材制作一组原图、提示词、结果和修改前后对照 | 有展示少点击先改标题，有点击少使用先改示例 |
| 第 3 周 | 选择搜索需求最高的一类，只改一个入口或示例。补充原图选择、失败原因和可复制的修正版本 | 相同搜索来源、设备类型和星期下对比带入、注册与首次成功出图比例 |
| 第 4 周 | 对比两个完整周的数据，保留有助于真实注册且未降低首次出图率的版本。数据稀少时延长观察 | 复核异常注册及七日内再次创作，不按单日峰值推算全年 |

后续归因需要在获得授权的统计系统中分别记录首次落地、模板使用、带入创作、注册成功、首次出图成功。注册与出图由服务端结果按账号去重。只采集来源类别、公开路径、模板类型和必要的匿名关联标识，不采集商品内容、完整 URL、密码或令牌。本次没有接入外部统计。仅凭站长平台点击和全站新增不能判断某个页面贡献了多少注册。
