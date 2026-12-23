export function resolveApiAssetUrl(value: string, apiBaseUrl: string) {
  const assetUrl = new URL(value);
  if (!assetUrl.pathname.startsWith('/storage/')) return value;
  const apiUrl = new URL(apiBaseUrl);
  assetUrl.protocol = apiUrl.protocol;
  assetUrl.hostname = apiUrl.hostname;
  assetUrl.port = apiUrl.port;
  return assetUrl.toString();
}
