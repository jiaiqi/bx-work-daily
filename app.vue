<template>
  <div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    
    <!-- PWA安装提示 -->
    <PwaInstallPrompt />
    
    <!-- 全局通知 -->
    <UNotifications />
  </div>
</template>

<script setup lang="ts">
// 全局样式和配置
useHead({
  htmlAttrs: {
    lang: 'zh-CN'
  }
})
</script>