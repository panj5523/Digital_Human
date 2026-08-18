import { createRouter, createWebHistory } from "vue-router";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      name: "home",
      component: () => import("../views/HomeView.vue"),
      meta: { tab: "home" },
    },
    {
      path: "/chat/:digitalHumanId?",
      name: "chat",
      component: () => import("../views/ChatView.vue"),
      meta: { hideTabbar: true },
    },
    {
      path: "/membership",
      name: "membership",
      component: () => import("../views/MembershipView.vue"),
      meta: { tab: "membership" },
    },
    {
      path: "/profile",
      name: "profile",
      component: () => import("../views/ProfileView.vue"),
      meta: { tab: "profile" },
    },
    {
      path: "/memories",
      name: "memories",
      component: () => import("../views/MemoryView.vue"),
      meta: { hideTabbar: true },
    },
    {
      path: "/orders",
      name: "orders",
      component: () => import("../views/OrdersView.vue"),
      meta: { hideTabbar: true },
    },
  ],
  scrollBehavior: () => ({ top: 0 }),
});
