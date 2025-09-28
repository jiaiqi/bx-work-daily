<script setup lang="ts">
import type { Task, TaskResult } from '~/types/task'

// 页面参数
const route = useRoute()
const taskId = route.params.id as string

// 状态管理
const taskStore = useTaskStore()
const { loading, error } = storeToRefs(taskStore)

// 任务数据
const task = ref<Task | null>(null)

// 操作菜单
const actionItems = computed(() => [
  [{
    label: '复制任务',
    icon: 'i-heroicons-document-duplicate',
    click: () => duplicateTask(),
  }],
  [{
    label: '导出任务',
    icon: 'i-heroicons-arrow-down-tray',
    click: () => exportTask(),
  }],
])

// 状态相关方法
function getStateLabel(state): string {
  const labels = {
    待开始: '待开始',
    进行中: '进行中',
    已完成: '已完成',
    已取消: '已取消',
  }
  return labels[state]
}

function getStateColor(state): string {
  const colors = {
    待开始: 'gray',
    进行中: 'blue',
    已完成: 'green',
    已取消: 'red',
  }
  return colors[state]
}

function getPriorityLabel(priority): string {
  const labels = {
    低: '低',
    中: '中',
    高: '高',
    紧急: '紧急',
  }
  return labels[priority]
}

function getPriorityColor(priority): string {
  const colors = {
    低: 'gray',
    中: 'yellow',
    高: 'orange',
    紧急: 'red',
  }
  return colors[priority]
}

function getResultLabel(result: TaskResult): string {
  const labels = {
    成功: '成功',
    失败: '失败',
    部分完成: '部分完成',
  }
  return labels[result]
}

function getResultColor(result: TaskResult): string {
  const colors = {
    成功: 'green',
    失败: 'red',
    部分完成: 'yellow',
  }
  return colors[result]
}

// 日期格式化
function formatDateTime(date: string): string {
  return new Date(date).toLocaleString('zh-CN')
}

