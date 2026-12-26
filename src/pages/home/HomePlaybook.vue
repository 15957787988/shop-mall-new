<template>
  <section class="home-playbook" aria-labelledby="playbook-title">
    <header class="playbook-heading">
      <div>
        <p>拆解高表现爆款结构 · 一键复用参考公式</p>
        <h2 id="playbook-title">
          短视频素材库
          <span v-if="total > 0" class="playbook-heading__count">{{ total.toLocaleString('en-US') }} 条</span>
        </h2>
      </div>
      <div class="playbook-filters">
        <Button v-if="filtersFailed" @click="loadFilters">重新加载筛选项</Button>
        <div class="playbook-tags" role="tablist" aria-label="素材标签">
          <button
            type="button"
            class="playbook-tag-btn"
            :class="{ active: !selectedTag }"
            @click="selectTag('')"
          >
            全部
          </button>
          <button
            v-for="tag in filters.tags"
            :key="tag"
            type="button"
            class="playbook-tag-btn"
            :class="{ active: selectedTag === tag }"
            @click="selectTag(tag)"
          >
            {{ tag }}
          </button>
        </div>
        <Select
          v-model:value="selectedCategory1"
          allow-clear
          show-search
          :placeholder="`一级类目 (${filters.category1List.length})`"
          class="playbook-select"
          :options="category1Options"
          @change="handleCategory1Change"
        />
        <Select
          v-model:value="selectedCategory2"
          allow-clear
          show-search
          :placeholder="`二级类目 (${filters.category2List.length})`"
          class="playbook-select"
          :options="category2Options"
          @change="handleCategory2Change"
        />
        <Select
          v-model:value="selectedCategory3"
          allow-clear
          show-search
          :placeholder="`三级类目 (${filters.category3List.length})`"
          class="playbook-select"
          :options="category3Options"
          @change="handleFilterChange"
        />
        <Select
          v-model:value="selectedDuration"
          allow-clear
          placeholder="时长"
          class="playbook-select playbook-select--short"
          :options="durationOptions"
          @change="handleFilterChange"
        />
        <Input.Search
          v-model:value="keyword"
          allow-clear
          placeholder="搜索标题、类目或公式"
          class="playbook-search"
          @search="handleFilterChange"
        />
      </div>
    </header>

    <div v-if="loading && !items.length" class="playbook-state">
      <Spin />
      <p>正在加载素材库…</p>
    </div>

    <div v-else-if="itemsFailed" class="playbook-state">
      <p>素材库加载失败</p>
      <Button @click="loadItems">重新加载</Button>
    </div>
    <div v-else-if="!items.length" class="playbook-state">
      <VideoCameraOutlined />
      <h3>暂无匹配的素材</h3>
      <p>试试切换标签或清空筛选条件</p>
      <Button @click="resetFilters">重置筛选</Button>
    </div>

    <template v-else>
      <div class="playbook-grid">
        <article
          v-for="item in items"
          :key="item.id"
          role="button"
          tabindex="0"
          class="playbook-card"
          @click="openDetail(item)"
          @keydown.enter.self="openDetail(item)"
        >
          <div class="playbook-card__media">
            <img
              v-if="item.coverUrl && !brokenCovers[item.id]"
              :src="cosThumbnail(item.coverUrl)"
              :alt="item.title"
              loading="lazy"
              referrerpolicy="no-referrer"
              @error="brokenCovers[item.id] = true"
            />
            <div v-else class="playbook-card__fallback">
              <VideoCameraOutlined />
            </div>
            <div class="playbook-card__badges">
              <span
                v-for="tag in item.tags"
                :key="tag"
                class="playbook-card__badge"
                :class="tag === '挂车短视频' ? 'is-cart' : 'is-live'"
              >
                {{ tag }}
              </span>
            </div>
            <span v-if="item.duration" class="playbook-card__duration">{{ item.duration }}</span>
          </div>

          <div class="playbook-card__body">
            <div class="playbook-card__cat">
              {{ [item.category1, item.category2, item.category3].filter(Boolean).join(' / ') }}
            </div>
            <h3 class="playbook-card__title" :title="item.title">{{ item.title }}</h3>
            <div class="playbook-card__meta">
              <span v-if="item.hook" class="playbook-card__pill">{{ item.hook }}</span>
              <span v-if="item.format" class="playbook-card__pill">{{ item.format }}</span>
              <span v-if="item.durationBucket" class="playbook-card__pill">{{ item.durationBucket }}</span>
            </div>
            <p v-if="item.formula" class="playbook-card__formula" :title="item.formula">
              {{ item.formula }}
            </p>
          </div>
        </article>
      </div>

      <div v-if="total > pageSize" class="playbook-pagination">
        <Pagination
          :current="pageNo"
          :total="total"
          :page-size="pageSize"
          :show-size-changer="true"
          :page-size-options="['12', '20', '50']"
          show-quick-jumper
          @change="handlePageChange"
        />
      </div>
    </template>

    <Modal
      :open="!!activeItem"
      :title="null"
      :footer="null"
      width="1040px"
      centered
      destroy-on-close
      wrap-class-name="playbook-modal-wrap"
      @cancel="closeDetail"
    >
      <div v-if="activeItem" class="playbook-detail">
        <!-- 顶部：封面 + 标题 + 标题钩子/模板/话题标签 -->
        <div class="playbook-detail__top">
          <div class="playbook-detail__cover-col">
            <div class="playbook-detail__cover">
              <img
                v-if="activeItem.coverUrl && !brokenCovers[activeItem.id]"
                :src="activeItem.coverUrl"
                :alt="activeItem.title"
                referrerpolicy="no-referrer"
              />
              <div v-else class="playbook-card__fallback">
                <VideoCameraOutlined />
              </div>
              <span v-if="activeItem.duration" class="playbook-card__duration">{{ activeItem.duration }}</span>
            </div>
            <a
              v-if="detailData?.videoUrl || detailPayload.video"
              :href="detailData?.videoUrl || detailPayload.video"
              target="_blank"
              rel="noreferrer"
              class="playbook-detail__douyin-link"
            >
              看抖音原片 ↗
            </a>
          </div>

          <div class="playbook-detail__info">
            <div class="playbook-detail__tags">
              <span
                v-for="tag in activeItem.tags"
                :key="tag"
                class="playbook-card__badge"
                :class="tag === '挂车短视频' ? 'is-cart' : 'is-live'"
              >
                {{ tag }}
              </span>
              <span v-if="activeItem.durationBucket" class="playbook-card__pill">{{ activeItem.durationBucket }}</span>
              <span v-if="activeItem.hook" class="playbook-card__pill">钩子 · {{ activeItem.hook }}</span>
              <span v-if="activeItem.format" class="playbook-card__pill">形态 · {{ activeItem.format }}</span>
            </div>
            <h4 class="playbook-detail__title">{{ activeItem.title }}</h4>
            <p class="playbook-detail__cat">
              {{ [activeItem.category1, activeItem.category2, activeItem.category3].filter(Boolean).join(' / ') }}
            </p>

            <div
              v-if="detailPayload.tj && (detailPayload.tj.ht || detailPayload.tj.tp || detailPayload.tj.tg?.length)"
              class="playbook-detail__tj-box"
            >
              <div v-if="detailPayload.tj.ht" class="playbook-detail__tj-row">
                <span class="playbook-detail__sub-label">标题钩子</span>
                <div class="playbook-detail__tj-hook">
                  <span v-if="detailPayload.tj.hy" class="playbook-detail__blue-pill">{{ detailPayload.tj.hy }}</span>
                  <span class="playbook-detail__hl">{{ detailPayload.tj.ht }}</span>
                </div>
              </div>
              <div v-if="detailPayload.tj.tp" class="playbook-detail__tj-row">
                <span class="playbook-detail__sub-label">标题模板</span>
                <div class="playbook-detail__quote">{{ detailPayload.tj.tp }}</div>
              </div>
              <div v-if="topicTagGroups.length" class="playbook-detail__tj-row">
                <span class="playbook-detail__sub-label">话题标签</span>
                <div class="playbook-detail__topic-groups">
                  <div v-for="grp in topicTagGroups" :key="grp.cat" class="playbook-detail__topic-grp">
                    <span class="playbook-detail__topic-cat">{{ grp.cat }}</span>
                    <span v-for="(t, i) in grp.tags" :key="i" class="playbook-detail__topic-tag">{{ t }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="detailLoading" class="playbook-detail__loading">
          <Spin />
          <span>正在载入完整拆解…</span>
        </div>

        <div v-else class="playbook-detail__columns">
          <!-- 左列：01 黄金3秒、03 素材形态、05 卖点·参考模板、07 适用人群 -->
          <div class="playbook-detail__col">
            <section class="playbook-sec">
              <header class="playbook-sec__head">
                <h5><i>01</i>黄金 3 秒</h5>
                <span v-if="activeItem.hook" class="playbook-sec__chip">钩子 · {{ activeItem.hook }}</span>
              </header>
              <div v-if="detailPayload.golden?.what" class="playbook-detail__hl-box">
                {{ detailPayload.golden.what }}
              </div>
              <template v-if="detailPayload.golden?.why">
                <span class="playbook-detail__sub-label">为什么成立</span>
                <p class="playbook-detail__text">{{ detailPayload.golden.why }}</p>
              </template>
              <template v-if="detailPayload.variants?.fit">
                <span class="playbook-detail__sub-label">适用条件</span>
                <p class="playbook-detail__text">{{ detailPayload.variants.fit.replace(/｜/g, ' · ') }}</p>
              </template>
              <template v-if="detailPayload.variants?.list?.length">
                <span class="playbook-detail__sub-label">可参考改写</span>
                <div v-for="(rw, i) in detailPayload.variants.list" :key="i" class="playbook-detail__quote">
                  {{ rw }}
                </div>
              </template>
            </section>

            <section v-if="activeItem.format || detailPayload.matDesc" class="playbook-sec">
              <header class="playbook-sec__head">
                <h5><i>03</i>素材形态</h5>
                <span v-if="activeItem.format" class="playbook-sec__chip">{{ activeItem.format }}</span>
              </header>
              <p v-if="detailPayload.matDesc" class="playbook-detail__text">{{ detailPayload.matDesc }}</p>
            </section>

            <section v-if="detailPayload.sp?.length" class="playbook-sec">
              <header class="playbook-sec__head">
                <h5><i>05</i>卖点 · 参考模板</h5>
              </header>
              <div v-for="(sp, idx) in detailPayload.sp" :key="idx" class="playbook-sp">
                <div class="playbook-sp__title">卖点 {{ idx + 1 }} | {{ sp.point }}</div>
                <div v-if="sp.pain" class="playbook-sp__pain">痛点：{{ sp.pain }}</div>
                <div v-for="(tpl, ti) in sp.templates || []" :key="ti" class="playbook-detail__quote">
                  {{ tpl }}
                </div>
                <div v-if="sp.visual" class="playbook-sp__visual">画面证据：{{ sp.visual }}</div>
              </div>
            </section>

            <section v-if="detailPayload.audience?.length || detailPayload.adapt?.length" class="playbook-sec">
              <header class="playbook-sec__head">
                <h5><i>07</i>适用人群</h5>
              </header>
              <template v-if="detailPayload.audience?.length">
                <span class="playbook-detail__sub-label">适用人群</span>
                <ul class="playbook-detail__bullets">
                  <li v-for="(au, idx) in detailPayload.audience" :key="idx">{{ au }}</li>
                </ul>
              </template>
              <template v-if="detailPayload.adapt?.length">
                <span class="playbook-detail__sub-label">适配条件</span>
                <div class="playbook-detail__adapt-tags">
                  <span v-for="(ad, idx) in detailPayload.adapt" :key="idx" class="playbook-detail__quote-tag">
                    {{ ad }}
                  </span>
                </div>
              </template>
            </section>
          </div>

          <!-- 右列：02 拆解主线、04 话术关键词、06 转化设计、08 参考步骤 -->
          <div class="playbook-detail__col">
            <section class="playbook-sec">
              <header class="playbook-sec__head">
                <h5><i>02</i>拆解主线 · 参考公式 × 四段节奏</h5>
              </header>
              <div class="playbook-stages">
                <div v-for="(st, idx) in stageRows" :key="st.code" class="playbook-stage">
                  <div class="playbook-stage__left">
                    <span>0{{ idx + 1 }}</span>
                    <strong>{{ st.label }}</strong>
                  </div>
                  <div class="playbook-stage__right">
                    <div v-if="st.formulaStep" class="playbook-stage__fw">{{ st.formulaStep }}</div>
                    <div class="playbook-stage__desc">{{ st.desc || '—' }}</div>
                  </div>
                </div>
              </div>
            </section>

            <section v-if="keywordGroups.length" class="playbook-sec">
              <header class="playbook-sec__head">
                <h5><i>04</i>话术关键词</h5>
              </header>
              <div class="playbook-kw-groups">
                <div v-for="grp in keywordGroups" :key="grp.cat" class="playbook-kw-grp">
                  <div class="playbook-kw-grp__head">
                    <span class="playbook-detail__blue-pill">{{ grp.cat }}</span>
                    <span class="playbook-kw-grp__cnt">{{ grp.items.length }} 个</span>
                  </div>
                  <div v-for="(kw, ki) in grp.items" :key="ki" class="playbook-kw-row">
                    <strong>{{ kw.k }}</strong>
                    <span>{{ kw.ev || '—' }}</span>
                  </div>
                </div>
              </div>
            </section>

            <section v-if="detailPayload.entry || detailPayload.price || detailPayload.cta" class="playbook-sec">
              <header class="playbook-sec__head">
                <h5><i>06</i>转化设计</h5>
              </header>
              <div class="playbook-two-boxes">
                <div class="playbook-subbox">
                  <span class="playbook-detail__sub-label">成交入口</span>
                  <span class="playbook-detail__blue-pill">{{ convEntryLabel }}</span>
                </div>
                <div class="playbook-subbox">
                  <span class="playbook-detail__sub-label">价格玩法</span>
                  <span class="playbook-detail__blue-pill">{{ convPriceLabel }}</span>
                </div>
              </div>
              <div v-if="detailPayload.cta || stageRows[3]?.desc" class="playbook-detail__tj-row">
                <span class="playbook-detail__sub-label">收口话术</span>
                <div class="playbook-detail__quote">
                  {{ detailPayload.cta || stageRows[3]?.desc }}
                </div>
              </div>
            </section>

            <section v-if="detailPayload.recipe?.must || detailPayload.recipe?.swap || recipeSteps.length" class="playbook-sec">
              <header class="playbook-sec__head">
                <h5><i>08</i>参考步骤</h5>
              </header>
              <div class="playbook-two-boxes">
                <div class="playbook-subbox">
                  <span class="playbook-detail__sub-label">建议保留</span>
                  <p class="playbook-detail__text">
                    {{ (detailPayload.recipe?.must || '').replace(/｜/g, '→') || '—' }}
                  </p>
                </div>
                <div class="playbook-subbox">
                  <span class="playbook-detail__sub-label">可以替换</span>
                  <p class="playbook-detail__text">
                    {{ (detailPayload.recipe?.swap || '').replace(/｜/g, '、') || '—' }}
                  </p>
                </div>
              </div>
              <template v-if="recipeSteps.length">
                <span class="playbook-detail__sub-label">执行顺序</span>
                <ol class="playbook-detail__steps">
                  <li v-for="(step, idx) in recipeSteps" :key="idx">{{ step }}</li>
                </ol>
              </template>
            </section>
          </div>
        </div>

        <div class="playbook-detail__actions">
          <Button type="primary" @click="useFormulaToCreate(activeItem)">
            参考公式生成商品视频
          </Button>
        </div>
      </div>
    </Modal>
  </section>
</template>

<script setup lang="ts">
import { cosThumbnail } from '@/lib/image-assets'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Button, Input, Modal, Pagination, Select, Spin } from 'ant-design-vue'
import { VideoCameraOutlined } from '@ant-design/icons-vue'
import {
  getPlaybookDetail,
  getPlaybookFilters,
  getPlaybookItems,
  type PlaybookDetailPayload,
  type PlaybookFilters,
  type PlaybookMaterialDetail,
  type PlaybookMaterialItem,
} from './api/playbook'

