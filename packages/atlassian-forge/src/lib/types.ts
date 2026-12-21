/** Shared artifact shape persisted in Forge storage per issue. */
export interface SkillArtifact {
  issueKey: string;
  title: string;
  markdown: string;
  skillHash: string;
  fittedTo: string | null;
  /** Confluence page the skill was generated from. */
  sourceUrl: string | null;
  sourceTitle: string;
  pageId: string;
  /** Confluence space of the source page, used as the publish fallback. */
  sourceSpaceId?: string;
  generatedAt: string;
  /** Set once the artifact has been written back into Confluence. */
  publishedPageId?: string;
  publishedPageUrl?: string;
  /** What applying the skill to the issue actually changed. */
  outcome?: string;
  outcomeAt?: string;
}

/** Response contract of POST /api/atlassian/compose on the fondof Worker. */
export interface RemoteComposeResponse {
  title: string;
  markdown: string;
  skillHash: string;
  fittedTo: string | null;
  sourceUrl: string | null;
  sourceTitle: string;
  contentType: string;
  ideas: Array<{ title: string; description: string; patternType?: string }>;
  repo: { name: string; frameworks: string[]; languages: string[] } | null;
  issueKey: string | null;
  private: boolean;
  installationId: string;
  cloudId: string | null;
  providers: string[];
}
