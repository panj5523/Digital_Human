<script setup lang="ts">
import { showToast } from "vant";
import { useRouter } from "vue-router";

import { useUserStore } from "../stores/user";

const user = useUserStore();
const router = useRouter();
const cells = [
  { title: "记忆管理", icon: "records-o", route: "/memories" },
  { title: "订单记录", icon: "orders-o", route: "/orders" },
  { title: "声音设置", icon: "volume-o" },
  { title: "隐私设置", icon: "shield-o" },
  { title: "帮助与客服", icon: "service-o" },
];

function openCell(cell: (typeof cells)[number]) {
  if (cell.route) {
    void router.push(cell.route);
    return;
  }
  showToast(`${cell.title}功能开发中`);
}
</script>

<template>
  <section class="page">
    <h1 class="page-title">我的</h1>
    <div class="profile glass-card">
      <div class="avatar">回</div>
      <div>
        <strong>{{ user.nickname }}</strong>
        <p>{{ user.isMember ? "会员已生效" : "当前为免费用户" }}</p>
      </div>
    </div>
    <div class="quota glass-card">
      <span>今日剩余免费次数</span
      ><strong>{{ user.remainingChats }}<small> / 5 次</small></strong>
    </div>
    <van-cell-group inset class="menu">
      <van-cell
        v-for="cell in cells"
        :key="cell.title"
        :title="cell.title"
        :icon="cell.icon"
        is-link
        clickable
        @click="openCell(cell)"
      />
    </van-cell-group>
  </section>
</template>

<style scoped>
.profile {
  display: flex;
  gap: 14px;
  align-items: center;
  padding: 18px;
}
.avatar {
  display: grid;
  width: 58px;
  height: 58px;
  place-items: center;
  border-radius: 50%;
  font-family: "Noto Serif SC", serif;
  font-size: 24px;
  background: linear-gradient(135deg, #b65e34, #3a221d);
}
.profile p {
  margin: 6px 0 0;
  color: var(--echo-muted);
  font-size: 13px;
}
.quota {
  display: flex;
  margin: 14px 0 22px;
  padding: 20px;
  align-items: center;
  justify-content: space-between;
}
.quota strong {
  color: var(--echo-amber);
  font-size: 28px;
}
.quota small {
  color: var(--echo-muted);
  font-size: 13px;
}
.menu {
  margin: 0;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
}
.menu :deep(.van-cell) {
  padding: 18px 16px;
  background: rgba(255, 255, 255, 0.045);
}
</style>