const CONV_ENTRY: Record<string, string> = {
  cart: '购物车挂车',
  live_room: '直播间',
  shop: '店铺主页',
  search: '看后搜',
  comment: '评论区',
  其他: '其他',
}

const CONV_PRICE: Record<string, string> = {
  high_anchor_gift: '高价锚定 + 赠品',
  no_price: '不提价格',
  straight_discount: '直接降价',
  tiered_anchor: '阶梯锚点（多档对比）',
  restore_price_warning: '恢复原价提醒',
  其他: '其他',
}

const router = useRouter()
const pageSize = ref(12)
const pageNo = ref(1)
const total = ref(0)
const loading = ref(false)
const itemsFailed = ref(false)
const filtersFailed = ref(false)
let itemsRequest = 0
let filtersRequest = 0
const items = ref<PlaybookMaterialItem[]>([])
const activeItem = ref<PlaybookMaterialItem>()
const detailData = ref<PlaybookMaterialDetail>()
const detailLoading = ref(false)
const brokenCovers = reactive<Record<number, boolean>>({})

const detailPayload = computed<PlaybookDetailPayload>(() => detailData.value?.detail ?? {})

const topicTagGroups = computed(() => {
  const tg = detailPayload.value.tj?.tg ?? []
  const map = new Map<string, string[]>()
  for (const pair of tg) {
    const tag = pair[0]
    const cat = pair[1] || '其他'
    if (!tag) continue
    const list = map.get(cat) ?? []
    list.push(tag)
    map.set(cat, list)
  }
  return Array.from(map.entries()).map(([cat, tags]) => ({ cat, tags }))
})

