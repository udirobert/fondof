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
  /** Operator-recorded summary of what applying the skill changed. */
  outcome?: string;
  outcomeAt?: string;
  /** Optional https link to a PR, commit, or CI run for the outcome. */
  outcomeEvidenceUrl?: string;
  /** Optional one-line test/check proof for the outcome. */
  outcomeProof?: string;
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
