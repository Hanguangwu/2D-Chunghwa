<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { useMapDrill } from '../composables/useMapDrill'
import type { RegionLevel } from '../types'
// @ts-ignore
import provinceData from '../assets/map/dao.geojson?raw'

// Props
interface Props {
  initialMap?: string
  enableDrill?: boolean
  showBackButton?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  initialMap: 'china',
  enableDrill: true,
  showBackButton: true
})

// Emits
const emit = defineEmits<{
  (e: 'regionClick', data: { name: string; adcode: string; level: RegionLevel }): void
  (e: 'drillDown', adcode: string, name: string, level: RegionLevel): void
  (e: 'drillUp', data?: { name: string; level: RegionLevel }): void
}>()

// DOM ref
const chartContainer = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

// Drill composable
const {
  currentLevel,
  currentAdcode,
  currentName,
  canDrillUp,
  breadcrumbs,
  maxDepth,
  getDrillLevel,
  drillDown,
  drillUp,
  drillTo,
  reset
} = useMapDrill()

// Map loading state
const isLoading = ref(false)
const currentMap = ref(props.initialMap)

// Data caches
const geoJsonCache = new Map<string, any>()

// Province-level GeoJSON from dao.geojson (used for initial national view)
const provinceGeoJson = typeof provinceData === 'string' ? JSON.parse(provinceData) : provinceData

// Base path for public assets
const BASE_PATH = '/2D-Chunghwa'

// Fetch GeoJSON for a specific region from province/ or citys/ directory
async function fetchRegionGeoJson(name: string, level: 'province' | 'city'): Promise<any> {
  const cacheKey = `${level}/${name}`
  if (geoJsonCache.has(cacheKey)) {
    return geoJsonCache.get(cacheKey)
  }
  
  try {
    const dir = level === 'province' ? 'province' : 'citys'
    const response = await fetch(`${BASE_PATH}/${dir}/${name}.json`)
    if (!response.ok) {
      console.error(`Failed to fetch ${dir}/${name}.json: ${response.status}`)
      return null
    }
    const data = await response.json()
    geoJsonCache.set(cacheKey, data)
    return data
  } catch (error) {
    console.error(`Failed to fetch region GeoJSON for ${name}:`, error)
    return null
  }
}

// Register map to echarts
function registerMapData(mapName: string, data: any): void {
  echarts.registerMap(mapName, data)
}

// Get level from feature properties
function getLevelFromFeature(feature: any): RegionLevel {
  return feature.properties?.level || 'province'
}

// Generate random data for regions
function generateMapData(features: any[]): { name: string; value: number; adcode: string; level: string }[] {
  return features.map((feature) => {
    const adcode = feature.properties?.adcode || feature.id
    const level = getLevelFromFeature(feature)
    return {
      name: feature.properties?.name || feature.properties?.fullname || '未知',
      value: Math.floor(Math.random() * 1000),
      adcode: String(adcode),
      level: level
    }
  })
}

