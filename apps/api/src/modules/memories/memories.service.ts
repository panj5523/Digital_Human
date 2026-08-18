import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import type { CreateMemoryDto } from './dto/create-memory.dto';
import type { UpdateMemoryDto } from './dto/update-memory.dto';

export interface MemoryRecord {
  id: string;
  userId: string;
  category: string;
  content: string;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class MemoriesService {
  private readonly records: MemoryRecord[] = [];

  findAll(userId: string): MemoryRecord[] {
    return this.records
      .filter((memory) => memory.userId === userId)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  findActive(userId: string): MemoryRecord[] {
    return this.findAll(userId).filter((memory) => memory.isActive);
  }

  create(userId: string, payload: CreateMemoryDto): MemoryRecord {
    const now = new Date().toISOString();
    const memory: MemoryRecord = {
      id: randomUUID(),
      userId,
      category: payload.category.trim(),
      content: payload.content.trim(),
      isActive: true,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.records.push(memory);
    return memory;
  }

  update(userId: string, id: string, payload: UpdateMemoryDto): MemoryRecord {
    const memory = this.findOwned(userId, id);
    if (payload.category !== undefined)
      memory.category = payload.category.trim();
    if (payload.content !== undefined) memory.content = payload.content.trim();
    if (payload.isActive !== undefined) memory.isActive = payload.isActive;
    memory.updatedAt = new Date().toISOString();
    return memory;
  }

  remove(userId: string, id: string): void {
    const memory = this.findOwned(userId, id);
    this.records.splice(this.records.indexOf(memory), 1);
  }

  markUsed(memories: MemoryRecord[]): void {
    const now = new Date().toISOString();
    for (const memory of memories) memory.lastUsedAt = now;
  }

  private findOwned(userId: string, id: string): MemoryRecord {
    const memory = this.records.find(
      (item) => item.id === id && item.userId === userId,
    );
    if (!memory) throw new NotFoundException('Memory not found');
    return memory;
  }
}
