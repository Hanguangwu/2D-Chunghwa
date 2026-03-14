<script setup lang="ts">
import { ref } from 'vue'
import MapChart from '../components/MapChart.vue'
import type { RegionLevel } from '../types'

const stats = ref({
  totalRegions: 34,
  totalValue: 0,
  currentRegion: '全国'
})

function handleRegionClick(data: { name: string; adcode: string; level: RegionLevel }) {
  stats.value.currentRegion = data.name
}

function handleDrillDown(_adcode: string, name: string) {
  stats.value.currentRegion = name
}

function handleDrillUp() {
  stats.value.currentRegion = '全国'
}
</script>

<template>
  <div class="province-map-page">
    <div class="page-header">
      <h1 class="page-title">省级地图数据展示</h1>
      <p class="page-description">
        点击省份进入下一级地图，支持省、市、县三级下钻
      </p>
    </div>

    <div class="map-container">
      <MapChart
        ref="mapRef"
        initial-map="china"
        :enable-drill="true"
        :show-back-button="true"
        @region-click="handleRegionClick"
        @drill-down="handleDrillDown"
        @drill-up="handleDrillUp"
      />
    </div>

    <div class="info-panel">
      <div class="stat-card">
        <div class="stat-icon">📊</div>
        <div class="stat-content">
          <div class="stat-label">当前区域</div>
          <div class="stat-value">{{ stats.currentRegion }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">🗂️</div>
        <div class="stat-content">
          <div class="stat-label">省级行政区</div>
          <div class="stat-value">{{ stats.totalRegions }} 个</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">📈</div>
        <div class="stat-content">
          <div class="stat-label">数据总量</div>
          <div class="stat-value">--</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">🔍</div>
        <div class="stat-content">
          <div class="stat-label">交互提示</div>
          <div class="stat-value">悬停查看详情</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.province-map-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 24px;
  gap: 24px;
}

.page-header {
  text-align: center;
  padding: 16px 0;
}

.page-title {
  font-size: 28px;
  font-weight: 600;
  margin: 0 0 8px;
  background: linear-gradient(135deg, #1890ff 0%, #36cfc9 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.page-description {
  font-size: 14px;
  color: #666;
  margin: 0;
}

.map-container {
  width: 100%;
  height: 700px;
  background: var(--map-bg, #ffffff);
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.info-panel {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: var(--stat-bg, #ffffff);
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.stat-icon {
  font-size: 24px;
}

.stat-content {
  flex: 1;
}

.stat-label {
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary, #333);
}

@media (max-width: 1024px) {
  .info-panel {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .province-map-page {
    padding: 16px;
    gap: 16px;
  }

  .page-title {
    font-size: 22px;
  }

  .map-container {
    min-height: 400px;
    border-radius: 12px;
  }

  .info-panel {
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .stat-card {
    padding: 12px 16px;
  }

  .stat-icon {
    font-size: 20px;
  }

  .stat-value {
    font-size: 14px;
  }
}
</style>