// Get map config
function getMapOption(mapName: string, geoJson: any) {
  let features: any[] = []
  let currentMapLevel: RegionLevel = 'province'
  let center: [number, number] = [105, 36]
  let zoom = 1.2
  
  if (geoJson && geoJson.features) {
    features = geoJson.features
  }
  
  // Determine level and center based on map context
  if (mapName === 'china') {
    currentMapLevel = 'province'
    center = [105, 36]
    zoom = 1.2
  } else {
    // For province/city level, get center from first feature
    if (features.length > 0) {
      const firstFeature = features[0]
      if (firstFeature.properties?.centroid) {
        center = firstFeature.properties.centroid
      } else if (firstFeature.properties?.center) {
        center = firstFeature.properties.center
      }
    }
    
    // Determine level from feature properties
    if (features.length > 0) {
      const firstLevel = features[0].properties?.level
      if (firstLevel === 'district') {
        currentMapLevel = 'district'
      } else if (firstLevel === 'city') {
        currentMapLevel = 'city'
      } else {
        currentMapLevel = 'province'
      }
    }
    zoom = 1.5
  }
  
  const formattedData = generateMapData(features)
  
  return {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#e8e8e8',
      borderWidth: 1,
      padding: [12, 16],
      textStyle: {
        color: '#333'
      },
      extraCssText: 'box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15); border-radius: 8px;',
      formatter: (params: any) => {
        const data = params.data || {}
        const adcode = data.adcode || ''
        const level = data.level || currentMapLevel
        
        return `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
            <div style="font-size: 16px; font-weight: 600; margin-bottom: 8px; color: #1890ff;">
              ${params.name || '未知区域'}
            </div>
            <div style="font-size: 13px; line-height: 1.8;">
              <div><span style="color: #666;">区域代码：</span>${adcode || '-'}</div>
              <div><span style="color: #666;">区域等级：</span>${level}</div>
            </div>
          </div>
        `
      }
    },
    geo: {
      map: mapName,
      roam: true,
      zoom: zoom,
      center: center,
      label: {
        show: false
      },
      itemStyle: {
        areaColor: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: '#a8d8ff' },
            { offset: 1, color: '#74c6ff' }
          ]
        },
        borderColor: '#ffffff',
        borderWidth: 1.5,
        shadowColor: 'rgba(0, 0, 0, 0.1)',
        shadowBlur: 10
      },
      emphasis: {
        label: {
          show: true,
          color: '#1890ff',
          fontWeight: 'bold',
          fontSize: 12
        },
        itemStyle: {
          areaColor: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#40b4ff' },
              { offset: 1, color: '#0ca1ff' }
            ]
          },
          borderColor: '#1890ff',
          borderWidth: 2,
          shadowColor: 'rgba(24, 144, 255, 0.3)',
          shadowBlur: 15
        }
      },
      select: {
        disabled: true
      }
    },
    series: [
      {
        name: '地图数据',
        type: 'map',
        map: mapName,
        geoIndex: 0,
        data: formattedData,
        label: {
          show: false
        },
        itemStyle: {
          areaColor: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#a8d8ff' },
              { offset: 1, color: '#74c6ff' }
            ]
          },
          borderColor: '#ffffff',
          borderWidth: 1
        },
        emphasis: {
          label: {
            show: true,
            color: '#1890ff',
            fontWeight: 'bold'
          },
          itemStyle: {
            areaColor: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: '#40b4ff' },
                { offset: 1, color: '#0ca1ff' }
              ]
            },
            borderColor: '#1890ff',
            borderWidth: 2
          }
        }
      }
    ]
  }
}

// Initialize chart
async function initChart() {
  if (!chartContainer.value) return

  chartInstance = echarts.init(chartContainer.value, null, { height: 'auto', width: 'auto' })
  
  try {
    isLoading.value = true
    
    // Use dao.geojson for initial national view (has all 35 province features)
    // china.json only has 1 feature (whole country), not useful for province clicking
    registerMapData('china', provinceGeoJson)
    const option = getMapOption('china', provinceGeoJson)
    chartInstance.setOption(option)
    
    // Add click handler
    chartInstance.on('click', handleMapClick)
  } catch (error) {
    console.error('Failed to load map:', error)
  } finally {
    isLoading.value = false
  }
}

// Handle map click for drill
function handleMapClick(params: any) {
  if (!props.enableDrill) return
  
  const name = params.name
  const adcode = params.data?.adcode || params.adcode || ''
  const level = params.data?.level || currentLevel.value
  
  if (!adcode) return
  
  if (currentLevel.value === 'district') {
    emit('regionClick', { name, adcode, level })
    return
  }
  
  // Skip country-level click (中华人民共和国 adcode=100000)
  if (level === 'country' || adcode === '100000') {
    emit('regionClick', { name, adcode, level })
    return
  }
  
  const nextLevelMax = maxDepth(adcode)
  
  emit('regionClick', { name, adcode, level })
  
  if (currentLevel.value !== nextLevelMax) {
    const newLevel = getDrillLevel(adcode, currentLevel.value)
    drillDown(adcode, name, newLevel)
    loadDrillMap(adcode, name, newLevel)
  }
}