const keywordGroups = computed(() => {
  const list = detailPayload.value.kws ?? []
  const fallback = activeItem.value?.keywords ?? []
  const source = list.length
    ? list
    : fallback.map((x) => ({ cat: x.category, k: x.keyword, ev: '' }))
  const map = new Map<string, Array<{ k: string; ev: string }>>()
  for (const row of source) {
    const cat = row.cat || '其他'
    const itemsList = map.get(cat) ?? []
    itemsList.push({ k: row.k || '', ev: row.ev || '' })
    map.set(cat, itemsList)
  }
  return Array.from(map.entries()).map(([cat, itemsList]) => ({ cat, items: itemsList }))
})

const stageRows = computed(() => {
  const formula = activeItem.value?.formula || ''
  const steps = formula
    .split('→')
    .map((s) => s.trim())
    .filter(Boolean)
  const sc = detailPayload.value.script ?? {}
  const strip = (v?: string) =>
    String(v || '')
      .replace(/^(HOOK|ENGAGE|TRUST|CTA|钩子|开场|承接|建立信任|信任|深化|收口|收尾|结尾|落点|转化)\s*[｜|]\s*/i, '')
      .trim()
  return [
    { code: 'h', label: 'HOOK 开场', formulaStep: steps[0] || '', desc: strip(sc.h) },
    { code: 'e', label: 'ENGAGE 承接', formulaStep: steps[1] || '', desc: strip(sc.e) },
    { code: 't', label: 'TRUST 建立信任', formulaStep: steps[2] || '', desc: strip(sc.t) },
    { code: 'c', label: 'CTA 收口', formulaStep: steps[3] || '', desc: strip(sc.c) },
  ]
})

