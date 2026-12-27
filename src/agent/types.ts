export type ReportPeriod =
  | "radar"
  | "techlead"
  | "devtips"
  | "skillweek"
  | "devbrief"
  | "aiweek"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "bimonthly"
  | "semester";

export interface EvidenceRecord {
  sourceUrl: string;
  sourceTitle: string;
  excerpt: string;
}

export interface EditorialMetrics {
  considered: number;
  selected: number;
  rejected: number;
  buckets: Record<string, number>;
  primarySources: number;
  /**
   * How many primary sources existed in the candidate pool, regardless of what
   * the draft cited. Lets validation tell "the model ignored an available
   * primary source" apart from "no primary source was published anywhere today".
   * Undefined means unknown, and validation stays strict.
   */
  primaryCandidates?: number;
}

export interface GeneratedArticle {
  title: string;
  slug: string;
  content: string;
  summary: string;
  tags: string[];
  date: string;
  sources: string[];
  evidence: EvidenceRecord[];
  editorialMetrics: EditorialMetrics;
  reportPeriod?: ReportPeriod;
  /** Extra site files committed with the article, e.g. the newspaper page. */
  attachments?: Array<{ path: string; content: string }>;
}
