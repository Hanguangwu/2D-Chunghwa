/**
 * Region level types for Chinese administrative divisions
 */
export type RegionLevel = 'province' | 'city' | 'district'

/**
 * Region data structure
 */
export interface RegionData {
  adcode: string
  name: string
  level: RegionLevel
  value?: number
}

/**
 * Drill history item for breadcrumb tracking
 */
export interface DrillHistoryItem {
  name: string
  adcode: string
  level: RegionLevel
}

/**
 * Map tooltip data
 */
export interface TooltipData {
  adcode: string
  name: string
  level: RegionLevel
  value?: number
}

/**
 * ECharts map register options
 */
export interface MapRegisterOptions {
  name: string
  geoJson: object
}

/**
 * Navigation route config
 */
export interface NavRoute {
  path: string
  label: string
  icon?: string
}

/**
 * Theme colors
 */
export interface ThemeColors {
  primary: string
  secondary: string
  accent: string
  background: string
  text: string
  border: string
}

/**
 * Default theme (light)
 */
export const defaultTheme: ThemeColors = {
  primary: '#1890ff',
  secondary: '#36cfc9',
  accent: '#faad14',
  background: '#ffffff',
  text: '#333333',
  border: '#e8e8e8'
}

/**
 * Dark theme
 */
export const darkTheme: ThemeColors = {
  primary: '#1890ff',
  secondary: '#36cfc9',
  accent: '#faad14',
  background: '#1a1a2e',
  text: '#ffffff',
  border: '#333333'
}
