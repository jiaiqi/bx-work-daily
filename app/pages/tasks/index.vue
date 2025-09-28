<script setup lang="ts">
import type {  TaskFilters } from '~/types/task'

// 页面元数据
definePageMeta({
  title: '任务列表',
  layout: 'default',
})

// 状态管理
const taskStore = useTaskStore()
const { tasks, loading, error } = storeToRefs(taskStore)

// 响应式数据
const searchQuery = ref('')
const viewMode = ref<'grid' | 'list'>('grid')
const filters = ref<TaskFilters>({
  state: undefined,
  priority: undefined,
  result: undefined,
  assignee: undefined,
  tags: [],
  dateRange: undefined,
})

// 选项数据
const stateOptions = [
  { label: '全部状态', value: undefined },
  { label: '待开始', value: '待开始' },
  { label: '进行中', value: '进行中' },
  { label: '已完成', value: '已完成' },
  { label: '已取消', value: '已取消' },
]

const priorityOptions = [
  { label: '全部优先级', value: undefined },
  { label: '低', value: '低' },
  { label: '中', value: '中' },
  { label: '高', value: '高' },
  { label: '紧急', value: '紧急' },
]

const resultOptions = [
  { label: '全部结果', value: undefined },
  { label: '成功', value: '成功' },
  { label: '失败', value: '失败' },
  { label: '部分完成', value: '部分完成' },
]

const menuItems = [
  [{
    label: '仪表板',
    icon: 'i-heroicons-chart-bar',
    click: () => navigateTo('/dashboard'),
  }],
  [{
    label: '设置',
    icon: 'i-heroicons-cog-6-tooth',
    click: () => navigateTo('/settings'),
  }],
]

// 计算属性
const filteredTasks = computed(() => {
  let result = tasks.value

  // 搜索过滤
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(task =>
      task.title.toLowerCase().includes(query)
      || task.description.toLowerCase().includes(query)
      || task.tags.some(tag => tag.toLowerCase().includes(query)),
    )
  }

  // 状态过滤
  if (filters.value.state !== undefined) {
    result = result.filter(task => task.state === filters.value.state)
  }

  // 优先级过滤
  if (filters.value.priority !== undefined) {
    result = result.filter(task => task.priority === filters.value.priority)
  }

  // 结果过滤
  if (filters.value.result !== undefined) {
    result = result.filter(task => task.result === filters.value.result)
  }

  // 按更新时间排序
  return result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
})

const hasActiveFilters = computed(() => {
  return searchQuery.value
    || filters.value.state !== undefined
    || filters.value.priority !== undefined
    || filters.value.result !== undefined
})

// 方法
function clearFilters() {
  searchQuery.value = ''
  filters.value = {
    state: undefined,
    priority: undefined,
    result: undefined,
    assignee: undefined,
    tags: [],
    dateRange: undefined,
  }
}

async function handleDeleteTask(taskId: string) {
  try {
    await taskStore.deleteTask(taskId)
  }
  catch (error) {
    console.error('删除任务失败:', error)
  }
}

// 生命周期
onMounted(async () => {
  await taskStore.fetchTasks()
})

// 监听筛选器变化
watch(filters, (newFilters) => {
  taskStore.setFilters(newFilters)
}, { deep: true })
</script>

