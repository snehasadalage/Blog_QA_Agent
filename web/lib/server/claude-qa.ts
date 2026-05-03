import path from "node:path";
import { createSdkMcpServer, query, tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { buildQaReportDocx } from "./docx-report";
import { parseReferenceDocument } from "./documents";
import { getJob, pushEvent, setJobDone, setJobError, setJobRunning } from "./jobs";
import { capturePageArtifacts } from "./page-artifacts";
import { writeBufferArtifact, writeTextArtifact } from "./storage";
import type { PersistedReport, QaCheck, QaIssue } from "./types";
import { summarizeIssues } from "./types";

const issueSchema = z.object({
  category: z.string().min(1),
  severity: z.enum(["high", "medium", "low"]),
  title: z.string().min(1),
  description: z.string().min(1),
  expected: z.string().optional(),
  actual: z.string().optional(),
  evidence: z.string().optional(),
  screenshotRefs: z.array(z.string()).optional(),
});

function checksForPrompt(checks: QaCheck[]) {
  return checks.map((check) => `- ${check}`).join("\n");
}

function buildPrompt(input: { url: string; filename: string; checks: QaCheck[] }) {
  return `
You are Claude acting as a senior web content QA analyst.

Your job:
1. Parse the uploaded reference document.
2. Capture the live page content and screenshot.
3. Perform the QA review yourself using Claude's reasoning.
4. Write the final report yourself by calling write_report exactly once.

Rules:
- Use the tools in this order: parse_reference_document, capture_live_page, then write_report.
- Do not ask clarifying questions.
- Evaluate only the selected QA categories unless another issue is unavoidable while validating them.
- Be conservative: only report issues you can justify from the document, extracted page data, or screenshot evidence.
- Use screenshot evidence where helpful. If you cite the main screenshot, reference live-page.png.
- If there are no issues, return an empty issues array and still produce a complete report.

Selected QA categories:
${checksForPrompt(input.checks)}

Context:
- Live page URL: ${input.url}
- Uploaded reference filename: ${input.filename}

The final report content must include:
- Title
- Scope
- Executive Summary
- Findings Overview
- Detailed Findings
- Recommended Next Steps
- Artifacts Reviewed
`.trim();
}

export async function runClaudeQaJob(jobId: string) {
  const job = getJob(jobId);
  if (!job) return;

  if (!process.env.ANTHROPIC_API_KEY) {
    setJobError(jobId, "Missing ANTHROPIC_API_KEY. Add it to web/.env.local and restart the Next.js server.");
    return;
  }

  setJobRunning(jobId);
  pushEvent(jobId, {
    type: "progress",
    stage: "init",
    message: "Starting Claude QA session",
    progress: 0.05,
  });

  const uploadPath = path.join(job.jobDir, job.filename);
  let persistedReport: PersistedReport | undefined;

  const qaServer = createSdkMcpServer({
    name: "qa",
    version: "1.0.0",
    tools: [
      tool(
        "parse_reference_document",
        "Parse the uploaded reference document and load its contents for analysis. Call this first.",
        {},
        async () => {
          pushEvent(jobId, {
            type: "progress",
            stage: "parse_doc",
            message: "Parsing the uploaded reference document",
            progress: 0.2,
          });

          const parsed = await parseReferenceDocument(uploadPath, job.filename, job.jobDir);
          return {
            content: [
              {
                type: "text",
                text: `Reference document parsed successfully.\nTitle: ${parsed.title}\nSummary: ${parsed.summary}\nArtifacts: ${path.basename(parsed.textArtifactPath)}${parsed.htmlArtifactPath ? `, ${path.basename(parsed.htmlArtifactPath)}` : ""}`,
              },
              {
                type: "resource",
                resource: {
                  uri: "memory://reference-document.txt",
                  text: parsed.plainText,
                  mimeType: "text/plain",
                },
              },
              ...(parsed.html
                ? [
                    {
                      type: "resource" as const,
                      resource: {
                        uri: "memory://reference-document.html",
                        text: parsed.html,
                        mimeType: "text/html",
                      },
                    },
                  ]
                : []),
            ],
          };
        },
        { alwaysLoad: true },
      ),
      tool(
        "capture_live_page",
        "Open the live page, extract structured content, and capture a full-page screenshot. Call this after parsing the reference document.",
        {},
        async () => {
          pushEvent(jobId, {
            type: "progress",
            stage: "load_page",
            message: "Opening the live page with Playwright",
            progress: 0.4,
          });

          const capture = await capturePageArtifacts(job.url, job.jobDir);

          pushEvent(jobId, {
            type: "progress",
            stage: "screenshots",
            message: "Captured screenshot and structured page artifacts",
            progress: 0.58,
          });

          pushEvent(jobId, {
            type: "progress",
            stage: "analyze",
            message: "Claude is reviewing the document against the live page",
            progress: 0.7,
          });

          return {
            content: [
              {
                type: "text",
                text: `Live page captured successfully.\nTitle: ${capture.snapshot.title}\nHeadings: ${capture.snapshot.headings.length}\nLinks: ${capture.snapshot.links.length}\nImages: ${capture.snapshot.images.length}\nScreenshot: ${path.basename(capture.screenshotPath)}`,
              },
              {
                type: "resource",
                resource: {
                  uri: "memory://live-page.json",
                  text: JSON.stringify(capture.snapshot, null, 2),
                  mimeType: "application/json",
                },
              },
              {
                type: "resource",
                resource: {
                  uri: "memory://live-page.html",
                  text: `Artifact saved as ${path.basename(capture.htmlPath)}. Structured page JSON saved as ${path.basename(capture.jsonPath)}.`,
                  mimeType: "text/plain",
                },
              },
              {
                type: "image",
                data: capture.screenshotBase64,
                mimeType: "image/png",
              },
            ],
          };
        },
        { alwaysLoad: true },
      ),
      tool(
        "write_report",
        "Write the final QA report and issue list to disk after your analysis is complete. Call this exactly once at the end.",
        {
          executiveSummary: z.string().min(1),
          confidenceNotes: z.string().optional(),
          issues: z.array(issueSchema),
          reportMarkdown: z.string().min(1),
        },
        async (args) => {
          pushEvent(jobId, {
            type: "progress",
            stage: "report",
            message: "Saving Claude's report",
            progress: 0.92,
          });

          const issues = args.issues.map((issue) => ({
            ...issue,
            screenshotRefs: issue.screenshotRefs ?? [],
          })) as QaIssue[];
          const summary = summarizeIssues(issues);
          const reportFilename = "claude-qa-report.docx";
          const markdownFilename = "claude-qa-report.md";
          const issuesFilename = "claude-qa-issues.json";
          const reportPath = path.join(job.jobDir, reportFilename);
          const markdownPath = path.join(job.jobDir, markdownFilename);
          const issuesPath = path.join(job.jobDir, issuesFilename);
          const screenshotPath = path.join(job.jobDir, "live-page.png");

          await writeTextArtifact(markdownPath, args.reportMarkdown);
          const reportDocx = await buildQaReportDocx({
            markdown: args.reportMarkdown,
            screenshotPath,
          });
          await writeBufferArtifact(reportPath, reportDocx);
          await writeTextArtifact(
            issuesPath,
            JSON.stringify(
              {
                executiveSummary: args.executiveSummary,
                confidenceNotes: args.confidenceNotes ?? "",
                summary,
                issues,
              },
              null,
              2,
            ),
          );

          persistedReport = {
            reportPath,
            reportFilename,
            markdownPath,
            issuesPath,
            markdown: args.reportMarkdown,
            issues,
            summary,
            executiveSummary: args.executiveSummary,
            confidenceNotes: args.confidenceNotes,
          };

          return {
            content: [
              {
                type: "text",
                text: `Report saved as ${reportFilename} with ${issues.length} issue(s).`,
              },
            ],
          };
        },
        { alwaysLoad: true },
      ),
    ],
    alwaysLoad: true,
  });

  try {
    const messages = query({
      prompt: buildPrompt({
        url: job.url,
        filename: job.filename,
        checks: job.checks,
      }),
      options: {
        cwd: process.cwd(),
        permissionMode: "bypassPermissions",
        tools: [],
        mcpServers: { qa: qaServer },
        allowedTools: [
          "mcp__qa__parse_reference_document",
          "mcp__qa__capture_live_page",
          "mcp__qa__write_report",
        ],
        ...(process.env.CLAUDE_MODEL ? { model: process.env.CLAUDE_MODEL } : {}),
      },
    });

    for await (const _message of messages) {
      // Progress is driven by custom tool execution, so the event stream can stay quiet here.
    }

    if (!persistedReport) {
      throw new Error("Claude finished without writing a report. Retry the job or inspect the prompt/tool outputs.");
    }

    const finalJob = getJob(jobId);
    if (!finalJob) return;
    finalJob.report = persistedReport;

    setJobDone(jobId, {
      type: "done",
      stage: "done",
      progress: 1,
      report_url: `/api/qa/report/${jobId}`,
      issue_count: persistedReport.issues.length,
      summary: persistedReport.summary,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    setJobError(jobId, message);
  }
}