function formatFileSize(bytes: number): string {
  if (bytes === 0)
    return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${Number.parseFloat((bytes / k ** i).toFixed(2))} ${sizes[i]}`
}

// 截止日期样式
function getDueDateClass(): string {
  if (!task.value?.dueDate)
    return ''

  const now = new Date()
  const dueDate = new Date(task.value.dueDate)
  const diffDays = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0)
    return 'text-red-500 dark:text-red-400' // 已过期
  if (diffDays <= 1)
    return 'text-orange-500 dark:text-orange-400' // 即将到期
  return 'text-gray-900 dark:text-white'
}

// 任务操作方法
async function markAsCompleted() {
  if (!task.value)
    return

  try {
    await taskStore.updateTask(task.value.id, {
      state: TaskState.COMPLETED,
      progress: 100,
      completedAt: new Date().toISOString(),
    })
    await fetchTask()
  }
  catch (error) {
    console.error('标记完成失败:', error)
  }
}

async function startTask() {
  if (!task.value)
    return

  try {
    await taskStore.updateTask(task.value.id, {
      state: '进行中',
      startDate: task.value.startDate || new Date().toISOString(),
    })
    await fetchTask()
  }
  catch (error) {
    console.error('开始任务失败:', error)
  }
}

async function pauseTask() {
  if (!task.value)
    return

  try {
    await taskStore.updateTask(task.value.id, {
      state: TaskState.PENDING,
    })
    await fetchTask()
  }
  catch (error) {
    console.error('暂停任务失败:', error)
  }
}

async function deleteTask() {
  if (!task.value)
    return

  try {
    await taskStore.deleteTask(task.value.id)
    navigateTo('/tasks')
  }
  catch (error) {
    console.error('删除任务失败:', error)
  }
}

function duplicateTask() {
  // TODO: 实现任务复制功能
  console.log('复制任务')
}

function exportTask() {
  // TODO: 实现任务导出功能
  console.log('导出任务')
}

function downloadAttachment(attachment: any) {
  // TODO: 实现附件下载功能
  console.log('下载附件:', attachment.name)
}

// 获取任务详情
async function fetchTask() {
  try {
    const tasks = await taskStore.fetchTasks()
    task.value = tasks.find(t => t.id === taskId) || null
  }
  catch (error) {
    console.error('获取任务详情失败:', error)
  }
}

// 生命周期
onMounted(async () => {
  await fetchTask()
})

// 页面元数据
definePageMeta({
  title: '任务详情',
  layout: 'default',
})
</script>

<template>
  <div class="bg-gray-50 min-h-screen dark:bg-gray-900">
    <!-- 顶部导航栏 -->
    <header class="border-b border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div class="mx-auto px-4 max-w-4xl lg:px-8 sm:px-6">
        <div class="flex h-16 items-center justify-between">
          <div class="flex items-center space-x-4">
            <UButton
              icon="i-heroicons-arrow-left"
              variant="ghost"
              @click="navigateTo('/tasks')"
            />
            <h1 class="text-xl text-gray-900 font-semibold dark:text-white">
              任务详情
            </h1>
          </div>

          <div class="flex items-center space-x-3">
            <UButton
              icon="i-heroicons-pencil"
              label="编辑"
              :disabled="!task"
              @click="navigateTo(`/tasks/edit/${task?.id}`)"
            />

            <UDropdown :items="actionItems">
              <UButton
                icon="i-heroicons-ellipsis-vertical"
                variant="ghost"
                square
              />
            </UDropdown>
          </div>
        </div>
      </div>
    </header>

    <!-- 加载状态 -->
    <div v-if="loading" class="py-12 flex justify-center">
      <div class="border-primary border-b-2 rounded-full h-8 w-8 animate-spin" />
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error || !task" class="mx-auto px-4 py-12 max-w-4xl lg:px-8 sm:px-6">
      <div class="text-center">
        <UIcon name="i-heroicons-exclamation-triangle" class="text-gray-400 mx-auto mb-4 h-12 w-12" />
        <h3 class="text-lg text-gray-900 font-medium mb-2 dark:text-white">
          任务不存在
        </h3>
        <p class="text-gray-500 mb-4 dark:text-gray-400">
          您访问的任务可能已被删除或不存在
        </p>
        <UButton label="返回任务列表" @click="navigateTo('/tasks')" />
      </div>
    </div>

    <!-- 任务详情内容 -->
    <main v-else class="mx-auto px-4 py-6 max-w-4xl lg:px-8 sm:px-6">
      <div class="gap-6 grid grid-cols-1 lg:grid-cols-3">
        <!-- 主要内容 -->
        <div class="space-y-6 lg:col-span-2">
          <!-- 任务基本信息 -->
          <UCard>
            <template #header>
              <div class="flex items-start justify-between">
                <div class="flex-1">
                  <h2 class="text-2xl text-gray-900 font-bold mb-2 dark:text-white">
                    {{ task.title }}
                  </h2>
                  <div class="flex gap-2 items-center">
                    <UBadge
                      :label="getStateLabel(task.state)"
                      :color="getStateColor(task.state)"
                      variant="soft"
                    />
                    <UBadge
                      :label="getPriorityLabel(task.priority)"
                      :color="getPriorityColor(task.priority)"
                      variant="outline"
                    />
                    <UBadge
                      v-if="task.result"
                      :label="getResultLabel(task.result)"
                      :color="getResultColor(task.result)"
                      variant="subtle"
                    />
                  </div>
                </div>
              </div>
            </template>

            <!-- 任务描述 -->
            <div class="max-w-none prose dark:prose-invert">
              <p class="text-gray-700 whitespace-pre-wrap dark:text-gray-300">
                {{ task.description }}
              </p>
            </div>

            <!-- 标签 -->
            <div v-if="task.tags.length > 0" class="mt-4">
              <h4 class="text-sm text-gray-900 font-medium mb-2 dark:text-white">
                标签
              </h4>
              <div class="flex flex-wrap gap-2">
                <UBadge
                  v-for="tag in task.tags"
                  :key="tag"
                  :label="tag"
                  color="gray"
                  variant="soft"
                />
              </div>
            </div>
          </UCard>

          <!-- 进度信息 -->
          <UCard v-if="task.progress > 0 || task.workload || task.actualWorkload">
            <template #header>
              <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                进度信息
              </h3>
            </template>

            <!-- 进度条 -->
            <div v-if="task.progress > 0" class="mb-4">
              <div class="mb-2 flex items-center justify-between">
                <span class="text-sm text-gray-700 font-medium dark:text-gray-300">完成进度</span>
                <span class="text-sm text-gray-500 dark:text-gray-400">{{ task.progress }}%</span>
              </div>
              <div class="rounded-full bg-gray-200 h-3 w-full dark:bg-gray-700">
                <div
                  class="bg-primary-500 rounded-full h-3 transition-all duration-300"
                  :style="{ width: `${task.progress}%` }"
                />
              </div>
            </div>

            <!-- 工作量信息 -->
            <div class="gap-4 grid grid-cols-1 sm:grid-cols-2">
              <div v-if="task.workload">
                <span class="text-sm text-gray-700 font-medium dark:text-gray-300">预估工作量</span>
                <p class="text-lg text-gray-900 dark:text-white">
                  {{ task.workload }}小时
                </p>
              </div>
              <div v-if="task.actualWorkload">
                <span class="text-sm text-gray-700 font-medium dark:text-gray-300">实际工作量</span>
                <p class="text-lg text-gray-900 dark:text-white">
                  {{ task.actualWorkload }}小时
                </p>
              </div>
            </div>
          </UCard>

          <!-- 附件 -->
          <UCard v-if="task.attachments.length > 0">
            <template #header>
              <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                附件
              </h3>
            </template>

            <div class="space-y-3">
              <div
                v-for="attachment in task.attachments"
                :key="attachment.id"
                class="p-3 rounded-lg bg-gray-50 flex items-center justify-between dark:bg-gray-700"
              >
                <div class="flex items-center space-x-3">
                  <UIcon name="i-heroicons-document" class="text-gray-400 h-5 w-5" />
                  <div>
                    <p class="text-sm text-gray-900 font-medium dark:text-white">
                      {{ attachment.name }}
                    </p>
                    <p class="text-xs text-gray-500 dark:text-gray-400">
                      {{ formatFileSize(attachment.size) }}
                    </p>
                  </div>
                </div>
                <UButton
                  icon="i-heroicons-arrow-down-tray"
                  variant="ghost"
                  size="sm"
                  @click="downloadAttachment(attachment)"
                />
              </div>
            </div>
          </UCard>

          <!-- 备注 -->
          <UCard v-if="task.notes">
            <template #header>
              <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                备注
              </h3>
            </template>

            <div class="max-w-none prose dark:prose-invert">
              <p class="text-gray-700 whitespace-pre-wrap dark:text-gray-300">
                {{ task.notes }}
              </p>
            </div>
          </UCard>
        </div>

        <!-- 侧边栏信息 -->
        <div class="space-y-6">
          <!-- 任务属性 -->
          <UCard>
            <template #header>
              <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                任务属性
              </h3>
            </template>

            <div class="space-y-4">
              <!-- 负责人 -->
              <div v-if="task.assignee">
                <label class="text-sm text-gray-700 font-medium dark:text-gray-300">负责人</label>
                <div class="mt-1 flex items-center space-x-2">
                  <UAvatar :alt="task.assignee" size="sm" />
                  <span class="text-sm text-gray-900 dark:text-white">{{ task.assignee }}</span>
                </div>
              </div>

              <!-- 创建时间 -->
              <div>
                <label class="text-sm text-gray-700 font-medium dark:text-gray-300">创建时间</label>
                <p class="text-sm text-gray-900 mt-1 dark:text-white">
                  {{ formatDateTime(task.createdAt) }}
                </p>
              </div>

              <!-- 更新时间 -->
              <div>
                <label class="text-sm text-gray-700 font-medium dark:text-gray-300">更新时间</label>
                <p class="text-sm text-gray-900 mt-1 dark:text-white">
                  {{ formatDateTime(task.updatedAt) }}
                </p>
              </div>

              <!-- 开始时间 -->
              <div v-if="task.startDate">
                <label class="text-sm text-gray-700 font-medium dark:text-gray-300">开始时间</label>
                <p class="text-sm text-gray-900 mt-1 dark:text-white">
                  {{ formatDateTime(task.startDate) }}
                </p>
              </div>

              <!-- 截止时间 -->
              <div v-if="task.dueDate">
                <label class="text-sm text-gray-700 font-medium dark:text-gray-300">截止时间</label>
                <p class="text-sm mt-1" :class="getDueDateClass()">
                  {{ formatDateTime(task.dueDate) }}
                </p>
              </div>

              <!-- 完成时间 -->
              <div v-if="task.completedAt">
                <label class="text-sm text-gray-700 font-medium dark:text-gray-300">完成时间</label>
                <p class="text-sm text-gray-900 mt-1 dark:text-white">
                  {{ formatDateTime(task.completedAt) }}
                </p>
              </div>
            </div>
          </UCard>

          <!-- 快速操作 -->
          <UCard>
            <template #header>
              <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                快速操作
              </h3>
            </template>

            <div class="space-y-3">
              <UButton
                v-if="task.state !== TaskState.COMPLETED"
                block
                color="green"
                variant="soft"
                icon="i-heroicons-check"
                label="标记为完成"
                @click="markAsCompleted"
              />

              <UButton
                v-if="task.state === TaskState.PENDING"
                block
                color="blue"
                variant="soft"
                icon="i-heroicons-play"
                label="开始任务"
                @click="startTask"
              />

              <UButton
                v-if="task.state === TaskState.IN_PROGRESS"
                block
                color="yellow"
                variant="soft"
                icon="i-heroicons-pause"
                label="暂停任务"
                @click="pauseTask"
              />

              <UButton
                block
                color="red"
                variant="soft"
                icon="i-heroicons-trash"
                label="删除任务"
                @click="deleteTask"
              />
            </div>
          </UCard>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
/* 自定义样式 */
</style>
