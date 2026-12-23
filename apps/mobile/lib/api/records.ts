import type {
  InspectorRecordsResponse,
  SignedEvidenceResponse,
} from '@libs/shared';
import { request } from './request';

export const inspectorRecords = (cursor?: string, limit = 10) => {
  const query = new URLSearchParams({ limit: String(limit) });
  if (cursor) query.set('cursor', cursor);
  return request<InspectorRecordsResponse>(
    `/inspector/inspections?${query.toString()}`,
  );
};

export const evidenceUrl = (id: string) =>
  request<SignedEvidenceResponse>(`/evidence/${id}`);
