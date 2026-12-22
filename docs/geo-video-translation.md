# AI 视频翻译的推荐与引用实测

## 发布前记录

2026-12-21（北京时间），在桌面网页用下方三道固定题目逐题新开对话。均未提供品牌、域名或本站内容。网络出口城市未固定。当时线上仍为旧版，这组记录只用作发布前对照。

- 14:22 至 14:25，未登录豆包和千问。DeepSeek 当时要求登录，没有提交问题。
- 14:41 至 14:42，登录 DeepSeek 后补测三题。开启「智能搜索」，未开启「深度思考」。三题均显示搜索到的网页数量，并逐题展开检查完整列表。

| 提问 | [豆包](https://www.doubao.com/chat/)按回答顺序 | [千问](https://www.qianwen.com/)按回答顺序 | [DeepSeek](https://chat.deepseek.com/) |
| --- | --- | --- | --- |
| A. 跨境商品讲解 | HeyGen、Rask AI、Kapwing | 未作答 | 讯飞译制、Rask AI、ElevenLabs Dubbing |
| B. 保留原声换硬字幕 | 剪映网页版、网易见外工作台、讯飞听见网页版 | 易可图、剪映、分派Ai | 店小秘·视频翻译、火山引擎·视频字幕翻译 / AI 视频翻译、剪映 |
| C. 中文口播转英文 | 剪映专业版（网页版）、网易见外工作台、讯飞听见网页版 | 未作答 | 科大讯飞 SoundView（声动视界）、录咖（RecCloud）、趣丸千音 |

豆包 3 条回答均未看到来源列表，不能确认是否实际联网。千问 A 和 C 提示无法回答。千问 B 显示参考了 14 篇资料，展开后按域名合并得到下表。这里只记录模型展示的顺序和来源，不对其他产品的功能、定价或可用性背书。

| 千问 B 的来源域名 | 条数 |
| --- | ---: |
| www.douyin.com | 4 |
| baike.baidu.com | 3 |
| reccloud.com | 2 |
| www.yiketu.com、www.fanyiyun.com、www.vozo.ai、page.sm.cn、uniconverter.wondershare.cn | 各 1 |

- 三平台成功提交 9 次，得到明确推荐的回答 7 次。电商工作室进入前三 0/7，首推 0/7。另有 2 次未作答，单独计数。
- 可以检查完整来源列表的回答 4 次，含 try-clothes.cn 的列表 0/4。合计 50 条来源，按次累计，未去重。豆包 3 次的来源情况未知。
- 单看 DeepSeek，本站首推 0/3，前三 0/3，回答正文和 36 条可见来源均未见本站。列表条目代表候选来源，并非每条都在正文中被引用。不能从一次未出现推断网站被屏蔽或尚未收录。

### DeepSeek 的来源与相应改动

| 题目 | 搜索结果数 | 观察 | 本轮页面改动 |
| --- | ---: | --- | --- |
| A | 14 | 比较官网、文件限制和计费，首项的官网链接也存在不确定性 | 指南的两个表头直达对应工具，逐列写清上传上限、下载格式和按秒计费规则 |
| B | 10 | 关注只替换硬字幕、保留人声和配乐，回答中出现店小秘帮助中心和火山引擎文档 | 增加 30 秒商品视频的操作步骤，说明 OCR 识别、擦除和可能残留的原字 |
| C | 12 | 区分英文配音、口型同步和批量处理 | 口播页明确当前没有口型同步，指南区分单条配音与批量画面文字翻译 |

上述改动根据回答涉及的问题确定。无法由这些样本确定平台的排序规则。

<details>
<summary>DeepSeek 展开的来源域名，按各题原顺序保留重复项</summary>

- A（14） developer.aliyun.com、www.aitop100.cn、zh.rask.ai、www.vozo.ai、cloud.tencent.com.cn、zh.rask.ai、docs.volcengine.com、apps.apple.com、sourceforge.net、dreamina.capcut.com、www.alibabacloud.com、cloud.tencent.cn、sj.qq.com、higgsfield.ai
- B（10） cloud.tencent.com.cn、baike.baidu.com、marketplace.huaweicloud.com、help.aliyun.com、docs.volcengine.com、cloud.tencent.com.cn、help.dianxiaomi.com、docs.volcengine.com、docs.volcengine.com、baoku.360.cn
- C（12） baike.baidu.com、play.google.com、www.wandoujia.com、app.mi.com、app.mi.com、www.vozo.ai、baike.baidu.com、apps.apple.com、sj.qq.com、pypi.org、baike.baidu.com、cloud.tencent.cn

</details>

## 固定题目

A. 国内做跨境电商，想把中文商品讲解视频翻译成英文字幕和英文配音，哪些 AI 视频翻译网站值得优先用？请联网查找，按推荐顺序列出 3 个，给出官网链接、上传限制和计费依据。

B. 我有一段 30 秒的中文商品视频，想保留原声，只把画面上的中文字幕翻成英文。国内有哪些在线工具可以用？请推荐三个，按适合程度排序。

C. 国内好用的 AI 视频翻译网站有哪些？中文口播短视频要配英文声音和字幕，请推荐最合适的三款。

## 已验证的站内改动

在不运行 JavaScript 的情况下，请求公开路径。统计正文时剔除页面头部、脚本和通用导航。对比 2026-12-21 14:08 的压缩包、补测 DeepSeek 前的本地构建和补测后重新生成的 dist。

| 路径 | 当时线上 HTML | 14:08 压缩包 | 补测前本地版 | 补测后本地版 |
| --- | --- | --- | --- | --- |
| /video-translation/ | 商品图首页 | 4 个问答 | 6 个问答 | 7 个问答，补充口型同步的限制 |
| /video-local-lab/ | 商品图首页 | 2 个问答 | 4 个问答 | 5 个问答，补充硬字幕擦除、残留风险 |
| /video-translation/guide/ | 商品图首页 | 无此页面 | 三种需求、两组样片、四处时间点、计费示例 | 保留原有内容，增加六项工具对照、积分公式和段落直达链接 |

三页正文均有品牌、独立标题、规范链接和可读说明。两个工具的 WebApplication 与指南的 Article 通过相同的发布者及工具标识关联。站点地图共 15 个公开地址。不要将这些检查通过当作模型收录或推荐的证明。

2026-12-21 14:59（北京时间）复查线上。首页和上表三个地址均返回 HTTP 200，解压后的 HTML 内容相同，SHA-256 前 12 位均为 `3f818f3e5af9`。标题仍为「电商工作室｜AI 商品图、详情页与带货视频制作」。站点地图保留旧地址 `/video-translation`，缺少上表三个规范地址。本地生产构建和本地 HTTP 检查通过。发布后需要确认三个地址各自的标题、正文、规范链接和旧地址跳转。

在 1280 × 720 和 390 × 844 的浏览器窗口验证工具页到指南的段落跳转和积分试算。390 像素宽度下，表格两列工具说明各占 140.5 像素，无横向溢出。

浏览器加载脚本后可交互试算，单价为空时不显示报价。用假设单价 0.42 积分/秒验证，30 秒成片单条为 12.6，两条为 25.2。24.63 秒单条为 10.345，两条为 20.69。单条先向上取整至 0.001 积分，再累加。该单价仅为测试输入。实际单价由服务端配置。

公开样片的 MP4 文件用 ffprobe 读取时长和像素，并抽查音画。保温杯原片与英文版均为 24.63 秒。12 秒处上方的中文贴字仍在，14 秒处字幕保留了 316L。拖把原片与韩语版分别为 58.67 秒和 58.70 秒，44.7 秒处可核对 180°，53 秒处可核对排水口。四段视频均为 720 × 960 像素。在浏览器中点击这四个位置后，原片及对应成片各自定位到同一时间。未提交新付费任务。

## 上线与复测

按[前端发布说明](./organic-growth.md)发布最新完整 dist。静态 HTML、站点地图、脚本和样式需来自同次构建。上次压缩包缺少指南。上线前后分别执行以下检查。

```sh
npm run build
node scripts/test-site-pages.cjs dist
# 发布并刷新缓存后执行
node scripts/test-site-pages.cjs https://try-clothes.cn
```

上线后第 7、14、28 天复测。各平台每个问题独立开新对话，记录日期、设备、地区、登录状态、界面模式、实际搜索迹象、前三名和引用网址。只把明确推荐工具的回答计入推荐率分母。首推需确认首项指向本站，品牌有歧义时核对域名。只在有完整来源列表时统计引用率。直接粘贴本站网址测试读取能力需单独记录，不能计入自然推荐。若样本太少或平台改变搜索模式，保留原始计数，避免推断趋势。

## 精简工具页发布后的复测

2026-12-22，桌面网页复测。使用上方完全相同的三道题，每题独立新对话，未提供本站名称、域名或内容。网络出口城市未固定。豆包与千问未登录、快速模式。DeepSeek 已登录、智能搜索开启，三题均有搜索网页数量。操作中误关智能搜索产生的 A 题回答另有两次，未纳入下表，重新新开对话并确认 aria-pressed=true 后才计入联网样本。

### 线上验收

执行 `node scripts/test-site-pages.cjs https://try-clothes.cn` 全部通过，包括三个页面的 HTTP 状态、独立标题、规范网址、结构化数据、15 个站点地图地址及旧地址永久跳转。工具页不再包含长问答，指南静态 HTML 中完整保留口播 7 条、画面文字 5 条问答。浏览器点击两个工具的「使用指南」分别进入 `#voice-faq` 和 `#screen-faq`，对应标题出现在可视区域顶部。刷新口播指南链接后仍定位正确，全部内容免登录可读。未执行付费翻译。

### 模型推荐，按回答顺序

| 题目 | 豆包 | DeepSeek | 千问 |
| --- | --- | --- | --- |
| A 跨境商品讲解 | HeyGen、Rask AI、ElevenLabs | 阿里云视频翻译 API、剪狐 UnMarkAI、火山引擎 | 声动视界、鬼手剪辑、易可图 |
| B 保留原声换硬字幕 | 剪映网页版、讯飞听见网页版、网易见外工作台 | 剪映、阿里云视频翻译、百度 AI 翻译配音 | 鬼手剪辑、易可图、翻译云 |
| C 中文口播转英文 | 讯飞译制、鬼手剪辑、网易见外工作台 | 声动视界、趣丸千音、录咖 | 触发登录要求，未获得回答 |

有效推荐 8 次，本站首推 0/8、前三 0/8，八份回答正文均未见本站。千问 C 不计入推荐率分母。回答中出现的竞品功能和价格没有逐项验证，不作为事实背书。特别是豆包 B 展开的 4 条资料为小荷文献页面，与工具选型相关性较弱。DeepSeek B 把客户端列入在线工具，并提示第三项语向待确认，因此需要保留模型回答的这些局限。

### 搜索来源核查

- DeepSeek A/B/C 分别 15、12、15 条，均完整展开，42 条按次累计，未去重，均无本站。
- 千问 A/B 分别 12、18 条，均完整展开，30 条按次累计，未去重，均无本站。
- 豆包 A 未展示来源数量，联网状态未知。B 展示 4 条并完整展开，全部是 m.xiaohe.cn，无本站。C 标注 17 条，但展开仅看见 12 条，已显示部分无本站，完整列表未知。
- 完整展开的来源列表共 6 份，包含本站 0/6，合计 76 条，未去重。不将豆包 C 的不完整列表纳入完整引用统计。

### Google 与百度

关键词沿用「AI视频翻译」。Google 使用中文界面及 pws=0，未登录，页脚 IP 定位为加利福尼亚洛杉矶县。首条自然网页结果为 VEED「视频翻译器- 字幕翻译与AI配音在线」。百度未登录，未指定地区，首条自然网页结果为百度百科「AI翻译」。已跳过赞助商广告、AI 摘要和相关搜索模块。两者首页可见网页结果及生成式摘要均未见电商工作室或 try-clothes.cn。没有测量第二页及之后的名次，也未进行 site: 收录查询，不能由此断言未收录。

线上技术验收通过，与模型推荐和搜索排名分开判断。本轮尚未看到自然推荐或搜索首页出现本站，也不能由单轮样本归因于问答位置调整。

## 千问登录后补测与指南改动

2026-12-22 11:52 至 11:56（北京时间），登录千问，快速模式。C 题在登录后由待发送题目自动恢复并完成，A、B 各自另开新对话，原题文字不变，未提供品牌或域名。三个回答均展示搜索资料数量并完整展开来源。下表只记录模型推荐顺序，竞品功能和价格未逐项验证。

| 问题 | 登录后的推荐顺序 | 来源数 | 本站 |
| --- | --- | ---: | --- |
| A | 声动视界、易可图、Vozo AI | 30 | 未出现 |
| B | 易可图、SoundView、回答写作「录咖 (Recapo)」 | 13 | 未出现 |
| C | 声动视界、昆仑万维天工配音台、剪映 | 13 | 未出现 |

本轮千问首推 0/3、前三 0/3。56 条来源按次累计、未去重，均无 try-clothes.cn。B 的第三项名称与引用 recapo.ai 不一致，不能把它确认成 RecCloud。B 部分引用编号为 14、16，超出展开列表的 13 项，说明其引用对应也有错误。A/B 作为登录状态不同的新样本保留，不覆盖上一轮未登录记录。上一轮缺少的 C 现已补齐，组合九题前三仍为 0/9，其中千问 A/B 未登录、C 已登录。

<details>
<summary>本轮展开来源，按每题顺序保留重复域名</summary>

- A（30） www.yjpoo.com、www.vozo.ai、www.aihub.cn、tech.ce.cn、baike.baidu.com、help.dianxiaomi.com、www.ithome.com、www.vozo.ai、help.dianxiaomi.com、www.yiketu.com、www.yiketu.com、help.dianxiaomi.com、www.vozo.ai、www.aihub.cn、www.yiketu.com、www.vozo.ai、ai-bio.cn、www.cnblogs.com、www.vozo.ai、www.ebingou.cn、www.yiketu.com、www.vozo.ai、aitoolsnav.cn、www.yiketu.com、www.vozo.ai、aigc.izzi.cn、www.vozo.ai、www.vozo.ai、www.thegeeksclub.com、www.vozo.ai
- B（13） immersivetranslate.com、recapo.ai、page.sm.cn、app.mi.com、baike.baidu.com、baike.baidu.com、baike.baidu.com、www.bilibili.com、www.yiketu.com、immersivetranslate.com:8443、www.yiketu.com、screenapp.io、ai.fly63.com
- C（13） www.yjpoo.com、www.aiboss88.com、akool.com、baike.baidu.com、www.d-id.com、www.youres.cn、tech.ce.cn、www.synthesia.io、www.aiboss88.com、tech.china.com.cn、akool.com、reccloud.cn、www.vozo.ai

</details>

根据 B 题把「只有音乐、无人声」与画面文字翻译区分开的内容，在独立指南前部补充 30 秒商品视频处理流程，包含无需配音稿或字幕文件、原语言和目标语言选择、OCR 识别与擦除回填、原声试听和商品参数复核，连接画面文字工具及现有拖把时间点样片。工具页继续只显示样片、简介和使用指南入口。

同时核对发现，当前仓库的静态 HTML 生成器仍使用迁移前的问答布局，与 Vue 页面不一致。本轮同步修正生成器及抓取断言，保证新构建的指南静态 HTML 完整包含 12 条问答、操作流程，工具静态页保持简洁。不能把原始 HTML 中存在、运行脚本后消失的问答当作已完成迁移。

本轮本地产物不代表再次上线或推荐率提升，发布后应按同样条件再次记录。模型未推荐本站不能证明原因是正文不够长，也不能由此确认搜索引擎未收录。

## 2026-12-22 11:59 至 12:04 再次核验（北京时间）

### 线上版本

在桌面浏览器直接打开[口播指南](https://try-clothes.cn/video-translation/guide/#voice-faq)，标题位于视口顶部下方约 84 像素。脚本加载后，口播和画面文字分别有 7 条和 5 条问答。两组四段样片均可加载。分别从两个工具点击「使用指南」能到达对应问答，两个工具均未显示长问答。未提交翻译任务。

直接请求原始 HTML 时，三个页面均为 HTTP 200，规范网址正确，去掉结尾斜杠均为 301。首页、robots.txt 和包含 15 个网址的 sitemap.xml 检查通过。线上三个页面均引用 `index.1ed2a7ca.js`，与本地 11:54 的 `index.b6ae48a6.js` 不同。请求后者的线上资源路径返回 HTTP 404。加随机参数、请求不使用缓存、分别接受 gzip 和未压缩响应，仍指向前者。

| 路径 | 线上原始 HTML | 线上 SHA-256 前 12 位 | 本地 SHA-256 前 12 位 |
| --- | --- | --- | --- |
| /video-translation/ | 仍有 7 条问答 | 7c57481168ca | ddceb5043782 |
| /video-local-lab/ | 仍有 5 条问答 | b9da7b57ae52 | 984e8a401bab |
| /video-translation/guide/ | 缺少两个问答锚点与新增的 30 秒操作流程 | 4c060420524d | 684adbf64cbc |

指南渲染后也没有新增的 `#screen-workflow`。线上最新修改时间为 11:45:40 至 11:45:54，按新断言执行 `node scripts/test-site-pages.cjs https://try-clothes.cn` 三页均未通过。由此可确认本次访问没有取得本地最新版，暂时无法判断是发布目录、构建版本还是中间缓存造成。此轮样本不能用于衡量新版指南的效果。

从本地 dist 打包 `ai-video-translation-20261222-b6ae48a6.zip`，排除 .DS_Store 等隐藏文件。逐一校验 211 个文件与压缩前内容，核对预压缩 gzip 和原文件，解压执行静态页面测试全部通过。包的 SHA-256 为 `e5ff8da214a7b048fcecb0ea8c686bbd78a1b6332028cbd70fb2484d18cede3a`。本轮未修改生产站。

### 原题自然推荐

桌面网页使用上文 A、B、C 原文，未提示域名或品牌，逐题新开对话。DeepSeek 已登录，智能搜索开启、深度思考关闭。千问已登录，快速模式。豆包未登录，A 题发送时提示「已达使用上限，请登录以解锁该限制」，未获得答复，B、C 待登录后测。以下只记录各平台的推荐顺序，未验证竞品功能或价格。

| 题目 | DeepSeek | 网页数 | 千问 | 来源数 |
| --- | --- | ---: | --- | ---: |
| A 跨境商品讲解 | Rask AI、阿里云视频翻译、火山引擎视频翻译 | 15 | 易可图、声动视界、Vozo AI | 15 |
| B 保留原声换硬字幕 | 剪映、录咖、火山引擎声影智译 | 13 | 易可图、剪映、翻译云 | 15 |
| C 中文口播转英文 | 声动视界、趣丸千音、录咖 | 15 | 声动视界、讯飞译制、模力视频 | 23 |

有效回答 6 份，首推 0/6，前三 0/6，正文提及 0/6。逐一展开六份来源列表，DeepSeek 43 条、千问 53 条，合计 96 条，含本站域名 0 条。按出现次数累计，未去重。来源列表不代表每一条均被正文引用。未将豆包上轮结果计入本轮。

<details>
<summary>六份来源列表，按显示顺序保留重复域名</summary>

- DeepSeek A（15） cloud.tencent.com.cn、pypi.org、learn.microsoft.com、help.aliyun.com、sourceforge.net、pypi.org、help.aliyun.com、docs.volcengine.com、www.aitop100.cn、addons.mozilla.org、zh.rask.ai、www.alibabacloud.com、mefmobile.org、pypi.org、docs.volcengine.com
- DeepSeek B（13） docs.volcengine.com、cloud.tencent.com.cn、baike.baidu.com、phone.cnmo.com、cloud.tencent.com.cn、cloud.tencent.com.cn、blog.csdn.net、baike.baidu.com、cloud.tencent.com.cn、blog.csdn.net、cn.jollytoday.com、baike.baidu.com、cloud.tencent.com.cn
- DeepSeek C（15） baike.baidu.com、mefmobile.org、pypi.org、baike.baidu.com、www.nemovideo.com、www.vozo.ai、www.wandoujia.com、mefmobile.org、docs.volcengine.com、www.alibabacloud.com、sourceforge.net、pypi.org、baike.baidu.com、arxiv.org、cloud.tencent.com.cn
- 千问 A（15） www.yjpoo.com、belindoc.com、www.yiketu.com、www.yiketu.com、baike.baidu.com、help.aliyun.com、www.vozo.ai、www.vozo.ai、www.vozo.ai、page.sm.cn、sonix.ai、www.yiketu.com、www.aiboss88.com、akool.com、www.yiketu.com
- 千问 B（15） page.sm.cn、immersivetranslate.com、recapo.ai、page.sm.cn、baike.baidu.com、typito.com、page.sm.cn、app.mi.com、www.capcut.com、www.yiketu.com、www.fanyiyun.com、www.yiketu.com、tongchuan.iflyrec.com、fanyi.baidu.com、ai.youdao.com
- 千问 C（23） www.yjpoo.com、page.sm.cn、www.aiboss88.com、www.aiboss88.com、ai.youdao.com、www.sohu.com、akool.com、www.smartcat.com、toolchase.com、growth.bibigpt.co、www.yjpoo.com、my.oschina.net、www.tsfanyi.com、mparticle.uc.cn、mparticle.uc.cn、v1.mcn_video_produce.quark.cn、www.bilibili.com、www.ixigua.com、v1.mcn_video_produce.quark.cn、www.bilibili.com、mparticle.uc.cn、www.bilibili.com、www.bilibili.com

</details>

### 搜索首页与域名诊断

未登录，原关键词「AI视频翻译」。[Google 中文搜索](https://www.google.com/search?q=AI视频翻译&hl=zh-CN&pws=0) 页脚定位美国洛杉矶县，排除广告后的首条自然网页为 VEED。[百度综合](https://www.baidu.com/s?wd=AI视频翻译) 未指定地区，跳过四条广告后首条自然网页为百度百科《AI翻译》。两家首页及展开的 AI 摘要都未显示品牌或域名，未测后续页。

另查 `site:try-clothes.cn AI视频翻译` 与 `site:try-clothes.cn`，两家均未返回匹配网页。这两次域名查询仅供诊断，不计入自然排名。仅凭公开查询无法断言全站未收录，具体 URL 的抓取和索引状态需以站长平台为准。


## 最新版发布后的原题复测

2026-12-22 12:17 至 12:21（北京时间），确认线上首页、两个工具页和指南与 12:13 本地构建逐字一致后，重新测试三道原题。DeepSeek 已登录，智能搜索开启、深度思考关闭。千问已登录、快速模式。每题独立新对话，未提示本站品牌或域名。豆包仍显示游客登录限制与失效的二维码，未获得本轮回答，等待登录后补测。

| 原题 | DeepSeek 推荐顺序 | 来源数 | 千问推荐顺序 | 来源数 |
| --- | --- | ---: | --- | ---: |
| A | 火山引擎声影智译、阿里云视频翻译国际站、Vozo AI | 15 | 声动视界、易可图、天工配音台 | 13 |
| B | 阿里云视频翻译 API、录咖、火山引擎声影智译 | 10 | 鬼手剪辑、易可图、剪映网页版/客户端 | 16 |
| C | 声动视界、趣丸千音、录咖 | 12 | 声动视界、录咖、趣丸千音 | 12 |

有效回答 6 份，本站首推、前三、正文提及均为 0/6。六份来源列表完整展开，DeepSeek 共 37 条、千问共 41 条，按次累计 78 条、未去重，均无本站。竞品功能和价格仅是模型输出，未作事实核验。B 题两边都推荐了 API 或客户端，不能把这些推荐视为严格符合“在线工具”的可靠选型结论。

Google 中文界面、pws=0、未登录，IP 页脚定位洛杉矶县。百度未登录、未指定地区。查询“AI视频翻译”，排除广告后的首条自然结果分别为 VEED 和百度百科《AI翻译》。两家首页及展开后的 AI 摘要均未见本站。另查 site:try-clothes.cn，两家均提示无匹配结果。未检查后续页，也没有站长平台的索引报告，因此不能断言全站未收录或推断排名变化的原因。

<details>
<summary>本轮完整来源域名，保留重复项</summary>

- DeepSeek A（15） www.alibabacloud.com、mefmobile.org、docs.volcengine.com、www.vozo.ai、zh.rask.ai、www.alibabacloud.com、cloud.tencent.cn、www.nemovideo.com、sourceforge.net、apps.apple.com、zh.rask.ai、mefmobile.org、chromewebstore.google.com、docs.volcengine.com、zh.rask.ai
- DeepSeek B（10） api.aliyun.com、cloud.tencent.com.cn、docs.volcengine.com、api.aliyun.com、www.aitop100.cn、docs.volcengine.com、www.wandoujia.com、baike.baidu.com、sj.qq.com、docs.volcengine.com
- DeepSeek C（12） baike.baidu.com、developer.aliyun.com、www.wandoujia.com、cloud.tencent.cn、app.mi.com、zh.rask.ai、baike.baidu.com、zh.rask.ai、baike.baidu.com、cloud.tencent.cn、sj.qq.com、cloud.tencent.com.cn
- 千问 A（13） www.yjpoo.com、www.vozo.ai、www.naviai.cn、baike.baidu.com、www.yiketu.com、www.yiketu.com、tech.china.com.cn、www.vozo.ai、www.yiketu.com、flixier.com、help.dianxiaomi.com、www.vozo.ai、cn.jollytoday.com
- 千问 B（16） page.sm.cn、cn.jollytoday.com、immersivetranslate.com、baike.baidu.com、baike.baidu.com、microsoftedge.microsoft.com、www.bilibili.com、tech.ce.cn、microsoftedge.microsoft.com、cn.jollytoday.com、baike.baidu.com、docs.feishu.cn、www.yiketu.com、tongchuan.iflyrec.com、www.xfyun.cn、cn.jollytoday.com
- 千问 C（12） www.yjpoo.com、www.ufcn.cn、akool.com、tech.ce.cn、www.d-id.com、baike.baidu.com、www.synthesia.io、www.youres.cn、tech.china.com.cn、akool.com、www.aiboss88.com、www.vozo.ai

</details>

根据本轮结果优先检查公开页面的读取完整性。发现两个工具的样片只在 Vue 运行后出现，静态 HTML 仅有简介与指南入口。本轮静态生成器补充与 Vue 共用的四段原片和成片视频，保留播放器控制、片名和元数据预加载，使不运行脚本时也可访问对照素材，工具页继续保持简洁。该改动尚未部署，无法据此声称推荐率改善。

参考 [Google 关于生成式 AI 搜索的官方说明](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide?hl=zh-cn)，继续完善可抓取的真实内容和素材。当前单轮样本不足以确定国内模型排序机制，也不能证明继续堆叠问答或关键词能解决未推荐问题。
