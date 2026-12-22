/**
 * Jira issue panel (UI Kit).
 *
 * A portable-skill forge inside Jira: read team knowledge from Confluence,
 * review and copy the exact SKILL.md, publish it to the skill library, and
 * record an operator-recorded receipt on the issue.
 *
 * Jira already renders the app title ("fondof"); the header here adds the
 * portable-artifact label and progress without repeating the wordmark.
 */
import React, { useCallback, useEffect, useState } from "react";
import { invoke } from "@forge/bridge";
import ForgeReconciler, {
  Box,
  Button,
  CodeBlock,
  Heading,
  Inline,
  Label,
  Link,
  SectionMessage,
  Spinner,
  Stack,
  Tag,
  Text,
  TextArea,
  Textfield,
  useProductContext,
} from "@forge/react";
import {
  outcomeEditValues,
  panelStatus,
  panelSteps,
  sourceEditValues,
  visibleNotice,
} from "../lib/panel-view";

const CARD_SURFACE = { light: "#F7F3EC", dark: "#2B2622" };
const RECEIPT_SURFACE = { light: "#F1F8F5", dark: "#1F2D26" };

const App = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key;

  const [loading, setLoading] = useState(true);
  const [artifact, setArtifact] = useState(null);
  const [portableMarkdown, setPortableMarkdown] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [pageUrl, setPageUrl] = useState("");
  const [repo, setRepo] = useState("");
  const [outcome, setOutcome] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [proof, setProof] = useState("");
  const [editingSource, setEditingSource] = useState(false);
  const [editingOutcome, setEditingOutcome] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [copyState, setCopyState] = useState("");

  useEffect(() => {
    if (!issueKey) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    invoke("load", { issueKey })
      .then((result) => {
        if (cancelled) return;
        if (result?.artifact) {
          setArtifact(result.artifact);
          setPortableMarkdown(result.portableMarkdown ?? "");
          setShowPreview(!result.artifact.publishedPageUrl);
        }
      })
      .catch(() => {
        // An empty panel is the right failure mode on first open.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [issueKey]);

  const run = useCallback(async (action, payload) => {
    setBusy(action);
    setError("");
    setNotice(null);
    try {
      return await invoke(action, payload);
    } catch (e) {
      setError(e?.message || "Something went wrong");
      return null;
    } finally {
      setBusy("");
    }
  }, []);

  const applyResult = (result, { preview } = {}) => {
    if (!result?.artifact) return;
    setArtifact(result.artifact);
    setPortableMarkdown(result.portableMarkdown ?? "");
    setCopyState("");
    if (typeof preview === "boolean") setShowPreview(preview);
  };

  const onGenerate = async () => {
    const result = await run("generate", { issueKey, pageUrl, repo });
    if (result?.artifact) {
      applyResult(result, { preview: true });
      setEditingSource(false);
      setNotice(null);
    }
  };

  const onPublish = async () => {
    const result = await run("publish", { issueKey });
    if (result?.artifact) {
      applyResult(result, { preview: false });
      if (result.alreadyPublished) {
        setNotice({
          kind: "info",
          title: "Already published",
          text: "This issue links the existing skill page.",
        });
      }
    }
  };

  const onRecordOutcome = async () => {
    const result = await run("recordOutcome", {
      issueKey,
      outcome,
      evidenceUrl,
      proof,
    });
    if (result?.artifact) {
      applyResult(result);
      setOutcome("");
      setEvidenceUrl("");
      setProof("");
      setEditingOutcome(false);
    }
  };

  const beginEditSource = () => {
    const values = sourceEditValues(artifact);
    setPageUrl(values.pageUrl);
    setRepo(values.repo);
    setEditingSource(true);
  };

  const beginEditOutcome = () => {
    const values = outcomeEditValues(artifact);
    setOutcome(values.outcome);
    setEvidenceUrl(values.evidenceUrl);
    setProof(values.proof);
    setEditingOutcome(true);
  };

  const onCopy = async () => {
    const text = portableMarkdown || artifact?.markdown || "";
    if (!text) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopyState("copied");
      } else {
        setShowPreview(true);
        setCopyState("manual");
      }
    } catch {
      setShowPreview(true);
      setCopyState("manual");
    }
  };

  if (!issueKey) {
    return (
      <Box>
        <Text>Open a Jira issue to use the fondof panel.</Text>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box>
        <Spinner label="Loading this issue's skill" />
      </Box>
    );
  }

  const steps = panelSteps(artifact);
  const status = panelStatus(artifact);
  const stepNumber = status.complete
    ? 3
    : Math.max(1, steps.findIndex((step) => step.status === "current") + 1);
  const shownNotice = visibleNotice(notice, artifact);
  const markdown = portableMarkdown || artifact?.markdown || "";

  return (
    <Box>
      <Stack space="space.200">
        <Inline alignBlock="center" space="space.100" spread="space-between" shouldWrap>
          <Inline alignBlock="center" space="space.075" shouldWrap>
            <Tag color="blue" text="Portable SKILL.md" />
            <Text size="small">Confluence practice → repo-fitted skill → Jira receipt</Text>
          </Inline>
          <Tag
            color={status.complete ? "green" : "blue"}
            text={status.complete ? "Complete · 3 of 3" : `Step ${stepNumber} of 3`}
          />
        </Inline>

        <Inline space="space.075" shouldWrap>
          {steps.map((step) => (
            <Tag
              key={step.key}
              color={
                step.status === "complete"
                  ? "green"
                  : step.status === "current"
                    ? "blue"
                    : "grey"
              }
              text={`${step.status === "complete" ? "✓ " : ""}${step.label}`}
            />
          ))}
        </Inline>

        {error ? (
          <SectionMessage appearance="error" title="That did not work">
            <Text>{error}</Text>
          </SectionMessage>
        ) : null}

        {shownNotice ? (
          <SectionMessage
            appearance={shownNotice.kind === "error" ? "error" : shownNotice.kind === "info" ? "info" : "confirmation"}
            title={shownNotice.title}
          >
            <Text>{shownNotice.text}</Text>
          </SectionMessage>
        ) : null}

        {!artifact || editingSource ? (
          <Stack space="space.150">
            <Heading as="h3">{artifact ? "Edit source" : "Forge from team knowledge"}</Heading>
            <Text size="small">
              Pick the Confluence page that holds the practice. fondof fits it to a repository and
              saves a portable SKILL.md on this issue.
            </Text>

            <Label labelFor="page-url">Confluence page URL</Label>
            <Textfield
              id="page-url"
              value={pageUrl}
              placeholder="https://your-site.atlassian.net/wiki/spaces/ENG/pages/123456/Runbook"
              onChange={(e) => setPageUrl(e.target.value)}
            />
            <Text size="small">
              Paste the full page URL. The app reads it with its own Confluence permissions.
            </Text>

            <Label labelFor="repo">Target repository (optional)</Label>
            <Textfield
              id="repo"
              value={repo}
              placeholder="owner/name"
              onChange={(e) => setRepo(e.target.value)}
            />
            <Text size="small">
              Use owner/name to fit the skill to that codebase. Leave blank for an unfitted skill.
            </Text>

            <Inline space="space.100">
              <Button
                appearance="primary"
                isDisabled={Boolean(busy) || !pageUrl.trim()}
                onClick={onGenerate}
              >
                {busy === "generate"
                  ? "Forging…"
                  : artifact
                    ? "Re-forge skill"
                    : "Forge skill"}
              </Button>
              {artifact && editingSource ? (
                <Button
                  isDisabled={Boolean(busy)}
                  onClick={() => {
                    setEditingSource(false);
                    setError("");
                  }}
                >
                  Cancel
                </Button>
              ) : null}
            </Inline>

            {busy === "generate" ? (
              <Spinner label="Reading the page and forging" />
            ) : null}
          </Stack>
        ) : null}

        {artifact && !editingSource ? (
          <Stack space="space.200">
            <Box padding="space.150" backgroundColor={CARD_SURFACE}>
              <Stack space="space.150">
                <Stack space="space.100">
                  <Heading as="h3">{artifact.title}</Heading>

                  <Inline alignBlock="center" space="space.075" shouldWrap>
                    <Tag
                      color="grey"
                      text={
                        artifact.fittedTo
                          ? `Fitted to ${artifact.fittedTo}`
                          : "No repository context"
                      }
                    />
                    <Tag color="grey" text={`skill ${artifact.skillHash.slice(0, 12)}`} />
                  </Inline>

                  <Text size="small">
                    From{" "}
                    {artifact.sourceUrl ? (
                      <Link href={artifact.sourceUrl} openNewTab>
                        {artifact.sourceTitle || "source page"}
                      </Link>
                    ) : (
                      artifact.sourceTitle || "Confluence source"
                    )}
                  </Text>
                </Stack>

                <Text>
                  This SKILL.md is the portable artifact — copy it into Claude Code, Cursor, Codex,
                  or any Agent Skills-compatible agent. It also lives on the Confluence page linked
                  below.
                </Text>

                {!artifact.publishedPageUrl && !artifact.outcomeAt ? (
                  <Box>
                    <Button isDisabled={Boolean(busy)} onClick={beginEditSource}>
                      Re-forge skill
                    </Button>
                  </Box>
                ) : null}
              </Stack>
            </Box>

            <Stack space="space.150">
              <Heading as="h3">Review & publish</Heading>
              <Text size="small">
                {artifact.publishedPageUrl
                  ? "This skill is published. The Confluence page has the same SKILL.md block."
                  : "Preview the exact SKILL.md before publishing. The Confluence page gets the same frontmatter and body."}
              </Text>

              {artifact.publishedPageUrl ? (
                <Inline alignBlock="center" space="space.100" shouldWrap>
                  <Tag color="green" text="Published" />
                  <Link href={artifact.publishedPageUrl} openNewTab>
                    Open in Confluence
                  </Link>
                </Inline>
              ) : null}

              <Inline space="space.100" shouldWrap>
                <Button
                  icon={copyState === "copied" ? "check" : "copy"}
                  isDisabled={Boolean(busy) || !markdown}
                  onClick={onCopy}
                >
                  {copyState === "copied" ? "Copied SKILL.md" : "Copy SKILL.md"}
                </Button>
                <Button isDisabled={Boolean(busy)} onClick={() => setShowPreview((value) => !value)}>
                  {showPreview ? "Hide SKILL.md" : "Preview SKILL.md"}
                </Button>
              </Inline>

              {showPreview ? (
                <Stack space="space.100">
                  <CodeBlock
                    text={markdown}
                    language="markdown"
                    showLineNumbers={false}
                    shouldWrapLongLines
                  />
                  {copyState === "manual" ? (
                    <Stack space="space.100">
                      <SectionMessage appearance="warning" title="Copy is blocked in this panel">
                        <Text>Select the text below and copy it manually.</Text>
                      </SectionMessage>
                      <Label labelFor="portable-copy">Portable SKILL.md to copy manually</Label>
                      <TextArea
                        id="portable-copy"
                        value={markdown}
                        onChange={() => {}}
                      />
                    </Stack>
                  ) : null}
                </Stack>
              ) : null}

              {!artifact.publishedPageUrl ? (
                <Stack space="space.100">
                  <Text>
                    This skill is saved on the issue but not yet written to Confluence.
                  </Text>
                  <Box>
                    <Button
                      appearance="primary"
                      isDisabled={Boolean(busy)}
                      onClick={onPublish}
                    >
                      {busy === "publish"
                        ? "Publishing…"
                        : "Publish to Confluence + link issue"}
                    </Button>
                  </Box>
                  {busy === "publish" ? (
                    <Spinner label="Writing to the skill library and linking the issue" />
                  ) : null}
                </Stack>
              ) : null}
            </Stack>

            {artifact.publishedPageUrl || artifact.outcome ? (
              <Stack space="space.150">
                <Heading as="h3">Outcome receipt</Heading>

                {artifact.outcome && !editingOutcome ? (
                  <Box padding="space.150" backgroundColor={RECEIPT_SURFACE}>
                    <Stack space="space.100">
                      <Inline alignBlock="center" space="space.075" shouldWrap>
                        <Tag color="green" text="Receipt recorded" />
                        <Tag color="grey" text="Operator-recorded" />
                      </Inline>
                      <Text>{artifact.outcome}</Text>
                      {artifact.outcomeEvidenceUrl ? (
                        <Text size="small">
                          Evidence:{" "}
                          <Link href={artifact.outcomeEvidenceUrl} openNewTab>
                            Open evidence
                          </Link>
                        </Text>
                      ) : null}
                      {artifact.outcomeProof ? (
                        <Text size="small">{`Proof: ${artifact.outcomeProof}`}</Text>
                      ) : null}
                      <Text size="small">
                        Operator-recorded receipt with linked evidence for review; not automatically
                        verified impact.
                      </Text>
                      <Box>
                        <Button isDisabled={Boolean(busy)} onClick={beginEditOutcome}>
                          Update receipt
                        </Button>
                      </Box>
                    </Stack>
                  </Box>
                ) : (
                  <Stack space="space.150">
                    <Text size="small">
                      {editingOutcome
                        ? "Update what changed and the check that proved it. This is still an operator-recorded receipt, not automatic impact verification."
                        : "After applying the skill, record what changed and the check that proved it. This is a receipt, not automatic impact verification."}
                    </Text>

                    <Label labelFor="outcome">What changed? (required)</Label>
                    <TextArea
                      id="outcome"
                      value={outcome}
                      placeholder="e.g. Added the flag-ramp step to the migration PR; review found the missing rollback."
                      onChange={(e) => setOutcome(e.target.value)}
                    />

                    <Label labelFor="evidence-url">Evidence link (optional)</Label>
                    <Textfield
                      id="evidence-url"
                      value={evidenceUrl}
                      placeholder="https://github.com/owner/repo/pull/1"
                      onChange={(e) => setEvidenceUrl(e.target.value)}
                    />
                    <Text size="small">
                      https link to a PR, commit, or CI run for review.
                    </Text>

                    <Label labelFor="proof">Proof / check (optional)</Label>
                    <Textfield
                      id="proof"
                      value={proof}
                      placeholder="e.g. pnpm test — failed before, passes after"
                      onChange={(e) => setProof(e.target.value)}
                    />
                    <Text size="small">
                      One line showing what proved it, for example "pnpm test — failed before, passes
                      after".
                    </Text>

                    <Inline space="space.100">
                      <Button
                        appearance={artifact.publishedPageUrl ? "primary" : undefined}
                        isDisabled={Boolean(busy) || outcome.trim().length < 3}
                        onClick={onRecordOutcome}
                      >
                        {busy === "recordOutcome"
                          ? "Saving…"
                          : editingOutcome
                            ? "Save receipt"
                            : "Record outcome"}
                      </Button>
                      {artifact.outcome && editingOutcome ? (
                        <Button
                          isDisabled={Boolean(busy)}
                          onClick={() => setEditingOutcome(false)}
                        >
                          Cancel
                        </Button>
                      ) : null}
                    </Inline>
                    {busy === "recordOutcome" ? (
                      <Spinner label="Recording the receipt on the issue" />
                    ) : null}
                  </Stack>
                )}
              </Stack>
            ) : null}
          </Stack>
        ) : null}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(<App />);

export default App;
