import { BRAND_NAME } from '../../lib/brand'
import {
  screenExamples,
  screenTextPath,
  screenUploadRule,
  translationPath,
  voiceExamples,
  voiceUploadRule,
} from '../../lib/translationMedia'

export const choices = [
  {
    goal: '中文口播转英文配音和字幕',
    setting: '选中文转英语，识别视频人声（ASR），开启「字幕＋语音翻译」。',
    path: translationPath,
  },
  {
    goal: '保留原声，给口播加译文',
    setting: '选「字幕翻译」。按录音翻译用 ASR，按原片已有的硬字幕翻译用 OCR。',
    path: translationPath,
  },
  {
    goal: '替换画面里的中文字幕，保留原声和音乐',
    setting: '原语言选简体中文，目标语言选英语。也可同时选择多种目标语言，分别制作成片。',
    path: screenTextPath,
  },
]

export const screenWorkflow = {
  heading: '30 秒商品视频怎样保留原声，把中文字幕和卖点贴字换成英文？',
  summary: `${BRAND_NAME}的视频画面文字翻译适合只有音乐和贴字、没有口播的商品演示，也适合已有硬字幕的视频。处理流程是 OCR 识别、原字擦除、译文回填，保留原声和背景音乐。`,
  steps: [
    '打开视频画面文字翻译，上传 MP4。按画面文字选择原语言，例如简体中文，再选择英语作为目标语言。无需准备配音稿或字幕文件。',
    '查看上传限制和预估通用积分后提交。只有画面卖点需要翻译时使用此工具；需要把中文人声改成英文配音时，改用 AI 视频翻译。',
    '完成后预览视频，暂停检查原中文是否残留、英文是否挡住商品，以及型号、单位、转场处的文字。试听原声和配乐，再下载成片。',
  ],
  caution:
    '擦除和排版效果取决于原片。透明字、快速移动的文字、复杂背景和包装小字需要人工复核。下方拖把样片可按 44.7 秒和 53 秒对照译文与画面。',
}

export const toolComparison = {
  heading: `${BRAND_NAME}的两种视频翻译工具怎么选？`,
  paths: [translationPath, screenTextPath],
  rows: [
    {
      label: '声音',
      voice: '可生成英文配音，也可只加字幕、保留原声',
      screen: '保留原声和配乐，不生成配音',
    },
    {
      label: '文字',
      voice: '按人声或已有字幕翻译，画面贴字可能仍是中文',
      screen: '识别硬字幕和卖点贴字，尝试擦除原字并合成译文',
    },
    { label: '上传', voice: voiceUploadRule, screen: screenUploadRule },
    {
      label: '交付',
      voice: '每次一种目标语言，下载 MP4，不单独导出 SRT',
      screen: '每个视频按所选语言分别生成成片',
    },
    {
      label: '计费',
      voice: '按单条成片的实际时长计费',
      screen: '每条成片分别计费，多种语言累加',
    },
    {
      label: '需复核',
      voice: '不支持口型同步，出镜口播要检查音画配合',
      screen: '转场处可能残留原字，检查数字、单位和换行',
    },
  ],
}

export const comparisons = [
  {
    heading: '保温杯口播从中文换成英文，哪些字还要检查？',
    videos: voiceExamples,
    detail:
      '中文原片和英文译制版均为 24.63 秒，720 × 960 像素。可以先听同一段口播，再看字幕和画面贴字。',
    checks: [
      {
        seconds: 12,
        text: '下方字幕已变成英文，上方两处黄色贴字「保温6h」「保冰24h」仍是中文。如果海外买家也需要读懂这些参数，发布前还要单独处理贴字。',
      },
      {
        seconds: 14,
        text: '中文口播提到 316L 不锈钢，英文字幕保留了材质编号 316L。原片同一句中的「耐锈」在英文版要到下一条字幕才出现，核对时要连看两句。',
      },
    ],
  },
  {
    heading: '旋转拖把演示没有口播，画面卖点怎么翻成韩语？',
    videos: screenExamples,
    detail:
      '中文原片 58.67 秒，韩语字幕版 58.70 秒，均为 720 × 960 像素。两段视频在下列片段中都能听到原来的配乐。',
    checks: [
      {
        seconds: 44.7,
        text: '拖把伸进沙发底部，原片的「180°躺平」在韩语版显示为「180°로 눕혀」。先核对角度和单位，再看多行文字是否挡住拖把头。',
      },
      {
        seconds: 53,
        text: '画面切到排水口，中文「自带排水口」对应韩语「배수구가 있어」。观察转场前后，检查文字与正在演示的部件是否匹配。',
      },
    ],
  },
]

export const costExample = {
  heading: '30 秒的商品视频需要多少积分？',
  text: '单条成片的预估通用积分 = 成片秒数 × 每秒积分单价，向上取整到 0.001 积分。英文配音成片为 30 秒，就按 30 秒计算。画面文字翻译生成英语和韩语两条成片，各为 30 秒，共计费 60 秒。两个工具的单价请分别在登录后查看，最终按实际输出时长结算。',
}
export const sampleNote =
  '时长取自公开 MP4 文件，四舍五入到 0.01 秒。以上是两组样片的逐段观察，不能据此推算其他视频的翻译准确率或处理耗时。'
