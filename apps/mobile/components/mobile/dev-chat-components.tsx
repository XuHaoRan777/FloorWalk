import type { ComponentType, ReactNode } from 'react';
import { View } from 'react-native';
import type { ChatMessage } from '@libs/shared';
import { ChatMessageRow } from './chat-message-row';

type SectionProps = {
  id: string;
  title: string;
  layout?: 'row' | 'column';
  children: ReactNode;
};

// FW-057 T01 聊天气泡在对照页 `app/dev-components.tsx` 的样张，状态以代码实际有的为准：
// 自己发的（店长）、对方发的、管理员回复（对方为商家管理员）、长消息、图片消息。
// 稿 248:21「发送中」/248:26「发送失败」是消息列表里的占位气泡，代码里发送中只禁用「发送」、
// 失败只出错误横幅并保留草稿，没有这两种气泡（见 FW-057 plan 待定）。文字照帧 432:681 / 432:892 / 432:737。
// 图片用合成色块图（mobile-design.md「应用、测试和取证使用合成照片」）。
const specimenImage =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAQCAIAAACDRijCAAAAg0lEQVR42mM8sSqKgYGBgYGhdoMuMwMrMwNrbcBJiEj/Bm+ISHbAaohIJUxNI0xNN0wNEwOVwOAziLGnqQfCMtT4DfHtyRu/ISLOGpIQke037kJEdGFqzsLU2MPUDOMwYrHROIeUjhiYGRhqA6AiHRu8ISLZMJFKmJpGDDWj6WhEpyMAKrAymb94yP4AAAAASUVORK5CYII=';
const base = {
  inspectionId: '00000000-0000-4000-8000-000000000057',
  imageUrl: null,
} as const;
const specimens: { id: string; own: boolean; message: ChatMessage }[] = [
  {
    id: 'own',
    own: true,
    message: {
      ...base,
      id: '00000000-0000-4000-8000-000000000001',
      seq: '1',
      authorId: '00000000-0000-4000-8000-0000000000a1',
      displayName: '陈晓宁',
      role: 'store_manager',
      body: '冷柜第二层饮料已经补齐，我先提交正面照片。',
      createdAt: '2026-11-24T06:42:00.000Z',
    },
  },
  {
    id: 'other',
    own: false,
    message: {
      ...base,
      id: '00000000-0000-4000-8000-000000000002',
      seq: '2',
      authorId: '00000000-0000-4000-8000-0000000000b1',
      displayName: '周雨晴',
      role: 'store_manager',
      body: '仓储通道旁的货箱已移入库房。',
      createdAt: '2026-11-24T06:58:00.000Z',
    },
  },
  {
    id: 'admin',
    own: false,
    message: {
      ...base,
      id: '00000000-0000-4000-8000-000000000003',
      seq: '3',
      authorId: '00000000-0000-4000-8000-0000000000c1',
      displayName: '许嘉诚',
      role: 'admin',
      body: '收到，请补一张清理后的门封照片。',
      createdAt: '2026-11-24T07:20:00.000Z',
    },
  },
  {
    id: 'long',
    own: true,
    message: {
      ...base,
      id: '00000000-0000-4000-8000-000000000004',
      seq: '4',
      authorId: '00000000-0000-4000-8000-0000000000a1',
      displayName: '陈晓宁',
      role: 'store_manager',
      body: '冷柜第二层饮料已经补齐。我把陈列整理、门封边缘清洁、冷柜温度和临期商品逐项复查了一遍，现补充正面照片，请总部复核。',
      createdAt: '2026-11-24T06:42:00.000Z',
    },
  },
  {
    id: 'image',
    own: false,
    message: {
      ...base,
      id: '00000000-0000-4000-8000-000000000005',
      seq: '5',
      authorId: '00000000-0000-4000-8000-0000000000b1',
      displayName: '周雨晴',
      role: 'store_manager',
      body: '门店冷柜现场照片',
      imageUrl: specimenImage,
      createdAt: '2026-11-24T07:20:00.000Z',
    },
  },
];

export function ChatComponentSections({
  Section,
}: {
  Section: ComponentType<SectionProps>;
}) {
  return (
    <Section id="chat-bubble" title="聊天气泡 · Figma 248:27 / 248:376" layout="column">
      <View style={{ gap: 32, maxWidth: 350 }}>
        {specimens.map((specimen) => (
          <ChatMessageRow
            key={specimen.id}
            message={specimen.message}
            own={specimen.own}
            onRefreshImage={() => {}}
          />
        ))}
      </View>
    </Section>
  );
}
