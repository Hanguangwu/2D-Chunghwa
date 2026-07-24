# 2D Chunghwa Map Visualization - Agent Guide

## Project Overview

Vue 3 + TypeScript + ECharts 6 app for visualizing China's administrative regions (province → city → district drill-down). Deploys to GitHub Pages.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server (vite)
npm run build        # Type-check + build (vue-tsc -b && vite build)
npm run preview      # Preview production build
```

**No tests, no lint, no formatter configured.** Only verification is `npm run build` (TypeScript strict mode).

## Architecture

```
src/
├── main.ts                    # App entry - mounts Vue with router
├── App.vue                    # Root - NavBar + RouterView with page-fade transition
├── router/index.ts            # / → /province, /city
├── views/
│   ├── ProvinceMap.vue        # National map, click province to drill
│   └── CityMap.vue            # Province selector + city map, click city to drill
├── components/
│   ├── NavBar.vue             # Nav links + dark mode toggle
│   └── MapChart.vue           # Core ECharts map component with drill logic
├── composables/
│   └── useMapDrill.ts         # Drill state management (history, breadcrumbs, depth)
├── types/index.ts             # RegionLevel, RegionData, ThemeColors, etc.
└── assets/map/
    ├── dao.geojson            # Province-level GeoJSON (all provinces)
    └── fu.geojson             # City/district-level GeoJSON (filtered by parent adcode)
```

## Key Technical Details

### GeoJSON Data Loading

GeoJSON files are imported with `?raw` suffix and parsed at module level:

```typescript
// @ts-ignore
import provinceData from '../assets/map/dao.geojson?raw'
// @ts-ignore
import cityData from '../assets/map/fu.geojson?raw'

const provinceGeoJson = typeof provinceData === 'string' ? JSON.parse(provinceData) : provinceData
const cityGeoJson = typeof cityData === 'string' ? JSON.parse(cityData) : cityData
```

The `?raw` import and `@ts-ignore` are intentional - Vite handles GeoJSON as raw strings.

### Drill Depth Rules (useMapDrill.ts)

- **Municipalities** (110000, 120000, 310000, 500000): 3 levels (province → city → district)
- **Special regions** (710000, 810000, 820000 = 台湾/香港/澳门): Province only, no drill
- **All other provinces**: 2 levels (province → city)

### Map Filtering Logic (MapChart.vue)

City/district features are filtered by `parent.adcode`:

```typescript
// For municipalities: show districts
props.parent?.adcode === parseInt(parentAdcode) && props.level === 'district'
// For other provinces: show cities
props.parent?.adcode === parseInt(parentAdcode) && props.level === 'city'
```

The adcode pattern: first 2 digits + `0000` = parent province code.

### Vite Config

```typescript
base: '/2D-Chunghwa/'  // GitHub Pages subpath - DO NOT CHANGE
assetsInclude: ['**/*.geojson']  // Treat GeoJSON as assets
```

### Theme System

Dark mode via CSS custom properties on `html.dark` class:

- Light: `--app-bg: #f5f7fa`, `--nav-bg: #ffffff`
- Dark: `--app-bg: #0f0f1a`, `--nav-bg: #1a1a2e`

Toggle in `NavBar.vue` adds/removes `dark` class on `document.documentElement`.

### TypeScript Config

Strict mode enabled with:
- `noUnusedLocals: true`
- `noUnusedParameters: true`
- `erasableSyntaxOnly: true`

### Deployment

GitHub Actions workflow (`.github/workflows/deploy.yml`):
- Triggers on push to `main`
- Node 20, `npm ci`, `npm run build`
- Deploys `./dist` to GitHub Pages

## Gotchas

1. **No `@ts-ignore` removal** - The `@ts-ignore` comments on GeoJSON imports are required for Vite's `?raw` imports
2. **ECharts registerMap** - Maps must be registered before use; re-registering with same name is safe
3. **Chart initialization** - Uses `setTimeout(() => initChart(), 100)` after `nextTick()` for DOM readiness
4. **Province list in CityMap.vue** - Hardcoded array of 34 provinces with adcodes; add new regions there
5. **GeoJSON property access** - Feature properties vary: check `properties.name`, `properties.fullname`, `properties.city`, `properties.district` for region name

---

## Drill-Down Fix Design

### Problem Analysis

**Issue**: When clicking a province to drill down, the map shows ALL cities/districts from `fu.geojson` instead of only the sub-regions of the clicked province.

**Root Cause**: `echarts.registerMap()` registers the ENTIRE GeoJSON file as a named map. Even though `series.data` is filtered to show only relevant items, the `geo` component renders all features from the registered map.

```typescript
// Current problematic code in loadDrillMap():
registerMapData(nextMapName, cityGeoJson)  // Registers ALL features
currentMap.value = nextMapName
const option = getMapOption(nextMapName)   // Filters data, but geo shows all
```

