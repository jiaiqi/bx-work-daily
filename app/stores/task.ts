import { defineStore } from 'pinia'
import type { Task, TaskFilters, TaskStats, DashboardStats, TaskFormData } from '~/types/task'

export const useTaskStore = defineStore('task', () => {
  // 状态
  const tasks = ref<Task[]>([])
  const currentTask = ref<Task | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const filters = ref<TaskFilters>({
    page: 1,
    limit: 20
  })

  // 计算属性
  const filteredTasks = computed(() => {
    let result = [...tasks.value]

    // 状态筛选
    if (filters.value.status) {
      result = result.filter(task => task.task_state === filters.value.status)
    }

    // 关键词搜索
    if (filters.value.keyword) {
      const keyword = filters.value.keyword.toLowerCase()
      result = result.filter(task => 
        task.task_name.toLowerCase().includes(keyword) ||
        task.task_desc.toLowerCase().includes(keyword) ||
        task.project_name.toLowerCase().includes(keyword)
      )
    }

    // 责任人筛选
    if (filters.value.executor) {
      result = result.filter(task => task.rf_executor_real_name === filters.value.executor)
    }

    // 项目筛选
    if (filters.value.project) {
      result = result.filter(task => task.project_name === filters.value.project)
    }

    // 日期范围筛选
    if (filters.value.dateRange && filters.value.dateRange.length === 2) {
      const [startDate, endDate] = filters.value.dateRange
      result = result.filter(task => {
        const taskDate = new Date(task.execute_date)
        return taskDate >= new Date(startDate) && taskDate <= new Date(endDate)
      })
    }

    return result
  })

  const taskStats = computed((): TaskStats => {
    const stats = {
      total: tasks.value.length,
      pending: 0,
      inProgress: 0,
      review: 0,
      completed: 0,
      other: 0
    }

    tasks.value.forEach(task => {
      switch (task.task_state) {
        case 'pending':
          stats.pending++
          break
        case 'in_progress':
          stats.inProgress++
          break
        case 'review':
          stats.review++
          break
        case 'completed':
          stats.completed++
          break
        case 'other':
          stats.other++
          break
      }
    })

    return stats
  })

  const dashboardStats = computed((): DashboardStats => {
    const now = new Date()
    const today = now.toISOString().split('T')[0]
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    const recentTasks = tasks.value
      .filter(task => task.task_state === 'completed')
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, 5)

    const upcomingTasks = tasks.value
      .filter(task => 
        task.task_state !== 'completed' && 
        task.execute_date >= today && 
        task.execute_date <= nextWeek
      )
      .sort((a, b) => new Date(a.execute_date).getTime() - new Date(b.execute_date).getTime())
      .slice(0, 5)

    const totalPlanned = tasks.value.reduce((sum, task) => sum + task.plan_workload, 0)
    const totalActual = tasks.value.reduce((sum, task) => sum + task.actual_workload, 0)
    const efficiency = totalPlanned > 0 ? (totalActual / totalPlanned) * 100 : 0

    return {
      taskStats: taskStats.value,
      workloadStats: {
        planned: totalPlanned,
        actual: totalActual,
        efficiency: Math.round(efficiency * 100) / 100
      },
      recentTasks,
      upcomingTasks
    }
  })

  // 获取所有执行人列表
  const executors = computed(() => {
    const executorSet = new Set(tasks.value.map(task => task.rf_executor_real_name))
    return Array.from(executorSet).filter(Boolean)
  })

  // 获取所有项目列表
  const projects = computed(() => {
    const projectSet = new Set(tasks.value.map(task => task.project_name))
    return Array.from(projectSet).filter(Boolean)
  })

  // 动作
  const fetchTasks = async () => {
    loading.value = true
    error.value = null
    
    try {
      // 从IndexedDB获取任务数据
      const { $db } = useNuxtApp()
      const allTasks = await $db.getAll('tasks')
      tasks.value = allTasks.sort((a, b) => 
        new Date(b.create_time).getTime() - new Date(a.create_time).getTime()
      )
    } catch (err) {
      error.value = err instanceof Error ? err.message : '获取任务失败'
      console.error('获取任务失败:', err)
    } finally {
      loading.value = false
    }
  }

  const getTaskById = async (id: string): Promise<Task | null> => {
    try {
      const { $db } = useNuxtApp()
      const task = await $db.get('tasks', id)
      currentTask.value = task || null
      return task || null
    } catch (err) {
      error.value = err instanceof Error ? err.message : '获取任务详情失败'
      console.error('获取任务详情失败:', err)
      return null
    }
  }

  const createTask = async (taskData: TaskFormData): Promise<boolean> => {
    loading.value = true
    error.value = null

    try {
      const { $db } = useNuxtApp()
      const now = new Date().toISOString()
      
      const newTask: Task = {
        id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...taskData,
        task_state: 'pending',
        task_result: 'completed',
        actual_workload: 0,
        finish_desc: '',
        script_old: '',
        script_new: '',
        finish_report: '',
        task_result_evaluation: 0,
        value_workload: taskData.plan_workload,
        data_status: 'active',
        proc_status: 'normal',
        org_no: 'ORG001',
        org_name: '开发部',
        create_time: now,
        create_user_disp: '当前用户',
        updated_at: now,
        attachment: taskData.attachment || '[]'
      }

      await $db.add('tasks', newTask)
      tasks.value.unshift(newTask)
      return true
    } catch (err) {
      error.value = err instanceof Error ? err.message : '创建任务失败'
      console.error('创建任务失败:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  const updateTask = async (id: string, taskData: Partial<Task>): Promise<boolean> => {
    loading.value = true
    error.value = null

    try {
      const { $db } = useNuxtApp()
      const existingTask = await $db.get('tasks', id)
      
      if (!existingTask) {
        throw new Error('任务不存在')
      }

      const updatedTask = {
        ...existingTask,
        ...taskData,
        updated_at: new Date().toISOString()
      }

      await $db.put('tasks', updatedTask)
      
      const index = tasks.value.findIndex(task => task.id === id)
      if (index !== -1) {
        tasks.value[index] = updatedTask
      }
      
      if (currentTask.value?.id === id) {
        currentTask.value = updatedTask
      }
      
      return true
    } catch (err) {
      error.value = err instanceof Error ? err.message : '更新任务失败'
      console.error('更新任务失败:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  const deleteTask = async (id: string): Promise<boolean> => {
    loading.value = true
    error.value = null

    try {
      const { $db } = useNuxtApp()
      await $db.delete('tasks', id)
      
      tasks.value = tasks.value.filter(task => task.id !== id)
      
      if (currentTask.value?.id === id) {
        currentTask.value = null
      }
      
      return true
    } catch (err) {
      error.value = err instanceof Error ? err.message : '删除任务失败'
      console.error('删除任务失败:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  const updateFilters = (newFilters: Partial<TaskFilters>) => {
    filters.value = { ...filters.value, ...newFilters }
  }

  const clearFilters = () => {
    filters.value = {
      page: 1,
      limit: 20
    }
  }

  const clearError = () => {
    error.value = null
  }

  return {
    // 状态
    tasks: readonly(tasks),
    currentTask: readonly(currentTask),
    loading: readonly(loading),
    error: readonly(error),
    filters: readonly(filters),
    
    // 计算属性
    filteredTasks,
    taskStats,
    dashboardStats,
    executors,
    projects,
    
    // 动作
    fetchTasks,
    getTaskById,
    createTask,
    updateTask,
    deleteTask,
    updateFilters,
    clearFilters,
    clearError
  }
})