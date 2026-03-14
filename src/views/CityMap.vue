<script setup lang="ts">
import { ref } from 'vue'
import MapChart from '../components/MapChart.vue'
import type { RegionLevel } from '../types'

const mapRef = ref<InstanceType<typeof MapChart> | null>(null)

const stats = ref({
  totalCities: 0,
  totalValue: 0,
  currentProvince: '请选择省份',
  selectedAdcode: ''
})

const provinces = [
  { name: '北京市', adcode: '110000' },
  { name: '天津市', adcode: '120000' },
  { name: '河北省', adcode: '130000' },
  { name: '山西省', adcode: '140000' },
  { name: '内蒙古自治区', adcode: '150000' },
  { name: '辽宁省', adcode: '210000' },
  { name: '吉林省', adcode: '220000' },
  { name: '黑龙江省', adcode: '230000' },
  { name: '上海市', adcode: '310000' },
  { name: '江苏省', adcode: '320000' },
  { name: '浙江省', adcode: '330000' },
  { name: '安徽省', adcode: '340000' },
  { name: '福建省', adcode: '350000' },
  { name: '江西省', adcode: '360000' },
  { name: '山东省', adcode: '370000' },
  { name: '河南省', adcode: '410000' },
  { name: '湖北省', adcode: '420000' },
  { name: '湖南省', adcode: '430000' },
  { name: '广东省', adcode: '440000' },
  { name: '广西壮族自治区', adcode: '450000' },
  { name: '海南省', adcode: '460000' },
  { name: '重庆市', adcode: '500000' },
  { name: '四川省', adcode: '510000' },
  { name: '贵州省', adcode: '520000' },
  { name: '云南省', adcode: '530000' },
  { name: '西藏自治区', adcode: '540000' },
  { name: '陕西省', adcode: '610000' },
  { name: '甘肃省', adcode: '620000' },
  { name: '青海省', adcode: '630000' },
  { name: '宁夏回族自治区', adcode: '640000' },
  { name: '新疆维吾尔自治区', adcode: '650000' },
  { name: '台湾省', adcode: '710000' },
  { name: '香港特别行政区', adcode: '810000' },
  { name: '澳门特别行政区', adcode: '820000' }
]

function selectProvince(province: { name: string; adcode: string }) {
  stats.value.currentProvince = province.name
  stats.value.selectedAdcode = province.adcode
  
  // Get city count from MapChart
  if (mapRef.value) {
    stats.value.totalCities = mapRef.value.getCityCount(province.adcode)
    mapRef.value.loadProvince(province.adcode, province.name)
  }
}

function handleRegionClick(data: { name: string; adcode: string; level: RegionLevel }) {
  if (data.level === 'province') {
    stats.value.currentProvince = data.name
    stats.value.selectedAdcode = data.adcode
    if (mapRef.value) {
      stats.value.totalCities = mapRef.value.getCityCount(data.adcode)
    }
  }
}

function handleDrillDown(adcode: string, name: string) {
  console.log('Drilled down to:', adcode, name)
}

function handleDrillUp() {
  console.log('Drilled up')
}
</script>

<template>
  <div class="city-map-page">
    <div class="page-header">
      <h1 class="page-title">市级地图数据展示</h1>
      <p class="page-description">
        选择省份查看该省各地级市数据，支持多级下钻
      </p>
    </div>

    <div class="province-selector">
      <label class="selector-label">选择省份：</label>
      <div class="province-grid">
        <button
          v-for="province in provinces"
          :key="province.adcode"
          :class="['province-btn', { active: stats.selectedAdcode === province.adcode }]"
          @click="selectProvince(province)"
        >
          {{ province.name }}
        </button>
      </div>
    </div>

    <div class="map-container">
      <MapChart
        ref="mapRef"
        :initial-map="stats.selectedAdcode || 'china'"
        :enable-drill="true"
        :show-back-button="true"
        @region-click="handleRegionClick"
        @drill-down="handleDrillDown"
        @drill-up="handleDrillUp"
      />
    </div>

    <div class="info-panel">
      <div class="stat-card">
        <div class="stat-icon">🗺️</div>
        <div class="stat-content">
          <div class="stat-label">当前省份</div>
          <div class="stat-value">{{ stats.currentProvince }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">🏙️</div>
        <div class="stat-content">
          <div class="stat-label">地级市数量</div>
          <div class="stat-value">{{ stats.totalCities }} 个</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">📈</div>
        <div class="stat-content">
          <div class="stat-label">数据总量</div>
          <div class="stat-value">{{ stats.totalCities * 100 }}+</div>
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
.city-map-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 24px;
  gap: 20px;
}

.page-header {
  text-align: center;
  padding: 8px 0;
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

.province-selector {
  background: var(--selector-bg, #ffffff);
  border-radius: 12px;
  padding: 12px 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.selector-label {
  display: inline-block;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary, #333);
  margin-right: 12px;
  margin-bottom: 0;
  vertical-align: middle;
}

.province-grid {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
  vertical-align: middle;
  max-height: 80px;
  overflow-y: auto;
}

.province-btn {
  padding: 4px 10px;
  border: 1px solid #e8e8e8;
  background: #fafafa;
  border-radius: 4px;
  font-size: 12px;
  color: #666;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.province-btn:hover {
  border-color: #1890ff;
  color: #1890ff;
  background: rgba(24, 144, 255, 0.05);
}

.province-btn.active {
  border-color: #1890ff;
  background: linear-gradient(135deg, rgba(24, 144, 255, 0.1) 0%, rgba(54, 207, 201, 0.1) 100%);
  color: #1890ff;
  font-weight: 500;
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

  .province-grid {
    max-height: 150px;
    overflow-y: auto;
  }
}

@media (max-width: 768px) {
  .city-map-page {
    padding: 16px;
    gap: 16px;
  }

  .page-title {
    font-size: 22px;
  }

  .map-container {
    min-height: 350px;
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

  .province-btn {
    padding: 5px 10px;
    font-size: 12px;
  }
}
</style>