const convEntryLabel = computed(() => {
  const key = detailPayload.value.entry || ''
  return CONV_ENTRY[key] || key || '—'
})

const convPriceLabel = computed(() => {
  const key = detailPayload.value.price || ''
  return CONV_PRICE[key] || key || '—'
})

const recipeSteps = computed(() =>
  String(detailPayload.value.recipe?.steps || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
)

async function openDetail(item: PlaybookMaterialItem) {
  activeItem.value = item
  detailData.value = undefined
  detailLoading.value = true
  try {
    const res = await getPlaybookDetail(item.id)
    if (activeItem.value?.id === item.id) {
      detailData.value = res
    }
  } catch {
    // 若详情请求失败仍保留基础信息展示
  } finally {
    if (activeItem.value?.id === item.id) {
      detailLoading.value = false
    }
  }
}

function closeDetail() {
  activeItem.value = undefined
  detailData.value = undefined
}

const filters = ref<PlaybookFilters>({
  tags: ['挂车短视频', '短引直视频'],
  category1List: [],
  category2List: [],
  category3List: [],
  durationBuckets: [],
  hooks: [],
})

const selectedTag = ref('')
const selectedCategory1 = ref<string | undefined>(undefined)
const selectedCategory2 = ref<string | undefined>(undefined)
const selectedCategory3 = ref<string | undefined>(undefined)
const selectedDuration = ref<string | undefined>(undefined)
const keyword = ref('')

const category1Options = computed(() =>
  filters.value.category1List.map((c) => ({ label: c, value: c }))
)
const category2Options = computed(() =>
  filters.value.category2List.map((c) => ({ label: c, value: c }))
)
const category3Options = computed(() =>
  filters.value.category3List.map((c) => ({ label: c, value: c }))
)
const durationOptions = computed(() =>
  filters.value.durationBuckets.map((d) => ({ label: d, value: d }))
)

async function loadFilters() {
  const request = ++filtersRequest
  filtersFailed.value = false
  try {
    const res = await getPlaybookFilters({
      tag: selectedTag.value || undefined,
      category1: selectedCategory1.value || undefined,
      category2: selectedCategory2.value || undefined,
    })
    if (res && request === filtersRequest) {
      filters.value = {
        tags: res.tags?.length ? res.tags : ['挂车短视频', '短引直视频'],
        category1List: res.category1List ?? [],
        category2List: res.category2List ?? [],
        category3List: res.category3List ?? [],
        durationBuckets: res.durationBuckets ?? [],
        hooks: res.hooks ?? [],
      }
    }
  } catch {
    if (request === filtersRequest) filtersFailed.value = true
  }
}

async function loadItems() {
  const request = ++itemsRequest
  itemsFailed.value = false
  loading.value = true
  try {
    const res = await getPlaybookItems({
      tag: selectedTag.value || undefined,
      category1: selectedCategory1.value || undefined,
      category2: selectedCategory2.value || undefined,
      category3: selectedCategory3.value || undefined,
      durationBucket: selectedDuration.value || undefined,
      keyword: keyword.value.trim() || undefined,
      pageNo: pageNo.value,
      pageSize: pageSize.value,
    })
    if (request !== itemsRequest) return
    items.value = res?.list ?? []
    total.value = res?.total ?? 0
  } catch {
    if (request === itemsRequest) itemsFailed.value = true
  } finally {
    if (request === itemsRequest) loading.value = false
  }
}

function selectTag(tag: string) {
  if (selectedTag.value === tag) return
  selectedTag.value = tag
  pageNo.value = 1
  void loadFilters()
  void loadItems()
}

function handleCategory1Change() {
  selectedCategory2.value = undefined
  selectedCategory3.value = undefined
  pageNo.value = 1
  void loadFilters()
  void loadItems()
}

function handleCategory2Change() {
  selectedCategory3.value = undefined
  pageNo.value = 1
  void loadFilters()
  void loadItems()
}

function handleFilterChange() {
  pageNo.value = 1
  void loadItems()
}

function handlePageChange(page: number, size: number) {
  if (size !== pageSize.value) {
    pageSize.value = size
    pageNo.value = 1
  } else {
    pageNo.value = page
  }
  void loadItems()
}

function resetFilters() {
  selectedTag.value = ''
  selectedCategory1.value = undefined
  selectedCategory2.value = undefined
  selectedCategory3.value = undefined
  selectedDuration.value = undefined
  keyword.value = ''
  pageNo.value = 1
  void loadFilters()
  void loadItems()
}

function useFormulaToCreate(item: PlaybookMaterialItem) {
  const prompt = [
    item.category3 ? `类目：${item.category3}` : '',
    item.formula ? `参考结构：${item.formula}` : '',
    item.templates?.[0] ? `参考话术：${item.templates[0]}` : '',
  ]
    .filter(Boolean)
    .join('；')
  activeItem.value = undefined
  void router.push({ path: '/product-video', query: prompt ? { prompt } : undefined })
}

onMounted(() => {
  void loadFilters()
  void loadItems()
})
</script>

<style scoped lang="scss">
.home-playbook {
  margin-top: 56px;
}

.playbook-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;

  p {
    margin: 0 0 7px;
    font-size: 12px;
    color: var(--color-ink-muted);
  }

  h2 {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    font-size: 25px;
    font-weight: 650;
    letter-spacing: -0.03em;
  }

  &__count {
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--color-surface-2, #f5f5f5);
    color: var(--color-ink-secondary);
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0;
  }
}

