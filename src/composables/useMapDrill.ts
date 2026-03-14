import { ref, computed } from 'vue'
import type { RegionLevel, DrillHistoryItem } from '../types'

/**
 * Composable for managing map drill-down and drill-up functionality
 */
export function useMapDrill() {
  const history = ref<DrillHistoryItem[]>([])
  const currentLevel = ref<RegionLevel>('province')
  const currentAdcode = ref<string>('')
  const currentName = ref<string>('')

  /**
   * Maximum drill depth based on region type
   */
  const maxDepth = (adcode: string): RegionLevel => {
    // 直辖市 (北京、天津、上海、重庆) 有三级: province -> city -> district
    const municipalities = ['110000', '120000', '310000', '500000']
    if (municipalities.includes(adcode)) {
      return 'district'
    }
    // 港澳台暂时只显示省级
    const specialRegions = ['710000', '810000', '820000']
    if (specialRegions.includes(adcode)) {
      return 'province'
    }
    // 其他省份两级: province -> city
    return 'city'
  }

  /**
   * Check if can drill further
   */
  const canDrill = computed(() => {
    return currentAdcode.value && currentLevel.value !== maxDepth(currentAdcode.value)
  })

  /**
   * Check if can drill up
   */
  const canDrillUp = computed(() => history.value.length > 0)

  /**
   * Drill down to next level
   */
  const drillDown = (adcode: string, name: string, level: RegionLevel) => {
    // Save current state to history
    if (currentAdcode.value) {
      history.value.push({
        adcode: currentAdcode.value,
        name: currentName.value,
        level: currentLevel.value
      })
    }
    
    currentAdcode.value = adcode
    currentName.value = name
    currentLevel.value = level
  }

  /**
   * Drill up to previous level
   */
  const drillUp = (): DrillHistoryItem | null => {
    if (history.value.length === 0) return null
    
    const previous = history.value.pop()!
    currentAdcode.value = previous.adcode
    currentName.value = previous.name
    currentLevel.value = previous.level
    
    return previous
  }

  /**
   * Drill up to specific level
   */
  const drillTo = (targetIndex: number): void => {
    if (targetIndex < 0) {
      // Go to root
      history.value = []
      currentAdcode.value = ''
      currentName.value = ''
      currentLevel.value = 'province'
      return
    }

    // Keep history up to target index
    const target = history.value[targetIndex]
    history.value = history.value.slice(0, targetIndex)
    
    currentAdcode.value = target.adcode
    currentName.value = target.name
    currentLevel.value = target.level
  }

  /**
   * Get breadcrumb path
   */
  const breadcrumbs = computed(() => {
    const items: DrillHistoryItem[] = []
    
    // Add root if we're deeper than province
    if (currentLevel.value !== 'province') {
      items.push({ name: '全国', adcode: '', level: 'province' })
    }
    
    // Add all history items
    items.push(...history.value)
    
    // Add current
    if (currentAdcode.value) {
      items.push({
        name: currentName.value,
        adcode: currentAdcode.value,
        level: currentLevel.value
      })
    }
    
    return items
  })

  /**
   * Reset to initial state
   */
  const reset = () => {
    history.value = []
    currentLevel.value = 'province'
    currentAdcode.value = ''
    currentName.value = ''
  }

  return {
    history,
    currentLevel,
    currentAdcode,
    currentName,
    canDrill,
    canDrillUp,
    breadcrumbs,
    maxDepth,
    drillDown,
    drillUp,
    drillTo,
    reset
  }
}

/**
 * Type for echarts map click event
 */
export interface MapClickEvent {
  name: string
  adcode?: string
  data?: {
    adcode?: string
    name?: string
    value?: number
  }
}
