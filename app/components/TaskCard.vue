<script setup lang="ts">
import type { Task, TaskState } from '~/types/task'

interface Props {
  task: Task
}

interface Emits {
  click: []
  edit: [taskId: string]
  delete: [taskId: string]
}

defineProps<Props>()
defineEmits<Emits>()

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

// 状态相关方法
function getStateLabel(state: TaskState): string {
  const labels = {
    待开始: '待开始',
    进行中: '进行中',
    已完成: '已完成',
    已取消: '已取消',
  }
  return labels[state]
}

function getStateColor(state: TaskState): string {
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

function getResultLabel(result): string {
  const labels = {
    成功: '成功',
    失败: '失败',
    部分完成: '部分完成',
  }
  return labels[result]
}

function getResultColor(result): string {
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
  return ''
}
</script>

<template>
  <UCard
    class="cursor-pointer transition-shadow duration-200 hover:shadow-lg"
    :ui="{ body: { padding: 'p-4' } }"
    @click="$emit('click')"
  >
    <!-- 任务头部 -->
    <div class="mb-3 flex items-start justify-between">
      <div class="flex-1 min-w-0">
        <h3 class="text-lg text-gray-900 font-semibold truncate dark:text-white">
          {{ task.title }}
        </h3>
        <p class="text-sm text-gray-500 mt-1 line-clamp-2 dark:text-gray-400">
          {{ task.description }}
        </p>
      </div>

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

    <!-- 状态和优先级 -->
    <div class="mb-3 flex gap-2 items-center">
      <UBadge
        :label="getStateLabel(task.state)"
        :color="getStateColor(task.state)"
        variant="soft"
        size="xs"
      />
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

    <!-- 标签 -->
    <div v-if="task.tags.length > 0" class="mb-3 flex flex-wrap gap-1">
      <UBadge
        v-for="tag in task.tags.slice(0, 3)"
        :key="tag"
        :label="tag"
        color="gray"
        variant="soft"
        size="xs"
      />
      <UBadge
        v-if="task.tags.length > 3"
        :label="`+${task.tags.length - 3}`"
        color="gray"
        variant="soft"
        size="xs"
      />
    </div>

    <!-- 进度条 -->
    <div v-if="task.progress > 0" class="mb-3">
      <div class="mb-1 flex items-center justify-between">
        <span class="text-xs text-gray-500 dark:text-gray-400">进度</span>
        <span class="text-xs text-gray-500 dark:text-gray-400">{{ task.progress }}%</span>
      </div>
      <div class="rounded-full bg-gray-200 h-2 w-full dark:bg-gray-700">
        <div
          class="bg-primary-500 rounded-full h-2 transition-all duration-300"
          :style="{ width: `${task.progress}%` }"
        />
      </div>
    </div>

    <!-- 时间信息 -->
    <div class="text-xs text-gray-500 flex items-center justify-between dark:text-gray-400">
      <div class="flex gap-4 items-center">
        <div v-if="task.startDate" class="flex gap-1 items-center">
          <UIcon name="i-heroicons-calendar" class="h-3 w-3" />
          <span>{{ formatDate(task.startDate) }}</span>
        </div>
        <div v-if="task.dueDate" class="flex gap-1 items-center" :class="getDueDateClass()">
          <UIcon name="i-heroicons-clock" class="h-3 w-3" />
          <span>{{ formatDate(task.dueDate) }}</span>
        </div>
      </div>

      <!-- 附件数量 -->
      <div v-if="task.attachments.length > 0" class="flex gap-1 items-center">
        <UIcon name="i-heroicons-paper-clip" class="h-3 w-3" />
        <span>{{ task.attachments.length }}</span>
      </div>
    </div>

    <!-- 负责人 -->
    <div v-if="task.assignee" class="mt-3 pt-3 border-t border-gray-200 flex gap-2 items-center dark:border-gray-700">
      <UAvatar
        :alt="task.assignee"
        size="xs"
      />
      <span class="text-xs text-gray-600 dark:text-gray-300">{{ task.assignee }}</span>
    </div>
  </UCard>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
