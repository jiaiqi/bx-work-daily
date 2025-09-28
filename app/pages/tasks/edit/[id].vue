<script setup lang="ts">
import type { FormSubmitEvent } from '#ui/types'
import type { Task, TaskFormData } from '~/types/task'
import { z } from 'zod'
import { TaskPriority } from '~/types/task'

// 页面元数据
definePageMeta({
  title: '编辑任务',
  layout: 'default',
})

// 路由参数
const route = useRoute()
const taskId = route.params.id as string

// 状态管理
const taskStore = useTaskStore()

// 表单引用
const formRef = ref()
const fileInput = ref<HTMLInputElement>()

// 状态
const loading = ref(true)
const saving = ref(false)
const deleting = ref(false)
const showDeleteConfirm = ref(false)
const task = ref<Task | null>(null)
const newTag = ref('')
const selectedFiles = ref<File[]>([])

// 表单数据
const formData = ref<TaskFormData>({
  title: '',
  description: '',
  state: '',
  priority: '',
  tags: [],
  assignee: '',
  startDate: '',
  dueDate: '',
  workload: 0,
  progress: 0,
  notes: '',
  attachments: [],
})

// 表单验证模式
const schema = z.object({
  title: z.string().min(1, '请输入任务标题'),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  assignee: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  workload: z.number().min(0).optional(),
  progress: z.number().min(0).max(100).optional(),
  notes: z.string().optional(),
})

// 选项数据
const stateOptions = [
  { label: '待开始', value: '待开始' },
  { label: '进行中', value: '进行中' },
  { label: '已完成', value: '已完成' },
  { label: '已取消', value: '已取消' },
]

const priorityOptions = [
  { label: '低', value: '低' },
  { label: '中', value: '中' },
  { label: '高', value: '高' },
  { label: '紧急', value: '紧急' },
]

// 初始化
onMounted(async () => {
  await loadTask()
})

// 加载任务数据
async function loadTask() {
  try {
    loading.value = true
    const taskData = await taskStore.getTaskById(taskId)

    if (taskData) {
      task.value = taskData

      // 填充表单数据
      formData.value = {
        title: taskData.title,
        description: taskData.description || '',
        state: taskData.state,
        priority: taskData.priority,
        tags: [...(taskData.tags || [])],
        assignee: taskData.assignee || '',
        startDate: taskData.startDate ? new Date(taskData.startDate).toISOString().slice(0, 16) : '',
        dueDate: taskData.dueDate ? new Date(taskData.dueDate).toISOString().slice(0, 16) : '',
        workload: taskData.workload || 0,
        progress: taskData.progress || 0,
        notes: taskData.notes || '',
        attachments: [...(taskData.attachments || [])],
      }
    }
  }
  catch (error) {
    console.error('加载任务失败:', error)
  }
  finally {
    loading.value = false
  }
}

// 格式化日期
function formatDate(dateString: string) {
  return new Date(dateString).toLocaleString('zh-CN')
}

// 标签管理
function addTag() {
  if (newTag.value.trim() && !formData.value.tags.includes(newTag.value.trim())) {
    formData.value.tags.push(newTag.value.trim())
    newTag.value = ''
  }
}

function removeTag(index: number) {
  formData.value.tags.splice(index, 1)
}

// 附件管理
function removeAttachment(index: number) {
  formData.value.attachments?.splice(index, 1)
}

function triggerFileUpload() {
  fileInput.value?.click()
}

function handleFileSelect(event: Event) {
  const target = event.target as HTMLInputElement
  if (target.files) {
    selectedFiles.value.push(...Array.from(target.files))
  }
}

function handleFileDrop(event: DragEvent) {
  event.preventDefault()
  if (event.dataTransfer?.files) {
    selectedFiles.value.push(...Array.from(event.dataTransfer.files))
  }
}

function removeFile(index: number) {
  selectedFiles.value.splice(index, 1)
}

// 导航
function goBack() {
  if (history.length > 1) {
    history.back()
  }
  else {
    navigateTo('/tasks')
  }
}