async function loadDrillMap(adcode: string, name: string, targetLevel: RegionLevel) {
  try {
    isLoading.value = true
    
    // Determine the directory based on the level we're DRILLING INTO
    let dir: 'province' | 'city'
    if (targetLevel === 'city') {
      // Drilling from province → city: province/{name}.json contains cities
      dir = 'province'
    } else {
      // Drilling from city → district: citys/{name}.json contains districts
      dir = 'city'
    }
    
    // Fetch the GeoJSON for this region
    const geoJson = await fetchRegionGeoJson(name, dir)
    
    if (!geoJson || !geoJson.features || geoJson.features.length === 0) {
      console.warn(`No data found for ${name}`)
      return
    }
    
    // Register the map with the region's adcode as the map name
    registerMapData(adcode, geoJson)
    currentMap.value = adcode
    
    const option = getMapOption(adcode, geoJson)
    chartInstance?.setOption(option, true)
    
    emit('drillDown', adcode, name, targetLevel)
  } catch (error) {
    console.error('Failed to load drill map:', error)
  } finally {
    isLoading.value = false
  }
}

// Handle back button click
async function handleBack() {
  if (!canDrillUp.value) return
  
  const previous = drillUp()
  if (!previous) return
  
  try {
    isLoading.value = true
    
    if (previous.adcode === '') {
      // Go back to china level - use dao.geojson province data
      registerMapData('china', provinceGeoJson)
      currentMap.value = 'china'
      const option = getMapOption('china', provinceGeoJson)
      chartInstance?.setOption(option, true)
    } else {
      // Go back to previous level - fetch its data again
      const dir = previous.level === 'city' ? 'province' : 'city'
      const geoJson = await fetchRegionGeoJson(previous.name, dir as 'province' | 'city')
      
      if (geoJson && geoJson.features && geoJson.features.length > 0) {
        registerMapData(previous.adcode, geoJson)
        currentMap.value = previous.adcode
        const option = getMapOption(previous.adcode, geoJson)
        chartInstance?.setOption(option, true)
      }
    }
    
    emit('drillUp', { name: currentName.value || '全国', level: currentLevel.value })
  } catch (error) {
    console.error('Failed to drill up:', error)
  } finally {
    isLoading.value = false
  }
}

// Handle resize
function handleResize() {
  chartInstance?.resize()
}

async function handleBreadcrumbClick(targetIndex: number) {
  drillTo(targetIndex)

  if (currentAdcode.value === '') {
    registerMapData('china', provinceGeoJson)
    currentMap.value = 'china'
    const option = getMapOption('china', provinceGeoJson)
    chartInstance?.setOption(option, true)
  } else {
    const dir = currentLevel.value === 'city' ? 'province' : 'city'
    const geoJson = await fetchRegionGeoJson(currentName.value, dir as 'province' | 'city')
    if (geoJson && geoJson.features && geoJson.features.length > 0) {
      registerMapData(currentAdcode.value, geoJson)
      currentMap.value = currentAdcode.value
      const option = getMapOption(currentAdcode.value, geoJson)
      chartInstance?.setOption(option, true)
    }
  }

  emit('drillUp', { name: currentName.value || '全国', level: currentLevel.value })
}

function handleReset() {
  reset()
  currentMap.value = 'china'
  
  registerMapData('china', provinceGeoJson)
  const option = getMapOption('china', provinceGeoJson)
  chartInstance?.setOption(option, true)
}

// Expose methods
defineExpose({
  handleBack,
  handleReset,
  drillTo,
  loadProvince,
  getCityCount,
  currentMap,
  currentLevel,
  breadcrumbs,
  canDrillUp,
  isLoading
})

// Get city count for a province (returns 0 - data fetched dynamically now)
function getCityCount(_adcode: string): number {
  return 0
}

// Load a specific province
async function loadProvince(adcode: string, name: string) {
  reset()
  currentMap.value = adcode
  
  if (chartInstance) {
    const geoJson = await fetchRegionGeoJson(name, 'province')
    
    if (geoJson && geoJson.features && geoJson.features.length > 0) {
      registerMapData(adcode, geoJson)
      const option = getMapOption(adcode, geoJson)
      chartInstance.setOption(option, true)
    }
  }
}

