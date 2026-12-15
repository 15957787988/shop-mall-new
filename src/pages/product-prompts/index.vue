<template>
  <PageContainer class-name="prompt-studio">
    <header>
      <router-link to="/tools">全部工具</router-link> / 图片创作
      <h1>免费商品图提示词生成器</h1>
      <p>把示例换成你的商品，三套提示词会随输入更新。无需登录，编写和复制不消耗积分。</p>
    </header>
    <div class="prompt-layout">
      <aside>
        <h2>商品信息</h2>
        <Form layout="vertical" @submit.prevent>
          <FormItem label="商品名称" for="product-name">
            <Input
              id="product-name"
              :value="product.name"
              :maxlength="60"
              allow-clear
              placeholder="例如，陶瓷马克杯"
              @update:value="updateName"
            />
          </FormItem>
          <FormItem label="外观特征" for="product-detail">
            <Input
              id="product-detail"
              v-model:value="product.detail"
              :maxlength="100"
              allow-clear
              placeholder="颜色、材质或值得拍特写的部位"
            />
          </FormItem>
          <FormItem label="使用场景" for="product-scene">
            <Input.TextArea
              id="product-scene"
              v-model:value="product.scene"
              :maxlength="120"
              :rows="3"
              placeholder="商品放在哪里？周围有什么？"
            />
          </FormItem>
          <Space wrap>
            <Button @click="Object.assign(product, example)">使用咖啡机示例</Button>
            <Button type="text" @click="Object.assign(product, { name: '', detail: '', scene: '' })"
              >清空</Button
            >
          </Space>
        </Form>
      </aside>
      <section aria-label="商品图提示词">
        <p v-if="!prompts.length" role="status">填写商品名称后，这里会展示三套提示词。</p>
        <article v-for="(item, index) in prompts" :key="item.title">
          <h2>
            <span>0{{ index + 1 }}</span
            >{{ item.title }}
          </h2>
          <p>{{ item.text }}</p>
          <Space wrap>
            <Button @click="copy(item.text)"><CopyOutlined />复制提示词</Button>
            <Button type="primary" @click="usePrompt(item.text)"
              >带入图片创作 <ArrowRightOutlined
            /></Button>
          </Space>
        </article>
        <p v-if="prompts.length">
          带入后可继续编辑、上传商品原图。登录并确认生成图片时按所选模型计费。
        </p>
      </section>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { Button, Form, FormItem, Input, Space, message } from 'ant-design-vue'
import { ArrowRightOutlined, CopyOutlined } from '@ant-design/icons-vue'
import PageContainer from '@/components/ui/PageContainer.vue'
import { example, productPrompts } from './templates'

const router = useRouter()
const product = reactive({ ...example })
const prompts = computed(() => productPrompts(product))

function updateName(name: string) {
  // 新商品不沿用咖啡机的示例信息，已修改过的字段保留。
  if (product.name === example.name && name !== example.name) {
    if (product.detail === example.detail) {
      product.detail = ''
    }
    if (product.scene === example.scene) {
      product.scene = ''
    }
  }
  product.name = name
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    message.success('提示词已复制')
  } catch {
    message.info('请选中提示词手动复制')
  }
}

function usePrompt(text: string) {
  void router.push({ path: '/image', state: { productPrompt: text } })
}
</script>

<style scoped lang="scss">
.page-container.prompt-studio {
  max-width: 1080px;
  color: var(--color-ink-primary);
  header {
    margin: 18px 0 28px;
    color: var(--color-ink-secondary);
    font-size: 14px;
  }
  a,
  h2 span {
    color: var(--color-workbench-blue);
  }
  h1 {
    margin: 12px 0 8px;
    font-size: clamp(24px, 4vw, 36px);
    color: var(--color-ink-primary);
    font-weight: 650;
  }
  h2 {
    font-size: 18px;
    margin: 0 0 12px;
    font-weight: 600;
    span {
      margin-right: 12px;
      font-size: 14px;
    }
  }
  p {
    line-height: 1.85;
    overflow-wrap: anywhere;
  }
}
.prompt-layout {
  display: grid;
  grid-template-columns: minmax(300px, 1fr) minmax(0, 2fr);
  gap: 24px;
  align-items: start;
  aside,
  article {
    padding: clamp(16px, 2vw, 28px);
    border: 1px solid var(--color-border-whisper);
    border-radius: var(--radius-panel);
    background: var(--color-surface-0);
  }
  article {
    margin-bottom: 16px;
    p {
      user-select: text;
    }
  }
  section > p {
    color: var(--color-ink-secondary);
    font-size: 14px;
  }
  @media (max-width: 780px) {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
