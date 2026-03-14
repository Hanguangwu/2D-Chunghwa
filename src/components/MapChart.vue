<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { useMapDrill } from '../composables/useMapDrill'
import type { RegionLevel } from '../types'
// @ts-ignore
import provinceData from '../assets/map/dao.geojson?raw'
// @ts-ignore
import cityData from '../assets/map/fu.geojson?raw'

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
  (e: 'drillDown', adcode: string, name: string): void
  (e: 'drillUp'): void
}>()

// DOM ref
const chartContainer = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

// Drill composable
const {
  currentLevel,
  canDrillUp,
  breadcrumbs,
  maxDepth,
  drillDown,
  drillUp,
  drillTo,
  reset
} = useMapDrill()

// Map loading state
const isLoading = ref(false)
const currentMap = ref(props.initialMap)

// GeoJSON data caches - parse imported raw JSON
const provinceGeoJson = typeof provinceData === 'string' ? JSON.parse(provinceData) : provinceData
const cityGeoJson = typeof cityData === 'string' ? JSON.parse(cityData) : cityData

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
      name: feature.properties?.name || feature.properties?.fullname || feature.properties?.city || feature.properties?.district || '未知',
      value: Math.floor(Math.random() * 1000),
      adcode: String(adcode),
      level: level
    }
  })
}

// Get map config
function getMapOption(mapName: string) {
  let features: any[] = []
  let currentMapLevel: RegionLevel = 'province'
  let center: [number, number] = [105, 36]
  let zoom = 1.2
  
  // Get features based on current map
  if (mapName === 'china' || mapName === 'province') {
    // Show all provinces
    if (provinceGeoJson && provinceGeoJson.features) {
      features = provinceGeoJson.features.filter((f: any) => f.properties.level === 'province')
    }
    currentMapLevel = 'province'
    center = [105, 36]
    zoom = 1.2
  } else if (mapName.length === 6) {
    // Show cities/districts for the province
    const parentAdcode = mapName.substring(0, 2) + '0000'
    if (cityGeoJson && cityGeoJson.features) {
      const cities = cityGeoJson.features.filter((f: any) => {
        const props = f.properties
        // 直辖市特殊处理
        if (['110000', '120000', '310000', '500000'].includes(parentAdcode)) {
          // 直辖市显示区县
          return props.parent?.adcode === parseInt(parentAdcode) && props.level === 'district'
        }
        // 其他省份显示市级
        return props.parent?.adcode === parseInt(parentAdcode) && props.level === 'city'
      })
      features = cities
      
      // Get center from the first feature's centroid
      if (features.length > 0 && features[0].properties?.centroid) {
        center = features[0].properties.centroid
      } else if (features.length > 0 && features[0].properties?.center) {
        center = features[0].properties.center
      }
      currentMapLevel = ['110000', '120000', '310000', '500000'].includes(parentAdcode) ? 'district' : 'city'
      zoom = 1.5
    }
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
        show: false  // Hide labels by default for cleaner look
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
  
  const handledMapName = currentMap.value === 'china' ? 'province' : currentMap.value
  
  try {
    isLoading.value = true
    
    // Use local data
    if (handledMapName === 'province') {
      registerMapData('province', provinceGeoJson)
    } else {
      registerMapData(handledMapName, cityGeoJson)
    }
    
    const option = getMapOption(handledMapName)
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
  
  const nextLevelMax = maxDepth(adcode)
  
  emit('regionClick', { name, adcode, level })
  
  // Can drill further
  if (currentLevel.value !== nextLevelMax) {
    drillDown(adcode, name, level)
    
    // Load next level map
    loadDrillMap(adcode, name)
  }
}

async function loadDrillMap(adcode: string, name: string) {
  try {
    isLoading.value = true
    const nextMapName = adcode
    
    // Use local data
    registerMapData(nextMapName, cityGeoJson)
    currentMap.value = nextMapName
    
    const option = getMapOption(nextMapName)
    chartInstance?.setOption(option, true)
    
    emit('drillDown', adcode, name)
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
      // Go back to province level
      registerMapData('province', provinceGeoJson)
      currentMap.value = 'china'
      const option = getMapOption('province')
      chartInstance?.setOption(option, true)
    } else {
      // Go back to previous province/city
      registerMapData(previous.adcode, cityGeoJson)
      currentMap.value = previous.adcode
      const option = getMapOption(previous.adcode)
      chartInstance?.setOption(option, true)
    }
    
    emit('drillUp')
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

// Reset map
function handleReset() {
  reset()
  currentMap.value = 'china'
  // Re-register province data
  if (provinceGeoJson) {
    registerMapData('province', provinceGeoJson)
  }
  const option = getMapOption('province')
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

// Load a specific province
function loadProvince(adcode: string, _name: string) {
  reset()
  currentMap.value = adcode
  
  // Register and load the province map
  if (chartInstance) {
    registerMapData(adcode, cityGeoJson)
    const option = getMapOption(adcode)
    chartInstance.setOption(option, true)
  }
}

// Get city count for a province
function getCityCount(adcode: string): number {
  if (!cityGeoJson || !cityGeoJson.features) return 0
  
  const parentAdcode = adcode.substring(0, 2) + '0000'
  const isMunicipality = ['110000', '120000', '310000', '500000'].includes(parentAdcode)
  
  const count = cityGeoJson.features.filter((f: any) => {
    const props = f.properties
    if (isMunicipality) {
      return props.parent?.adcode === parseInt(parentAdcode) && props.level === 'district'
    }
    return props.parent?.adcode === parseInt(parentAdcode) && props.level === 'city'
  }).length
  
  return count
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
            @click="() => { if (index < breadcrumbs.length - 1) drillTo(index - 1) }"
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
