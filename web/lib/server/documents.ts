import { readFile } from "node:fs/promises";
import path from "node:path";
import { PdfReader } from "pdfreader";
import { sanitizeFilename, truncateText, writeTextArtifact } from "./storage";

export type ParsedReferenceDocument = {
  title: string;
  plainText: string;
  html?: string;
  summary: string;
  textArtifactPath: string;
  htmlArtifactPath?: string;
};

function firstMeaningfulLine(text: string) {
  return (
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean) ?? "Untitled reference document"
  );
}

function summarizeText(text: string) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  return `${lines.length} non-empty lines, ${wordCount} words`;
}

async function extractPdfText(filePath: string) {
  const buffer = await readFile(filePath);
  return new Promise<string>((resolve, reject) => {
    const chunks: string[] = [];
    new PdfReader().parseBuffer(buffer, (error, item) => {
      if (error) {
        reject(error);
        return;
      }
      if (!item) {
        resolve(chunks.join("\n").trim());
        return;
      }
      if ("text" in item && typeof item.text === "string") {
        chunks.push(item.text);
      }
    });
  });
}

export async function parseReferenceDocument(
  filePath: string,
  originalName: string,
  jobDir: string,
): Promise<ParsedReferenceDocument> {
  const ext = path.extname(originalName).toLowerCase();
  const baseName = sanitizeFilename(path.basename(originalName, ext) || "reference-document");
  const textArtifactPath = path.join(jobDir, `${baseName}.txt`);
  let htmlArtifactPath: string | undefined;
  let plainText = "";
  let html: string | undefined;

  if (ext === ".docx") {
    const mammoth = (await import("mammoth")).default;
    const buffer = await readFile(filePath);
    const raw = await mammoth.extractRawText({ buffer });
    const rendered = await mammoth.convertToHtml({ buffer });
    plainText = raw.value.trim();
    html = rendered.value.trim() || undefined;
    if (html) {
      htmlArtifactPath = path.join(jobDir, `${baseName}.html`);
      await writeTextArtifact(htmlArtifactPath, html);
    }
  } else if (ext === ".pdf") {
    plainText = await extractPdfText(filePath);
  } else if (ext === ".md" || ext === ".markdown" || ext === ".txt") {
    plainText = (await readFile(filePath, "utf8")).trim();
  } else {
    throw new Error(`Unsupported file type: ${ext || "(unknown)"}. Use .docx, .pdf, .md, or .txt`);
  }

  if (!plainText) {
    throw new Error("The uploaded reference document could not be parsed into text.");
  }

  await writeTextArtifact(textArtifactPath, plainText);

  return {
    title: firstMeaningfulLine(plainText),
    plainText: truncateText(plainText, 30000),
    html: html ? truncateText(html, 25000) : undefined,
    summary: summarizeText(plainText),
    textArtifactPath,
    htmlArtifactPath,
  };
}
