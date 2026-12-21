/**
 * Jira issue panel (UI Kit).
 *
 * Deliberately one surface: pick knowledge, forge, write it back, record what
 * happened. Anything that needs a second product UI belongs in Confluence.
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
  const [spaceConfigured, setSpaceConfigured] = useState(true);

  useEffect(() => {
    if (!issueKey) return;
    invoke("load", { issueKey })
      .then((result) => {
        if (result?.artifact) setArtifact(result.artifact);
        if (result && result.skillSpaceConfigured === false) setSpaceConfigured(false);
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
    const result = await run("recordOutcome", { issueKey, outcome });
    if (result?.artifact) {
      setArtifact(result.artifact);
      setOutcome("");
      setNotice("Outcome recorded on this issue.");
    }
  };

  if (!issueKey) {
    return (
      <Box>
        <Text>Open a Jira issue to use the fondof panel.</Text>
      </Box>
    );
  }

  return (
    <Box>
      <Stack space="space.200">
        <Heading as="h2">fondof</Heading>
        <Text>
          Turn team knowledge into a skill fitted to a repository. Read from Confluence, forged
          for a repo, written back to your skill library.
        </Text>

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
          {busy === "generate" ? "Forging…" : "Forge skill"}
        </Button>

        {busy === "generate" ? <Spinner label="Reading the page and forging" /> : null}

        {artifact ? (
          <Stack space="space.150">
            <Heading as="h3">{artifact.title}</Heading>
            <Text>
              Fitted to {artifact.fittedTo || "no repository context"} · skill{" "}
              {artifact.skillHash.slice(0, 12)} · from “{artifact.sourceTitle}”
            </Text>

            {artifact.publishedPageUrl ? (
              <Text>
                Skill page: <Link href={artifact.publishedPageUrl}>open in Confluence</Link>
              </Text>
            ) : (
              <Text>
                This skill is saved on the issue but not yet written to Confluence.
                {spaceConfigured
                  ? ""
                  : " SKILL_SPACE_KEY is not configured, so publishing will fail until it is set."}
              </Text>
            )}

            <Button
              isDisabled={Boolean(busy) || Boolean(artifact.publishedPageUrl)}
              onClick={onPublish}
            >
              {busy === "publish" ? "Publishing…" : "Publish to Confluence + link issue"}
            </Button>

            <Label labelFor="outcome">What did applying this skill change?</Label>
            <TextArea
              id="outcome"
              value={outcome}
              placeholder="e.g. Added the flag-ramp step to the migration PR; review found the missing rollback."
              onChange={(e) => setOutcome(e.target.value)}
            />
            <Button
              isDisabled={Boolean(busy) || outcome.trim().length < 3}
              onClick={onRecordOutcome}
            >
              {busy === "recordOutcome" ? "Recording…" : "Record outcome"}
            </Button>

            {artifact.outcome ? (
              <SectionMessage appearance="information" title="Outcome on record">
                <Text>{artifact.outcome}</Text>
              </SectionMessage>
            ) : null}

            <Label>Skill markdown</Label>
            <Box padding="space.100">
              <Text>{artifact.markdown}</Text>
            </Box>
          </Stack>
        ) : null}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(<App />);

export default App;
