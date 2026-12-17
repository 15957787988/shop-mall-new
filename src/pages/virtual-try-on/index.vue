<template>
  <div class="creation-workbench">
    <aside class="creation-form">
      <div class="creation-form__body scroll-area">
        <Alert v-if="isLoggedIn && configError" type="warning" :message="configError"
          ><template #action><Button @click="loadFashionConfig">重试</Button></template></Alert
        >
        <Alert v-if="isLoggedIn && submitError" type="warning" show-icon :message="submitError" />
        <fieldset :disabled="locked" :inert="locked ? '' : undefined">
          <section
            v-for="group in uploadGroups"
            :key="`${tool.code}-${group.key}`"
            class="creation-section"
          >
            <h3>{{ group.label }}</h3>
            <Radio.Group
              v-if="isFashion && group.key === 'garment'"
              v-model:value="productMode"
              class="fashion-product-mode"
              option-type="button"
              button-style="solid"
              :options="[
                { label: '单个商品', value: 'single' },
                { label: '批量上传', value: 'batch' },
              ]"
            />
            <p v-if="isFashion && productMode === 'batch'">
              一次最多上传
              {{ modeConfig?.maxBatch }}
              张，每张原图作为独立商品或一套搭配；模特和生成设置整批共用。
            </p>
            <p v-if="productMode === 'single'">上传 1 张商品原图，生成 1 张穿戴图。</p>
            <ImageUpload
              :key="`${tool.code}-${group.key}-${uploadVersion}-${productMode}`"
              :existing-urls="references[group.key] || []"
              :max-count="productMode === 'batch' ? modeConfig?.maxBatch : 1"
              :file-size="modeConfig?.maxFileMb"
              :empty-desc="`JPG / PNG / WebP · 单张小于 ${modeConfig?.maxFileMb}MB`"
              preview
              drag
              @upload-complete="references[group.key] = productMode === 'single' ? $event.slice(0, 1) : $event"
              @uploading-change="uploads[group.key] = $event"
            />
          </section>
          <section class="creation-section">
            <div class="creation-fields creation-fields--settings">
              <label
                >模型<Select
                  v-model:value="modelId"
                  :options="modelOptions"
                  :loading="modelsLoading"
                  :disabled="locked"
                  placeholder="请选择模型"
              /></label>
              <label v-if="ratioOptions.length"
                >图片比例<Select v-model:value="aspect" :options="ratioOptions" :disabled="locked"
              /></label>
              <label v-if="resolutionOptions.length"
                >分辨率<Select
                  v-model:value="resolution"
                  :options="resolutionOptions"
                  :disabled="locked"
              /></label>
              <label v-if="isGptImageFlare"
                >输出格式<Select
                  v-model:value="outputFormat"
                  :options="outputFormatOptions"
                  :disabled="locked"
              /></label>
            </div>
            <p v-if="isLoggedIn && modelsError" class="creation-error">
              {{ modelsError }} <button type="button" @click="loadModels">重试</button>
            </p>
            <p v-if="referenceError" class="creation-error">{{ referenceError }}</p>
          </section>
          <FashionModelPanel
            v-if="isFashion && (tool.code === 'virtual-try-on' || fashionMode === 'wear')"
            :key="tool.code"
            :batch="productMode === 'batch'"
            :urls="references.person || []"
            :models="models"
            :models-loading="modelsLoading"
            :disabled="submitting || planning || !!pendingItems"
            @update:urls="references.person = $event"
            @busy="modelBuilding = $event"
          />
          <section v-if="!isFashion" class="creation-section">
            <h3>商品信息<small>建议填写真实卖点</small></h3>
            <label
              >商品 / 品牌名称<Input
                v-model:value="title"
                :maxlength="100"
                placeholder="如：轻量通勤双肩包"
            /></label>
            <div class="creation-copy-heading">
              <label for="creation-selling-points">商品卖点 / 展示文案</label>
              <AiWriteButton
                v-if="tool.code === 'detail-page'"
                :loading="aiWriting"
                :disabled="locked || !images.length || Object.values(uploads).some(Boolean)"
                @click="handleAiWrite"
              />
            </div>
            <Input.TextArea
              id="creation-selling-points"
              v-model:value="sellingPoints"
              :rows="3"
              :maxlength="1000"
              placeholder="只填写商品真实信息，例如材质、使用场景和希望出现的文案"
            />
          </section>
          <section v-if="!isFashionWear" class="creation-section">
            <h3>
              {{ tool.code === 'detail-page' ? '快捷优化项' : isFashion ? '生成类型' : '输出内容'
              }}<small>已选 {{ outputs.length }} 张</small>
            </h3>
            <p v-if="tool.code === 'detail-page'">
              可多选，每项生成一张独立图片。尺寸、参数、成分和售后政策请在商品信息中填写，未提供的内容不会编造。
            </p>
            <div
              :class="[
                'module-options',
                { 'module-options--fashion-basic': isFashion && fashionMode === 'basic' },
              ]"
            >
              <label
                v-for="module in tool.modules"
                :key="module.id"
                :class="{ selected: selectedModules.includes(module.id) }"
                ><input v-model="selectedModules" type="checkbox" :value="module.id" /><span
                  class="module-options__copy"
                >
                  <span>{{ module.name }}</span>
                  <small v-if="module.description">{{ module.description }}</small> </span
                ><InputNumber
                  v-if="
                    isFashion &&
                    fashionMode === 'basic' &&
                    module.maxCount > 1 &&
                    selectedModules.includes(module.id)
                  "
                  v-model:value="fashionCounts[module.id]"
                  :min="1"
                  :max="module.maxCount"
                  aria-label="生成张数"
                  @click.stop.prevent />
                <CheckOutlined v-if="selectedModules.includes(module.id)"
              /></label>
            </div>
          </section>
          <section v-if="!isFashionWear" class="creation-section">
            <h3>{{ isFashion ? '补充要求' : '创作方向' }}</h3>
            <div v-if="!isFashion" class="creation-fields">
              <label
                >{{ tool.code === 'detail-page' ? '上架平台 / 用途' : '用途'
                }}<Select
                  v-model:value="platform"
                  :options="platformOptions"
                  :disabled="locked" /></label
              ><label
                >文案语言<Select
                  v-model:value="language"
                  :options="languageOptions"
                  :disabled="locked"
              /></label>
            </div>
            <label
              >补充要求<Input.TextArea
                v-model:value="requirements"
                :rows="3"
                :maxlength="1000"
                placeholder="选填，例如：风格方向、商品卖点、使用场景、展示细节等"
            /></label>
          </section>
        </fieldset>
      </div>
      <footer class="creation-form__footer">
        <small v-if="!references.person?.length">请先生成模特形象或上传基准模特图，再生成穿戴图。</small>
        <small v-else>{{ productMode === 'batch' ? '每个商品生成 1 张，全部商品共用当前基准模特。' : '当前商品生成 1 张穿戴图。' }}</small>
        <Button
          type="primary"
          size="large"
          block
          :loading="submitting || planning"
          :disabled="!isLoggedIn || submitting || planning || (!pendingItems && !canSubmit)"
          @click="generate"
          ><ThunderboltOutlined />{{
            planning
              ? `正在规划穿搭（已完成 ${fashionPlans.length}/${productReferences.length}）`
              : pendingItems
              ? '核对并继续原请求'
              : isFashion
              ? `生成${tool.name}（${formatModelPoints(points)}）`
              : `生成${outputs.length ? ` ${outputs.length} 张` : ''}图片（${formatModelPoints(
                  points
                )}）`
          }}</Button
        ><small>每张图片独立结算；失败后按现有规则解冻。</small>
      </footer>
    </aside>
    <main class="creation-results scroll-area">
      <VirtualTryOnResults :revision="revision" hide-heading />
    </main>
  </div>
