/**
 * Jira issue panel (UI Kit).
 *
 * Deliberately one surface: pick knowledge, forge, write it back, record what
 * happened. The panel follows the three-step loop and treats the outcome as an
 * operator-recorded receipt with optional evidence, never automatic impact.
 */
import React, { useCallback, useEffect, useState } from "react";
import { invoke } from "@forge/bridge";
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Label,
  Link,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  TextArea,
  Textfield,
  useProductContext,
} from "@forge/react";

const App = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key;

  const [pageUrl, setPageUrl] = useState("");
  const [repo, setRepo] = useState("");
  const [artifact, setArtifact] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [outcome, setOutcome] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [proof, setProof] = useState("");
  const [editingSource, setEditingSource] = useState(false);
  const [editingOutcome, setEditingOutcome] = useState(false);
  const [showMarkdown, setShowMarkdown] = useState(false);

  useEffect(() => {
    if (!issueKey) return;
    invoke("load", { issueKey })
      .then((result) => {
        if (result?.artifact) setArtifact(result.artifact);
      })
      .catch(() => {
        // An empty panel is the right failure mode on first open.
      });
  }, [issueKey]);

  const run = useCallback(async (action, payload) => {
    setBusy(action);
    setError("");
    setNotice("");
    try {
      return await invoke(action, payload);
    } catch (e) {
      setError(e?.message || "Something went wrong");
      return null;
    } finally {
      setBusy("");
    }
  }, []);

  const onGenerate = async () => {
    const result = await run("generate", { issueKey, pageUrl, repo });
    if (result?.artifact) {
      setArtifact(result.artifact);
      setEditingSource(false);
      setNotice("Skill forged for this issue.");
    }
  };

  const onPublish = async () => {
    const result = await run("publish", { issueKey });
    if (result?.artifact) {
      setArtifact(result.artifact);
      setNotice(
        result.alreadyPublished
          ? "Already published — this issue links the existing skill page."
          : "Skill page created in Confluence and linked on this issue.",
      );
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
      setArtifact(result.artifact);
      setOutcome("");
      setEvidenceUrl("");
      setProof("");
      setEditingOutcome(false);
      setNotice("Outcome receipt recorded on this issue.");
    }
  };

  if (!issueKey) {
    return (
      <Box>
        <Text>Open a Jira issue to use the fondof panel.</Text>
      </Box>
    );
  }

  const progress = !artifact
    ? "Step 1 of 3 · Forge a skill"
    : artifact.outcomeAt
      ? "Complete · 3 of 3"
      : artifact.publishedPageUrl
        ? "Step 3 of 3 · Record the outcome"
        : "Step 2 of 3 · Publish the skill";

  return (
    <Box>
      <Stack space="space.200">
        <Heading as="h2">fondof</Heading>
        <Text>
          Turn team knowledge into a skill fitted to a repository. Read from Confluence, forged
          for a repo, written back to your skill library.
        </Text>
        <Text>{`Issue ${issueKey} · ${progress}`}</Text>
        <Text>Forge → Publish → Outcome</Text>

        {error ? (
          <SectionMessage appearance="error" title="That did not work">
            <Text>{error}</Text>
          </SectionMessage>
        ) : null}

        {notice && !error ? (
          <SectionMessage appearance="success" title="Done">
            <Text>{notice}</Text>
          </SectionMessage>
        ) : null}

        <Heading as="h3">Source</Heading>

        {!artifact || editingSource ? (
          <Stack space="space.150">
            <Label labelFor="page-url">Confluence page URL</Label>
            <Textfield
              id="page-url"
              value={pageUrl}
              placeholder="https://your-site.atlassian.net/wiki/spaces/ENG/pages/123456/Runbook"
              onChange={(e) => setPageUrl(e.target.value)}
            />

            <Label labelFor="repo">Target repository (optional)</Label>
            <Textfield
              id="repo"
              value={repo}
              placeholder="owner/name"
              onChange={(e) => setRepo(e.target.value)}
            />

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

            {busy === "generate" ? (
              <Spinner label="Reading the page and forging" />
            ) : null}

            {artifact && editingSource ? (
              <Button isDisabled={Boolean(busy)} onClick={() => setEditingSource(false)}>
                Cancel
              </Button>
            ) : null}
          </Stack>
        ) : (
          <Box padding="space.100">
            <Stack space="space.100">
              <Text>{artifact.sourceTitle}</Text>
              <Text>
                {`Fitted to ${artifact.fittedTo || "no repository context"} · skill ${artifact.skillHash.slice(0, 12)}`}
              </Text>
              {!artifact.publishedPageUrl && !artifact.outcomeAt ? (
                <Button
                  isDisabled={Boolean(busy)}
                  onClick={() => setEditingSource(true)}
                >
                  Re-forge skill
                </Button>
              ) : null}
            </Stack>
          </Box>
        )}

        {artifact ? (
          <Stack space="space.200">
            <Stack space="space.100">
              <Heading as="h3">{artifact.title}</Heading>
              <Text>{`From “${artifact.sourceTitle}”`}</Text>
            </Stack>

            <Stack space="space.150">
              <Heading as="h4">Publish</Heading>
              {artifact.publishedPageUrl ? (
                <Text>
                  Skill page:{" "}
                  <Link href={artifact.publishedPageUrl}>Open in Confluence</Link>
                </Text>
              ) : (
                <>
                  <Text>
                    This skill is saved on the issue but not yet written to Confluence.
                  </Text>
                  <Button
                    appearance="primary"
                    isDisabled={Boolean(busy)}
                    onClick={onPublish}
                  >
                    {busy === "publish"
                      ? "Publishing…"
                      : "Publish to Confluence + link issue"}
                  </Button>
                </>
              )}
            </Stack>

            <Stack space="space.150">
              <Heading as="h4">Outcome receipt</Heading>

              {artifact.outcome && !editingOutcome ? (
                <>
                  <SectionMessage appearance="information" title="Outcome on record">
                    <Stack space="space.100">
                      <Text>{artifact.outcome}</Text>
                      {artifact.outcomeEvidenceUrl ? (
                        <Text>
                          Evidence:{" "}
                          <Link href={artifact.outcomeEvidenceUrl}>Open evidence</Link>
                        </Text>
                      ) : null}
                      {artifact.outcomeProof ? (
                        <Text>{`Proof: ${artifact.outcomeProof}`}</Text>
                      ) : null}
                      <Text>
                        {`Operator-recorded receipt${
                          artifact.outcomeEvidenceUrl ? " with linked evidence" : ""
                        }; not automatically verified impact.`}
                      </Text>
                    </Stack>
                  </SectionMessage>
                  <Button
                    isDisabled={Boolean(busy)}
                    onClick={() => setEditingOutcome(true)}
                  >
                    Update receipt
                  </Button>
                </>
              ) : (
                <Stack space="space.150">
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

                  <Label labelFor="proof">Proof / check (optional)</Label>
                  <Textfield
                    id="proof"
                    value={proof}
                    placeholder="e.g. pnpm test — failed before, passes after"
                    onChange={(e) => setProof(e.target.value)}
                  />

                  <Text>
                    Operator-recorded receipt; linked evidence is for review, not automatic
                    verification.
                  </Text>

                  <Button
                    appearance={artifact.publishedPageUrl ? "primary" : undefined}
                    isDisabled={Boolean(busy) || outcome.trim().length < 3}
                    onClick={onRecordOutcome}
                  >
                    {busy === "recordOutcome" ? "Recording…" : "Record outcome"}
                  </Button>

                  {artifact.outcome && editingOutcome ? (
                    <Button
                      isDisabled={Boolean(busy)}
                      onClick={() => setEditingOutcome(false)}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </Stack>
              )}
            </Stack>

            <Stack space="space.100">
              <Button
                isDisabled={Boolean(busy)}
                onClick={() => setShowMarkdown((value) => !value)}
              >
                {showMarkdown ? "Hide skill markdown" : "Show skill markdown"}
              </Button>
              {showMarkdown ? (
                <Box padding="space.100">
                  <Text>{artifact.markdown}</Text>
                </Box>
              ) : null}
            </Stack>
          </Stack>
        ) : null}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(<App />);

export default App;
