<script setup lang="ts">
import type { DigitalHuman } from "../../../types";
import type { DigitalHumanState } from "../types/digital-human";

defineProps<{
  human: DigitalHuman;
  state: DigitalHumanState;
}>();
</script>

<template>
  <div
    class="fallback-human"
    :class="[`is-${state}`, `variant-${human.renderer.fallbackVariant}`]"
    aria-hidden="true"
  >
    <div class="orbit orbit-one"></div>
    <div class="orbit orbit-two"></div>
    <div class="body">
      <div class="shoulders"></div>
      <div class="neck"></div>
      <div class="head">
        <div class="ear left"></div>
        <div class="ear right"></div>
        <div class="hair hair-back"></div>
        <div class="face">
          <div class="brow left"></div>
          <div class="brow right"></div>
          <div class="eye left"></div>
          <div class="eye right"></div>
          <div class="nose"></div>
          <div class="mouth"></div>
        </div>
        <div class="hair hair-front"></div>
        <div class="coach-mark"></div>
      </div>
    </div>
    <div v-if="state === 'thinking'" class="thought-dots">
      <i></i><i></i><i></i>
    </div>
    <div v-if="state === 'speaking'" class="voice-bars">
      <i></i><i></i><i></i><i></i><i></i>
    </div>
  </div>
</template>

