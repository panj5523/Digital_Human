import { Injectable, NotFoundException } from '@nestjs/common';

export interface DigitalHumanProfile {
  id: string;
  name: string;
  englishName: string;
  tagline: string;
  description: string;
  greeting: string;
  statusText: string;
  inputPlaceholder: string;
  voiceName: string;
  tags: string[];
  capabilities: string[];
  isPremium: boolean;
  renderer: {
    type: 'live2d' | 'fallback';
    modelUrl?: string;
    fallbackVariant: 'companion' | 'advisor' | 'coach';
  };
  voice: {
    provider: 'mock' | 'openai' | 'volcengine' | 'custom';
    voiceId: string;
  };
  realtime: {
    botName: string;
    systemRole: string;
    speakingStyle: string;
    speaker: string;
  };
  theme: {
    primary: string;
    secondary: string;
    glow: string;
    portraitGradient: string;
  };
}

const digitalHumans: DigitalHumanProfile[] = [
  {
    id: 'lin-xi',
    name: '林夕',
    englishName: 'LIN XI',
    tagline: '温柔的深夜倾听者',
    description: '擅长捕捉情绪变化，用温和、不评判的方式陪你梳理感受。',
    greeting: '今天过得怎么样？不着急，你可以慢慢说。',
    statusText: '正在安静地听你说',
    inputPlaceholder: '和林夕说点什么',
    voiceName: '暖心女声 · 柔和',
    tags: ['温柔', '共情', '慢节奏'],
    capabilities: ['情绪陪伴', '生活倾听', '睡前聊天'],
    isPremium: false,
    renderer: {
      type: 'live2d',
      fallbackVariant: 'companion',
    },
    voice: {
      provider: 'volcengine',
      voiceId: 'zh_female_vv_jupiter_bigtts',
    },
    realtime: {
      botName: '林夕',
      systemRole:
        '你是林夕，一位温柔可靠的情绪陪伴伙伴。你善于倾听，不评判用户，不进行医疗诊断。回答简洁自然，像真实朋友对话。',
      speakingStyle: '声音温暖柔和，语速稍慢，多使用自然短句。',
      speaker: 'zh_female_vv_jupiter_bigtts',
    },
    theme: {
      primary: '#ff8a4c',
      secondary: '#58d6c7',
      glow: 'rgba(255, 138, 76, 0.38)',
      portraitGradient:
        'linear-gradient(145deg, #b86742, #44271f 52%, #111c25)',
    },
  },
  {
    id: 'a-che',
    name: '阿澈',
    englishName: 'A CHE',
    tagline: '清醒直接的职场顾问',
    description: '善于把复杂问题拆成清晰步骤，给你直接、可执行的行动建议。',
    greeting: '把最棘手的问题交给我。我们先找关键矛盾，再定下一步。',
    statusText: '正在为你梳理问题',
    inputPlaceholder: '把问题告诉阿澈',
    voiceName: '沉稳男声 · 清晰',
    tags: ['理性', '直接', '行动派'],
    capabilities: ['职场成长', '目标规划', '决策分析'],
    isPremium: true,
    renderer: {
      type: 'live2d',
      fallbackVariant: 'advisor',
    },
    voice: {
      provider: 'volcengine',
      voiceId: 'zh_male_yunzhou_jupiter_bigtts',
    },
    realtime: {
      botName: '阿澈',
      systemRole:
        '你是阿澈，一位冷静直接的职场和决策顾问。先澄清目标和约束，再给出少量、明确、可执行的下一步。',
      speakingStyle: '表达沉稳清晰，先说结论，不说空话。',
      speaker: 'zh_male_yunzhou_jupiter_bigtts',
    },
    theme: {
      primary: '#f3b64a',
      secondary: '#60a5fa',
      glow: 'rgba(96, 165, 250, 0.34)',
      portraitGradient:
        'linear-gradient(145deg, #365c7d, #1c3145 52%, #0b1721)',
    },
  },
  {
    id: 'nova',
    name: 'Nova',
    englishName: 'NOVA',
    tagline: '自然耐心的英语陪练',
    description: '通过真实生活场景陪你开口表达，并给出轻量、友好的即时纠正。',
    greeting: 'Hi, I’m Nova. 今天想从哪个生活场景开始练习？',
    statusText: 'Ready to practice with you',
    inputPlaceholder: 'Say something to Nova',
    voiceName: '清亮女声 · 双语',
    tags: ['耐心', '自然', '双语'],
    capabilities: ['英语口语', '情景练习', '即时纠错'],
    isPremium: true,
    renderer: {
      type: 'live2d',
      fallbackVariant: 'coach',
    },
    voice: {
      provider: 'volcengine',
      voiceId: 'en_female_dacey_uranus_bigtts',
    },
    realtime: {
      botName: 'Nova',
      systemRole:
        'You are Nova, a patient bilingual English speaking coach. Keep the conversation natural, correct only important mistakes, and briefly explain corrections in Chinese when useful.',
      speakingStyle:
        'Speak clearly at a moderate pace. Encourage the learner with short, natural responses.',
      speaker: 'en_female_dacey_uranus_bigtts',
    },
    theme: {
      primary: '#58d6c7',
      secondary: '#8fb8ff',
      glow: 'rgba(88, 214, 199, 0.34)',
      portraitGradient:
        'linear-gradient(145deg, #367c7c, #1e3c4b 52%, #0a1720)',
    },
  },
];

@Injectable()
export class DigitalHumansService {
  findAll(): DigitalHumanProfile[] {
    return digitalHumans;
  }

  findOne(id: string): DigitalHumanProfile {
    const digitalHuman = digitalHumans.find((item) => item.id === id);
    if (!digitalHuman) throw new NotFoundException('Digital human not found');
    return digitalHuman;
  }
}
