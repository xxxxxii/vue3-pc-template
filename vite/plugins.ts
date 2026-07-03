import vue from '@vitejs/plugin-vue'
import vueSetupExtend from 'vite-plugin-vue-setup-extend'
import vueDevTools from "vite-plugin-vue-devtools";
// 打包配置-gzip
import viteCompression from 'vite-plugin-compression';
// 动态引入组件
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import ElementPlus from 'unplugin-element-plus/vite'
import {ElementPlusResolver} from 'unplugin-vue-components/resolvers'
import Icons from 'unplugin-icons/vite'
import IconsResolver from 'unplugin-icons/resolver'

export const VitePlugins = () => {
  return [
    vue(),
    vueSetupExtend(),
    vueDevTools(),
    viteCompression({
      algorithm: 'gzip',
      ext: '.gz',
      threshold: 10240,
      deleteOriginFile: false,
    }),
    AutoImport({
      resolvers: [
        ElementPlusResolver({importStyle: 'sass'}),
        IconsResolver({
          prefix: 'Icon',
        })
      ],
      dts: 'types/auto-generate/auto-import.d.ts',
    }),
    Components({
      resolvers: [
        ElementPlusResolver({importStyle: 'sass'}), // 自动注册图标组件
        IconsResolver({
          // 前缀（经测试，该选项无作用，图标依然只能通过 i-ep-xxx 调用）
          // <el-icon><Lock /></el-icon>  这样按需引入的话，这种形式的el-icon code就用不了了
          // 只能 <el-icon><i-ep-lock /></el-icon>
          enabledCollections: ['ep'],
        })
      ],
      dts: 'types/auto-generate/auto-components.d.ts',
    }),
    Icons({
      autoInstall: true,
    }),
    ElementPlus({defaultLocale: 'zh-cn', useSource: true}), // Element Plus 样式自动按需导入
  ]
}
