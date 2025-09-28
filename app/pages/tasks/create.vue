<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900">
    <!-- 顶部导航栏 -->
    <header class="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
      <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center h-16">
          <div class="flex items-center space-x-4">
            <UButton 
              icon="i-heroicons-arrow-left"
              variant="ghost"
              @click="navigateTo('/tasks')"
            />
            <h1 class="text-xl font-semibold text-gray-900 dark:text-white">
              创建任务
            </h1>
          </div>
          
          <div class="flex items-center space-x-3">
            <UButton 
              label="取消"
              variant="ghost"
              @click="navigateTo('/tasks')"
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

    <!-- 表单内容 -->
    <main class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <UForm 
        ref="formRef"
        :schema="schema"
        :state="formData"
        class="space-y-6"
        @submit="onSubmit"
      >
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- 主要信息 -->
          <div class="lg:col-span-2 space-y-6">
            <!-- 基本信息 -->
            <UCard>
              <template #header>
                <h3 class="text-lg font-semibold text-gray-900 dark:text-white">基本信息</h3>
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
                          <UIcon name="i-heroicons-x-mark" class="w-3 h-3" />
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
                <h3 class="text-lg font-semibold text-gray-900 dark:text-white">时间和进度</h3>
              </template>
              
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                
                <!-- 初始进度 -->
                <UFormGroup label="初始进度（%）" name="progress">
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
                <h3 class="text-lg font-semibold text-gray-900 dark:text-white">备注</h3>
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
                <h3 class="text-lg font-semibold text-gray-900 dark:text-white">任务属性</h3>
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
            
            <!-- 附件上传 -->
            <UCard>
              <template #header>
                <h3 class="text-lg font-semibold text-gray-900 dark:text-white">附件</h3>
              </template>
              
              <div class="space-y-3">
                <!-- 上传区域 -->
                <div 
                  class="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-primary-400 transition-colors cursor-pointer"
                  @click="triggerFileUpload"
                  @drop="handleFileDrop"
                  @dragover.prevent
                  @dragenter.prevent
                >
                  <UIcon name="i-heroicons-cloud-arrow-up" class="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p class="text-sm text-gray-600 dark:text-gray-400">
                    点击上传或拖拽文件到此处
                  </p>
                  <p class="text-xs text-gray-500 dark:text-gray-500 mt-1">
                    支持图片、文档等格式
                  </p>
                </div>
                
                <input 
                  ref="fileInput"
                  type="file"
                  multiple
                  class="hidden"
                  @change="handleFileSelect"
                />
                
                <!-- 已选择的文件 -->
                <div v-if="selectedFiles.length > 0" class="space-y-2">
                  <div 
                    v-for="(file, index) in selectedFiles"
                    :key="index"
                    class="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded"
                  >
                    <div class="flex items-center space-x-2">
                      <UIcon name="i-heroicons-document" class="w-4 h-4 text-gray-400" />
                      <span class="text-sm text-gray-900 dark:text-white truncate">{{ file.name }}</span>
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
            </UCard>
            
            <!-- 快速操作 -->
            <UCard>
              <template #header>
                <h3 class="text-lg font-semibold text-gray-900 dark:text-white">快速操作</h3>
              </template>
              
              <div class="space-y-3">
                <UButton 
                  block
                  variant="soft"
                  icon="i-heroicons-document-duplicate"
                  label="从模板创建"
                  @click="useTemplate"
                />
                
                <UButton 
                  block
                  variant="soft"
                  icon="i-heroicons-arrow-path"
                  label="重置表单"
                  @click="resetForm"
                />
              </div>
            </UCard>
          </div>
        </div>
      </UForm>
    </main>
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '#ui/types'
import type { TaskFormData } from '~/types/task'
import { TaskState, TaskPriority } from '~/types/task'

// 页面元数据
definePageMeta({
  title: '创建任务',
  layout: 'default'
})

// 状态管理
const taskStore = useTaskStore()

// 表单引用
const formRef = ref()
const fileInput = ref<HTMLInputElement>()

// 表单数据
const formData = ref<TaskFormData>({
  title: '',
  description: '',
  state: TaskState.PENDING,
  priority: TaskPriority.MEDIUM,
  tags: [],
  assignee: '',
  startDate: '',
  dueDate: '',
  workload: 0,
  progress: 0,
  notes: ''
})

// 其他状态
const saving = ref(false)
const newTag = ref('')
const selectedFiles = ref<File[]>([])

// 表单验证模式
const schema = z.object({
  title: z.string().min(1, '请输入任务标题'),
  description: z.string().optional(),
  state: z.nativeEnum(TaskState),
  priority: z.nativeEnum(TaskPriority),
  tags: z.array(z.string()).optional(),
  assignee: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  workload: z.number().min(0).optional(),
  progress: z.number().min(0).max(100).optional(),
  notes: z.string().optional()
})

// 选项数据
const stateOptions = [
  { label: '待开始', value: TaskState.PENDING },
  { label: '进行中', value: TaskState.IN_PROGRESS },
  { label: '已完成', value: TaskState.COMPLETED },
  { label: '已取消', value: TaskState.CANCELLED }
]

const priorityOptions = [
  { label: '低', value: TaskPriority.LOW },
  { label: '中', value: TaskPriority.MEDIUM },
  { label: '高', value: TaskPriority.HIGH },
  { label: '紧急', value: TaskPriority.URGENT }
]

// 标签管理
const addTag = () => {
  if (newTag.value.trim() && !formData.value.tags.includes(newTag.value.trim())) {
    formData.value.tags.push(newTag.value.trim())
    newTag.value = ''
  }
}

const removeTag = (index: number) => {
  formData.value.tags.splice(index, 1)
}

// 文件管理
const triggerFileUpload = () => {
  fileInput.value?.click()
}

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files) {
    selectedFiles.value.push(...Array.from(target.files))
  }
}

const handleFileDrop = (event: DragEvent) => {
  event.preventDefault()
  if (event.dataTransfer?.files) {
    selectedFiles.value.push(...Array.from(event.dataTransfer.files))
  }
}

const removeFile = (index: number) => {
  selectedFiles.value.splice(index, 1)
}

// 表单操作
const resetForm = () => {
  formData.value = {
    title: '',
    description: '',
    state: TaskState.PENDING,
    priority: TaskPriority.MEDIUM,
    tags: [],
    assignee: '',
    startDate: '',
    dueDate: '',
    workload: 0,
    progress: 0,
    notes: ''
  }
  selectedFiles.value = []
}

const useTemplate = () => {
  // TODO: 实现模板功能
  console.log('使用模板')
}

// 表单提交
const onSubmit = async (event: FormSubmitEvent<TaskFormData>) => {
  await handleSubmit()
}

const handleSubmit = async () => {
  try {
    saving.value = true
    
    // 验证表单
    await formRef.value.validate()
    
    // 处理附件
    const attachments = selectedFiles.value.map(file => ({
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file) // 临时URL，实际应用中需要上传到服务器
    }))
    
    // 创建任务数据
    const taskData = {
      ...formData.value,
      id: crypto.randomUUID(),
      attachments,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: formData.value.state === TaskState.COMPLETED ? new Date().toISOString() : undefined
    }
    
    // 保存任务
    await taskStore.createTask(taskData)
    
    // 跳转到任务列表
    navigateTo('/tasks')
  } catch (error) {
    console.error('创建任务失败:', error)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
/* 自定义样式 */
</style>