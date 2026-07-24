# 2D 中国地图可视化

基于 Vue 3 + TypeScript + ECharts 的中国地图数据可视化项目，支持省、市、县三级地图下钻与回钻。

## 功能特性

- **双页面展示**: 省级地图 / 市级地图
- **地图下钻**: 支持省 → 市 → 县三级联动（直辖市支持到区县）
- **回钻功能**: 点击返回按钮或面包屑导航返回上级
- **鼠标悬停提示**: 显示区域代码(adcode)、名称、等级
- **明暗主题切换**: 支持浅色/深色模式
- **现代 UI 设计**: 渐变色填充、响应式布局

## 技术栈

- Vue 3 (Composition API)
- TypeScript
- Vite 8
- ECharts 6

## 项目结构

```
src/
├── assets/map/
│   ├── dao.geojson       # 省级地图数据
│   └── fu.geojson       # 市/区县地图数据
├── components/
│   ├── NavBar.vue       # 导航栏
│   └── MapChart.vue     # 地图组件
├── views/
│   ├── ProvinceMap.vue  # 省级地图页面
│   └── CityMap.vue     # 市级地图页面
├── router/index.ts     # 路由配置
├── composables/
│   └── useMapDrill.ts  # 地图下钻逻辑
├── types/index.ts      # 类型定义
├── App.vue
└── main.ts
```

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 生产构建
npm run build
```

## 区域等级说明

| 等级 | 说明 |
|------|------|
| province | 省级（省/直辖市/自治区/特别行政区） |
| city | 市/地级市 |
| district | 区/县（直辖市专用） |

## 数据来源

地图数据来自 [DataV数据可视化平台](https://datav.aliyun.com/)，符合GeoJSON 格式，包含中国行政区划边界信息。

---

## 地图下钻修复方案

### 问题分析

**问题**: 点击省份下钻时，地图显示所有城市的地图数据，而不是仅显示该省份的下级区域。

**根本原因**: `echarts.registerMap()` 注册了完整的 GeoJSON 文件。虽然 `series.data` 被过滤，但 `geo` 组件仍然渲染注册地图中的所有特征。

```typescript
// 当前有问题的代码 (loadDrillMap):
registerMapData(nextMapName, cityGeoJson)  // 注册所有特征
currentMap.value = nextMapName
const option = getMapOption(nextMapName)   // 过滤数据，但 geo 显示所有
```

### 解决方案：注册前过滤 GeoJSON

创建一个辅助函数，在注册到 ECharts 之前过滤 GeoJSON 特征：

```typescript
// MapChart.vue 中新增辅助函数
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

### 需要修改的文件

#### 1. MapChart.vue - 新增过滤辅助函数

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

#### 2. MapChart.vue - 修复 loadDrillMap()

```typescript
async function loadDrillMap(adcode: string, name: string) {
  try {
    isLoading.value = true
    const nextMapName = adcode
    const parentAdcode = parseInt(adcode.substring(0, 2) + '0000')
    const isMunicipality = ['110000', '120000', '310000', '500000'].includes(adcode)
    
    // 过滤 GeoJSON，仅显示点击区域的下级区域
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

#### 3. MapChart.vue - 修复 handleBack()

```typescript
async function handleBack() {
  if (!canDrillUp.value) return
  
  const previous = drillUp()
  if (!previous) return
  
  try {
    isLoading.value = true
    
    if (previous.adcode === '') {
      // 返回省级
      registerMapData('province', provinceGeoJson)
      currentMap.value = 'china'
      const option = getMapOption('province')
      chartInstance?.setOption(option, true)
    } else {
      // 返回上一级省份/城市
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

#### 4. MapChart.vue - 修复 loadProvince()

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

#### 5. MapChart.vue - 简化 getMapOption()

由于过滤现在在注册前完成，`getMapOption()` 可以简化：

```typescript
function getMapOption(mapName: string) {
  let features: any[] = []
  let currentMapLevel: RegionLevel = 'province'
  let center: [number, number] = [105, 36]
  let zoom = 1.2
  
  if (mapName === 'china' || mapName === 'province') {
    // 省级 - 使用 provinceGeoJson
    if (provinceGeoJson && provinceGeoJson.features) {
      features = provinceGeoJson.features.filter((f: any) => f.properties.level === 'province')
    }
    currentMapLevel = 'province'
    center = [105, 36]
    zoom = 1.2
  } else if (mapName.length === 6) {
    // 市/区县级 - 过滤后的 GeoJson 已加载
    // 从注册的地图获取所有特征
    const registeredMap = echarts.getMap(mapName)
    if (registeredMap && registeredMap.geoJson && registeredMap.geoJson.features) {
      features = registeredMap.geoJson.features
    }
    
    const parentAdcode = mapName.substring(0, 2) + '0000'
    currentMapLevel = ['110000', '120000', '310000', '500000'].includes(parentAdcode) ? 'district' : 'city'
    
    // 从第一个特征获取中心点
    if (features.length > 0 && features[0].properties?.centroid) {
      center = features[0].properties.centroid
    } else if (features.length > 0 && features[0].properties?.center) {
      center = features[0].properties.center
    }
    zoom = 1.5
  }
  
  const formattedData = generateMapData(features)
  
  return {
    tooltip: { /* ... 保持不变 ... */ },
    geo: { /* ... 保持不变 ... */ },
    series: [{ /* ... 保持不变 ... */ }]
  }
}
```

### 验证步骤

实现后验证：
1. 点击省份 → 仅显示该省的城市/区县（不显示所有城市）
2. 点击城市 → 如可下钻，仅显示其下级区县
3. 点击返回按钮 → 正确返回上一级
4. 面包屑导航正常工作
5. `npm run build` 无错误通过
