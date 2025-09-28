<script setup lang="ts">
import type { Settings, Theme, UserRole } from '~/types/task'

// 页面元数据
definePageMeta({
  title: '系统设置',
})

// 响应式数据
const showClearConfirm = ref(false)
const isExporting = ref(false)
const isImporting = ref(false)
const isClearing = ref(false)
const fileInput = ref<HTMLInputElement>()

// 用户设置
const userSettings = ref({
  name: '',
  email: '',
  role: 'member' as UserRole,
})

// 界面设置
const interfaceSettings = ref({
  theme: 'light' as Theme,
  language: 'zh-CN',
  defaultView: 'grid',
})

// 通知设置
const notificationSettings = ref({
  taskReminder: true,
  dailySummary: true,
  browserNotification: false,
})

// 选项数据
const roleOptions = [
  { label: '成员', value: 'member' },
  { label: '管理员', value: 'admin' },
]

const themeOptions = [
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
  { label: '跟随系统', value: 'system' },
]

const languageOptions = [
  { label: '中文', value: 'zh-CN' },
  { label: 'English', value: 'en-US' },
]

const viewOptions = [
  { label: '网格视图', value: 'grid' },
  { label: '列表视图', value: 'list' },
]

// 数据库实例
const { $db } = useNuxtApp()
const toast = useToast()

// 加载设置数据
async function loadSettings() {
  try {
    const settings = await $db.getSettings()
    if (settings) {
      userSettings.value = {
        name: settings.user?.name || '',
        email: settings.user?.email || '',
        role: settings.user?.role || 'member',
      }
      interfaceSettings.value = {
        theme: settings.theme || 'light',
        language: settings.language || 'zh-CN',
        defaultView: settings.defaultView || 'grid',
      }
      notificationSettings.value = {
        taskReminder: settings.notifications?.taskReminder ?? true,
        dailySummary: settings.notifications?.dailySummary ?? true,
        browserNotification: settings.notifications?.browserNotification ?? false,
      }
    }
  }
  catch (error) {
    console.error('加载设置失败:', error)
    toast.add({
      title: '加载设置失败',
      description: '无法加载用户设置',
      color: 'red',
    })
  }
}

// 保存用户设置
async function saveUserSettings() {
  try {
    const currentSettings = await $db.getSettings() || {}
    const updatedSettings: Settings = {
      ...currentSettings,
      user: {
        id: '1',
        ...userSettings.value,
        createdAt: currentSettings.user?.createdAt || new Date(),
        updatedAt: new Date(),
      },
      updatedAt: new Date(),
    }
    await $db.updateSettings(updatedSettings)
    toast.add({
      title: '保存成功',
      description: '用户设置已保存',
      color: 'green',
    })
  }
  catch (error) {
    console.error('保存用户设置失败:', error)
    toast.add({
      title: '保存失败',
      description: '无法保存用户设置',
      color: 'red',
    })
  }
}

// 保存界面设置
async function saveInterfaceSettings() {
  try {
    const currentSettings = await $db.getSettings() || {}
    const updatedSettings: Settings = {
      ...currentSettings,
      theme: interfaceSettings.value.theme,
      language: interfaceSettings.value.language,
      defaultView: interfaceSettings.value.defaultView,
      updatedAt: new Date(),
    }
    await $db.updateSettings(updatedSettings)
    toast.add({
      title: '保存成功',
      description: '界面设置已保存',
      color: 'green',
    })
  }
  catch (error) {
    console.error('保存界面设置失败:', error)
    toast.add({
      title: '保存失败',
      description: '无法保存界面设置',
      color: 'red',
    })
  }
}