<style scoped>
.fallback-human {
  --skin: #e0ad90;
  --hair: #292128;
  --garment: #874d3b;
  position: relative;
  width: 244px;
  height: 258px;
  margin: 0 auto;
  filter: drop-shadow(0 26px 28px rgba(0, 0, 0, 0.3));
}
.variant-advisor {
  --skin: #d5a07e;
  --hair: #18212a;
  --garment: #244b68;
}
.variant-coach {
  --skin: #c98e70;
  --hair: #d8e7e4;
  --garment: #17666b;
}
.orbit {
  position: absolute;
  inset: 18px 10px 10px;
  border: 1px solid color-mix(in srgb, var(--human-primary) 38%, transparent);
  border-radius: 50%;
  opacity: 0.7;
  animation: orbit 12s linear infinite;
}
.orbit-two {
  inset: 38px 30px 30px;
  border-style: dashed;
  animation-direction: reverse;
  animation-duration: 18s;
}
.body {
  position: absolute;
  inset: 5px 32px 0;
  animation: breathe 4.2s ease-in-out infinite;
  transform-origin: 50% 100%;
}
.shoulders {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 180px;
  height: 96px;
  border-radius: 82px 82px 20px 20px;
  background: linear-gradient(
    125deg,
    color-mix(in srgb, var(--garment) 80%, white),
    var(--garment) 55%,
    #101d26
  );
  box-shadow: inset 0 1px rgba(255, 255, 255, 0.14);
}
.neck {
  position: absolute;
  z-index: 2;
  bottom: 78px;
  left: 73px;
  width: 36px;
  height: 42px;
  border-radius: 0 0 16px 16px;
  background: var(--skin);
}
.head {
  position: absolute;
  z-index: 3;
  top: 12px;
  left: 43px;
  width: 96px;
  height: 126px;
}
.face {
  position: absolute;
  z-index: 3;
  inset: 18px 8px 8px;
  overflow: hidden;
  border-radius: 42% 42% 48% 48%;
  background: linear-gradient(
    120deg,
    color-mix(in srgb, var(--skin) 82%, white),
    var(--skin)
  );
  box-shadow: inset -10px -4px 18px rgba(93, 43, 32, 0.12);
}
.hair {
  position: absolute;
  background: var(--hair);
}
.hair-back {
  inset: 4px 0 2px;
  border-radius: 48px 48px 38px 38px;
}
.hair-front {
  z-index: 5;
  top: 6px;
  left: 4px;
  width: 89px;
  height: 50px;
  border-radius: 50px 50px 58% 14%;
  clip-path: polygon(0 0, 100% 0, 100% 70%, 72% 48%, 56% 78%, 33% 48%, 0 78%);
}
.ear {
  position: absolute;
  z-index: 2;
  top: 62px;
  width: 15px;
  height: 24px;
  border-radius: 50%;
  background: var(--skin);
}
.ear.left {
  left: 1px;
}
.ear.right {
  right: 1px;
}
.eye {
  position: absolute;
  z-index: 2;
  top: 42px;
  width: 15px;
  height: 7px;
  border-bottom: 2px solid #302625;
  border-radius: 50%;
  animation: blink 5.6s infinite;
}
.eye.left {
  left: 16px;
}
.eye.right {
  right: 16px;
}
.brow {
  position: absolute;
  top: 34px;
  width: 16px;
  height: 4px;
  border-top: 2px solid color-mix(in srgb, var(--hair) 70%, transparent);
  border-radius: 50%;
}
.brow.left {
  left: 15px;
}
.brow.right {
  right: 15px;
}
.nose {
  position: absolute;
  top: 49px;
  left: 39px;
  width: 5px;
  height: 13px;
  border-right: 1px solid rgba(77, 43, 35, 0.35);
  border-bottom: 1px solid rgba(77, 43, 35, 0.2);
  border-radius: 50%;
}
.mouth {
  position: absolute;
  top: 70px;
  left: 33px;
  width: 17px;
  height: 6px;
  border-bottom: 2px solid #985c58;
  border-radius: 50%;
}
.is-speaking .mouth {
  border: 0;
  border-radius: 50%;
  background: #713f44;
  animation: speak 0.34s ease-in-out infinite alternate;
}
.is-listening .body {
  animation-duration: 2.8s;
  transform: rotate(-1.5deg);
}
.is-thinking .body {
  transform: rotate(2deg) translateY(2px);
}
.is-greeting .body {
  animation: greet 1.2s ease-in-out 2;
}
.variant-advisor .hair-front {
  height: 40px;
  clip-path: polygon(0 0, 100% 0, 100% 75%, 70% 58%, 42% 75%, 0 58%);
}
.variant-advisor .face {
  border-radius: 40% 40% 42% 42%;
}
.variant-advisor .shoulders {
  border-radius: 56px 56px 18px 18px;
}
.variant-coach .hair-back {
  box-shadow:
    -12px 34px 0 -3px var(--hair),
    12px 34px 0 -3px var(--hair);
}
.variant-coach .hair-front {
  clip-path: polygon(0 0, 100% 0, 94% 74%, 62% 44%, 42% 75%, 0 53%);
}
.coach-mark {
  display: none;
}
.variant-coach .coach-mark {
  display: block;
  position: absolute;
  z-index: 7;
  top: 67px;
  right: -7px;
  width: 21px;
  height: 21px;
  border: 2px solid var(--human-secondary);
  border-left-color: transparent;
  border-radius: 50%;
  box-shadow: 0 0 12px var(--human-secondary);
}
.thought-dots,
.voice-bars {
  position: absolute;
  z-index: 10;
  top: 53px;
  right: 0;
  display: flex;
  gap: 4px;
  align-items: center;
  padding: 8px 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  background: rgba(8, 19, 28, 0.72);
  backdrop-filter: blur(8px);
}
.thought-dots i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--human-primary);
  animation: dots 1s infinite alternate;
}
.thought-dots i:nth-child(2),
.voice-bars i:nth-child(2) {
  animation-delay: 0.15s;
}
.thought-dots i:nth-child(3),
.voice-bars i:nth-child(4) {
  animation-delay: 0.3s;
}
.voice-bars i {
  width: 3px;
  height: 14px;
  border-radius: 3px;
  background: var(--human-secondary);
  animation: bars 0.5s ease-in-out infinite alternate;
}
.voice-bars i:nth-child(3) {
  height: 20px;
  animation-delay: 0.22s;
}
.voice-bars i:nth-child(5) {
  animation-delay: 0.08s;
}
@keyframes breathe {
  50% {
    transform: scale(1.012) translateY(-3px);
  }
}
@keyframes blink {
  0%,
  46%,
  50%,
  100% {
    transform: scaleY(1);
  }
  48% {
    transform: scaleY(0.08);
  }
}
@keyframes speak {
  from {
    height: 4px;
    transform: scaleX(0.8);
  }
  to {
    height: 10px;
    transform: scaleX(1.1);
  }
}
@keyframes greet {
  50% {
    transform: rotate(-2deg) translateY(-5px);
  }
}
@keyframes orbit {
  to {
    transform: rotate(360deg);
  }
}
@keyframes dots {
  to {
    transform: translateY(-4px);
    opacity: 0.45;
  }
}
@keyframes bars {
  to {
    transform: scaleY(0.35);
    opacity: 0.55;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fallback-human *,
  .fallback-human::before {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}
</style>
