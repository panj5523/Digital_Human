<script setup lang="ts">
import { ref } from "vue";
import { showToast } from "vant";
import { useRouter } from "vue-router";
import { createOrder } from "../api/payments";

const router = useRouter();
const selected = ref("yearly-vip");
const submitting = ref(false);
const products = [
  {
    id: "monthly-vip",
    name: "月度会员",
    price: 29.9,
    note: "灵活体验，随时取消",
  },
  { id: "yearly-vip", name: "年度会员", price: 199, note: "平均每月仅 ¥16.6" },
];

async function submitOrder() {
  submitting.value = true;
  try {
    const order = await createOrder(selected.value);
    showToast(`模拟订单已创建：${order.orderId.slice(0, 8)}`);
  } catch {
    showToast("创建订单失败");
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="page">
    <div class="eyebrow">MEMBERSHIP</div>
    <h1 class="page-title">解锁完整陪伴</h1>
    <p class="page-subtitle">
      更多对话、更自然的语音，以及持续成长的长期记忆。
    </p>

    <div class="benefits glass-card">
      <div><van-icon name="chat-o" /> 无限畅聊</div>
      <div><van-icon name="audio" /> 高级语音</div>
      <div><van-icon name="records-o" /> 长期记忆</div>
    </div>

    <button
      v-for="product in products"
      :key="product.id"
      class="plan glass-card"
      :class="{ selected: selected === product.id }"
      @click="selected = product.id"
    >
      <span
        ><strong>{{ product.name }}</strong
        ><small>{{ product.note }}</small></span
      >
      <b>¥{{ product.price }}</b>
    </button>

    <button class="primary-button" :disabled="submitting" @click="submitOrder">
      {{ submitting ? "创建订单中…" : "模拟创建支付订单" }}
    </button>
    <button class="orders-link" @click="router.push('/orders')">
      查看订单记录 <van-icon name="arrow" />
    </button>
    <p class="notice">当前为骨架阶段，不会发起真实支付。</p>
  </section>
</template>

<style scoped>
.eyebrow {
  margin-bottom: 14px;
  color: var(--echo-amber);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
}
.benefits {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 22px;
  padding: 20px 10px;
  text-align: center;
}
.benefits div {
  display: grid;
  gap: 8px;
  color: #cdd6dd;
  font-size: 13px;
}
.benefits :deep(.van-icon) {
  color: var(--echo-amber);
  font-size: 26px;
}
.plan {
  display: flex;
  width: 100%;
  margin-bottom: 14px;
  padding: 18px;
  align-items: center;
  justify-content: space-between;
  color: var(--echo-text);
  text-align: left;
}
.plan.selected {
  border-color: var(--echo-amber);
  box-shadow: inset 0 0 0 1px var(--echo-amber);
}
.plan span {
  display: grid;
  gap: 6px;
}
.plan small {
  color: var(--echo-muted);
}
.plan b {
  color: var(--echo-amber);
  font-size: 25px;
}
.primary-button {
  margin-top: 18px;
}
.notice {
  text-align: center;
  color: var(--echo-muted);
  font-size: 12px;
}
.orders-link {
  display: block;
  margin: 14px auto 0;
  border: 0;
  color: var(--echo-mint);
  background: transparent;
}
</style>
