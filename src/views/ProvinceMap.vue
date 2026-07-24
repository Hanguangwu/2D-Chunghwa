<script setup lang="ts">
import { ref, computed } from 'vue'
import MapChart from '../components/MapChart.vue'
import type { RegionLevel } from '../types'

const stats = ref({
  currentRegion: '全国',
  currentLevel: 'province' as RegionLevel
})

const levelLabel = computed(() => {
  const labels: Record<RegionLevel, string> = {
    province: '省级',
    city: '市级',
    district: '区县级'
  }
  return labels[stats.value.currentLevel]
})

function handleRegionClick(data: { name: string; adcode: string; level: RegionLevel }) {
  stats.value.currentRegion = data.name
}

function handleDrillDown(_adcode: string, name: string, level: RegionLevel) {
  stats.value.currentRegion = name
  stats.value.currentLevel = level
}

function handleDrillUp(data?: { name: string; level: RegionLevel }) {
  if (data) {
    stats.value.currentRegion = data.name
    stats.value.currentLevel = data.level
  }
}
</script>

<template>
  <div class="map-page">
    <div class="map-container">
      <MapChart
        initial-map="china"
        :enable-drill="true"
        :show-back-button="true"
        @region-click="handleRegionClick"
        @drill-down="handleDrillDown"
        @drill-up="handleDrillUp"
      />
    </div>

    <div class="info-bar">
      <div class="info-item">
        <span class="info-label">当前：</span>
        <span class="info-value">{{ stats.currentRegion }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">层级：</span>
        <span class="info-value">{{ levelLabel }}</span>
      </div>
      <div class="info-item hint">
        点击区域可下钻，支持省 → 市 → 区县三级联动
      </div>
    </div>
  </div>
</template>

<style scoped>
.map-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px;
  gap: 12px;
}

.map-container {
  flex: 1;
  width: 100%;
  min-height: 500px;
  background: var(--map-bg, #ffffff);
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  overflow: hidden;
}

.info-bar {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 10px 20px;
  background: var(--stat-bg, #ffffff);
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  font-size: 14px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.info-label {
  color: var(--text-secondary, #999);
}

.info-value {
  color: var(--text-primary, #333);
  font-weight: 500;
}

.info-item.hint {
  margin-left: auto;
  color: var(--text-secondary, #999);
  font-size: 13px;
}

@media (max-width: 768px) {
  .map-page {
    padding: 8px;
    gap: 8px;
  }

  .map-container {
    min-height: 350px;
  }

  .info-bar {
    flex-wrap: wrap;
    gap: 12px;
    padding: 8px 12px;
    font-size: 13px;
  }

  .info-item.hint {
    margin-left: 0;
    width: 100%;
  }
}
</style>
