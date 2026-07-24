import { ref, computed } from 'vue'
import type { RegionLevel, DrillHistoryItem } from '../types'

const MUNICIPALITIES = ['110000', '120000', '310000', '500000']
const SPECIAL_REGIONS = ['710000', '810000', '820000']

export function useMapDrill() {
  const history = ref<DrillHistoryItem[]>([])
  const currentLevel = ref<RegionLevel>('province')
  const currentAdcode = ref<string>('')
  const currentName = ref<string>('')

  const isMunicipality = (adcode: string): boolean => {
    return MUNICIPALITIES.includes(adcode)
  }

  const isSpecialRegion = (adcode: string): boolean => {
    return SPECIAL_REGIONS.includes(adcode)
  }

  const getParentProvinceAdcode = (adcode: string): string => {
    return adcode.substring(0, 2) + '0000'
  }

  const maxDepth = (adcode: string): RegionLevel => {
    if (isMunicipality(adcode)) return 'district'
    if (isSpecialRegion(adcode)) return 'province'
    if (adcode.length === 6 && adcode.endsWith('00') && !adcode.endsWith('0000')) return 'district'
    return 'city'
  }

  const getDrillLevel = (adcode: string, currentLevelValue: RegionLevel): RegionLevel => {
    if (currentLevelValue === 'district') return 'district'
    if (currentLevelValue === 'province') {
      return isMunicipality(adcode) ? 'district' : 'city'
    }
    if (currentLevelValue === 'city') return 'district'
    return currentLevelValue
  }

  const canDrill = computed(() => {
    if (!currentAdcode.value) return false
    const depth = maxDepth(currentAdcode.value)
    return currentLevel.value !== depth
  })

  const canDrillUp = computed(() => history.value.length > 0)

  const drillDown = (adcode: string, name: string, level: RegionLevel) => {
    history.value.push({
      adcode: currentAdcode.value,
      name: currentName.value || '全国',
      level: currentLevel.value
    })
    currentAdcode.value = adcode
    currentName.value = name
    currentLevel.value = level
  }

  const drillUp = (): DrillHistoryItem | null => {
    if (history.value.length === 0) return null
    
    const previous = history.value.pop()!
    currentAdcode.value = previous.adcode
    currentName.value = previous.name
    currentLevel.value = previous.level
    
    return previous
  }

  const drillTo = (targetIndex: number): void => {
    if (targetIndex < 0) {
      history.value = []
      currentAdcode.value = ''
      currentName.value = ''
      currentLevel.value = 'province'
      return
    }

    const target = history.value[targetIndex]
    history.value = history.value.slice(0, targetIndex)
    
    currentAdcode.value = target.adcode
    currentName.value = target.name
    currentLevel.value = target.level
  }

  const breadcrumbs = computed(() => {
    const items: DrillHistoryItem[] = []
    
    if (currentLevel.value !== 'province') {
      items.push({ name: '全国', adcode: '', level: 'province' })
    }
    
    items.push(...history.value)
    
    if (currentAdcode.value) {
      items.push({
        name: currentName.value,
        adcode: currentAdcode.value,
        level: currentLevel.value
      })
    }
    
    return items
  })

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
    isMunicipality,
    isSpecialRegion,
    getParentProvinceAdcode,
    getDrillLevel,
    drillDown,
    drillUp,
    drillTo,
    reset
  }
}

export interface MapClickEvent {
  name: string
  adcode?: string
  data?: {
    adcode?: string
    name?: string
    value?: number
  }
}
