<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const isDark = ref(false)

const navItems = [
  { path: '/province', label: '省级地图', icon: '🌍' },
  { path: '/city', label: '市级地图', icon: '🏙️' }
]

const currentPath = computed(() => route.path)

const toggleTheme = () => {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
}

const navigateTo = (path: string) => {
  router.push(path)
}
</script>

<template>
  <nav class="navbar">
    <div class="nav-left">
      <div class="logo">
        <span class="logo-icon">🗺️</span>
        <span class="logo-text">中国地图</span>
      </div>
      <div class="nav-links">
        <button
          v-for="item in navItems"
          :key="item.path"
          :class="['nav-link', { active: currentPath === item.path }]"
          @click="navigateTo(item.path)"
        >
          <span class="nav-icon">{{ item.icon }}</span>
          <span class="nav-label">{{ item.label }}</span>
        </button>
      </div>
    </div>
    <div class="nav-right">
      <button class="theme-toggle" @click="toggleTheme" :title="isDark ? '切换亮色模式' : '切换暗色模式'">
        <span v-if="isDark">☀️</span>
        <span v-else>🌙</span>
      </button>
    </div>
  </nav>
</template>

<style scoped>
.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 60px;
  background: var(--nav-bg, #ffffff);
  border-bottom: 1px solid var(--nav-border, #e8e8e8);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-left {
  display: flex;
  align-items: center;
  gap: 32px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary, #1890ff);
}

.logo-icon {
  font-size: 24px;
}

.logo-text {
  background: linear-gradient(135deg, #1890ff 0%, #36cfc9 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.nav-links {
  display: flex;
  gap: 8px;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-secondary, #666666);
  transition: all 0.2s ease;
}

.nav-link:hover {
  background: var(--link-hover-bg, #f5f5f5);
  color: var(--text-primary, #1890ff);
}

.nav-link.active {
  background: linear-gradient(135deg, rgba(24, 144, 255, 0.1) 0%, rgba(54, 207, 201, 0.1) 100%);
  color: #1890ff;
  font-weight: 500;
}

.nav-icon {
  font-size: 16px;
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.theme-toggle {
  width: 40px;
  height: 40px;
  border: none;
  background: var(--toggle-bg, #f5f5f5);
  border-radius: 50%;
  cursor: pointer;
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.theme-toggle:hover {
  transform: rotate(15deg);
  background: var(--toggle-hover-bg, #e8e8e8);
}

@media (max-width: 768px) {
  .navbar {
    padding: 0 16px;
  }

  .nav-left {
    gap: 16px;
  }

  .logo-text {
    display: none;
  }

  .nav-label {
    display: none;
  }

  .nav-link {
    padding: 8px 12px;
  }
}
</style>
