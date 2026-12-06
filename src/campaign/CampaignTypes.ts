export interface CampaignChapter {
  id: string;
  order: number;
  title: string;
  description: string;
  levelStart: number;
  levelEnd: number;
}

export interface CampaignLevel {
  id: string;
  file: string;
  order: number;
  title: string;
  description?: string;
  chapterId: string;
  narrativeFile?: string;
}

export interface CampaignCatalog {
  schemaVersion: 1;
  chapters: CampaignChapter[];
  levels: CampaignLevel[];
}

export interface NarrativeDialogue {
  speaker: string;
  text: string;
  emotion?: 'happy' | 'angry' | 'sad' | 'surprised' | 'worried' | 'mischievous' | 'neutral';
}

export interface NarrativePanelData {
  id: string;
  art?: string;
  image?: string;
  visualDescription: string;
  caption?: string;
  speaker?: string;
  dialogue?: string;
  dialogues?: NarrativeDialogue[];
}

export interface NarrativeDefinition {
  schemaVersion: 1;
  id: string;
  title: string;
  subtitle?: string;
  panels: NarrativePanelData[];
  endCard?: { title: string; buttonLabel?: string };
}

export interface CampaignProgressSnapshot {
  completedLevelIds: string[];
  bestTimes: Record<string, number>;
  bestLikes: Record<string, number>;
  lastPlayedLevelId: string | null;
  seenNarrativeIds: string[];
}
