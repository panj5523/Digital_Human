import { defineStore } from "pinia";

export const useUserStore = defineStore("user", {
  state: () => ({
    id: null as string | null,
    nickname: "体验用户",
    isMember: false,
    remainingChats: 5,
  }),
  actions: {
    consumeChat() {
      this.remainingChats = Math.max(0, this.remainingChats - 1);
    },
  },
});
