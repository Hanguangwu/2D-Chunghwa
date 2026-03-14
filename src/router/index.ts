import { createRouter, createWebHistory } from 'vue-router'
import ProvinceMap from '../views/ProvinceMap.vue'
import CityMap from '../views/CityMap.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/province'
    },
    {
      path: '/province',
      name: 'province',
      component: ProvinceMap,
      meta: { title: '省级地图' }
    },
    {
      path: '/city',
      name: 'city',
      component: CityMap,
      meta: { title: '市级地图' }
    }
  ]
})

router.beforeEach((to, _from, next) => {
  document.title = `${to.meta.title || '中国地图可视化'} - 2D Chunghwa`
  next()
})

export default router
