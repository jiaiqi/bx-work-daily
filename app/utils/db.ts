import type { Task, User, Settings } from '~/types/task'

// IndexedDB数据库配置
const DB_NAME = 'TaskManagementDB'
const DB_VERSION = 1

// 数据库存储对象配置
interface DBStore {
  name: string
  keyPath: string
  indexes?: { name: string; keyPath: string; unique?: boolean }[]
}

const DB_STORES: DBStore[] = [
  {
    name: 'tasks',
    keyPath: 'id',
    indexes: [
      { name: 'task_state', keyPath: 'task_state' },
      { name: 'rf_executor_real_name', keyPath: 'rf_executor_real_name' },
      { name: 'execute_date', keyPath: 'execute_date' },
      { name: 'create_time', keyPath: 'create_time' },
      { name: 'project_name', keyPath: 'project_name' }
    ]
  },
  {
    name: 'users',
    keyPath: 'id'
  },
  {
    name: 'settings',
    keyPath: 'id'
  }
]

// IndexedDB操作类
export class TaskDB {
  private db: IDBDatabase | null = null
  private dbPromise: Promise<IDBDatabase> | null = null

  constructor() {
    this.dbPromise = this.initDB()
  }

  // 初始化数据库
  private async initDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION)

      request.onerror = () => {
        reject(new Error('Failed to open database'))
      }

      request.onsuccess = () => {
        this.db = request.result
        resolve(request.result)
      }

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result
        
        // 创建存储对象
        DB_STORES.forEach(storeConfig => {
          if (!db.objectStoreNames.contains(storeConfig.name)) {
            const store = db.createObjectStore(storeConfig.name, {
              keyPath: storeConfig.keyPath
            })

            // 创建索引
            if (storeConfig.indexes) {
              storeConfig.indexes.forEach(index => {
                store.createIndex(index.name, index.keyPath, {
                  unique: index.unique || false
                })
              })
            }
          }
        })
      }
    })
  }

  // 获取数据库实例
  private async getDB(): Promise<IDBDatabase> {
    if (this.db) {
      return this.db
    }
    if (this.dbPromise) {
      return await this.dbPromise
    }
    throw new Error('Database not initialized')
  }

  // 添加数据
  async add<T>(storeName: string, data: T): Promise<void> {
    const db = await this.getDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.add(data)

      request.onsuccess = () => resolve()
      request.onerror = () => reject(new Error(`Failed to add data to ${storeName}`))
    })
  }

  // 更新数据
  async put<T>(storeName: string, data: T): Promise<void> {
    const db = await this.getDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.put(data)

      request.onsuccess = () => resolve()
      request.onerror = () => reject(new Error(`Failed to update data in ${storeName}`))
    })
  }

  // 获取单条数据
  async get<T>(storeName: string, key: string): Promise<T | undefined> {
    const db = await this.getDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.get(key)

      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(`Failed to get data from ${storeName}`))
    })
  }

  // 获取所有数据
  async getAll<T>(storeName: string): Promise<T[]> {
    const db = await this.getDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.getAll()

      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(new Error(`Failed to get all data from ${storeName}`))
    })
  }

  // 删除数据
  async delete(storeName: string, key: string): Promise<void> {
    const db = await this.getDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.delete(key)

      request.onsuccess = () => resolve()
      request.onerror = () => reject(new Error(`Failed to delete data from ${storeName}`))
    })
  }

  // 清空存储
  async clear(storeName: string): Promise<void> {
    const db = await this.getDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.clear()

      request.onsuccess = () => resolve()
      request.onerror = () => reject(new Error(`Failed to clear ${storeName}`))
    })
  }

  // 通过索引查询
  async getByIndex<T>(storeName: string, indexName: string, value: any): Promise<T[]> {
    const db = await this.getDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const index = store.index(indexName)
      const request = index.getAll(value)

      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(new Error(`Failed to get data by index from ${storeName}`))
    })
  }

  // 计数
  async count(storeName: string): Promise<number> {
    const db = await this.getDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.count()

      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(`Failed to count data in ${storeName}`))
    })
  }

  // 关闭数据库
  close(): void {
    if (this.db) {
      this.db.close()
      this.db = null
      this.dbPromise = null
    }
  }
}

