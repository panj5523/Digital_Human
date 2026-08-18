<script setup lang="ts">
import { onMounted, ref } from "vue";
import { showToast } from "vant";
import { useRouter } from "vue-router";

import { getOrders, payOrder } from "../api/payments";
import type { OrderRecord } from "../types";

const router = useRouter();
const loading = ref(true);
const payingId = ref<string>();
const orders = ref<OrderRecord[]>([]);

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

async function loadOrders() {
  loading.value = true;
  try {
    orders.value = await getOrders();
  } catch {
    showToast("订单记录加载失败");
  } finally {
    loading.value = false;
  }
}

async function continuePay(order: OrderRecord) {
  payingId.value = order.orderId;
  try {
    const updated = await payOrder(order.orderId);
    Object.assign(order, updated);
    showToast("模拟支付成功，订单已更新为已支付");
  } catch {
    showToast("支付失败，请稍后再试");
  } finally {
    payingId.value = undefined;
  }
}

onMounted(loadOrders);
</script>

<template>
  <section class="subpage">
    <header class="subpage-header">
      <button aria-label="返回" @click="router.back()">
        <van-icon name="arrow-left" size="22" />
      </button>
      <div>
        <small>MEMBERSHIP ORDERS</small>
        <h1>订单记录</h1>
      </div>
      <span></span>
    </header>
    <div class="filters">
      <button class="active">全部订单</button
      ><span>未支付和已支付订单均保留</span>
    </div>
    <van-loading v-if="loading" class="loading" color="#ff8a4c" />
    <van-empty v-else-if="!orders.length" description="还没有会员订单">
      <van-button round color="#ff8a4c" @click="router.push('/membership')"
        >去选择会员</van-button
      >
    </van-empty>
    <article
      v-for="order in orders"
      v-else
      :key="order.orderId"
      class="order-card glass-card"
    >
      <div class="order-head">
        <span>{{ order.status === "paid" ? "已支付" : "待支付" }}</span
        ><small>{{ formatDate(order.createdAt) }}</small>
      </div>
      <div class="product">
        <div class="product-icon"><van-icon name="diamond-o" /></div>
        <div>
          <strong>{{ order.productName }}</strong
          ><small>订单号 {{ order.orderId.slice(0, 8).toUpperCase() }}</small>
        </div>
        <b>¥{{ order.amount }}</b>
      </div>
      <div class="order-foot">
        <span>{{
          order.status === "paid"
            ? `支付于 ${formatDate(order.paidAt!)}`
            : "订单已创建，等待支付"
        }}</span
        ><button
          v-if="order.status === 'pending'"
          :disabled="payingId === order.orderId"
          @click="continuePay(order)"
        >
          {{ payingId === order.orderId ? "处理中…" : "模拟支付" }}
        </button>
      </div>
    </article>
  </section>
</template>

<style scoped>
.subpage {
  width: min(100%, 520px);
  min-height: 100vh;
  margin: 0 auto;
  padding: 0 20px 40px;
  background: radial-gradient(
    circle at 12% 8%,
    rgba(88, 214, 199, 0.12),
    transparent 27%
  );
}
.subpage-header {
  display: grid;
  grid-template-columns: 42px 1fr 42px;
  align-items: center;
  padding: 14px 0 22px;
  text-align: center;
}
.subpage-header button {
  display: grid;
  width: 40px;
  height: 40px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 50%;
  color: var(--echo-text);
  background: rgba(255, 255, 255, 0.06);
}
.subpage-header h1 {
  margin: 2px 0 0;
  font-size: 19px;
}
.subpage-header small {
  color: var(--echo-mint);
  font-size: 8px;
  letter-spacing: 0.16em;
}
.filters {
  display: flex;
  margin-bottom: 16px;
  align-items: center;
  justify-content: space-between;
}
.filters button {
  padding: 7px 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 99px;
  color: var(--echo-text);
  background: rgba(255, 255, 255, 0.06);
}
.filters button.active {
  border-color: rgba(88, 214, 199, 0.4);
  color: var(--echo-mint);
}
.filters span {
  color: var(--echo-muted);
  font-size: 10px;
}
.loading {
  display: block;
  margin: 60px auto;
  text-align: center;
}
.order-card {
  margin-bottom: 14px;
  overflow: hidden;
}
.order-head,
.order-foot {
  display: flex;
  padding: 12px 15px;
  align-items: center;
  justify-content: space-between;
}
.order-head {
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.order-head span {
  color: var(--echo-mint);
  font-size: 12px;
}
.order-head small,
.order-foot span {
  color: var(--echo-muted);
  font-size: 10px;
}
.product {
  display: grid;
  grid-template-columns: 48px 1fr auto;
  gap: 12px;
  padding: 17px 15px;
  align-items: center;
}
.product-icon {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 15px;
  color: var(--echo-amber);
  font-size: 25px;
  background: linear-gradient(
    145deg,
    rgba(255, 138, 76, 0.2),
    rgba(255, 255, 255, 0.05)
  );
}
.product > div:nth-child(2) {
  display: grid;
  gap: 5px;
}
.product small {
  color: var(--echo-muted);
  font-size: 9px;
}
.product b {
  color: var(--echo-amber);
  font-size: 20px;
}
.order-foot {
  padding-top: 0;
}
.order-foot button {
  padding: 7px 13px;
  border: 0;
  border-radius: 99px;
  color: #15221f;
  font-weight: 700;
  background: var(--echo-mint);
}
</style>
