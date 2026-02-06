
export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  type: 'culture' | 'product';
}

export interface FactCheckResult {
  status: 'verified' | 'warning' | 'unknown';
  details: string;
  sources: { title: string; uri: string }[];
}

export interface TravelPlan {
  schedule: { day: number; time: string; activity: string; location: string }[];
  route: string;
}

export interface ScriptParams {
  referenceText?: string;
  style: string;
  wordCount: number;
  factoryStory?: string;
}

export enum AppStep {
  INITIAL_INPUT = 1,
  ITEM_SELECTION = 2,
  FACT_CHECK = 3,
  PLANNING = 4,
  SCRIPT_GEN = 5
}
