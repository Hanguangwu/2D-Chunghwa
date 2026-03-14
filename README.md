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
