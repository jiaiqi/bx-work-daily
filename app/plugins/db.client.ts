import { TaskDB, initMockData } from '~/utils/db'

export default defineNuxtPlugin(async () => {
  // 只在客户端运行
  if (process.server) return

  const db = new TaskDB()
  
  try {
    // 等待数据库初始化完成
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // 初始化Mock数据
    await initMockData(db)
    
    console.log('Database initialized successfully')
  } catch (error) {
    console.error('Failed to initialize database:', error)
  }

  return {
    provide: {
      db
    }
  }
})