// 保存通知设置
async function saveNotificationSettings() {
  try {
    const currentSettings = await $db.getSettings() || {}
    const updatedSettings: Settings = {
      ...currentSettings,
      notifications: notificationSettings.value,
      updatedAt: new Date(),
    }
    await $db.updateSettings(updatedSettings)
    toast.add({
      title: '保存成功',
      description: '通知设置已保存',
      color: 'green',
    })
  }
  catch (error) {
    console.error('保存通知设置失败:', error)
    toast.add({
      title: '保存失败',
      description: '无法保存通知设置',
      color: 'red',
    })
  }
}

// 导出数据
async function exportData() {
  isExporting.value = true
  try {
    const tasks = await $db.getAllTasks()
    const settings = await $db.getSettings()
    const users = await $db.getAllUsers()

    const exportData = {
      tasks,
      settings,
      users,
      exportDate: new Date().toISOString(),
      version: '1.0.0',
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    })

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `task-data-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.add({
      title: '导出成功',
      description: '数据已成功导出',
      color: 'green',
    })
  }
  catch (error) {
    console.error('导出数据失败:', error)
    toast.add({
      title: '导出失败',
      description: '无法导出数据',
      color: 'red',
    })
  }
  finally {
    isExporting.value = false
  }
}

// 触发导入
function triggerImport() {
  fileInput.value?.click()
}

// 导入数据
async function importData(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file)
    return

  isImporting.value = true
  try {
    const text = await file.text()
    const data = JSON.parse(text)

    // 验证数据格式
    if (!data.tasks || !Array.isArray(data.tasks)) {
      throw new Error('无效的数据格式')
    }

    // 清空现有数据
    await $db.clearAllData()

    // 导入任务数据
    for (const task of data.tasks) {
      await $db.createTask(task)
    }

    // 导入设置数据
    if (data.settings) {
      await $db.updateSettings(data.settings)
    }

    // 导入用户数据
    if (data.users && Array.isArray(data.users)) {
      for (const user of data.users) {
        await $db.createUser(user)
      }
    }

    // 重新加载设置
    await loadSettings()

    toast.add({
      title: '导入成功',
      description: `成功导入 ${data.tasks.length} 个任务`,
      color: 'green',
    })
  }
  catch (error) {
    console.error('导入数据失败:', error)
    toast.add({
      title: '导入失败',
      description: '数据格式错误或导入过程中出现问题',
      color: 'red',
    })
  }
  finally {
    isImporting.value = false
    // 清空文件输入
    if (fileInput.value) {
      fileInput.value.value = ''
    }
  }
}

// 清空所有数据
async function clearAllData() {
  isClearing.value = true
  try {
    await $db.clearAllData()

    // 重置设置数据
    userSettings.value = {
      name: '',
      email: '',
      role: 'member',
    }
    interfaceSettings.value = {
      theme: 'light',
      language: 'zh-CN',
      defaultView: 'grid',
    }
    notificationSettings.value = {
      taskReminder: true,
      dailySummary: true,
      browserNotification: false,
    }

    showClearConfirm.value = false

    toast.add({
      title: '清空成功',
      description: '所有数据已清空',
      color: 'green',
    })
  }
  catch (error) {
    console.error('清空数据失败:', error)
    toast.add({
      title: '清空失败',
      description: '无法清空数据',
      color: 'red',
    })
  }
  finally {
    isClearing.value = false
  }
}

// 页面加载时获取设置
onMounted(() => {
  loadSettings()
})
</script>

<template>
  <div class="bg-gray-50 min-h-screen dark:bg-gray-900">
    <!-- 页面头部 -->
    <div class="border-b border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div class="mx-auto px-4 max-w-7xl lg:px-8 sm:px-6">
        <div class="flex h-16 items-center justify-between">
          <div class="flex items-center space-x-4">
            <NuxtLink to="/tasks" class="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
              <Icon name="i-heroicons-arrow-left" class="h-5 w-5" />
            </NuxtLink>
            <h1 class="text-xl text-gray-900 font-semibold dark:text-white">
              系统设置
            </h1>
          </div>
          <div class="flex items-center space-x-4">
            <NuxtLink to="/dashboard" class="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">
              <Icon name="i-heroicons-chart-bar" class="h-5 w-5" />
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- 设置内容 -->
    <div class="mx-auto px-4 py-8 max-w-4xl lg:px-8 sm:px-6">
      <div class="space-y-8">
        <!-- 用户设置 -->
        <div class="border border-gray-200 rounded-lg bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 class="text-lg text-gray-900 font-medium dark:text-white">
              用户设置
            </h2>
          </div>
          <div class="p-6 space-y-6">
            <div class="gap-6 grid grid-cols-1 md:grid-cols-2">
              <div>
                <label class="text-sm text-gray-700 font-medium mb-2 block dark:text-gray-300">
                  用户名
                </label>
                <UInput
                  v-model="userSettings.name"
                  placeholder="请输入用户名"
                  @blur="saveUserSettings"
                />
              </div>
              <div>
                <label class="text-sm text-gray-700 font-medium mb-2 block dark:text-gray-300">
                  邮箱
                </label>
                <UInput
                  v-model="userSettings.email"
                  type="email"
                  placeholder="请输入邮箱"
                  @blur="saveUserSettings"
                />
              </div>
            </div>
            <div>
              <label class="text-sm text-gray-700 font-medium mb-2 block dark:text-gray-300">
                角色
              </label>
              <USelect
                v-model="userSettings.role"
                :options="roleOptions"
                @change="saveUserSettings"
              />
            </div>
          </div>
        </div>

        <!-- 界面设置 -->
        <div class="border border-gray-200 rounded-lg bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 class="text-lg text-gray-900 font-medium dark:text-white">
              界面设置
            </h2>
          </div>
          <div class="p-6 space-y-6">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-sm text-gray-900 font-medium dark:text-white">
                  主题模式
                </h3>
                <p class="text-sm text-gray-500 dark:text-gray-400">
                  选择浅色或深色主题
                </p>
              </div>
              <USelect
                v-model="interfaceSettings.theme"
                :options="themeOptions"
                class="w-32"
                @change="saveInterfaceSettings"
              />
            </div>
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-sm text-gray-900 font-medium dark:text-white">
                  语言
                </h3>
                <p class="text-sm text-gray-500 dark:text-gray-400">
                  选择界面语言
                </p>
              </div>
              <USelect
                v-model="interfaceSettings.language"
                :options="languageOptions"
                class="w-32"
                @change="saveInterfaceSettings"
              />
            </div>
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-sm text-gray-900 font-medium dark:text-white">
                  任务视图
                </h3>
                <p class="text-sm text-gray-500 dark:text-gray-400">
                  默认任务列表视图
                </p>
              </div>
              <USelect
                v-model="interfaceSettings.defaultView"
                :options="viewOptions"
                class="w-32"
                @change="saveInterfaceSettings"
              />
            </div>
          </div>
        </div>

        <!-- 通知设置 -->
        <div class="border border-gray-200 rounded-lg bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 class="text-lg text-gray-900 font-medium dark:text-white">
              通知设置
            </h2>
          </div>
          <div class="p-6 space-y-6">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-sm text-gray-900 font-medium dark:text-white">
                  任务提醒
                </h3>
                <p class="text-sm text-gray-500 dark:text-gray-400">
                  任务截止日期提醒
                </p>
              </div>
              <UToggle
                v-model="notificationSettings.taskReminder"
                @change="saveNotificationSettings"
              />
            </div>
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-sm text-gray-900 font-medium dark:text-white">
                  每日总结
                </h3>
                <p class="text-sm text-gray-500 dark:text-gray-400">
                  每日任务完成情况总结
                </p>
              </div>
              <UToggle
                v-model="notificationSettings.dailySummary"
                @change="saveNotificationSettings"
              />
            </div>
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-sm text-gray-900 font-medium dark:text-white">
                  浏览器通知
                </h3>
                <p class="text-sm text-gray-500 dark:text-gray-400">
                  允许浏览器推送通知
                </p>
              </div>
              <UToggle
                v-model="notificationSettings.browserNotification"
                @change="saveNotificationSettings"
              />
            </div>
          </div>
        </div>

        <!-- 数据管理 -->
        <div class="border border-gray-200 rounded-lg bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 class="text-lg text-gray-900 font-medium dark:text-white">
              数据管理
            </h2>
          </div>
          <div class="p-6 space-y-6">
            <div class="gap-4 grid grid-cols-1 md:grid-cols-2">
              <UButton
                color="blue"
                variant="outline"
                :loading="isExporting"
                class="justify-center"
                @click="exportData"
              >
                <Icon name="i-heroicons-arrow-down-tray" class="mr-2 h-4 w-4" />
                导出数据
              </UButton>
              <UButton
                color="green"
                variant="outline"
                :loading="isImporting"
                class="justify-center"
                @click="triggerImport"
              >
                <Icon name="i-heroicons-arrow-up-tray" class="mr-2 h-4 w-4" />
                导入数据
              </UButton>
            </div>
            <div class="pt-6 border-t border-gray-200 dark:border-gray-700">
              <div class="flex items-center justify-between">
                <div>
                  <h3 class="text-sm text-red-600 font-medium dark:text-red-400">
                    清空所有数据
                  </h3>
                  <p class="text-sm text-gray-500 dark:text-gray-400">
                    此操作不可恢复，请谨慎操作
                  </p>
                </div>
                <UButton
                  color="red"
                  variant="outline"
                  @click="showClearConfirm = true"
                >
                  清空数据
                </UButton>
              </div>
            </div>
          </div>
        </div>

        <!-- 关于信息 -->
        <div class="border border-gray-200 rounded-lg bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 class="text-lg text-gray-900 font-medium dark:text-white">
              关于
            </h2>
          </div>
          <div class="p-6">
            <div class="space-y-4">
              <div class="flex justify-between">
                <span class="text-sm text-gray-600 dark:text-gray-400">应用名称</span>
                <span class="text-sm text-gray-900 font-medium dark:text-white">每日任务管理系统</span>
              </div>
              <div class="flex justify-between">
                <span class="text-sm text-gray-600 dark:text-gray-400">版本</span>
                <span class="text-sm text-gray-900 font-medium dark:text-white">v1.0.0</span>
              </div>
              <div class="flex justify-between">
                <span class="text-sm text-gray-600 dark:text-gray-400">技术栈</span>
                <span class="text-sm text-gray-900 font-medium dark:text-white">Nuxt 3 + Vue 3 + TypeScript</span>
              </div>
              <div class="flex justify-between">
                <span class="text-sm text-gray-600 dark:text-gray-400">数据存储</span>
                <span class="text-sm text-gray-900 font-medium dark:text-white">本地 IndexedDB</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 确认清空数据对话框 -->
    <UModal v-model="showClearConfirm">
      <div class="p-6">
        <div class="mb-4 flex items-center space-x-3">
          <Icon name="i-heroicons-exclamation-triangle" class="text-red-500 h-6 w-6" />
          <h3 class="text-lg text-gray-900 font-medium dark:text-white">
            确认清空数据
          </h3>
        </div>
        <p class="text-sm text-gray-600 mb-6 dark:text-gray-400">
          此操作将永久删除所有任务数据、用户设置和应用配置，且无法恢复。请确认您要继续此操作。
        </p>
        <div class="flex justify-end space-x-3">
          <UButton
            color="gray"
            variant="outline"
            @click="showClearConfirm = false"
          >
            取消
          </UButton>
          <UButton
            color="red"
            :loading="isClearing"
            @click="clearAllData"
          >
            确认清空
          </UButton>
        </div>
      </div>
    </UModal>

    <!-- 隐藏的文件输入 -->
    <input
      ref="fileInput"
      type="file"
      accept=".json"
      class="hidden"
      @change="importData"
    >
  </div>
</template>