// 初始化Mock数据
export const initMockData = async (db: TaskDB): Promise<void> => {
  try {
    // 检查是否已有数据
    const existingTasks = await db.getAll<Task>('tasks')
    if (existingTasks.length > 0) {
      return // 已有数据，不需要初始化
    }

    // 创建Mock任务数据
    const mockTasks: Task[] = [
      {
        id: 'task_001',
        task_name: '用户登录功能开发',
        task_desc: '<p>实现用户登录、注册、密码重置功能，包括前端界面和后端API接口开发。</p>',
        plan_workload: 16,
        execute_date: '2024-01-15',
        task_state: 'in_progress',
        task_type: '前端开发',
        project_name: '任务管理系统',
        wbs_name: '用户管理模块',
        rf_executor_real_name: '张三',
        confirm_user_name: '李四',
        attachment: '[]',
        task_result: 'completed',
        actual_workload: 14,
        finish_desc: '<p>已完成登录功能开发，包括表单验证、API调用和错误处理。</p>',
        script_old: '',
        script_new: '',
        finish_report: '',
        task_result_evaluation: 4,
        value_workload: 16,
        data_status: 'active',
        proc_status: 'normal',
        org_no: 'ORG001',
        org_name: '开发部',
        create_time: '2024-01-10T09:00:00Z',
        create_user_disp: '项目经理',
        updated_at: '2024-01-15T17:30:00Z'
      },
      {
        id: 'task_002',
        task_name: '任务列表页面设计',
        task_desc: '<p>设计任务列表页面的UI界面，包括筛选、搜索、分页等功能。</p>',
        plan_workload: 12,
        execute_date: '2024-01-18',
        task_state: 'pending',
        task_type: 'UI设计',
        project_name: '任务管理系统',
        wbs_name: '界面设计模块',
        rf_executor_real_name: '王五',
        confirm_user_name: '李四',
        attachment: '[]',
        task_result: 'completed',
        actual_workload: 0,
        finish_desc: '',
        script_old: '',
        script_new: '',
        finish_report: '',
        task_result_evaluation: 0,
        value_workload: 12,
        data_status: 'active',
        proc_status: 'normal',
        org_no: 'ORG001',
        org_name: '设计部',
        create_time: '2024-01-12T10:00:00Z',
        create_user_disp: '项目经理',
        updated_at: '2024-01-12T10:00:00Z'
      },
      {
        id: 'task_003',
        task_name: '数据库设计优化',
        task_desc: '<p>优化任务管理系统的数据库结构，提升查询性能。</p>',
        plan_workload: 8,
        execute_date: '2024-01-20',
        task_state: 'completed',
        task_type: '后端开发',
        project_name: '任务管理系统',
        wbs_name: '数据库模块',
        rf_executor_real_name: '赵六',
        confirm_user_name: '李四',
        attachment: '[]',
        task_result: 'completed',
        actual_workload: 10,
        finish_desc: '<p>完成数据库结构优化，添加了必要的索引，查询性能提升30%。</p>',
        script_old: '',
        script_new: '',
        finish_report: '',
        task_result_evaluation: 5,
        value_workload: 8,
        data_status: 'active',
        proc_status: 'normal',
        org_no: 'ORG001',
        org_name: '开发部',
        create_time: '2024-01-14T14:00:00Z',
        create_user_disp: '项目经理',
        updated_at: '2024-01-20T16:00:00Z'
      },
      {
        id: 'task_004',
        task_name: 'API接口文档编写',
        task_desc: '<p>编写任务管理系统的API接口文档，包括请求参数、响应格式等。</p>',
        plan_workload: 6,
        execute_date: '2024-01-22',
        task_state: 'review',
        task_type: '文档编写',
        project_name: '任务管理系统',
        wbs_name: '文档模块',
        rf_executor_real_name: '张三',
        confirm_user_name: '李四',
        attachment: '[]',
        task_result: 'completed',
        actual_workload: 6,
        finish_desc: '<p>完成API文档编写，包含所有接口的详细说明和示例。</p>',
        script_old: '',
        script_new: '',
        finish_report: '',
        task_result_evaluation: 0,
        value_workload: 6,
        data_status: 'active',
        proc_status: 'normal',
        org_no: 'ORG001',
        org_name: '开发部',
        create_time: '2024-01-16T11:00:00Z',
        create_user_disp: '项目经理',
        updated_at: '2024-01-22T15:00:00Z'
      },
      {
        id: 'task_005',
        task_name: '移动端适配测试',
        task_desc: '<p>测试任务管理系统在各种移动设备上的显示效果和交互体验。</p>',
        plan_workload: 10,
        execute_date: '2024-01-25',
        task_state: 'other',
        task_type: '测试',
        project_name: '任务管理系统',
        wbs_name: '测试模块',
        rf_executor_real_name: '王五',
        confirm_user_name: '李四',
        attachment: '[]',
        task_result: 'delayed',
        actual_workload: 0,
        finish_desc: '',
        script_old: '',
        script_new: '',
        finish_report: '',
        task_result_evaluation: 0,
        value_workload: 10,
        data_status: 'active',
        proc_status: 'normal',
        org_no: 'ORG001',
        org_name: '测试部',
        create_time: '2024-01-18T13:00:00Z',
        create_user_disp: '项目经理',
        updated_at: '2024-01-18T13:00:00Z'
      }
    ]

    // 添加Mock任务数据
    for (const task of mockTasks) {
      await db.add('tasks', task)
    }

    // 创建默认设置
    const defaultSettings: Settings = {
      id: 'app_settings',
      theme: 'auto',
      color_scheme: 'blue',
      language: 'zh-CN',
      notifications: true,
      auto_save: true
    }

    await db.add('settings', defaultSettings)

    console.log('Mock data initialized successfully')
  } catch (error) {
    console.error('Failed to initialize mock data:', error)
  }
}

// 导出数据库实例
export const taskDB = new TaskDB()