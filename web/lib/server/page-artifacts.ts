import path from "node:path";
import { chromium } from "playwright";
import { truncateText, writeBufferArtifact, writeTextArtifact } from "./storage";

type PageSnapshot = {
  url: string;
  title: string;
  meta: Record<string, string>;
  headings: string[];
  links: Array<{ text: string; href: string }>;
  images: Array<{ src: string; alt: string }>;
  bodyText: string;
};

export type CapturedPageArtifacts = {
  snapshot: PageSnapshot;
  screenshotPath: string;
  jsonPath: string;
  htmlPath: string;
  screenshotBase64: string;
};

export async function capturePageArtifacts(url: string, jobDir: string): Promise<CapturedPageArtifacts> {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
  });

  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
    await page.waitForTimeout(750);

    const html = await page.content();
    const snapshot = await page.evaluate(() => {
      const norm = (value: string) => value.replace(/\s+/g, " ").trim();
      const meta: Record<string, string> = {};

      for (const el of Array.from(document.querySelectorAll("meta"))) {
        const name = el.getAttribute("name") || el.getAttribute("property");
        const content = el.getAttribute("content");
        if (name && content) meta[name] = content.trim();
      }

      const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6"))
        .map((el) => `${el.tagName.toLowerCase()}: ${norm(el.textContent || "")}`)
        .filter(Boolean);

      const links = Array.from(document.querySelectorAll("a[href]"))
        .map((el) => ({
          text: norm(el.textContent || "") || (el as HTMLAnchorElement).href,
          href: (el as HTMLAnchorElement).href,
        }))
        .filter((entry) => entry.href);

      const images = Array.from(document.querySelectorAll("img"))
        .map((el) => ({
          src: (el as HTMLImageElement).src,
          alt: ((el as HTMLImageElement).alt || "").trim(),
        }))
        .filter((entry) => entry.src);

      return {
        url: location.href,
        title: document.title || "",
        meta,
        headings,
        links,
        images,
        bodyText: norm(document.body?.innerText || ""),
      };
    });

    const screenshotBuffer = await page.screenshot({
      fullPage: true,
      type: "png",
    });

    const screenshotPath = path.join(jobDir, "live-page.png");
    const jsonPath = path.join(jobDir, "live-page.json");
    const htmlPath = path.join(jobDir, "live-page.html");

    await writeBufferArtifact(screenshotPath, screenshotBuffer);
    await writeTextArtifact(
      jsonPath,
      JSON.stringify(
        {
          ...snapshot,
          bodyText: truncateText(snapshot.bodyText, 35000),
          headings: snapshot.headings.slice(0, 100),
          links: snapshot.links.slice(0, 150),
          images: snapshot.images.slice(0, 150),
        },
        null,
        2,
      ),
    );
    await writeTextArtifact(htmlPath, truncateText(html, 40000));

    return {
      snapshot: {
        ...snapshot,
        bodyText: truncateText(snapshot.bodyText, 35000),
        headings: snapshot.headings.slice(0, 100),
        links: snapshot.links.slice(0, 150),
        images: snapshot.images.slice(0, 150),
      },
      screenshotPath,
      jsonPath,
      htmlPath,
      screenshotBase64: screenshotBuffer.toString("base64"),
    };
  } finally {
    await page.close().catch(() => undefined);
    await browser.close().catch(() => undefined);
  }
}
