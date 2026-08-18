<script setup lang="ts">
import { computed, ref, watch } from "vue";

import type { DigitalHuman } from "../../../types";
import DigitalHumanFallback from "./DigitalHumanFallback.vue";
import Live2DDigitalHuman from "./Live2DDigitalHuman.vue";
import {
  digitalHumanStateCopy,
  type DigitalHumanState,
} from "../types/digital-human";

const props = defineProps<{
  human: DigitalHuman;
  state: DigitalHumanState;
}>();

const stateLabel = computed(() => digitalHumanStateCopy[props.state]);
const live2dReady = ref(false);
const canTryLive2d = computed(
  () =>
    props.human.renderer.type === "live2d" &&
    Boolean(props.human.renderer.modelUrl),
);

watch(
  () => props.human.id,
  () => {
    live2dReady.value = false;
  },
);
</script>

<template>
  <section
    class="digital-human-stage"
    :data-state="state"
    :aria-label="`${human.name}，${stateLabel}`"
  >
    <div class="stage-light"></div>
    <Live2DDigitalHuman
      v-if="canTryLive2d"
      v-show="live2dReady"
      :model-url="human.renderer.modelUrl!"
      :state="state"
      @ready="live2dReady = true"
      @unavailable="live2dReady = false"
    />
    <DigitalHumanFallback v-if="!live2dReady" :human="human" :state="state" />
    <div class="presence">
      <div class="state-pill"><i></i>{{ stateLabel }}</div>
      <p>{{ human.tagline }}</p>
      <span><van-icon name="audio" /> {{ human.voiceName }}</span>
    </div>
  </section>
</template>

<style scoped>
.digital-human-stage {
  position: relative;
  display: grid;
  min-height: clamp(280px, 38vh, 350px);
  align-content: center;
  overflow: hidden;
  text-align: center;
}
.stage-light {
  position: absolute;
  top: 30px;
  left: 50%;
  width: 270px;
  height: 270px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--human-primary) 18%, transparent),
    transparent 67%
  );
  filter: blur(4px);
}
.presence {
  z-index: 2;
  margin-top: -7px;
}
.presence p {
  margin: 8px 0 4px;
  font-size: 13px;
}
.presence > span {
  color: var(--human-secondary);
  font-size: 11px;
}
.state-pill {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 5px 9px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 99px;
  color: #d8e1e6;
  font-size: 10px;
  background: rgba(8, 19, 28, 0.58);
  backdrop-filter: blur(10px);
}
.state-pill i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--human-secondary);
  box-shadow: 0 0 10px var(--human-secondary);
}
[data-state="thinking"] .state-pill i {
  background: var(--human-primary);
  animation: pulse 0.8s infinite alternate;
}
[data-state="speaking"] .state-pill i {
  animation: pulse 0.35s infinite alternate;
}
[data-state="error"] .state-pill i {
  background: #e86b6b;
  box-shadow: 0 0 10px #e86b6b;
}
@keyframes pulse {
  to {
    opacity: 0.35;
    transform: scale(0.72);
  }
}
</style>
