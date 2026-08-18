<script setup lang="ts">
import { onMounted, ref } from "vue";
import { showConfirmDialog, showToast } from "vant";
import { useRouter } from "vue-router";

import {
  createMemory,
  deleteMemory,
  getMemories,
  updateMemory,
} from "../api/memories";
import type { MemoryItem } from "../types";

const router = useRouter();
const loading = ref(true);
const saving = ref(false);
const memories = ref<MemoryItem[]>([]);
const category = ref("个人信息");
const content = ref("");
const editingId = ref<string>();
const editingCategory = ref("");
const editingContent = ref("");

async function loadMemories() {
  loading.value = true;
  try {
    memories.value = await getMemories();
  } catch {
    showToast("记忆列表加载失败");
  } finally {
    loading.value = false;
  }
}

async function addMemory() {
  if (!category.value.trim() || !content.value.trim()) {
    showToast("请填写分类和记忆内容");
    return;
  }
  saving.value = true;
  try {
    const memory = await createMemory({
      category: category.value.trim(),
      content: content.value.trim(),
    });
    memories.value.unshift(memory);
    content.value = "";
    showToast("记忆已添加，下次对话自动生效");
  } catch {
    showToast("添加失败，请稍后再试");
  } finally {
    saving.value = false;
  }
}

function startEdit(memory: MemoryItem) {
  editingId.value = memory.id;
  editingCategory.value = memory.category;
  editingContent.value = memory.content;
}

async function saveEdit(memory: MemoryItem) {
  if (!editingCategory.value.trim() || !editingContent.value.trim()) {
    showToast("内容不能为空");
    return;
  }
  try {
    const updated = await updateMemory(memory.id, {
      category: editingCategory.value.trim(),
      content: editingContent.value.trim(),
    });
    Object.assign(memory, updated);
    editingId.value = undefined;
    showToast("记忆已更新");
  } catch {
    showToast("更新失败");
  }
}

async function toggleMemory(memory: MemoryItem, isActive: boolean) {
  try {
    const updated = await updateMemory(memory.id, { isActive });
    Object.assign(memory, updated);
  } catch {
    showToast("状态更新失败");
  }
}

async function removeMemory(memory: MemoryItem) {
  try {
    await showConfirmDialog({
      title: "删除这条记忆？",
      message: "删除后，AI 将不再读取这条信息。",
      confirmButtonColor: "#ff8a4c",
    });
    await deleteMemory(memory.id);
    memories.value = memories.value.filter((item) => item.id !== memory.id);
    showToast("记忆已删除");
  } catch {
    // Closing the confirmation dialog is not an error.
  }
}

onMounted(loadMemories);
</script>

<template>
  <section class="subpage">
    <header class="subpage-header">
      <button aria-label="返回" @click="router.back()">
        <van-icon name="arrow-left" size="22" />
      </button>
      <div>
        <small>LONG-TERM CONTEXT</small>
        <h1>记忆管理</h1>
      </div>
      <span></span>
    </header>

    <div class="intro">
      <van-icon name="records-o" />
      <div>
        <strong>让陪伴更懂你</strong>
        <p>你主动保存的信息，会在每次对话前自动提供给 AI。</p>
      </div>
    </div>

    <form class="memory-form glass-card" @submit.prevent="addMemory">
      <van-field
        v-model="category"
        label="分类"
        maxlength="30"
        placeholder="例如：个人信息"
      />
      <van-field
        v-model="content"
        type="textarea"
        rows="3"
        maxlength="500"
        show-word-limit
        placeholder="写下希望 AI 长期了解的信息"
      />
      <button class="primary-button" :disabled="saving" type="submit">
        {{ saving ? "正在保存…" : "添加到记忆" }}
      </button>
    </form>

    <div class="section-heading">
      <strong>我的记忆</strong><span>{{ memories.length }} 条</span>
    </div>
    <van-loading v-if="loading" class="loading" color="#ff8a4c" />
    <van-empty v-else-if="!memories.length" description="还没有保存记忆" />
    <article
      v-for="memory in memories"
      v-else
      :key="memory.id"
      class="memory-card glass-card"
      :class="{ inactive: !memory.isActive }"
    >
      <template v-if="editingId === memory.id">
        <van-field v-model="editingCategory" maxlength="30" />
        <van-field
          v-model="editingContent"
          type="textarea"
          rows="3"
          maxlength="500"
        />
        <div class="actions">
          <button @click="editingId = undefined">取消</button
          ><button class="accent" @click="saveEdit(memory)">保存</button>
        </div>
      </template>
      <template v-else>
        <div class="memory-top">
          <span>{{ memory.category }}</span
          ><van-switch
            :model-value="memory.isActive"
            size="20"
            active-color="#58d6c7"
            @update:model-value="toggleMemory(memory, $event)"
          />
        </div>
        <p>{{ memory.content }}</p>
        <div class="actions">
          <small>{{ memory.isActive ? "对话前自动读取" : "已停用" }}</small
          ><button @click="startEdit(memory)">编辑</button
          ><button class="danger" @click="removeMemory(memory)">删除</button>
        </div>
      </template>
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
    circle at 90% 8%,
    rgba(255, 138, 76, 0.16),
    transparent 28%
  );
}
.subpage-header {
  display: grid;
  grid-template-columns: 42px 1fr 42px;
  align-items: center;
  padding: 14px 0 20px;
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
  color: var(--echo-amber);
  font-size: 8px;
  letter-spacing: 0.16em;
}
.intro {
  display: flex;
  gap: 14px;
  margin: 4px 0 18px;
  align-items: center;
}
.intro > i {
  display: grid;
  width: 48px;
  height: 48px;
  flex: none;
  place-items: center;
  border-radius: 16px;
  color: var(--echo-amber);
  font-size: 25px;
  background: rgba(255, 138, 76, 0.12);
}
.intro p {
  margin: 5px 0 0;
  color: var(--echo-muted);
  font-size: 12px;
  line-height: 1.5;
}
.memory-form {
  padding: 10px;
}
.memory-form :deep(.van-cell),
.memory-card :deep(.van-cell) {
  color: var(--echo-text);
  background: transparent;
}
.memory-form :deep(.van-field__label) {
  color: var(--echo-muted);
}
.memory-form .primary-button {
  margin-top: 8px;
}
.section-heading {
  display: flex;
  margin: 24px 2px 12px;
  align-items: center;
  justify-content: space-between;
}
.section-heading span {
  color: var(--echo-muted);
  font-size: 12px;
}
.loading {
  display: block;
  margin: 50px auto;
  text-align: center;
}
.memory-card {
  margin-bottom: 12px;
  padding: 16px;
  transition: opacity 0.2s;
}
.memory-card.inactive {
  opacity: 0.56;
}
.memory-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.memory-top > span {
  padding: 4px 8px;
  border-radius: 99px;
  color: var(--human-primary, #ff9a62);
  font-size: 10px;
  background: rgba(255, 138, 76, 0.11);
}
.memory-card > p {
  margin: 13px 0 15px;
  line-height: 1.65;
}
.actions {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: flex-end;
}
.actions small {
  margin-right: auto;
  color: var(--echo-muted);
}
.actions button {
  padding: 6px 10px;
  border: 0;
  border-radius: 9px;
  color: #cbd5dc;
  background: rgba(255, 255, 255, 0.07);
}
.actions .accent {
  color: #082521;
  background: var(--echo-mint);
}
.actions .danger {
  color: #e9938c;
}
</style>
