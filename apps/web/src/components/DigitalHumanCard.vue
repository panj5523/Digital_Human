<script setup lang="ts">
import { computed } from "vue";

import type { DigitalHuman } from "../types";

const props = defineProps<{ digitalHuman: DigitalHuman }>();
defineEmits<{ select: [digitalHuman: DigitalHuman] }>();

const themeStyle = computed(() => ({
  "--human-primary": props.digitalHuman.theme.primary,
  "--human-secondary": props.digitalHuman.theme.secondary,
  "--human-glow": props.digitalHuman.theme.glow,
  "--human-portrait": props.digitalHuman.theme.portraitGradient,
}));
</script>

<template>
  <article
    class="human-card glass-card"
    :style="themeStyle"
    @click="$emit('select', digitalHuman)"
  >
    <div class="portrait" aria-hidden="true">
      <span>{{ digitalHuman.name.slice(0, 1) }}</span>
      <i></i>
    </div>
    <div class="human-copy">
      <div class="heading">
        <div>
          <small>{{ digitalHuman.englishName }}</small>
          <h2>{{ digitalHuman.name }}</h2>
        </div>
        <van-tag
          v-if="digitalHuman.isPremium"
          color="rgba(255,255,255,.09)"
          :text-color="digitalHuman.theme.primary"
          >会员</van-tag
        >
      </div>
      <p class="tagline">{{ digitalHuman.tagline }}</p>
      <p class="description">{{ digitalHuman.description }}</p>
      <div class="meta">
        <span><van-icon name="audio" /> {{ digitalHuman.voiceName }}</span>
        <span class="online"><i></i> 可对话</span>
      </div>
      <div class="tags">
        <span v-for="tag in digitalHuman.capabilities" :key="tag">{{
          tag
        }}</span>
      </div>
    </div>
    <van-icon class="arrow" name="arrow" />
  </article>
</template>

<style scoped>
.human-card {
  position: relative;
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
  margin-bottom: 16px;
  padding: 16px;
  overflow: hidden;
  cursor: pointer;
}
.human-card::after {
  position: absolute;
  top: -70px;
  right: -60px;
  width: 170px;
  height: 170px;
  border-radius: 50%;
  background: var(--human-glow);
  filter: blur(48px);
  content: "";
  pointer-events: none;
}
.portrait {
  position: relative;
  display: grid;
  width: 88px;
  height: 118px;
  place-items: center;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--human-primary) 45%, transparent);
  border-radius: 44px 44px 24px 24px;
  background: var(--human-portrait);
  box-shadow: 0 14px 34px var(--human-glow);
}
.portrait span {
  z-index: 1;
  color: rgba(255, 255, 255, 0.88);
  font-family: "Noto Serif SC", serif;
  font-size: 30px;
}
.portrait i {
  position: absolute;
  right: 9px;
  bottom: 9px;
  width: 9px;
  height: 9px;
  border: 2px solid #17222c;
  border-radius: 50%;
  background: var(--human-secondary);
  box-shadow: 0 0 12px var(--human-secondary);
}
.human-copy {
  min-width: 0;
}
.heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.heading small {
  color: var(--human-primary);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.14em;
}
h2,
p {
  margin: 0;
}
h2 {
  margin-top: 2px;
  font-size: 21px;
}
.tagline {
  margin-top: 6px;
  color: #e4e9ed;
  font-size: 13px;
}
.description {
  display: -webkit-box;
  margin-top: 7px;
  overflow: hidden;
  color: var(--echo-muted);
  font-size: 12px;
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.meta {
  display: flex;
  gap: 12px;
  margin-top: 10px;
  color: #b9c4cc;
  font-size: 10px;
}
.online {
  display: inline-flex;
  gap: 5px;
  align-items: center;
}
.online i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--human-secondary);
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 11px;
}
.tags span {
  padding: 4px 7px;
  border-radius: 999px;
  color: #c6d0d7;
  font-size: 10px;
  background: rgba(255, 255, 255, 0.06);
}
.arrow {
  position: absolute;
  right: 14px;
  bottom: 15px;
  color: var(--human-primary);
}
</style>