.playbook-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.playbook-tags {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px;
  border-radius: 999px;
  background: var(--color-surface-2, #f5f5f5);
}

.playbook-tag-btn {
  height: 30px;
  padding: 0 14px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--color-ink-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.18s ease;

  &.active {
    background: #141414;
    color: #ffffff;
  }
}

.playbook-select {
  width: 140px;

  &--short {
    width: 112px;
  }
}

.playbook-search {
  width: 210px;
}

.playbook-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 56px 20px;
  border: 1px dashed var(--color-border-whisper, #e5e7eb);
  border-radius: 16px;
  color: var(--color-ink-secondary);
  text-align: center;

  h3 {
    margin: 0;
    font-size: 16px;
    color: var(--color-ink-primary);
  }

  p {
    margin: 0;
    font-size: 13px;
  }
}

.playbook-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;

  @media (max-width: 1180px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  @media (max-width: 820px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
}

.playbook-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--color-border-whisper, #eceef2);
  border-radius: 16px;
  background: var(--color-surface-1, #ffffff);
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    border-color: var(--color-border-subtle, #d1d5db);
    box-shadow: 0 12px 28px rgba(15, 23, 42, 0.06);
  }

  &__media {
    position: relative;
    aspect-ratio: 3 / 4;
    overflow: hidden;
    background: #141414;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  }

  &__fallback {
    display: flex;
    width: 100%;
    height: 100%;
    align-items: center;
    justify-content: center;
    color: #8c8c8c;
    font-size: 28px;
  }

  &__badges {
    position: absolute;
    top: 10px;
    left: 10px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__badge {
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    backdrop-filter: blur(6px);

    &.is-cart {
      background: rgba(22, 119, 255, 0.88);
      color: #ffffff;
    }

    &.is-live {
      background: rgba(114, 46, 209, 0.88);
      color: #ffffff;
    }
  }

  &__duration {
    position: absolute;
    right: 10px;
    bottom: 10px;
    padding: 2px 7px;
    border-radius: 6px;
    background: rgba(0, 0, 0, 0.68);
    color: #ffffff;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    padding: 14px;
  }

  &__cat {
    font-size: 11px;
    color: var(--color-ink-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.45;
    color: var(--color-ink-primary);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__pill {
    padding: 2px 8px;
    border-radius: 6px;
    background: var(--color-surface-2, #f5f5f5);
    color: var(--color-ink-secondary);
    font-size: 11px;
  }

  &__formula {
    margin: auto 0 0;
    padding-top: 8px;
    border-top: 1px solid var(--color-border-whisper, #f0f0f0);
    font-size: 12px;
    line-height: 1.5;
    color: var(--color-ink-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.playbook-pagination {
  display: flex;
  justify-content: center;
  margin-top: 28px;
}

.playbook-detail {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-height: 78vh;
  overflow-y: auto;
  padding-right: 4px;

  &__top {
    display: flex;
    gap: 20px;

    @media (max-width: 720px) {
      flex-direction: column;
    }
  }

  &__cover-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    width: 220px;

    @media (max-width: 720px) {
      width: 100%;
    }
  }

  &__cover {
    position: relative;
    width: 100%;
    aspect-ratio: 3 / 4;
    border-radius: 12px;
    overflow: hidden;
    background: #141414;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  }

  &__douyin-link {
    font-size: 12px;
    color: #1f4bc0;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 10px;
  }

  &__title {
    margin: 0 0 6px;
    font-size: 17px;
    font-weight: 650;
    line-height: 1.45;
    color: #141414;
  }

  &__cat {
    margin: 0 0 12px;
    font-size: 12px;
    color: #8c8c8c;
  }

  &__tj-box {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px;
    border: 1px solid #eceef2;
    border-radius: 12px;
    background: #ffffff;
  }

  &__tj-row {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  &__tj-hook {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  &__sub-label {
    display: block;
    margin-bottom: 4px;
    font-size: 11px;
    color: #8c8c8c;
  }

  &__blue-pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 6px;
    background: #eef4ff;
    color: #1f4bc0;
    font-size: 11px;
    font-weight: 600;
  }

  &__hl {
    padding: 2px 8px;
    border-radius: 6px;
    background: #fff3cd;
    color: #4a3800;
    font-size: 12px;
    font-weight: 600;
  }

  &__hl-box {
    padding: 10px 12px;
    border-radius: 8px;
    background: #fff7dc;
    color: #4a3800;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.6;
    margin-bottom: 10px;
  }

  &__quote {
    padding: 8px 12px;
    border-radius: 8px;
    background: #faf6eb;
    color: #444;
    font-size: 12.5px;
    line-height: 1.55;
    margin-bottom: 6px;
  }

  &__text {
    margin: 0 0 10px;
    font-size: 13px;
    line-height: 1.6;
    color: #333;
  }

  &__topic-groups {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  &__topic-grp {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  &__topic-cat {
    padding: 2px 8px;
    border-radius: 6px;
    background: #fff1ed;
    color: #c94b2d;
    font-size: 11px;
    font-weight: 500;
  }

  &__topic-tag {
    padding: 2px 8px;
    border-radius: 6px;
    background: #f5f5f5;
    color: #555;
    font-size: 11px;
  }

  &__loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 40px 0;
    color: #8c8c8c;
    font-size: 13px;
  }

  &__columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;

    @media (max-width: 820px) {
      grid-template-columns: 1fr;
    }
  }

  &__col {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  &__bullets,
  &__steps {
    margin: 0 0 8px;
    padding-left: 18px;
    font-size: 13px;
    line-height: 1.7;
    color: #333;
  }

  &__adapt-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__quote-tag {
    padding: 3px 10px;
    border-radius: 6px;
    background: #faf6eb;
    color: #5a4612;
    font-size: 12px;
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    padding-top: 8px;
    border-top: 1px solid #f0f0f0;
  }
}

.playbook-sec {
  padding: 14px 16px;
  border: 1px solid #eceef2;
  border-radius: 12px;
  background: #ffffff;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 12px;

    h5 {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-size: 14px;
      font-weight: 650;
      color: #141414;

      i {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        border-radius: 6px;
        background: #141414;
        color: #ffffff;
        font-size: 11px;
        font-style: normal;
        font-weight: 700;
      }
    }
  }

  &__chip {
    padding: 2px 10px;
    border-radius: 999px;
    background: #eef4ff;
    color: #1f4bc0;
    font-size: 11px;
    font-weight: 500;
  }
}

.playbook-stages {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.playbook-stage {
  display: grid;
  grid-template-columns: 116px 1fr;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid #f0f1f4;
  border-radius: 10px;
  background: #fafbfc;

  &__left {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: #1f4bc0;

    span {
      color: #8c8c8c;
      font-weight: 600;
    }

    strong {
      font-weight: 600;
    }
  }

  &__right {
    min-width: 0;
  }

  &__fw {
    font-size: 13px;
    font-weight: 600;
    color: #141414;
    margin-bottom: 2px;
  }

  &__desc {
    font-size: 12px;
    color: #666;
    line-height: 1.5;
  }
}

.playbook-kw-groups {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.playbook-kw-grp {
  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }

  &__cnt {
    font-size: 11px;
    color: #8c8c8c;
  }
}

.playbook-kw-row {
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: 10px;
  font-size: 12px;
  line-height: 1.55;
  padding: 3px 0;

  strong {
    font-weight: 600;
    color: #141414;
  }

  span {
    color: #555;
  }
}

.playbook-sp {
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px dashed #eceef2;

  &:last-child {
    padding-bottom: 0;
    margin-bottom: 0;
    border-bottom: none;
  }

  &__title {
    font-size: 13px;
    font-weight: 650;
    color: #141414;
    margin-bottom: 4px;
  }

  &__pain {
    font-size: 12px;
    color: #8c8c8c;
    margin-bottom: 6px;
  }

  &__visual {
    font-size: 12px;
    color: #666;
    margin-top: 4px;
  }
}

.playbook-two-boxes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 10px;
}

.playbook-subbox {
  padding: 10px 12px;
  border-radius: 10px;
  background: #f7f8fa;
}
</style>