### Solution: Filter GeoJSON Before Registration

Create a helper function to filter GeoJSON features before registering with ECharts:

```typescript
// New helper function in MapChart.vue
function filterGeoJsonByParent(
  geoJson: any,
  parentAdcode: number,
  level: 'city' | 'district'
): any {
  if (!geoJson || !geoJson.features) return geoJson
  
  return {
    ...geoJson,
    features: geoJson.features.filter((f: any) => {
      const props = f.properties
      return props.parent?.adcode === parentAdcode && props.level === level
    })
  }
}
```

### Changes Required

#### 1. MapChart.vue - Add filter helper

```typescript
function filterGeoJsonByParent(
  geoJson: any,
  parentAdcode: number,
  level: 'city' | 'district'
): any {
  if (!geoJson || !geoJson.features) return geoJson
  
  return {
    ...geoJson,
    features: geoJson.features.filter((f: any) => {
      const props = f.properties
      return props.parent?.adcode === parentAdcode && props.level === level
    })
  }
}
```

#### 2. MapChart.vue - Fix loadDrillMap()

```typescript
async function loadDrillMap(adcode: string, name: string) {
  try {
    isLoading.value = true
    const nextMapName = adcode
    const parentAdcode = parseInt(adcode.substring(0, 2) + '0000')
    const isMunicipality = ['110000', '120000', '310000', '500000'].includes(adcode)
    
    // Filter GeoJSON to show only sub-regions of clicked area
    const filteredGeoJson = filterGeoJsonByParent(
      cityGeoJson,
      parentAdcode,
      isMunicipality ? 'district' : 'city'
    )
    
    registerMapData(nextMapName, filteredGeoJson)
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
```

#### 3. MapChart.vue - Fix handleBack()

```typescript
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
      const parentAdcode = parseInt(previous.adcode.substring(0, 2) + '0000')
      const isMunicipality = ['110000', '120000', '310000', '500000'].includes(previous.adcode)
      
      const filteredGeoJson = filterGeoJsonByParent(
        cityGeoJson,
        parentAdcode,
        isMunicipality ? 'district' : 'city'
      )
      
      registerMapData(previous.adcode, filteredGeoJson)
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
```

#### 4. MapChart.vue - Fix loadProvince()

```typescript
function loadProvince(adcode: string, _name: string) {
  reset()
  currentMap.value = adcode
  
  if (chartInstance) {
    const parentAdcode = parseInt(adcode.substring(0, 2) + '0000')
    const isMunicipality = ['110000', '120000', '310000', '500000'].includes(adcode)
    
    const filteredGeoJson = filterGeoJsonByParent(
      cityGeoJson,
      parentAdcode,
      isMunicipality ? 'district' : 'city'
    )
    
    registerMapData(adcode, filteredGeoJson)
    const option = getMapOption(adcode)
    chartInstance.setOption(option, true)
  }
}
```

#### 5. MapChart.vue - Simplify getMapOption()

Since filtering now happens before registration, `getMapOption()` can be simplified:

```typescript
function getMapOption(mapName: string) {
  let features: any[] = []
  let currentMapLevel: RegionLevel = 'province'
  let center: [number, number] = [105, 36]
  let zoom = 1.2
  
  if (mapName === 'china' || mapName === 'province') {
    // Province level - use provinceGeoJson
    if (provinceGeoJson && provinceGeoJson.features) {
      features = provinceGeoJson.features.filter((f: any) => f.properties.level === 'province')
    }
    currentMapLevel = 'province'
    center = [105, 36]
    zoom = 1.2
  } else if (mapName.length === 6) {
    // City/district level - filtered GeoJson already loaded
    // Get all features from the registered map
    const registeredMap = echarts.getMap(mapName)
    if (registeredMap && registeredMap.geoJson && registeredMap.geoJson.features) {
      features = registeredMap.geoJson.features
    }
    
    const parentAdcode = mapName.substring(0, 2) + '0000'
    currentMapLevel = ['110000', '120000', '310000', '500000'].includes(parentAdcode) ? 'district' : 'city'
    
    // Get center from first feature
    if (features.length > 0 && features[0].properties?.centroid) {
      center = features[0].properties.centroid
    } else if (features.length > 0 && features[0].properties?.center) {
      center = features[0].properties.center
    }
    zoom = 1.5
  }
  
  const formattedData = generateMapData(features)
  
  return {
    tooltip: { /* ... same as before ... */ },
    geo: { /* ... same as before ... */ },
    series: [{ /* ... same as before ... */ }]
  }
}
```

### Verification

After implementation, verify:
1. Click a province → only its cities/districts appear (not all cities)
2. Click a city → if drillable, only its sub-districts appear
3. Click back button → returns to previous level correctly
4. Breadcrumb navigation works
5. `npm run build` passes without errors