</template>

<script setup lang="ts">
import { platformOptions, languageOptions } from '@/constants/creation-options'
import AiWriteButton from '@/components/AiWriteButton.vue'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Alert, Button, Input, InputNumber, Radio, Select } from 'ant-design-vue'
import { CheckOutlined, ThunderboltOutlined } from '@ant-design/icons-vue'
import ImageUpload from '@/components/UploadFile/src/ImageUpload.vue'
import { loadStudioModels, type CommonAiModelItem } from '@/pages/virtual-try-on/api'
import { formatModelPoints } from '@/lib/modelPricing'
import { modelQuote, useModelPoints } from '@/composables/useModelPoints'
import { useAuth } from '@/composables/useAuth'
import { useToast } from '@/composables/useToast'
import { ApiError } from '@/types/api'
import { aiWriteSellingPoints } from '@/service/api/shop-image-group'
import { imageTool } from '@/lib/creation/catalog'
import {
  loadFashionWorkbenchConfig,
  planFashionBasic,
  planFashionPhotoshoot,
  submitCollection,
  type FashionMode,
  type FashionWorkbenchConfig,
  type CollectionItem,
  type FashionPhotoshootPlan,
} from '@/pages/virtual-try-on/api'
import VirtualTryOnResults from './components/VirtualTryOnResults.vue'
import FashionModelPanel from '@/components/creation/ModelImagePanel.vue'

