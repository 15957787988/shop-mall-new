export const example = {
  name: '奶油白半自动咖啡机',
  detail: '木质手柄与不锈钢冲煮头',
  scene: '晨光照进的家庭厨房，浅色石材台面',
}

export function productPrompts(input: typeof example) {
  const name = input.name.trim()
  if (!name) {
    return []
  }
  const detail = input.detail.trim()
  const scene = input.scene.trim() || '明亮简洁、符合商品用途的真实使用环境'
  const subject = `拍摄一件${name}。${detail ? '商品特征为' + detail + '。' : ''}`
  const consistency = '如有参考图，严格保持原图中的外形、比例、颜色与标识，不增加文字或配件。'
  return [
    {
      title: '白底主图',
      text:
        subject +
        '正面略偏侧的平视角度，完整展示商品轮廓，主体居中占画面约八成。纯白背景，左上方大面积柔光，底部保留浅淡接触阴影。' +
        consistency,
    },
    {
      title: '使用场景图',
      text:
        subject +
        '场景为' +
        scene +
        '。中景，商品位于右侧三分线，左侧预留文案空间。环境光与商品受光方向一致，背景保留层次，前景不遮挡商品。' +
        consistency,
    },
    {
      title: '材质细节图',
      text:
        subject +
        '近距离拍摄' +
        (detail || '商品最具辨识度的可见细节') +
        '。用侧向掠射光表现表面纹理，保留部分外轮廓交代细节位置。焦点落在材质交界处，控制高光，避免过度磨皮。' +
        consistency,
    },
  ]
}
