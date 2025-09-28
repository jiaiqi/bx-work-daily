// 任务状态枚举
export type TaskState = '待开始' | '进行中' | '已完成' | '已取消'

// 任务结果枚举
export type TaskResult = '成功' | '失败' | '部分完成' | '已取消'

// 用户角色枚举
export type UserRole = 'admin' | 'user' | 'reviewer'

// 主题类型
export type Theme = 'light' | 'dark' | 'auto'

// 任务接口定义
export interface Task {
  id: string
  task_name: string
  task_desc: string // 富文本HTML
  plan_workload: number
  execute_date: string // ISO日期格式
  task_state: TaskState
  task_type: string
  project_name: string
  wbs_name: string
  rf_executor_real_name: string
  confirm_user_name: string
  attachment: string // JSON字符串，存储附件信息
  task_result: TaskResult
  actual_workload: number
  finish_desc: string // 富文本HTML
  script_old: string
  script_new: string
  finish_report: string
  task_result_evaluation: number // 1-5分
  value_workload: number
  data_status: string
  proc_status: string
  org_no: string
  org_name: string
  create_time: string // ISO时间戳
  create_user_disp: string
  updated_at: string // 本地更新时间
}

// 用户接口定义
export interface User {
  id: string
  username: string
  real_name: string
  email: string
  role: UserRole
  org_no: string
  org_name: string
  create_time: string
}

// 设置接口定义
export interface Settings {
  id: 'app_settings'
  theme: Theme
  color_scheme: string
  language: string
  notifications: boolean
  auto_save: boolean
}

// 附件接口定义
export interface Attachment {
  id: string
  task_id: string
  file_name: string
  file_url: string
  file_size: number
  upload_time: string
}

// 任务筛选参数
export interface TaskFilters {
  page?: number
  limit?: number
  status?: TaskState
  keyword?: string
  executor?: string
  project?: string
  dateRange?: [string, string]
}

// 任务统计数据
export interface TaskStats {
  total: number
  pending: number
  inProgress: number
  review: number
  completed: number
  other: number
}

// 工作量统计数据
export interface WorkloadStats {
  planned: number
  actual: number
  efficiency: number
}

// 仪表板统计数据
export interface DashboardStats {
  taskStats: TaskStats
  workloadStats: WorkloadStats
  recentTasks: Task[]
  upcomingTasks: Task[]
}

// API响应接口
export interface ApiResponse<T = any> {
  success: boolean
  data: T
  message: string
  total?: number
  page?: number
  limit?: number
}

// 任务创建/更新表单数据
export interface TaskFormData {
  task_name: string
  task_desc: string
  plan_workload: number
  execute_date: string
  task_type: string
  project_name: string
  wbs_name: string
  rf_executor_real_name: string
  confirm_user_name: string
  attachment?: string
}

// 任务状态选项
export const TASK_STATE_OPTIONS = [
  { value: 'pending', label: '待执行', color: 'gray' },
  { value: 'in_progress', label: '执行中', color: 'blue' },
  { value: 'review', label: '待验收', color: 'yellow' },
  { value: 'completed', label: '已完成', color: 'green' },
  { value: 'other', label: '其他', color: 'purple' },
] as const

// 任务结果选项
export const TASK_RESULT_OPTIONS = [
  { value: 'completed', label: '正常完成', color: 'green' },
  { value: 'delayed', label: '延期完成', color: 'yellow' },
  { value: 'changed', label: '变更完成', color: 'blue' },
  { value: 'cancelled', label: '取消', color: 'red' },
] as const

// 任务优先级选项
export const TASK_PRIORITY_OPTIONS = [
  { value: 1, label: '低', color: 'gray' },
  { value: 2, label: '普通', color: 'blue' },
  { value: 3, label: '高', color: 'yellow' },
  { value: 4, label: '紧急', color: 'red' },
  { value: 5, label: '非常紧急', color: 'red' },
] as const
