// 画布项目 Store — 对接 /canvas/projects + /canvas/templates
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { computeProjectStats } from '../utils/projectStats'
import { projectApi } from '../api/projectApi'
import { templateApi } from '../api/templateApi'

function normalizeDoc(doc) {
  if (!doc) return null
  const title = doc.title || doc.name || '未命名项目'
  const updatedAt = doc.updatedAt || doc.updateTime || new Date().toISOString()
  const createdAt = doc.createdAt || doc.createTime || updatedAt
  const stats = doc.nodeCount == null || doc.estimatedPoints == null
    ? computeProjectStats(doc.graph)
    : {}
  return {
    ...doc,
    id: doc.id,
    title,
    name: title,
    updatedAt,
    updateTime: updatedAt,
    createdAt,
    createTime: createdAt,
    userId: doc.userId,
    favorited: doc.favorited ?? false,
    cover: doc.cover ?? null,
    graph: doc.graph ?? null,
    sourceCaseId: doc.sourceCaseId ?? null,
    nodeCount: doc.nodeCount ?? stats.nodeCount,
    estimatedPoints: doc.estimatedPoints ?? stats.estimatedPoints,
  }
}

function upsertLocal(listRef, project) {
  const id = String(project.id)
  listRef.value = [project, ...listRef.value.filter((p) => String(p.id) !== id)]
}

export const PROJECT_PAGE_SIZE = 20

export const useProjectStore = defineStore('canvas_projects', () => {
  const projects = ref([])
  const loading = ref(false)
  const total = ref(0)
  const currentPage = ref(1)
  let listRequest = 0

  async function fetchProjects(page = 1) {
    const requestId = ++listRequest
    loading.value = true
    try {
      // 新建入口占首页首格。接口固定每页 20 条，后续页从上一接口页的末条开始。
      const [res, previous] = await Promise.all([
        projectApi.list(page, PROJECT_PAGE_SIZE),
        page > 1 ? projectApi.list(page - 1, PROJECT_PAGE_SIZE) : null,
      ])
      if (requestId !== listRequest) return
      const count = Number(res.total)
      const lastPage = Math.max(1, Math.ceil((count + 1) / PROJECT_PAGE_SIZE))
      if (page > lastPage) return await fetchProjects(lastPage)
      const items = res.list.slice(0, PROJECT_PAGE_SIZE - 1)
      if (previous) items.unshift(...previous.list.slice(PROJECT_PAGE_SIZE - 1))
      projects.value = items.map(normalizeDoc)
      currentPage.value = page
      total.value = count
    } finally {
      if (requestId === listRequest) loading.value = false
    }
  }

  function getProject(id) {
    return projects.value.find((p) => String(p.id) === String(id)) ?? null
  }

  async function fetchProject(id) {
    const remote = await projectApi.get(id)
    const project = normalizeDoc(remote)
    if (!project?.id) throw new Error(`Project ${id} not found`)
    upsertLocal(projects, project)
    return project
  }

  async function createProject(name = '未命名项目') {
    const remote = await projectApi.create(name)
    const project = normalizeDoc(remote)
    if (!project?.id) throw new Error('创建项目失败')
    upsertLocal(projects, project)
    return project
  }

  async function renameProject(id, name) {
    const remote = await projectApi.rename(id, name)
    const project = normalizeDoc(remote)
    if (project?.id) {
      upsertLocal(projects, project)
      return project
    }
    const idx = projects.value.findIndex((p) => String(p.id) === String(id))
    if (idx >= 0) {
      projects.value[idx] = normalizeDoc({
        ...projects.value[idx],
        title: name,
        updatedAt: new Date().toISOString(),
      })
    }
    return projects.value[idx] ?? null
  }

  /** 自动保存 — graphDoc 为 GraphDocument 对象或已序列化字符串 */
  async function saveCanvas(id, graphDoc) {
    const { stringifyGraph, extractCoverFromGraph } = await import('../utils/graphAdapter')
    const graphStr = typeof graphDoc === 'string' ? graphDoc : stringifyGraph(graphDoc)
    const parsed = typeof graphDoc === 'string' ? JSON.parse(graphDoc) : graphDoc
    const cover = extractCoverFromGraph(parsed)
    const remote = await projectApi.autosaveCanvas(id, {
      title: parsed?.title,
      graph: graphStr,
      cover,
      clientUpdatedAt: new Date().toISOString(),
    })
    const project = normalizeDoc(remote)
    if (project?.id) {
      upsertLocal(projects, project)
      return project
    }
    // 兜底：接口未回完整对象时仍更新本地缓存
    const idx = projects.value.findIndex((p) => String(p.id) === String(id))
    if (idx >= 0) {
      const stats = computeProjectStats(parsed)
      projects.value[idx] = normalizeDoc({
        ...projects.value[idx],
        title: parsed?.title || projects.value[idx].title,
        graph: graphStr,
        cover: cover || projects.value[idx].cover,
        updatedAt: new Date().toISOString(),
        nodeCount: stats.nodeCount,
        estimatedPoints: stats.estimatedPoints,
      })
      return projects.value[idx]
    }
    return null
  }

  async function deleteProject(id) {
    await projectApi.delete(id)
    projects.value = projects.value.filter((p) => String(p.id) !== String(id))
  }

  async function copyProject(id, name) {
    const remote = await projectApi.copy(id, name)
    const project = normalizeDoc(remote)
    if (!project?.id) throw new Error('复制失败')
    upsertLocal(projects, project)
    return project
  }

  async function cloneFromTemplate(templateId, name) {
    const remote = await templateApi.clone(templateId, name)
    let project = normalizeDoc(remote)
    if (!project?.id) throw new Error('同款失败')
    if (project.graph != null) {
      // 编辑器进页会 fetchProject 覆盖本地，必须先把补齐后的 prompt 写回服务端
      const { hydrateGraphPrompts } = await import('../utils/hydrateGraphPrompts')
      project.graph = hydrateGraphPrompts(project.graph)
      project = (await saveCanvas(project.id, project.graph)) || project
    }
    upsertLocal(projects, project)
    return project
  }

  return {
    projects,
    loading,
    total,
    currentPage,
    fetchProjects,
    fetchProject,
    getProject,
    createProject,
    renameProject,
    saveCanvas,
    deleteProject,
    copyProject,
    cloneFromTemplate,
  }
})
