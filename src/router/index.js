import { createRouter, createWebHistory, createWebHashHistory } from 'vue-router'
import Layout from '../layout/index.vue'
import { getAuthRouters } from "@/router/authRouter";
import {getDynamicRoutes} from '@/utils/getData.js'
import { useAuthRouterStore } from '@/stores/authRouter.js'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: '首页',
      component: Layout,
      redirect: '/dashboard',
      meta: {
        staticRouter: true // 静态路由
      },
      children: [{
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/Dashboard/index.vue'),
        meta: {
          breadcrumbName: '首页',
          icon: 'i-ep-dashboard',
          staticRouter: true // 静态路由
        }
      }]
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/Login/index.vue'),
    },
    {
      path: '/big-screen-display',
      name: 'bigScreenDisplayStandalone',
      component: () => import('@/views/BigScreen/display.vue'),
    }
  ],
})

// 验证token
router.beforeEach(async(to, from, next) => {
  const token = sessionStorage.token
  if(to.path !== '/login' && to.path !== '/big-screen-display' && !token) {
    next('/login')
  }else {
    const authRouterStore = useAuthRouterStore()
    let {routerList} = authRouterStore
    if(!routerList.length) {
      let dynamicRoutes = await getDynamicRoutes()
      // 动态添加路由
      let newRoutes = getAuthRouters(dynamicRoutes)
      authRouterStore.addRouterList(newRoutes)
      newRoutes.forEach(val => {
        router.addRoute(val)
      })
      next({ path: to.path })

    }else {
      next()
    }

  }
})
export default router
