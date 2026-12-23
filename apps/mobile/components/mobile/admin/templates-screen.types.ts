export type DraftItem = {
  key: string;
  title: string;
  minPhotoCount: string;
  acceptanceCriteria: string;
  critical: boolean;
};

export type Draft = {
  id: string | null;
  name: string;
  aiEnabled: boolean;
  aiStandardId: string;
  items: DraftItem[];
};
