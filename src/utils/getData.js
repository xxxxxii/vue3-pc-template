import Layout from "../layout/index.vue";
const routes = [
  {
    path: "/cardTemplate",
    id: 1000,
    name: "cardTemplate",
    meta: {
      title: "卡片合集",
      icon: "Edit",
      iconStyle: {
        color: "red",
      },
    },
    children: [
      {
        path: "cardTemplate1",
        id: 1001,
        name: "cardTemplate1",
        component: () => import("@/views/CardTemplate/template1.vue"),
        meta: {
          title: "普通卡片",
        },
      },
      {
        path: "cardTemplate3",
        id: 1002,
        name: "cardTemplate3",
        component: () => import("@/views/CardTemplate/template3.vue"),
        meta: {
          title: "可拖拽卡片",
        },
      },
      {
        path: "cardTemplate4",
        id: 1003,
        name: "cardTemplate4",
        component: () => import("@/views/CardTemplate/template4.vue"),
        meta: {
          title: "可缩放卡片",
        },
      },
      {
        path: "cardTemplate2",
        id: 1004,
        name: "cardTemplate2",
        component: () => import("@/views/CardTemplate/template2.vue"),
        meta: {
          title: "echarts卡片",
        },
      },
    ],
  },
  {
    path: "/formTemplate",
    id: 2000,
    name: "formTemplate",
    meta: {
      title: "表单示例",
      icon: "Tickets",
    },
    children: [
      {
        path: "formTemplate1",
        id: 2001,
        name: "formTemplate1",
        component: () => import("@/views/FormTemplate/template1.vue"),
        meta: {
          title: "示例1",
        },
      },
      {
        path: "formTemplate2",
        id: 2002,
        name: "formTemplate2",
        component: () => import("@/views/FormTemplate/template2.vue"),
        meta: {
          title: "示例2",
        },
      },
    ],
  },
  {
    path: "/tableTemplate",
    id: 3000,
    name: "tableTemplate",
    meta: {
      title: "表格示例",
      icon: "CopyDocument",
    },
    children: [
      {
        path: "tableTemplate1",
        id: 3001,
        name: "tableTemplate1",
        component: () => import("@/views/TableTemplate/template1.vue"),
        meta: {
          title: "示例1",
        },
      },
      {
        path: "tableTemplate2",
        id: 3002,
        name: "tableTemplate2",
        component: () => import("@/views/TableTemplate/template2.vue"),
        meta: {
          title: "示例2",
        },
      },
    ],
  },
  {
    path: "/pdfTemplate",
    id: 5000,
    name: "pdfTemplate",
    meta: {
      title: "pdf示例",
      icon: "Document",
    },
    children: [
      {
        path: "pdfTemplate1",
        id: 5001,
        name: "pdfTemplate1",
        component: () => import("@/views/PdfTemplate/template1.vue"),
        meta: {
          title: "预览PDF1",
        },
      },
      {
        path: "pdfTemplate2",
        id: 5002,
        name: "pdfTemplate2",
        component: () => import("@/views/PdfTemplate/template2.vue"),
        meta: {
          title: "预览PDF2",
        },
      },
      {
        path: "pdfTemplate3",
        id: 5003,
        name: "pdfTemplate3",
        component: () => import("@/views/PdfTemplate/template3.vue"),
        meta: {
          title: "预览PDF3",
        },
      },
    ],
  },
  {
    path: "/systems",
    id: 4000,
    name: "systems",
    meta: {
      title: "系统设置",
      icon: "Tools",
    },
    children: [
      {
        path: "structures",
        id: 4001,
        name: "structures",
        component: () => import("@/views/Systems/structures.vue"),
        meta: {
          title: "组织架构",
        },
      },
    ],
  },
  {
    path: "/tables",
    id: 5000,
    name: "tables",
    meta: {
      title: "表格设置",
      icon: "Tools",
    },
    children: [
      {
        path: "tableDialog",
        id: 5001,
        name: "tableDialog",
        component: () => import("@/views/table/index.vue"),
        meta: {
          title: "表格",
        },
      },
    ],
  },
  {
    path: "/bigScreen",
    id: 6000,
    name: "bigScreen",
    meta: {
      title: "大屏配置",
      icon: "Monitor",
    },
    children: [
      {
        path: "config",
        id: 6001,
        name: "bigScreenConfig",
        component: () => import("@/views/BigScreen/index.vue"),
        meta: {
          title: "大屏配置",
        },
      },
    ],
  },
  {
    path: "/",
    name: "大屏展示",
    id: 6002,
    component: Layout,
    redirect: "/big-screen-display",
    meta: {
      title: "大屏展示",
      staticRouter: true, // 静态路由
    },
    children: [
      {
        path: "big-screen-display",
        name: "bigScreenDisplay",
        component: () => import("@/views/BigScreen/display.vue"),
        meta: {
          breadcrumbName: "大屏",
          icon: "i-ep-dashboard",
          staticRouter: true, // 静态路由
        },
      },
    ],
  },
];

// 模拟获取动态路由数据
export function getDynamicRoutes() {
  return new Promise((resolve) => {
    resolve(routes);
  });
}
