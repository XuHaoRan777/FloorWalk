import type { ChatMessage, ChatMessagesResponse } from '@libs/shared';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { request, resolveApiAssetUrl } from './request';

function resolveMessageImage(message: ChatMessage): ChatMessage {
  return message.imageUrl
    ? { ...message, imageUrl: resolveApiAssetUrl(message.imageUrl) }
    : message;
}

export const chatMessages = (
  inspectionId: string,
  options: { after?: string; before?: string } = {},
) => {
  const query = new URLSearchParams(options).toString();
  return request<ChatMessagesResponse>(
    `/inspections/${inspectionId}/messages${query ? `?${query}` : ''}`,
  ).then((response) => ({
    ...response,
    messages: response.messages.map(resolveMessageImage),
  }));
};

export const chatImageUrl = (messageId: string) =>
  request<{ url: string; expiresAt: string }>(
    `/messages/${messageId}/image-url`,
  ).then((response) => ({
    ...response,
    url: resolveApiAssetUrl(response.url),
  }));

export const sendChatMessage = async (
  inspectionId: string,
  input: { text?: string; imageUri?: string; fileName?: string },
) => {
  const form = new FormData();
  if (input.text) form.append('text', input.text);
  if (input.imageUri) {
    if (Platform.OS === 'web') {
      const blob = await fetch(input.imageUri).then((response) =>
        response.blob(),
      );
      form.append('file', blob, input.fileName ?? 'chat-image.jpg');
    } else {
      form.append(
        'file',
        new File(input.imageUri),
        input.fileName ?? 'chat-image.jpg',
      );
    }
  }
  return request<ChatMessage>(`/inspections/${inspectionId}/messages`, {
    method: 'POST',
    body: form,
  }).then(resolveMessageImage);
};