<template>
  <div class="bg-gray-50 min-h-screen dark:bg-gray-900">
    <!-- 顶部导航栏 -->
    <header class="border-b border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div class="mx-auto px-4 max-w-7xl lg:px-8 sm:px-6">
        <div class="flex h-16 items-center justify-between">
          <div class="flex items-center space-x-4">
            <h1 class="text-xl text-gray-900 font-semibold dark:text-white">
              任务管理
            </h1>
            <UBadge :label="`${filteredTasks.length} 个任务`" variant="soft" />
          </div>

          <div class="flex items-center space-x-3">
            <!-- 视图切换 -->
            <UButtonGroup size="sm">
              <UButton
                :variant="viewMode === 'grid' ? 'solid' : 'ghost'"
                icon="i-heroicons-squares-2x2"
                @click="viewMode = 'grid'"
              />
              <UButton
                :variant="viewMode === 'list' ? 'solid' : 'ghost'"
                icon="i-heroicons-list-bullet"
                @click="viewMode = 'list'"
              />
            </UButtonGroup>

            <!-- 创建任务按钮 -->
            <UButton
              icon="i-heroicons-plus"
              label="创建任务"
              @click="navigateTo('/tasks/create')"
            />

            <!-- 菜单 -->
            <UDropdown :items="menuItems">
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

    <!-- 筛选和搜索栏 -->
    <div class="border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <div class="mx-auto px-4 py-4 max-w-7xl lg:px-8 sm:px-6">
        <div class="flex flex-col gap-4 sm:flex-row">
          <!-- 搜索框 -->
          <div class="flex-1">
            <UInput
              v-model="searchQuery"
              icon="i-heroicons-magnifying-glass"
              placeholder="搜索任务标题、描述或标签..."
              size="md"
            />
          </div>

          <!-- 筛选器 -->
          <div class="flex flex-wrap gap-2">
            <USelectMenu
              v-model="filters.state"
              :options="stateOptions"
              placeholder="状态"
              size="md"
              class="w-32"
            />

            <USelectMenu
              v-model="filters.priority"
              :options="priorityOptions"
              placeholder="优先级"
              size="md"
              class="w-32"
            />

            <USelectMenu
              v-model="filters.result"
              :options="resultOptions"
              placeholder="结果"
              size="md"
              class="w-32"
            />

            <UButton
              v-if="hasActiveFilters"
              variant="ghost"
              size="md"
              icon="i-heroicons-x-mark"
              @click="clearFilters"
            >
              清除筛选
            </UButton>
          </div>
        </div>
      </div>
    </div>

    <!-- 任务列表 -->
    <main class="mx-auto px-4 py-6 max-w-7xl lg:px-8 sm:px-6">
      <div v-if="loading" class="py-12 flex justify-center">
        <div class="border-primary border-b-2 rounded-full h-8 w-8 animate-spin" />
      </div>

      <div v-else-if="filteredTasks.length === 0" class="py-12 text-center">
        <div class="text-gray-400 mb-4 dark:text-gray-500">
          <UIcon name="i-heroicons-document-text" class="mx-auto mb-2 h-12 w-12" />
          <p class="text-lg">
            {{ hasActiveFilters ? '没有符合条件的任务' : '还没有任务' }}
          </p>
          <p class="text-sm mt-1">
            {{ hasActiveFilters ? '尝试调整筛选条件' : '创建第一个任务开始管理您的工作' }}
          </p>
        </div>
        <UButton
          v-if="!hasActiveFilters"
          icon="i-heroicons-plus"
          label="创建任务"
          @click="navigateTo('/tasks/create')"
        />
      </div>

      <!-- 网格视图 -->
      <div v-else-if="viewMode === 'grid'" class="gap-6 grid grid-cols-1 lg:grid-cols-3 md:grid-cols-2">
        <TaskCard
          v-for="task in filteredTasks"
          :key="task.id"
          :task="task"
          @click="navigateTo(`/tasks/${task.id}`)"
          @edit="navigateTo(`/tasks/edit/${task.id}`)"
          @delete="handleDeleteTask"
        />
      </div>

      <!-- 列表视图 -->
      <div v-else class="space-y-3">
        <TaskListItem
          v-for="task in filteredTasks"
          :key="task.id"
          :task="task"
          @click="navigateTo(`/tasks/${task.id}`)"
          @edit="navigateTo(`/tasks/edit/${task.id}`)"
          @delete="handleDeleteTask"
        />
      </div>
    </main>
  </div>
</template>

<style scoped>
/* 自定义样式 */
</style>
