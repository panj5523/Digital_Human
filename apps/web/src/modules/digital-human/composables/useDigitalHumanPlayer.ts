import { onBeforeUnmount, ref } from "vue";

import type { DigitalHumanState } from "../types/digital-human";

export function useDigitalHumanPlayer() {
  const state = ref<DigitalHumanState>("loading");
  let settleTimer: ReturnType<typeof setTimeout> | undefined;

  function transition(nextState: DigitalHumanState) {
    if (settleTimer) clearTimeout(settleTimer);
    state.value = nextState;
  }

  function settle(delay = 700) {
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      state.value = "idle";
    }, delay);
  }

  function greet() {
    transition("greeting");
    settle(2400);
  }

  onBeforeUnmount(() => {
    if (settleTimer) clearTimeout(settleTimer);
  });

  return { state, transition, settle, greet };
}
