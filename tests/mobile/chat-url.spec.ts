import { expect, test } from '@playwright/test';
import { resolveApiAssetUrl } from '../../apps/mobile/lib/api/resolve-api-asset-url';

test('Mobile local chat storage links use the reachable API origin', () => {
  const localStorageUrl =
    'http://10.0.2.2:3110/storage/org/1/chat/2/image.png?expires=123&signature=abc';

  expect(
    resolveApiAssetUrl(localStorageUrl, 'http://192.168.1.20:3018/api'),
  ).toBe(
    'http://192.168.1.20:3018/storage/org/1/chat/2/image.png?expires=123&signature=abc',
  );
  expect(
    resolveApiAssetUrl(localStorageUrl, 'https://api.example.test/api'),
  ).toBe(
    'https://api.example.test/storage/org/1/chat/2/image.png?expires=123&signature=abc',
  );
  expect(
    resolveApiAssetUrl(
      'https://cdn.example.test/chat/image.png?signature=abc',
      'http://192.168.1.20:3110/api',
    ),
  ).toBe('https://cdn.example.test/chat/image.png?signature=abc');
});
