<script setup lang="ts">
import type { TaskState } from '~/types/task'

// 页面元数据
definePageMeta({
  title: '仪表板',
  layout: 'default',
})

// 状态管理
const taskStore = useTaskStore()

// 状态
const refreshing = ref(false)

// 计算属性
const stats = computed(() => taskStore.taskStats)
const workloadStats = computed(() => taskStore.workloadStats)
const recentTasks = computed(() => taskStore.recentTasks.slice(0, 5))
const upcomingTasks = computed(() => taskStore.upcomingTasks.slice(0, 5))

const completionRate = computed(() => {
  if (stats.value.total === 0)
    return 0
  return Math.round((stats.value.completed / stats.value.total) * 100)
})

// 初始化
onMounted(async () => {
  await taskStore.fetchTasks()
})

// 刷新数据
async function refreshData() {
  try {
    refreshing.value = true
    await taskStore.fetchTasks()
  }
  catch (error) {
    console.error('刷新数据失败:', error)
  }
  finally {
    refreshing.value = false
  }
}

// 格式化日期
function formatDate(dateString: string) {
  const date = new Date(dateString)
  const now = new Date()
  const diffTime = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays === 0) {
    return '今天'
  }
  else if (diffDays === 1) {
    return '昨天'
  }
  else if (diffDays < 7) {
    return `${diffDays}天前`
  }
  else {
    return date.toLocaleDateString('zh-CN')
  }
}

// 获取到期时间文本
function getDueDateText(dueDate: string) {
  const date = new Date(dueDate)
  const now = new Date()
  const diffTime = date.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    return `已逾期 ${Math.abs(diffDays)} 天`
  }
  else if (diffDays === 0) {
    return '今天到期'
  }
  else if (diffDays === 1) {
    return '明天到期'
  }
  else {
    return `${diffDays}天后到期`
  }
}

// 获取状态标签
function getStateLabel(state: TaskState) {
  const labels = {
    待开始: '待开始',
    进行中: '进行中',
    已完成: '已完成',
    已取消: '已取消',
  }
  return labels[state]
}

// 获取状态颜色
function getStateColor(state: TaskState) {
  const colors = {
    待开始: 'gray',
    进行中: 'yellow',
    已完成: 'green',
    已取消: 'red',
  }
  return colors[state]
}

// 获取优先级标签
function getPriorityLabel(priority) {
  const labels = {
    低: '低',
    中: '中',
    高: '高',
    紧急: '紧急',
  }
  return labels[priority]
}

// 获取优先级颜色
function getPriorityColor(priority) {
  const colors = {
    低: 'gray',
    中: 'blue',
    高: 'orange',
    紧急: 'red',
  }
  return colors[priority]
}
</script>

