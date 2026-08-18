<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { showToast } from "vant";

import { getDigitalHumans } from "../api/digitalHumans";
import DigitalHumanCard from "../components/DigitalHumanCard.vue";
import type { DigitalHuman } from "../types";

const router = useRouter();
const loading = ref(true);
const digitalHumans = ref<DigitalHuman[]>([]);

onMounted(async () => {
  try {
    digitalHumans.value = await getDigitalHumans();
  } catch {
    showToast("角色列表暂时不可用");
  } finally {
    loading.value = false;
  }
});

function startChat(digitalHuman: DigitalHuman) {
  void router.push(`/chat/${digitalHuman.id}`);
}
</script>

<template>
  <section class="page">
    <div class="eyebrow">ECHO · DIGITAL COMPANIONS</div>
    <h1 class="page-title">选择伙伴</h1>
    <p class="page-subtitle">每个角色拥有独立的人格、声音与长期记忆。</p>

    <van-skeleton v-if="loading" title :row="4" />
    <template v-else>
      <DigitalHumanCard
        v-for="human in digitalHumans"
        :key="human.id"
        :digital-human="human"
        @select="startChat"
      />
      <van-empty v-if="!digitalHumans.length" description="暂无可用角色" />
    </template>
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
</style>
