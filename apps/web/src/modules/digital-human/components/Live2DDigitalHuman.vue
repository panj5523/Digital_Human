<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";

import type { DigitalHumanState } from "../types/digital-human";

const props = defineProps<{ modelUrl: string; state: DigitalHumanState }>();
const emit = defineEmits<{ ready: []; unavailable: [] }>();
const canvas = ref<HTMLCanvasElement>();
let instance:
  | { setState: (state: DigitalHumanState) => void; destroy: () => void }
  | undefined;

onMounted(async () => {
  if (!canvas.value || !window.DigitalHumanLive2D) {
    emit("unavailable");
    return;
  }

  try {
    instance = await window.DigitalHumanLive2D.mount({
      canvas: canvas.value,
      modelUrl: props.modelUrl,
    });
    instance.setState(props.state);
    emit("ready");
  } catch {
    emit("unavailable");
  }
});

watch(
  () => props.state,
  (state) => instance?.setState(state),
);

onBeforeUnmount(() => instance?.destroy());
</script>

<template>
  <canvas ref="canvas" class="live2d-canvas" aria-hidden="true"></canvas>
</template>

<style scoped>
.live2d-canvas {
  display: block;
  width: 100%;
  height: 268px;
}
</style>
