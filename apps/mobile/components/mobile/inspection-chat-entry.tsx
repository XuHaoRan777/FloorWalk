import { useEffect, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { api } from '../../lib/api';
import { MobileListRow } from './mobile-list-row';
import tokens from '../../mobile-tokens.json';

// 「巡检沟通」入口行条数（FW-053 裁决 #1，与今日页主卡同口径）：取既有消息接口首页条数；失败时只显示「巡检沟通」。
function useChatCount(inspectionId: string) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    setCount(0);
    let active = true;
    api
      .chatMessages(inspectionId)
      .then((response) => {
        if (active) setCount(response.messages.length);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [inspectionId]);
  return count;
}

// FW-053 裁决 #1：任务/记录详情底部不再内嵌聊天，换成进已有 `chat/[id]` 的入口行（`MobileListRow` entry，509:901）。
export function InspectionChatEntry({
  inspectionId,
  onOpen,
  style,
  testID,
}: {
  inspectionId: string;
  onOpen: (inspectionId: string) => void;
  style?: StyleProp<ViewStyle>;
  testID: string;
}) {
  const count = useChatCount(inspectionId);
  return (
    <MobileListRow
      variant="entry"
      title={`巡检沟通${count > 0 ? ` · ${count} 条` : ''}`}
      trailing={<ArrowRight size={20} color={tokens.mobile.foreground} />}
      onPress={() => onOpen(inspectionId)}
      style={style}
      testID={testID}
    />
  );
}