// 表单提交
async function onSubmit(event: FormSubmitEvent<TaskFormData>) {
  await handleSubmit()
}

async function handleSubmit() {
  if (!task.value)
    return

  try {
    saving.value = true

    // 验证表单
    await formRef.value.validate()

    // 处理新附件
    const newAttachments = selectedFiles.value.map(file => ({
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file), // 临时URL，实际应用中需要上传到服务器
    }))

    // 合并附件
    const allAttachments = [...(formData.value.attachments || []), ...newAttachments]

    // 更新任务数据
    const updatedTask = {
      ...task.value,
      ...formData.value,
      attachments: allAttachments,
      updatedAt: new Date().toISOString(),
      completedAt: formData.value.state === TaskState.COMPLETED && task.value.state !== TaskState.COMPLETED
        ? new Date().toISOString()
        : task.value.completedAt,
    }

    // 保存任务
    await taskStore.updateTask(updatedTask)

    // 跳转回任务详情页
    navigateTo(`/tasks/${taskId}`)
  }
  catch (error) {
    console.error('更新任务失败:', error)
  }
  finally {
    saving.value = false
  }
}

// 删除任务
async function handleDelete() {
  if (!task.value)
    return

  try {
    deleting.value = true
    await taskStore.deleteTask(task.value.id)
    navigateTo('/tasks')
  }
  catch (error) {
    console.error('删除任务失败:', error)
  }
  finally {
    deleting.value = false
    showDeleteConfirm.value = false
  }
}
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
              @click="goBack"
            />
            <h1 class="text-xl text-gray-900 font-semibold dark:text-white">
              编辑任务
            </h1>
          </div>

          <div class="flex items-center space-x-3">
            <UButton
              label="取消"
              variant="ghost"
              @click="goBack"
            />
            <UButton
              label="保存"
              icon="i-heroicons-check"
              :loading="saving"
              @click="handleSubmit"
            />
          </div>
        </div>
      </div>
    </header>

    <!-- 加载状态 -->
    <div v-if="loading" class="py-12 flex items-center justify-center">
      <UIcon name="i-heroicons-arrow-path" class="text-primary-500 h-8 w-8 animate-spin" />
    </div>

    <!-- 任务不存在 -->
    <div v-else-if="!task" class="mx-auto px-4 py-12 max-w-4xl lg:px-8 sm:px-6">
      <div class="text-center">
        <UIcon name="i-heroicons-exclamation-triangle" class="text-gray-400 mx-auto mb-4 h-16 w-16" />
        <h2 class="text-xl text-gray-900 font-semibold mb-2 dark:text-white">
          任务不存在
        </h2>
        <p class="text-gray-600 mb-6 dark:text-gray-400">
          您要编辑的任务不存在或已被删除
        </p>
        <UButton label="返回任务列表" @click="navigateTo('/tasks')" />
      </div>
    </div>

    <!-- 表单内容 -->
    <main v-else class="mx-auto px-4 py-6 max-w-4xl lg:px-8 sm:px-6">
      <UForm
        ref="formRef"
        :schema="schema"
        :state="formData"
        class="space-y-6"
        @submit="onSubmit"
      >
        <div class="gap-6 grid grid-cols-1 lg:grid-cols-3">
          <!-- 主要信息 -->
          <div class="space-y-6 lg:col-span-2">
            <!-- 基本信息 -->
            <UCard>
              <template #header>
                <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                  基本信息
                </h3>
              </template>

              <div class="space-y-4">
                <!-- 任务标题 -->
                <UFormGroup label="任务标题" name="title" required>
                  <UInput
                    v-model="formData.title"
                    placeholder="请输入任务标题"
                    size="lg"
                  />
                </UFormGroup>

                <!-- 任务描述 -->
                <UFormGroup label="任务描述" name="description">
                  <UTextarea
                    v-model="formData.description"
                    placeholder="请输入任务描述"
                    :rows="4"
                    resize
                  />
                </UFormGroup>

                <!-- 标签 -->
                <UFormGroup label="标签" name="tags">
                  <div class="space-y-2">
                    <div class="flex flex-wrap gap-2">
                      <UBadge
                        v-for="(tag, index) in formData.tags"
                        :key="index"
                        :label="tag"
                        color="gray"
                        variant="soft"
                        class="cursor-pointer"
                        @click="removeTag(index)"
                      >
                        <template #trailing>
                          <UIcon name="i-heroicons-x-mark" class="h-3 w-3" />
                        </template>
                      </UBadge>
                    </div>
                    <div class="flex gap-2">
                      <UInput
                        v-model="newTag"
                        placeholder="添加标签"
                        size="sm"
                        @keyup.enter="addTag"
                      />
                      <UButton
                        icon="i-heroicons-plus"
                        size="sm"
                        variant="outline"
                        @click="addTag"
                      />
                    </div>
                  </div>
                </UFormGroup>
              </div>
            </UCard>

            <!-- 时间和进度 -->
            <UCard>
              <template #header>
                <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                  时间和进度
                </h3>
              </template>

              <div class="gap-4 grid grid-cols-1 sm:grid-cols-2">
                <!-- 开始时间 -->
                <UFormGroup label="开始时间" name="startDate">
                  <UInput
                    v-model="formData.startDate"
                    type="datetime-local"
                  />
                </UFormGroup>

                <!-- 截止时间 -->
                <UFormGroup label="截止时间" name="dueDate">
                  <UInput
                    v-model="formData.dueDate"
                    type="datetime-local"
                  />
                </UFormGroup>

                <!-- 预估工作量 -->
                <UFormGroup label="预估工作量（小时）" name="workload">
                  <UInput
                    v-model.number="formData.workload"
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="0"
                  />
                </UFormGroup>

                <!-- 当前进度 -->
                <UFormGroup label="当前进度（%）" name="progress">
                  <UInput
                    v-model.number="formData.progress"
                    type="number"
                    min="0"
                    max="100"
                    placeholder="0"
                  />
                </UFormGroup>
              </div>
            </UCard>

            <!-- 备注 -->
            <UCard>
              <template #header>
                <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                  备注
                </h3>
              </template>

              <UFormGroup name="notes">
                <UTextarea
                  v-model="formData.notes"
                  placeholder="添加备注信息..."
                  :rows="3"
                  resize
                />
              </UFormGroup>
            </UCard>
          </div>

          <!-- 侧边栏设置 -->
          <div class="space-y-6">
            <!-- 任务属性 -->
            <UCard>
              <template #header>
                <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                  任务属性
                </h3>
              </template>

              <div class="space-y-4">
                <!-- 状态 -->
                <UFormGroup label="状态" name="state" required>
                  <USelectMenu
                    v-model="formData.state"
                    :options="stateOptions"
                    placeholder="选择状态"
                  />
                </UFormGroup>

                <!-- 优先级 -->
                <UFormGroup label="优先级" name="priority" required>
                  <USelectMenu
                    v-model="formData.priority"
                    :options="priorityOptions"
                    placeholder="选择优先级"
                  />
                </UFormGroup>

                <!-- 负责人 -->
                <UFormGroup label="负责人" name="assignee">
                  <UInput
                    v-model="formData.assignee"
                    placeholder="输入负责人姓名"
                  />
                </UFormGroup>
              </div>
            </UCard>

            <!-- 任务信息 -->
            <UCard>
              <template #header>
                <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                  任务信息
                </h3>
              </template>

              <div class="text-sm space-y-3">
                <div class="flex justify-between">
                  <span class="text-gray-600 dark:text-gray-400">创建时间:</span>
                  <span class="text-gray-900 dark:text-white">{{ formatDate(task.createdAt) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600 dark:text-gray-400">更新时间:</span>
                  <span class="text-gray-900 dark:text-white">{{ formatDate(task.updatedAt) }}</span>
                </div>
                <div v-if="task.completedAt" class="flex justify-between">
                  <span class="text-gray-600 dark:text-gray-400">完成时间:</span>
                  <span class="text-gray-900 dark:text-white">{{ formatDate(task.completedAt) }}</span>
                </div>
              </div>
            </UCard>

            <!-- 附件管理 -->
            <UCard>
              <template #header>
                <h3 class="text-lg text-gray-900 font-semibold dark:text-white">
                  附件
                </h3>
              </template>

              <div class="space-y-3">
                <!-- 现有附件 -->
                <div v-if="formData.attachments && formData.attachments.length > 0" class="space-y-2">
                  <h4 class="text-sm text-gray-700 font-medium dark:text-gray-300">
                    现有附件
                  </h4>
                  <div
                    v-for="(attachment, index) in formData.attachments"
                    :key="attachment.id"
                    class="p-2 rounded bg-gray-50 flex items-center justify-between dark:bg-gray-700"
                  >
                    <div class="flex items-center space-x-2">
                      <UIcon name="i-heroicons-document" class="text-gray-400 h-4 w-4" />
                      <span class="text-sm text-gray-900 truncate dark:text-white">{{ attachment.name }}</span>
                    </div>
                    <UButton
                      icon="i-heroicons-x-mark"
                      variant="ghost"
                      size="xs"
                      @click="removeAttachment(index)"
                    />
                  </div>
                </div>

                <!-- 上传新附件 -->
                <div>
                  <h4 class="text-sm text-gray-700 font-medium mb-2 dark:text-gray-300">
                    添加新附件
                  </h4>
                  <div
                    class="hover:border-primary-400 p-4 text-center border-2 border-gray-300 rounded-lg border-dashed cursor-pointer transition-colors dark:border-gray-600"
                    @click="triggerFileUpload"
                    @drop="handleFileDrop"
                    @dragover.prevent
                    @dragenter.prevent
                  >
                    <UIcon name="i-heroicons-cloud-arrow-up" class="text-gray-400 mx-auto mb-1 h-6 w-6" />
                    <p class="text-xs text-gray-600 dark:text-gray-400">
                      点击上传或拖拽文件
                    </p>
                  </div>

                  <input
                    ref="fileInput"
                    type="file"
                    multiple
                    class="hidden"
                    @change="handleFileSelect"
                  >

                  <!-- 新选择的文件 -->
                  <div v-if="selectedFiles.length > 0" class="mt-2 space-y-2">
                    <div
                      v-for="(file, index) in selectedFiles"
                      :key="index"
                      class="p-2 rounded bg-blue-50 flex items-center justify-between dark:bg-blue-900/20"
                    >
                      <div class="flex items-center space-x-2">
                        <UIcon name="i-heroicons-document" class="text-blue-500 h-4 w-4" />
                        <span class="text-sm text-gray-900 truncate dark:text-white">{{ file.name }}</span>
                      </div>
                      <UButton
                        icon="i-heroicons-x-mark"
                        variant="ghost"
                        size="xs"
                        @click="removeFile(index)"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </UCard>

            <!-- 危险操作 -->
            <UCard>
              <template #header>
                <h3 class="text-lg text-red-600 font-semibold dark:text-red-400">
                  危险操作
                </h3>
              </template>

              <div class="space-y-3">
                <UButton
                  block
                  color="red"
                  variant="soft"
                  icon="i-heroicons-trash"
                  label="删除任务"
                  @click="showDeleteConfirm = true"
                />
              </div>
            </UCard>
          </div>
        </div>
      </UForm>
    </main>

    <!-- 删除确认对话框 -->
    <UModal v-model="showDeleteConfirm">
      <UCard>
        <template #header>
          <h3 class="text-lg text-red-600 font-semibold dark:text-red-400">
            确认删除
          </h3>
        </template>

        <div class="space-y-4">
          <p class="text-gray-700 dark:text-gray-300">
            您确定要删除任务 "{{ task?.title }}" 吗？此操作无法撤销。
          </p>

          <div class="flex justify-end space-x-3">
            <UButton
              label="取消"
              variant="ghost"
              @click="showDeleteConfirm = false"
            />
            <UButton
              label="删除"
              color="red"
              :loading="deleting"
              @click="handleDelete"
            />
          </div>
        </div>
      </UCard>
    </UModal>
  </div>
</template>

<style scoped>
/* 自定义样式 */
</style>
