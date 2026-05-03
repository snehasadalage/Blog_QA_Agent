import { readFile } from "node:fs/promises";
import JSZip from "jszip";

const EMU_PER_INCH = 914400;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function paragraph(text = "", options: { bold?: boolean; size?: number } = {}) {
  const runProps =
    options.bold || options.size
      ? `<w:rPr>${options.bold ? "<w:b/>" : ""}${options.size ? `<w:sz w:val="${options.size}"/>` : ""}</w:rPr>`
      : "";

  return `<w:p><w:r>${runProps}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function markdownToWordParagraphs(markdown: string) {
  return markdown
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return paragraph();
      if (trimmed.startsWith("### ")) return paragraph(trimmed.slice(4), { bold: true, size: 26 });
      if (trimmed.startsWith("## ")) return paragraph(trimmed.slice(3), { bold: true, size: 30 });
      if (trimmed.startsWith("# ")) return paragraph(trimmed.slice(2), { bold: true, size: 36 });
      if (trimmed.startsWith("- ")) return paragraph(`- ${trimmed.slice(2)}`);
      if (trimmed.startsWith("* ")) return paragraph(`- ${trimmed.slice(2)}`);
      return paragraph(trimmed);
    })
    .join("");
}

function pngSize(buffer: Buffer) {
  if (
    buffer.length >= 24 &&
    buffer.readUInt32BE(0) === 0x89504e47 &&
    buffer.toString("ascii", 12, 16) === "IHDR"
  ) {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }

  return { width: 1440, height: 960 };
}

function imageDrawing(buffer: Buffer) {
  const size = pngSize(buffer);
  const maxWidth = Math.round(6.2 * EMU_PER_INCH);
  const maxHeight = Math.round(8.5 * EMU_PER_INCH);
  const scale = Math.min(maxWidth / size.width, maxHeight / size.height);
  const cx = Math.max(1, Math.round(size.width * scale));
  const cy = Math.max(1, Math.round(size.height * scale));

  return `
    <w:p>
      <w:r>
        <w:drawing>
          <wp:inline distT="0" distB="0" distL="0" distR="0">
            <wp:extent cx="${cx}" cy="${cy}"/>
            <wp:effectExtent l="0" t="0" r="0" b="0"/>
            <wp:docPr id="1" name="Live page screenshot"/>
            <wp:cNvGraphicFramePr>
              <a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/>
            </wp:cNvGraphicFramePr>
            <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
              <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
                  <pic:nvPicPr>
                    <pic:cNvPr id="1" name="live-page.png"/>
                    <pic:cNvPicPr/>
                  </pic:nvPicPr>
                  <pic:blipFill>
                    <a:blip r:embed="rIdScreenshot"/>
                    <a:stretch><a:fillRect/></a:stretch>
                  </pic:blipFill>
                  <pic:spPr>
                    <a:xfrm>
                      <a:off x="0" y="0"/>
                      <a:ext cx="${cx}" cy="${cy}"/>
                    </a:xfrm>
                    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                  </pic:spPr>
                </pic:pic>
              </a:graphicData>
            </a:graphic>
          </wp:inline>
        </w:drawing>
      </w:r>
    </w:p>`;
}

function documentXml(markdown: string, screenshotBuffer: Buffer) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
  <w:body>
    ${markdownToWordParagraphs(markdown)}
    ${paragraph("Screenshot Evidence", { bold: true, size: 30 })}
    ${imageDrawing(screenshotBuffer)}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="360" w:footer="360" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;
}

export async function buildQaReportDocx(input: {
  markdown: string;
  screenshotPath: string;
}) {
  const screenshotBuffer = await readFile(input.screenshotPath);
  const zip = new JSZip();

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  );
  zip.folder("_rels")?.file(
    ".rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );
  zip.folder("word")?.file("document.xml", documentXml(input.markdown, screenshotBuffer));
  zip.folder("word")?.folder("_rels")?.file(
    "document.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdScreenshot" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/live-page.png"/>
</Relationships>`,
  );
  zip.folder("word")?.folder("media")?.file("live-page.png", screenshotBuffer);

  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