// Watch dark mode
watch(
  () => document.documentElement.classList.contains('dark'),
  (isDark) => {
    if (chartInstance) {
      chartInstance.setOption({
        tooltip: {
          backgroundColor: isDark ? 'rgba(30, 30, 40, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          borderColor: isDark ? '#444' : '#e8e8e8',
          textStyle: {
            color: isDark ? '#fff' : '#333'
          }
        },
        geo: {
          itemStyle: {
            areaColor: isDark ? {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: '#1a3a5c' },
                { offset: 1, color: '#0d2844' }
              ]
            } : {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: '#a8d8ff' },
                { offset: 1, color: '#74c6ff' }
              ]
            },
            borderColor: isDark ? '#333' : '#ffffff'
          },
          emphasis: {
            itemStyle: {
              areaColor: isDark ? {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: '#1668ac' },
                  { offset: 1, color: '#0d4a7a' }
                ]
              } : {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: '#40b4ff' },
                  { offset: 1, color: '#0ca1ff' }
                ]
              },
              borderColor: isDark ? '#1890ff' : '#1890ff'
            }
          }
        }
      })
    }
  }
)

onMounted(async () => {
  // Wait for DOM to be ready
  await nextTick()
  setTimeout(() => {
    initChart()
    window.addEventListener('resize', handleResize)
  }, 100)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
})
</script>

<template>
  <div class="map-chart-wrapper">
    <!-- Loading overlay -->
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <span class="loading-text">加载地图数据...</span>
    </div>

    <!-- Chart container -->
    <div ref="chartContainer" class="chart-container"></div>

    <!-- Back button -->
    <Transition name="fade">
      <button
        v-if="showBackButton && canDrillUp"
        class="back-button"
        @click="handleBack"
      >
        <span class="back-icon">←</span>
        <span class="back-text">返回 {{ breadcrumbs[breadcrumbs.length - 2]?.name || '上级' }}</span>
      </button>
    </Transition>

    <!-- Breadcrumb -->
    <Transition name="fade">
      <div v-if="showBackButton && canDrillUp" class="breadcrumb">
        <span
          v-for="(item, index) in breadcrumbs"
          :key="index"
          class="breadcrumb-item"
        >
          <span
            :class="['breadcrumb-link', { active: index === breadcrumbs.length - 1 }]"
            @click="() => { if (index < breadcrumbs.length - 1) handleBreadcrumbClick(index - 1) }"
          >
            {{ item.name }}
          </span>
          <span v-if="index < breadcrumbs.length - 1" class="breadcrumb-separator">/</span>
        </span>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.map-chart-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 500px;
}

.chart-container {
  width: 100%;
  height: 100%;
  min-height: 500px;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.8);
  z-index: 10;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #1890ff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-text {
  margin-top: 16px;
  font-size: 14px;
  color: #666;
}

.back-button {
  position: absolute;
  top: 20px;
  left: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: linear-gradient(135deg, #1890ff 0%, #36cfc9 100%);
  border: none;
  border-radius: 8px;
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.3);
  transition: all 0.3s ease;
  z-index: 10;
}

.back-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(24, 144, 255, 0.4);
}

.back-icon {
  font-size: 16px;
}

.breadcrumb {
  position: absolute;
  top: 20px;
  right: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  z-index: 10;
}

.breadcrumb-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.breadcrumb-link {
  font-size: 13px;
  color: #666;
  cursor: pointer;
  transition: color 0.2s;
}

.breadcrumb-link:hover {
  color: #1890ff;
}

.breadcrumb-link.active {
  color: #1890ff;
  font-weight: 500;
  cursor: default;
}

.breadcrumb-separator {
  color: #ccc;
  font-size: 12px;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: all 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

@media (max-width: 768px) {
  .map-chart-wrapper {
    min-height: 400px;
  }

  .back-button {
    top: 10px;
    left: 10px;
    padding: 8px 12px;
    font-size: 13px;
  }

  .breadcrumb {
    top: 10px;
    right: 10px;
    padding: 6px 12px;
    font-size: 12px;
  }
}
</style>
