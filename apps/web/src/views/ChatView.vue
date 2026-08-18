<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { showToast } from "vant";

import { getConversationMessages, streamChatMessage } from "../api/chat";
import { getDigitalHuman } from "../api/digitalHumans";
import { getRealtimeVoiceStatus } from "../api/realtimeVoice";
import DigitalHumanStage from "../modules/digital-human/components/DigitalHumanStage.vue";
import { useDigitalHumanPlayer } from "../modules/digital-human/composables/useDigitalHumanPlayer";
import { useRealtimeVoice } from "../modules/digital-human/composables/useRealtimeVoice";
import { useUserStore } from "../stores/user";
import type { ChatMessage, DigitalHuman } from "../types";

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const input = ref("");
const sending = ref(false);
const loading = ref(true);
const loadError = ref(false);
const list = ref<HTMLElement>();
const digitalHuman = ref<DigitalHuman>();
const conversationId = ref<string>(crypto.randomUUID());
const messages = ref<ChatMessage[]>([]);
let chatStorageKey = "";
const realtimeConfigured = ref(false);
const realtimeStatusLoaded = ref(false);
let voiceUserMessage: ChatMessage | undefined;
let voiceAssistantMessage: ChatMessage | undefined;
const {
  state: humanState,
  transition,
  settle,
  greet,
} = useDigitalHumanPlayer();

const voice = useRealtimeVoice({
  onState: transition,
  onTranscript(content, isInterim) {
    if (!voiceUserMessage) {
      voiceUserMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content,
        status: isInterim ? "streaming" : "completed",
      };
      messages.value.push(voiceUserMessage);
    } else {
      voiceUserMessage.content = content;
      voiceUserMessage.status = isInterim ? "streaming" : "completed";
    }
    scrollMessages();
  },
  onAssistantText(content) {
    if (!voiceAssistantMessage) {
      voiceAssistantMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content,
        status: "streaming",
      };
      messages.value.push(voiceAssistantMessage);
    } else if (content.startsWith(voiceAssistantMessage.content)) {
      voiceAssistantMessage.content = content;
    } else {
      voiceAssistantMessage.content += content;
    }
    scrollMessages();
  },
  onTurnEnded() {
    if (voiceUserMessage) voiceUserMessage.status = "completed";
    if (voiceAssistantMessage) voiceAssistantMessage.status = "completed";
    if (voiceAssistantMessage) userStore.consumeChat();
    voiceUserMessage = undefined;
    voiceAssistantMessage = undefined;
  },
  onError(message) {
    showToast(message);
  },
});

const themeStyle = computed(() => ({
  "--human-primary": digitalHuman.value?.theme.primary ?? "#ff8a4c",
  "--human-secondary": digitalHuman.value?.theme.secondary ?? "#58d6c7",
  "--human-glow": digitalHuman.value?.theme.glow ?? "rgba(255, 138, 76, .35)",
  "--human-portrait":
    digitalHuman.value?.theme.portraitGradient ??
    "linear-gradient(145deg, #7e3e2a, #161f27)",
}));

function restoreChat(id: string, greeting: string) {
  chatStorageKey = `digital-human-chat:${userStore.id ?? "demo-user"}:${id}`;
  try {
    const raw = localStorage.getItem(chatStorageKey);
    if (raw) {
      const saved = JSON.parse(raw) as {
        conversationId?: string;
        messages?: ChatMessage[];
      };
      if (
        saved.conversationId &&
        Array.isArray(saved.messages) &&
        saved.messages.every(
          (item) =>
            item &&
            (item.role === "user" || item.role === "assistant") &&
            typeof item.content === "string",
        )
      ) {
        conversationId.value = saved.conversationId;
        messages.value = saved.messages
          .filter((item) => item.content.trim())
          .map((item) => ({
            ...item,
            status:
              item.status === "streaming" || item.status === "sending"
                ? "completed"
                : item.status,
          }));
        return;
      }
    }
  } catch {
    localStorage.removeItem(chatStorageKey);
  }

  conversationId.value = crypto.randomUUID();
  messages.value = [
    {
      id: `welcome-${id}`,
      role: "assistant",
      content: greeting,
      status: "completed",
    },
  ];
}

async function restoreServerChat(id: string, greeting: string) {
  const serverMessages = await getConversationMessages(conversationId.value);
  if (!serverMessages.length) return;
  const localMessages = messages.value.filter(
    (message) => message.id !== `welcome-${id}`,
  );
  if (localMessages.length > serverMessages.length) return;
  messages.value = [
    {
      id: `welcome-${id}`,
      role: "assistant",
      content: greeting,
      status: "completed",
    },
    ...serverMessages.map((message) => ({
      ...message,
      status:
        message.status === "streaming" || message.status === "sending"
          ? "failed"
          : message.status,
    })),
  ];
}

