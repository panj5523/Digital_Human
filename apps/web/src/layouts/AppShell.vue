<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();
const activeTab = computed({
  get: () => String(route.meta.tab ?? ""),
  set: (value: string) => {
    void router.push(value === "home" ? "/" : `/${value}`);
  },
});
</script>

<template>
  <main class="app-shell"><RouterView /></main>
  <van-tabbar
    v-if="!route.meta.hideTabbar"
    v-model="activeTab"
    active-color="#ff8a4c"
    inactive-color="#7d8a95"
  >
    <van-tabbar-item name="home" icon="friends-o">伙伴</van-tabbar-item>
    <van-tabbar-item name="membership" icon="diamond-o">会员</van-tabbar-item>
    <van-tabbar-item name="profile" icon="user-o">我的</van-tabbar-item>
  </van-tabbar>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
}
:deep(.van-tabbar) {
  left: 50%;
  width: min(100%, 520px);
  transform: translateX(-50%);
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(8, 19, 28, 0.92);
  backdrop-filter: blur(20px);
}
</style>