// ponytail: dev 预填参考图，上线前删或改 env 门控
const MOCK_REFERENCE_URL = 'https://cdn.quantv.com/canvas/featured/1792138387159_5dr62fcnpcg.png'

const route = useRoute()
const fashionMode = ref<FashionMode>('wear')
const productMode = ref<'single' | 'batch'>('single')
const fashionCounts = reactive<Record<string, number>>({})
const fashionConfig = ref<FashionWorkbenchConfig>()
const configError = ref('')
const modeConfig = computed(() => fashionConfig.value?.[fashionMode.value])
const modelBuilding = ref(false)
const tool = computed(() => ({
  ...imageTool('virtual-try-on'),
  ...modeConfig.value,
  groups: modeConfig.value?.groups || [],
  modules: (modeConfig.value?.modules || []).filter(module => module.id === 'outfit-main'),
  defaults: ['outfit-main'],
  rule: '',
}))
const isFashion = computed(() => ['virtual-try-on', 'fashion-set'].includes(tool.value.code))
const isFashionWear = computed(
  () => isFashion.value && (tool.value.code === 'virtual-try-on' || fashionMode.value === 'wear')
)
const uploadGroups = computed(() =>
  tool.value.groups.filter((group) => !isFashion.value || group.key !== 'person')
)
const { isLoggedIn, openLogin, userInfo } = useAuth()
const { addToast } = useToast()
const title = ref('')
const sellingPoints = ref('')
const requirements = ref('')
const platform = ref('amazon')
const language = ref('中文')
const references = reactive<Record<string, string[]>>({})
const uploads = reactive<Record<string, boolean>>({})
const selectedModules = ref<string[]>([])
const outputs = ref<{ id: string; label: string }[]>([])
const models = ref<CommonAiModelItem[]>([])
const modelsLoading = ref(false)
const modelsError = ref('')
const modelId = ref<number>()
const aspect = ref('')
const resolution = ref('')
const outputFormat = ref('png')
const isGptImageFlare = computed(() => currentModel.value?.model === 'gpt-image-2.6-flare')
const outputFormatOptions = ['png', 'jpeg', 'webp', 'svg', 'gif'].map(value => ({
  label: ['svg', 'gif'].includes(value) ? `${value}（仅文生图）` : value,
  value,
  disabled: ['svg', 'gif'].includes(value),
}))
const submitting = ref(false)
const planning = ref(false)
const aiWriting = ref(false)
const fashionPlans = ref<FashionPhotoshootPlan[]>([])
const plannedFingerprint = ref('')
let disposed = false
const submitError = ref('')
const pendingItems = ref<CollectionItem[]>()
const revision = ref(0)
const uploadVersion = ref(0)
const locked = computed(
  () =>
    submitting.value ||
    planning.value ||
    aiWriting.value ||
    modelBuilding.value ||
    !!pendingItems.value
)
const currentModel = computed(() => models.value.find((model) => model.id === modelId.value))
const modelOptions = computed(() =>
  models.value.map((model) => ({
    value: model.id,
    label: `${model.name || model.model}${
      model.disabledReason ? `（${model.disabledReason}）` : ''
    }`,
    disabled: !!model.disabled,
  }))
)
const ratioOptions = computed(() =>
  (currentModel.value?.ratio || []).map((value) => ({ label: value, value }))
)
const resolutionOptions = computed(() =>
  (currentModel.value?.resolution || []).map((value) => ({ label: value, value }))
)
const productReferences = computed(() =>
  productMode.value === 'batch'
    ? (references.garment || []).map((url) => ({ ...references, garment: [url] }))
    : [{ ...references }]
)
const promptReferences = computed(() => productReferences.value[0] || references)
const images = computed(() =>
  tool.value.groups.flatMap((group) => promptReferences.value[group.key] || [])
)
const referenceError = computed(() => {
  const raw = Number(
    currentModel.value?.mediaLimits?.platformMaxImages ??
      currentModel.value?.mediaLimits?.maxImages ??
      9
  )
  const limit = Number.isFinite(raw) && raw >= 0 ? raw : 9
  return images.value.length > limit
    ? `当前模型最多支持 ${limit} 张参考图，请减少素材或更换模型。`
    : ''
})
const points = useModelPoints(() => {
  if (!currentModel.value || !outputs.value.length) return null
  return modelQuote(currentModel.value, {
    resolution: resolution.value,
    outputFormat: isGptImageFlare.value ? outputFormat.value : undefined,
    ratio: aspect.value,
    imageCount: images.value.length,
    count: outputs.value.length * productReferences.value.length,
  })
})
const canSubmit = computed(
  () =>
    !modelBuilding.value &&
    !aiWriting.value &&
    !Object.values(uploads).some(Boolean) &&
    !!currentModel.value &&
    !currentModel.value.disabled &&
    points.value != null &&
    !referenceError.value &&
    outputs.value.length > 0 &&
    !!modeConfig.value &&
    tool.value.groups.every((group) => (references[group.key] || []).length >= group.min)
)
const pendingKey = computed(
  () => `creation-pending:${userInfo.value?.id || 'anonymous'}:${tool.value.code}`
)
watch(modelId, () => {
  const model = currentModel.value
  if (!model?.ratio?.includes(aspect.value)) aspect.value = model?.ratio?.[0] || ''
  if (!model?.resolution?.includes(resolution.value))
    resolution.value = model?.resolution?.[0] || ''
})
watch(
  [
    tool,
    title,
    sellingPoints,
    requirements,
    platform,
    language,
    references,
    selectedModules,
    productMode,
    fashionCounts,
    aspect,
  ],
  () => {
    fashionPlans.value = []
    plannedFingerprint.value = ''
    outputs.value = tool.value.modules
      .filter((module) => selectedModules.value.includes(module.id))
      .flatMap((module) =>
        Array.from({ length: fashionCounts[module.id] || 1 }, () => ({
          id: module.id,
          label: module.name,
        }))
      )
  },
  { deep: true }
)
watch(modeConfig, () => {
  selectedModules.value = [...tool.value.defaults]
  for (const key of Object.keys(fashionCounts)) delete fashionCounts[key]
  for (const module of tool.value.modules) fashionCounts[module.id] = 1
})
watch(productMode, () => {
  references.garment = []
  uploadVersion.value++
})
watch(
  [() => tool.value.code, () => userInfo.value?.id],
  () => {
    for (const key of Object.keys(references)) delete references[key]
    for (const key of Object.keys(uploads)) delete uploads[key]
    title.value = ''
    sellingPoints.value = ''
    requirements.value = ''
    submitError.value = ''
    selectedModules.value = [...tool.value.defaults]
    for (const module of tool.value.modules) fashionCounts[module.id] = 1
    pendingItems.value = undefined
    uploadVersion.value++
    try {
      const saved: unknown = JSON.parse(sessionStorage.getItem(pendingKey.value) || 'null')
      if (
        Array.isArray(saved) &&
        saved.length &&
        saved.every(
          (item) =>
            item &&
            item.creationTool === tool.value.code &&
            typeof item.idempotencyKey === 'string' &&
            typeof item.prompt === 'string' &&
            typeof item.modelId === 'number' &&
            Array.isArray(item.image)
        )
      ) {
        pendingItems.value = saved as CollectionItem[]
        submitError.value = '上一次提交尚未确认。请核对原请求，系统将复用原任务，不另建相同任务。'
      }
    } catch {
      submitError.value = '无法读取上次请求记录，请先在作品中核对是否已提交。'
    }
    if (typeof route.query.prompt === 'string')
      requirements.value = route.query.prompt.slice(0, 1000)
    if (import.meta.env.DEV && !isFashion.value) {
      for (const group of tool.value.groups) {
        if (group.min > 0) references[group.key] = [MOCK_REFERENCE_URL]
      }
    }
  },
  { immediate: true }
)
async function loadModels() {
  modelsLoading.value = true
  modelsError.value = ''
  try {
    models.value = await loadStudioModels('image')
    modelId.value = models.value.find((model) => !model.disabled)?.id
  } catch (e) {
    modelsError.value = e instanceof Error ? e.message : '模型加载失败'
  } finally {
    modelsLoading.value = false
  }
}
async function handleAiWrite() {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }
  if (
    locked.value ||
    tool.value.code !== 'detail-page' ||
    !images.value.length ||
    Object.values(uploads).some(Boolean)
  )
    return
  const owner = userInfo.value?.id
  const urls = images.value.slice(0, 3)
  const originalText = sellingPoints.value
  aiWriting.value = true
  try {
    const text = await aiWriteSellingPoints(urls, 'virtual-try-on')
    if (
      disposed ||
      owner !== userInfo.value?.id ||
      tool.value.code !== 'detail-page' ||
      JSON.stringify(urls) !== JSON.stringify(images.value.slice(0, 3)) ||
      originalText !== sellingPoints.value
    )
      return
    if (!text?.trim()) throw new Error('AI 未返回卖点文案，请重试')
    sellingPoints.value = text
    addToast('AI 帮写完成', 'success')
  } catch (e) {
    if (!disposed && owner === userInfo.value?.id && tool.value.code === 'detail-page')
      addToast(e instanceof Error ? e.message : 'AI 帮写失败', 'error')
  } finally {
    aiWriting.value = false
  }
}
/** 整批固定棚拍规范，每款只替换商品，人物参考始终复用同一张图。 */
function buildTryOnPrompt(): string {
  return [
    '任务：制作一张电商正面模特试穿图。',
    '参考图1为本款唯一商品原图，只用于提取商品外观。参考图2为整批共用的基准模特图。',
    '人物严格保持参考图2的五官、肤色、年龄、发型、体型及身体比例，不更换人物、不美化成另一张脸。商品图若有人物，不采用商品图人物身份。',
    '只将参考图1中的目标服装替换到基准模特的对应身体部位，保留颜色、印花、领口、袖型、排扣、肩带、蕾丝、层数、长度比例与面料外观。连衣裙按原商品长度呈现，不改成短裙或长裙。',
    '未被替换的基础衣物与鞋履沿用基准模特图，若与目标商品覆盖区域冲突则移除。不得把商品图背景、文字、包装、道具或旁置配饰加入画面。',
    '统一使用浅灰白色无缝纯色摄影背景，无室内布景、家具、街景、植物、装饰物和文字。忽略基准模特图与商品图的原背景。',
    '统一柔和中性棚拍光线，正面大面积柔光，曝光均匀、白平衡中性、衣物颜色准确，脚下仅保留轻微自然接触阴影，不出现戏剧光、暖黄色调或强烈明暗。',
    '统一正面平视全身构图，相机正对模特、无俯仰和侧转。人物居中，完整保留头顶与鞋脚，头顶和脚下各留约5%的画面高度，人物全身约占画面高度90%。全批使用相同相机距离、比例、人物位置和留白。',
    '统一自然正面站姿，肩胯朝向镜头，双臂自然垂放、与身体略留空隙，双手不遮挡服装，双腿自然站立，不走动、不坐姿、不摆拍、不拉裙摆。',
    '整批必须复用参考图2的同一人物，保持背景、光线、构图、姿势及基础搭配一致，仅替换当前商品。输出单张完整照片，无拼图、无前后对比、无文字或水印。',
    requirements.value.trim() ? '商品补充细节：' + requirements.value.trim() + '。补充要求只用于商品细节，不得改变上述人物、纯色背景、光线、正面站姿和构图规则。' : '',
  ].filter(Boolean).join('\n')
}
function fashionPlanRequests() {
  return productReferences.value.map((product) => ({
    garmentUrls: [...(product.garment || [])],
    modelUrl: product.person?.[0] || '',
    requirements: requirements.value,
    aspectRatio: aspect.value,
    output_format: isGptImageFlare.value ? outputFormat.value : undefined,
    modules: [...selectedModules.value],
    counts: { ...fashionCounts },
  }))
}
async function prepareFashionPlans(): Promise<boolean> {
  if (locked.value || !canSubmit.value) return false
  const requests = fashionPlanRequests()
  const fingerprint = JSON.stringify(requests)
  const owner = userInfo.value?.id
  if (plannedFingerprint.value !== fingerprint) {
    fashionPlans.value = []
    plannedFingerprint.value = fingerprint
  }
  planning.value = true
  submitError.value = ''
  try {
    // 逐款分析；失败重试时保留本次已经完成的规划，尚不提交任何图片任务。
    for (let index = fashionPlans.value.length; index < requests.length; index++) {
      const request = requests[index]
      const plan = isFashionWear.value
        ? await planFashionPhotoshoot(request)
        : await planFashionBasic(request)
      if (
        disposed ||
        owner !== userInfo.value?.id ||
        fingerprint !== JSON.stringify(fashionPlanRequests())
      )
        return false
      // 模特穿戴每款只交付一张主图，套图规划中的其他镜头不提交、不计费。
      if (isFashionWear.value && Array.isArray(plan.outputs))
        plan.outputs = plan.outputs.filter(output => output.id === 'outfit-main')
      if (
        !plan.visualPlan?.trim() ||
        !Array.isArray(plan.outputs) ||
        plan.outputs.length !== outputs.value.length ||
        plan.outputs.some(
          (output, i) =>
            output.id !== outputs.value[i].id ||
            !output.label ||
            !output.prompt?.trim() ||
            output.prompt.length > 10000
        )
      ) {
        throw new Error('穿搭拍摄方案不完整，尚未提交图片生成，请重试')
      }
      fashionPlans.value.push(plan)
    }
    return true
  } catch (e) {
    if (!disposed && owner === userInfo.value?.id)
      submitError.value = e instanceof Error ? e.message : '穿搭规划失败，尚未提交图片生成'
    return false
  } finally {
    planning.value = false
  }
}
async function generate() {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }
  if (submitting.value || planning.value || (!pendingItems.value && !canSubmit.value)) return
  const storageKey = pendingKey.value
  const owner = userInfo.value?.id
  const code = tool.value.code
  if (!pendingItems.value) {
    // 固定试穿流程直接创建一张主图，不经过生活方式三镜头规划。
    fashionPlans.value = productReferences.value.map(() => ({
      visualPlan: '统一浅灰白棚拍正面试穿',
      outputs: [{ id: 'outfit-main', label: '正面模特试穿图', prompt: buildTryOnPrompt() }],
    }))
  }
  if (
    disposed ||
    owner !== userInfo.value?.id ||
    code !== tool.value.code ||
    (!pendingItems.value && !canSubmit.value)
  )
    return
  if (!pendingItems.value) {
    const model = currentModel.value!
    pendingItems.value = productReferences.value.flatMap((product, productIndex) => {
      const batchId = crypto.randomUUID()
      const productImages = tool.value.groups.flatMap((group) => product[group.key] || [])
      const productOutputs = fashionPlans.value[productIndex].outputs
      return productOutputs.map((output, index) => ({
        creationBatchId: batchId,
        creationTitle:
          title.value.trim() ||
          (isFashion.value
            ? `${tool.value.name}${
                productMode.value === 'batch' ? ` · 商品 ${productIndex + 1}` : ''
              }`
            : ''),
        creationIndex: index,
        idempotencyKey: `creation:${crypto.randomUUID()}`,
        creationTool: code,
        creationLabel: output.label,
        modelId: model.id,
        model: model.model,
        sellingPoints: sellingPoints.value,
        requirements: requirements.value,
        prompt: output.prompt.trim(),
        aspectRatio: aspect.value,
        output_format: isGptImageFlare.value ? outputFormat.value : undefined,
        resolution: resolution.value,
        image: productImages,
      }))
    })
  }
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(pendingItems.value))
  } catch {
    pendingItems.value = undefined
    submitError.value = '浏览器无法保存请求记录，请允许当前站点使用会话存储后重试。'
    return
  }
  const items = pendingItems.value
  submitting.value = true
  submitError.value = ''
  try {
    if (isFashion.value) {
      for (let offset = 0; offset < items.length; offset += 6) {
        if (disposed || owner !== userInfo.value?.id || code !== tool.value.code) return
        await submitCollection(items.slice(offset, offset + 6))
      }
    } else await submitCollection(items)
    sessionStorage.removeItem(storageKey)
    if (code === tool.value.code && owner === userInfo.value?.id) {
      pendingItems.value = undefined
      revision.value++
    }
    addToast('图片已提交，生成结果会自动更新', 'success')
  } catch (e) {
    if (code !== tool.value.code || owner !== userInfo.value?.id) return
    if (!isFashion.value && e instanceof ApiError && e.code >= 400 && e.code < 500) {
      sessionStorage.removeItem(storageKey)
      pendingItems.value = undefined
    }
    submitError.value = e instanceof Error ? e.message : '提交未确认，请核对原请求'
    if (pendingItems.value) submitError.value += '。请使用“核对并继续原请求”，不要重复新建。'
  } finally {
    submitting.value = false
  }
}
watch(isLoggedIn, (loggedIn) => {
  if (loggedIn && (!models.value.length || modelsError.value)) void loadModels()
})
async function loadFashionConfig() {
  configError.value = ''
  try {
    fashionConfig.value = await loadFashionWorkbenchConfig()
  } catch (e) {
    configError.value = e instanceof Error ? e.message : '服装配置加载失败'
  }
}
watch(isLoggedIn, (loggedIn) => {
  if (loggedIn && !fashionConfig.value) void loadFashionConfig()
})
onMounted(() => {
  void loadModels()
  void loadFashionConfig()
})
onBeforeUnmount(() => {
  disposed = true
})
</script>
<style scoped lang="scss" src="./index.scss"></style>