function persistChat() {
  if (!chatStorageKey) return;
  try {
    localStorage.setItem(
      chatStorageKey,
      JSON.stringify({
        conversationId: conversationId.value,
        messages: messages.value,
        updatedAt: new Date().toISOString(),
      }),
    );
  } catch {
    // Ignore storage quota and private-mode failures; chat can continue in memory.
  }
}

watch(messages, persistChat, { deep: true });
watch(conversationId, persistChat);
window.addEventListener("pagehide", persistChat);
onBeforeUnmount(() => window.removeEventListener("pagehide", persistChat));

watch(
  () => String(route.params.digitalHumanId ?? "lin-xi"),
  async (id) => {
    voice.disconnect();
    loading.value = true;
    loadError.value = false;
    transition("loading");
    try {
      digitalHuman.value = await getDigitalHuman(id);
      restoreChat(id, digitalHuman.value.greeting);
      await restoreServerChat(id, digitalHuman.value.greeting).catch(() => {
        // The local cache remains usable while the API or database recovers.
      });
      greet();
    } catch {
      loadError.value = true;
      digitalHuman.value = undefined;
      transition("error");
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

void getRealtimeVoiceStatus()
  .then((status) => {
    realtimeConfigured.value = status.configured;
  })
  .catch(() => {
    realtimeConfigured.value = false;
  })
  .finally(() => {
    realtimeStatusLoaded.value = true;
  });

function scrollMessages() {
  void nextTick(() =>
    list.value?.scrollTo({
      top: list.value.scrollHeight,
      behavior: "smooth",
    }),
  );
}

async function sendMessage() {
  const content = input.value.trim();
  if (!content || sending.value || !digitalHuman.value) return;
  input.value = "";
  sending.value = true;
  transition("thinking");
  messages.value.push({
    id: crypto.randomUUID(),
    role: "user",
    content,
    status: "completed",
  });
  const assistant: ChatMessage = {
    id: crypto.randomUUID(),
    role: "assistant",
    content: "",
    status: "streaming",
  };
  messages.value.push(assistant);
  let receivedFirstChunk = false;

  try {
    await streamChatMessage(
      {
        conversationId: conversationId.value,
        digitalHumanId: digitalHuman.value.id,
        message: content,
      },
      (chunk) => {
        if (!receivedFirstChunk) {
          receivedFirstChunk = true;
          transition("speaking");
        }
        assistant.content += chunk;
        scrollMessages();
      },
    );
    assistant.status = "completed";
    userStore.consumeChat();
    settle(900);
  } catch {
    assistant.status = "failed";
    assistant.content ||= "这次连接没有成功，请再试一次。";
    transition("error");
    showToast("对话连接失败");
  } finally {
    sending.value = false;
  }
}

function startListening() {
  if (!sending.value) transition("listening");
}

function stopListening() {
  if (!sending.value) settle(250);
}

async function toggleVoice() {
  if (voice.active.value || voice.connecting.value) {
    voice.disconnect();
    settle(200);
    return;
  }
  if (!realtimeConfigured.value) {
    showToast(
      realtimeStatusLoaded.value
        ? "请先在后端配置火山实时语音环境变量"
        : "正在检查实时语音配置",
    );
    return;
  }
  if (!digitalHuman.value) return;
  try {
    await voice.connect(digitalHuman.value.id, conversationId.value);
  } catch {
    settle(500);
  }
}
</script>

<template>
  <section class="chat-page" :style="themeStyle">
    <header>
      <button class="icon-button" aria-label="返回" @click="router.back()">
        <van-icon name="arrow-left" size="22" />
      </button>
      <div v-if="digitalHuman" class="identity">
        <strong>{{ digitalHuman.name }}</strong>
        <small><i></i>{{ digitalHuman.statusText }}</small>
      </div>
      <div v-else></div>
      <button class="icon-button" aria-label="更多">
        <van-icon name="ellipsis" size="22" />
      </button>
    </header>

    <div v-if="loading" class="state-panel">
      <van-loading color="#ff8a4c">正在唤醒数字人</van-loading>
    </div>
    <div v-else-if="loadError" class="state-panel">
      <van-empty description="没有找到这个数字人">
        <van-button round color="#ff8a4c" @click="router.replace('/')"
          >返回伙伴列表</van-button
        >
      </van-empty>
    </div>

    <template v-else-if="digitalHuman">
      <DigitalHumanStage :human="digitalHuman" :state="humanState" />

      <div class="capabilities">
        <span
          v-for="capability in digitalHuman.capabilities"
          :key="capability"
          >{{ capability }}</span
        >
      </div>

      <div ref="list" class="messages">
        <div
          v-for="message in messages"
          :key="message.id"
          class="message"
          :class="[message.role, message.status]"
        >
          {{ message.content }}
          <van-loading
            v-if="message.status === 'streaming' && !message.content"
            size="14"
          />
        </div>
      </div>

      <form class="composer" @submit.prevent="sendMessage">
        <van-field
          v-model="input"
          type="textarea"
          :autosize="true"
          :placeholder="digitalHuman.inputPlaceholder"
          :disabled="sending || voice.active.value || voice.connecting.value"
          @focus="startListening"
          @blur="stopListening"
          @keydown.enter.exact.prevent="sendMessage"
        />
        <button
          type="button"
          class="voice-button"
          :class="{ active: voice.active.value }"
          :aria-label="
            voice.active.value ? '结束实时语音对话' : '开始实时语音对话'
          "
          @click="toggleVoice"
        >
          <van-loading v-if="voice.connecting.value" size="18" />
          <van-icon v-else name="audio" size="21" />
        </button>
        <button
          type="submit"
          :disabled="
            sending ||
            voice.active.value ||
            voice.connecting.value ||
            !input.trim()
          "
          aria-label="发送消息"
        >
          <van-icon name="guide-o" size="22" />
        </button>
      </form>
    </template>
  </section>
</template>

<style scoped>
.chat-page {
  display: grid;
  grid-template-rows: auto minmax(280px, 38vh) auto minmax(0, 1fr) auto;
  width: min(100%, 520px);
  height: 100dvh;
  min-height: 100vh;
  max-height: 100dvh;
  margin: 0 auto;
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 24%, var(--human-glow), transparent 34%),
    linear-gradient(#18232b, #08131c 52%);
}
header {
  z-index: 2;
  display: grid;
  grid-template-columns: 42px 1fr 42px;
  align-items: center;
  padding: 14px 16px;
  text-align: center;
}
.icon-button {
  display: grid;
  width: 40px;
  height: 40px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 50%;
  color: var(--echo-text);
  background: rgba(255, 255, 255, 0.05);
}
.identity {
  display: grid;
  gap: 3px;
}
.identity strong {
  font-size: 17px;
}
.identity small {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  justify-content: center;
  color: var(--echo-muted);
  font-size: 11px;
}
.identity i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--human-secondary);
  box-shadow: 0 0 10px var(--human-secondary);
}
.state-panel {
  display: grid;
  min-height: calc(100vh - 68px);
  grid-column: 1;
  grid-row: 2 / -1;
  place-items: center;
}
.capabilities {
  display: flex;
  gap: 7px;
  padding: 4px 20px 12px;
  overflow-x: auto;
  scrollbar-width: none;
}
.capabilities span {
  flex: none;
  padding: 6px 10px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 999px;
  color: #c2cdd5;
  font-size: 10px;
  background: rgba(255, 255, 255, 0.04);
}
.messages {
  min-height: 0;
  overflow: auto;
  padding: 10px 20px 18px;
}
.message {
  width: fit-content;
  max-width: 82%;
  margin-bottom: 12px;
  padding: 11px 14px;
  border-radius: 16px;
  line-height: 1.5;
}
.message.assistant {
  border: 1px solid rgba(255, 255, 255, 0.05);
  background: rgba(255, 255, 255, 0.09);
}
.message.user {
  margin-left: auto;
  background: color-mix(in srgb, var(--human-secondary) 48%, #10242c);
}
.message.failed {
  border-color: #9e4949;
}
.composer {
  display: grid;
  grid-template-columns: 1fr 44px 48px;
  gap: 10px;
  align-items: center;
  padding: 12px 16px max(12px, env(safe-area-inset-bottom));
  background: rgba(8, 19, 28, 0.94);
  backdrop-filter: blur(18px);
}
.composer :deep(.van-cell) {
  min-height: 46px;
  max-height: 112px;
  padding: 11px 15px;
  overflow-y: auto;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 23px;
  background: rgba(255, 255, 255, 0.08);
}
.composer :deep(.van-field__control) {
  line-height: 22px;
  resize: none;
}
.composer button {
  display: grid;
  width: 48px;
  height: 48px;
  min-height: 48px;
  padding: 0;
  place-items: center;
  align-self: center;
  border: 0;
  border-radius: 50%;
  color: #082521;
  background: var(--human-secondary);
  box-shadow: 0 0 24px var(--human-glow);
}
.composer button:disabled {
  opacity: 0.45;
}
.composer .voice-button {
  width: 44px;
  height: 44px;
  min-height: 44px;
  color: var(--human-secondary);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}
.composer .voice-button.active {
  color: #fff4ee;
  background: var(--human-primary);
  box-shadow: 0 0 24px var(--human-glow);
  animation: voice-pulse 1.1s ease-in-out infinite alternate;
}
@keyframes voice-pulse {
  to {
    transform: scale(0.94);
    opacity: 0.82;
  }
}
</style>
