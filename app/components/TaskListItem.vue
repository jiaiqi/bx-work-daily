<script setup lang="ts">
import type { Task, TaskPriority, TaskResult, TaskState } from '~/types/task'

interface Props {
  task: Task
}

interface Emits {
  click: []
  edit: [taskId: string]
  delete: [taskId: string]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// 操作菜单
const actionItems = computed(() => [
  [{
    label: '编辑',
    icon: 'i-heroicons-pencil',
    click: () => emit('edit', props.task.id),
  }],
  [{
    label: '删除',
    icon: 'i-heroicons-trash',
    click: () => emit('delete', props.task.id),
  }],
])

// 状态指示器样式
function getStateIndicatorClass(state: TaskState): string {
  const classes = {
    待处理: 'bg-gray-400',
    进行中: 'bg-blue-500',
    已完成: 'bg-green-500',
    已取消: 'bg-red-500',
  }
  return classes[state]
}

// 优先级相关方法
function getPriorityLabel(priority: TaskPriority): string {
  const labels = {
    低: '低',
    中: '中',
    高: '高',
    紧急: '紧急',
  }
  return labels[priority]
}

function getPriorityColor(priority: TaskPriority): string {
  const colors = {
    低: 'gray',
    中: 'yellow',
    高: 'orange',
    紧急: 'red',
  }
  return colors[priority]
}

// 结果相关方法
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
function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
  })
}

// 相对时间格式化
function formatRelativeTime(date: string): string {
  const now = new Date()
  const targetDate = new Date(date)
  const diffMs = now.getTime() - targetDate.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffMinutes = Math.floor(diffMs / (1000 * 60))

  if (diffDays > 0)
    return `${diffDays}天前`
  if (diffHours > 0)
    return `${diffHours}小时前`
  if (diffMinutes > 0)
    return `${diffMinutes}分钟前`
  return '刚刚'
}

// 截止日期样式
function getDueDateClass(): string {
  if (!props.task.dueDate)
    return ''

  const now = new Date()
  const dueDate = new Date(props.task.dueDate)
  const diffDays = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0)
    return 'text-red-500 dark:text-red-400' // 已过期
  if (diffDays <= 1)
    return 'text-orange-500 dark:text-orange-400' // 即将到期
  return 'text-gray-500 dark:text-gray-400'
}
</script>

<template>
  <div
    class="p-4 border border-gray-200 rounded-lg bg-white cursor-pointer transition-shadow duration-200 dark:border-gray-700 dark:bg-gray-800 hover:shadow-md"
    @click="$emit('click')"
  >
    <div class="flex items-center justify-between">
      <!-- 左侧内容 -->
      <div class="flex flex-1 min-w-0 items-center space-x-4">
        <!-- 状态指示器 -->
        <div class="flex-shrink-0">
          <div
            class="rounded-full h-3 w-3"
            :class="getStateIndicatorClass(task.state)"
          />
        </div>

        <!-- 任务信息 -->
        <div class="flex-1 min-w-0">
          <div class="mb-1 flex gap-2 items-center">
            <h3 class="text-sm text-gray-900 font-medium truncate dark:text-white">
              {{ task.title }}
            </h3>

            <!-- 状态和优先级标签 -->
            <div class="flex flex-shrink-0 gap-1 items-center">
              <UBadge
                :label="getPriorityLabel(task.priority)"
                :color="getPriorityColor(task.priority)"
                variant="outline"
                size="xs"
              />
              <UBadge
                v-if="task.result"
                :label="getResultLabel(task.result)"
                :color="getResultColor(task.result)"
                variant="subtle"
                size="xs"
              />
            </div>
          </div>

          <p class="text-xs text-gray-500 truncate dark:text-gray-400">
            {{ task.description }}
          </p>

          <!-- 标签 -->
          <div v-if="task.tags.length > 0" class="mt-1 flex gap-1 items-center">
            <UBadge
              v-for="tag in task.tags.slice(0, 2)"
              :key="tag"
              :label="tag"
              color="gray"
              variant="soft"
              size="xs"
            />
            <span v-if="task.tags.length > 2" class="text-xs text-gray-400">
              +{{ task.tags.length - 2 }}
            </span>
          </div>
        </div>
      </div>

      <!-- 中间信息 -->
      <div class="flex-shrink-0 hidden items-center space-x-6 sm:flex">
        <!-- 进度 -->
        <div v-if="task.progress > 0" class="flex items-center space-x-2">
          <div class="rounded-full bg-gray-200 h-1.5 w-16 dark:bg-gray-700">
            <div
              class="bg-primary-500 rounded-full h-1.5 transition-all duration-300"
              :style="{ width: `${task.progress}%` }"
            />
          </div>
          <span class="text-xs text-gray-500 w-8 dark:text-gray-400">{{ task.progress }}%</span>
        </div>

        <!-- 截止日期 -->
        <div v-if="task.dueDate" class="flex items-center space-x-1" :class="getDueDateClass()">
          <UIcon name="i-heroicons-clock" class="h-3 w-3" />
          <span class="text-xs whitespace-nowrap">{{ formatDate(task.dueDate) }}</span>
        </div>

        <!-- 负责人 -->
        <div v-if="task.assignee" class="flex items-center space-x-2">
          <UAvatar
            :alt="task.assignee"
            size="xs"
          />
          <span class="text-xs text-gray-600 max-w-20 truncate dark:text-gray-300">
            {{ task.assignee }}
          </span>
        </div>

        <!-- 附件数量 -->
        <div v-if="task.attachments.length > 0" class="flex items-center space-x-1">
          <UIcon name="i-heroicons-paper-clip" class="text-gray-400 h-3 w-3" />
          <span class="text-xs text-gray-500 dark:text-gray-400">{{ task.attachments.length }}</span>
        </div>
      </div>

      <!-- 右侧操作 -->
      <div class="flex flex-shrink-0 items-center space-x-2">
        <!-- 更新时间 -->
        <span class="text-xs text-gray-400 hidden dark:text-gray-500 md:block">
          {{ formatRelativeTime(task.updatedAt) }}
        </span>

        <!-- 操作菜单 -->
        <UDropdown :items="actionItems" @click.stop>
          <UButton
            icon="i-heroicons-ellipsis-vertical"
            variant="ghost"
            size="sm"
            square
          />
        </UDropdown>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 自定义样式 */
</style>
