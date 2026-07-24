import { createRouter, createWebHistory } from 'vue-router'
import MapView from '../views/ProvinceMap.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'map',
      component: MapView,
      meta: { title: '中国地图' }
    }
  ]
})

router.beforeEach((to, _from, next) => {
  document.title = `${to.meta.title || '中国地图'} - 2D Chunghwa`
  next()
})

export default router