<template>
  <div class="bg-gray-50 min-h-screen dark:bg-gray-900">
    <!-- 顶部导航栏 -->
    <header
      class="border-b border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800"
    >
      <div class="mx-auto px-4 max-w-7xl lg:px-8 sm:px-6">
        <div class="flex h-16 items-center justify-between">
          <div class="flex items-center space-x-4">
            <h1 class="text-2xl text-gray-900 font-bold dark:text-white">
              仪表板
            </h1>
          </div>

          <div class="flex items-center space-x-3">
            <UButton
              icon="i-heroicons-arrow-path"
              variant="ghost"
              :loading="refreshing"
              @click="refreshData"
            />
            <UButton
              label="新建任务"
              icon="i-heroicons-plus"
              @click="navigateTo('/tasks/create')"
            />
          </div>
        </div>
      </div>
    </header>

    <!-- 主要内容 -->
    <main class="mx-auto px-4 py-6 max-w-7xl lg:px-8 sm:px-6">
      <!-- 统计卡片 -->
      <div class="mb-8 gap-6 grid grid-cols-1 lg:grid-cols-4 md:grid-cols-2">
        <!-- 总任务数 -->
        <UCard>
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <div
                class="rounded-lg bg-blue-100 flex h-12 w-12 items-center justify-center dark:bg-blue-900/20"
              >
                <UIcon
                  name="i-heroicons-clipboard-document-list"
                  class="text-blue-600 h-6 w-6 dark:text-blue-400"
                />
              </div>
            </div>
            <div class="ml-4">
              <p class="text-sm text-gray-600 font-medium dark:text-gray-400">
                总任务数
              </p>
              <p class="text-2xl text-gray-900 font-bold dark:text-white">
                {{ stats.total }}
              </p>
            </div>
          </div>
        </UCard>

        <!-- 进行中任务 -->
        <UCard>
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <div
                class="rounded-lg bg-yellow-100 flex h-12 w-12 items-center justify-center dark:bg-yellow-900/20"
              >
                <UIcon
                  name="i-heroicons-clock"
                  class="text-yellow-600 h-6 w-6 dark:text-yellow-400"
                />
              </div>
            </div>
            <div class="ml-4">
              <p class="text-sm text-gray-600 font-medium dark:text-gray-400">
                进行中
              </p>
              <p class="text-2xl text-gray-900 font-bold dark:text-white">
                {{ stats.inProgress }}
              </p>
            </div>
          </div>
        </UCard>

        <!-- 已完成任务 -->
        <UCard>
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <div
                class="rounded-lg bg-green-100 flex h-12 w-12 items-center justify-center dark:bg-green-900/20"
              >
                <UIcon
                  name="i-heroicons-check-circle"
                  class="text-green-600 h-6 w-6 dark:text-green-400"
                />
              </div>
            </div>
            <div class="ml-4">
              <p class="text-sm text-gray-600 font-medium dark:text-gray-400">
                已完成
              </p>
              <p class="text-2xl text-gray-900 font-bold dark:text-white">
                {{ stats.completed }}
              </p>
            </div>
          </div>
        </UCard>

        <!-- 完成率 -->
        <UCard>
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <div
                class="rounded-lg bg-purple-100 flex h-12 w-12 items-center justify-center dark:bg-purple-900/20"
              >
                <UIcon
                  name="i-heroicons-chart-pie"
                  class="text-purple-600 h-6 w-6 dark:text-purple-400"
                />
              </div>
            </div>
            <div class="ml-4">
              <p class="text-sm text-gray-600 font-medium dark:text-gray-400">
                完成率
              </p>
              <p class="text-2xl text-gray-900 font-bold dark:text-white">
                {{ completionRate }}%
              </p>
            </div>
          </div>
        </UCard>
      </div>

      <div class="gap-6 grid grid-cols-1 lg:grid-cols-3">
        <!-- 左侧内容 -->
        <div class="space-y-6 lg:col-span-2">
          <!-- 任务状态分布图 -->
          <UCard>
            <template #header>
              <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                任务状态分布
              </h3>
            </template>

            <div class="flex h-64 items-center justify-center">
              <div class="max-w-sm w-full">
                <!-- 简单的环形进度图 -->
                <div class="mx-auto h-48 w-48 relative">
                  <svg
                    class="h-48 w-48 transform -rotate-90"
                    viewBox="0 0 100 100"
                  >
                    <!-- 背景圆环 -->
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="currentColor"
                      stroke-width="8"
                      fill="none"
                      class="text-gray-200 dark:text-gray-700"
                    />
                    <!-- 完成进度 -->
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="currentColor"
                      stroke-width="8"
                      fill="none"
                      :stroke-dasharray="`${completionRate * 2.51} 251`"
                      stroke-linecap="round"
                      class="text-green-500 transition-all duration-500"
                    />
                  </svg>
                  <div
                    class="flex items-center inset-0 justify-center absolute"
                  >
                    <div class="text-center">
                      <div
                        class="text-2xl text-gray-900 font-bold dark:text-white"
                      >
                        {{ completionRate }}%
                      </div>
                      <div class="text-sm text-gray-600 dark:text-gray-400">
                        完成率
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 图例 -->
                <div class="mt-6 space-y-2">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-2">
                      <div class="rounded-full bg-gray-400 h-3 w-3" />
                      <span class="text-sm text-gray-600 dark:text-gray-400">待开始</span>
                    </div>
                    <span
                      class="text-sm text-gray-900 font-medium dark:text-white"
                    >{{ stats.pending }}</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-2">
                      <div class="rounded-full bg-yellow-400 h-3 w-3" />
                      <span class="text-sm text-gray-600 dark:text-gray-400">进行中</span>
                    </div>
                    <span
                      class="text-sm text-gray-900 font-medium dark:text-white"
                    >{{ stats.inProgress }}</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-2">
                      <div class="rounded-full bg-green-500 h-3 w-3" />
                      <span class="text-sm text-gray-600 dark:text-gray-400">已完成</span>
                    </div>
                    <span
                      class="text-sm text-gray-900 font-medium dark:text-white"
                    >{{ stats.completed }}</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-2">
                      <div class="rounded-full bg-red-400 h-3 w-3" />
                      <span class="text-sm text-gray-600 dark:text-gray-400">已取消</span>
                    </div>
                    <span
                      class="text-sm text-gray-900 font-medium dark:text-white"
                    >{{ stats.cancelled }}</span>
                  </div>
                </div>
              </div>
            </div>
          </UCard>

          <!-- 工作量统计 -->
          <UCard>
            <template #header>
              <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                工作量统计
              </h3>
            </template>

            <div class="gap-4 grid grid-cols-1 sm:grid-cols-3">
              <div
                class="p-4 text-center rounded-lg bg-blue-50 dark:bg-blue-900/20"
              >
                <div
                  class="text-2xl text-blue-600 font-bold dark:text-blue-400"
                >
                  {{ workloadStats.total }}h
                </div>
                <div class="text-sm text-gray-600 dark:text-gray-400">
                  总工作量
                </div>
              </div>
              <div
                class="p-4 text-center rounded-lg bg-green-50 dark:bg-green-900/20"
              >
                <div
                  class="text-2xl text-green-600 font-bold dark:text-green-400"
                >
                  {{ workloadStats.completed }}h
                </div>
                <div class="text-sm text-gray-600 dark:text-gray-400">
                  已完成
                </div>
              </div>
              <div
                class="p-4 text-center rounded-lg bg-yellow-50 dark:bg-yellow-900/20"
              >
                <div
                  class="text-2xl text-yellow-600 font-bold dark:text-yellow-400"
                >
                  {{ workloadStats.remaining }}h
                </div>
                <div class="text-sm text-gray-600 dark:text-gray-400">
                  剩余
                </div>
              </div>
            </div>
          </UCard>
        </div>

        <!-- 右侧内容 -->
        <div class="space-y-6">
          <!-- 快速操作 -->
          <UCard>
            <template #header>
              <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                快速操作
              </h3>
            </template>

            <div class="space-y-3">
              <UButton
                block
                icon="i-heroicons-plus"
                label="新建任务"
                @click="navigateTo('/tasks/create')"
              />
              <UButton
                block
                variant="soft"
                icon="i-heroicons-list-bullet"
                label="查看所有任务"
                @click="navigateTo('/tasks')"
              />
              <UButton
                block
                variant="soft"
                icon="i-heroicons-cog-6-tooth"
                label="系统设置"
                @click="navigateTo('/settings')"
              />
            </div>
          </UCard>

          <!-- 近期任务 -->
          <UCard>
            <template #header>
              <div class="flex items-center justify-between">
                <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                  近期任务
                </h3>
                <UButton
                  variant="ghost"
                  size="xs"
                  label="查看全部"
                  @click="navigateTo('/tasks')"
                />
              </div>
            </template>

            <div class="space-y-3">
              <div
                v-for="task in recentTasks"
                :key="task.id"
                class="p-3 border border-gray-200 rounded-lg cursor-pointer transition-colors dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                @click="navigateTo(`/tasks/${task.id}`)"
              >
                <div class="flex items-start justify-between">
                  <div class="flex-1 min-w-0">
                    <h4
                      class="text-sm text-gray-900 font-medium truncate dark:text-white"
                    >
                      {{ task.title }}
                    </h4>
                    <p class="text-xs text-gray-600 mt-1 dark:text-gray-400">
                      {{ formatDate(task.updatedAt) }}
                    </p>
                  </div>
                  <UBadge
                    :label="getStateLabel(task.state)"
                    :color="getStateColor(task.state)"
                    variant="soft"
                    size="xs"
                  />
                </div>
              </div>

              <div v-if="recentTasks.length === 0" class="py-6 text-center">
                <UIcon
                  name="i-heroicons-inbox"
                  class="text-gray-400 mx-auto mb-2 h-12 w-12"
                />
                <p class="text-sm text-gray-600 dark:text-gray-400">
                  暂无任务
                </p>
              </div>
            </div>
          </UCard>

          <!-- 即将到期 -->
          <UCard>
            <template #header>
              <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                即将到期
              </h3>
            </template>

            <div class="space-y-3">
              <div
                v-for="task in upcomingTasks"
                :key="task.id"
                class="p-3 border border-orange-200 rounded-lg bg-orange-50 cursor-pointer transition-colors dark:border-orange-700 dark:bg-orange-900/20 hover:bg-orange-100 dark:hover:bg-orange-900/30"
                @click="navigateTo(`/tasks/${task.id}`)"
              >
                <div class="flex items-start justify-between">
                  <div class="flex-1 min-w-0">
                    <h4
                      class="text-sm text-gray-900 font-medium truncate dark:text-white"
                    >
                      {{ task.title }}
                    </h4>
                    <p
                      class="text-xs text-orange-600 mt-1 dark:text-orange-400"
                    >
                      {{ getDueDateText(task.dueDate!) }}
                    </p>
                  </div>
                  <UBadge
                    :label="getPriorityLabel(task.priority)"
                    :color="getPriorityColor(task.priority)"
                    variant="soft"
                    size="xs"
                  />
                </div>
              </div>

              <div v-if="upcomingTasks.length === 0" class="py-6 text-center">
                <UIcon
                  name="i-heroicons-check-circle"
                  class="text-green-400 mx-auto mb-2 h-12 w-12"
                />
                <p class="text-sm text-gray-600 dark:text-gray-400">
                  暂无即将到期的任务
                </p>
              </div>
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
