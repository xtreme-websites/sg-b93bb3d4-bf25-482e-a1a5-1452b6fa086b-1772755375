import * as cheerio from "cheerio";

interface PageContent {
  url: string;
  title: string;
  metaDescription: string;
  headings: string[];
  content: string;
  links: string[];
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    linkedin?: string;
    tiktok?: string;
    pinterest?: string;
    youtube?: string;
  };
}

interface CrawlResult {
  pages: PageContent[];
  totalPages: number;
}

export class WebsiteCrawler {
  private baseUrl: string;
  private visitedUrls = new Set<string>();
  private maxPages: number;

  constructor(baseUrl: string, maxPages = 25) {
    this.baseUrl = this.normalizeUrl(baseUrl);
    this.maxPages = maxPages;
  }

  private normalizeUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      return `${urlObj.protocol}//${urlObj.hostname}`;
    } catch {
      return url;
    }
  }

  private isValidUrl(url: string): boolean {
    if (!url || url === "#") return false;
    if (url.startsWith("mailto:") || url.startsWith("tel:")) return false;
    if (url.match(/\.(pdf|jpg|jpeg|png|gif|svg|zip|doc|docx)$/i)) return false;
    return true;
  }

  private extractSocialLinks($: cheerio.CheerioAPI): PageContent["socialLinks"] {
    const socialLinks: PageContent["socialLinks"] = {};
    
    // Find all links on the page
    $("a[href]").each((_, el) => {
      const href = $(el).attr("href")?.toLowerCase() || "";
      
      if (href.includes("facebook.com/") || href.includes("fb.com/")) {
        socialLinks.facebook = $(el).attr("href");
      } else if (href.includes("instagram.com/")) {
        socialLinks.instagram = $(el).attr("href");
      } else if (href.includes("twitter.com/") || href.includes("x.com/")) {
        socialLinks.twitter = $(el).attr("href");
      } else if (href.includes("linkedin.com/")) {
        socialLinks.linkedin = $(el).attr("href");
      } else if (href.includes("tiktok.com/")) {
        socialLinks.tiktok = $(el).attr("href");
      } else if (href.includes("pinterest.com/")) {
        socialLinks.pinterest = $(el).attr("href");
      } else if (href.includes("youtube.com/") || href.includes("youtu.be/")) {
        socialLinks.youtube = $(el).attr("href");
      }
    });
    
    return Object.keys(socialLinks).length > 0 ? socialLinks : undefined;
  }

  private async fetchPage(url: string): Promise<PageContent | null> {
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; XtremeBrandDNA/1.0)"
        },
        signal: AbortSignal.timeout(10000) // 10s timeout
      });

      if (!response.ok) return null;

      const html = await response.text();
      const $ = cheerio.load(html);

      // Remove script and style tags
      $("script, style, nav, header").remove();

      // Extract title
      const title = $("title").text().trim() || $("h1").first().text().trim();

      // Extract meta description
      const metaDescription = $('meta[name="description"]').attr("content") || "";

      // Extract headings
      const headings: string[] = [];
      $("h1, h2, h3").each((_, el) => {
        const text = $(el).text().trim();
        if (text) headings.push(text);
      });

      // Extract main content (first 1000 words)
      const content = $("main, article, .content, #content, footer, body")
        .first()
        .text()
        .replace(/\s+/g, " ")
        .trim()
        .split(" ")
        .slice(0, 1000)
        .join(" ");

      // Extract internal links
      const links: string[] = [];
      $("a[href]").each((_, el) => {
        const href = $(el).attr("href");
        if (href && this.isValidUrl(href)) {
          try {
            const absoluteUrl = new URL(href, url).href;
            if (absoluteUrl.startsWith(this.baseUrl)) {
              links.push(absoluteUrl);
            }
          } catch {
            // Invalid URL, skip
          }
        }
      });

      // Extract social links
      const socialLinks = this.extractSocialLinks($);

      return {
        url,
        title,
        metaDescription,
        headings: headings.slice(0, 10), // Top 10 headings
        content,
        links: [...new Set(links)], // Unique links
        socialLinks
      };
    } catch (error) {
      console.error(`Failed to fetch ${url}:`, error);
      return null;
    }
  }

  private prioritizeUrls(urls: string[]): string[] {
    const priority = ["about", "services", "products", "team", "contact", "footer"];
    return urls.sort((a, b) => {
      const aLower = a.toLowerCase();
      const bLower = b.toLowerCase();
      
      const aPriority = priority.findIndex(p => aLower.includes(p));
      const bPriority = priority.findIndex(p => bLower.includes(p));

      if (aPriority !== -1 && bPriority === -1) return -1;
      if (aPriority === -1 && bPriority !== -1) return 1;
      if (aPriority !== -1 && bPriority !== -1) return aPriority - bPriority;
      
      return 0;
    });
  }

  async crawl(): Promise<CrawlResult> {
    const pages: PageContent[] = [];
    const queue: string[] = [this.baseUrl];

    while (queue.length > 0 && pages.length < this.maxPages) {
      const url = queue.shift()!;
      
      if (this.visitedUrls.has(url)) continue;
      this.visitedUrls.add(url);

      const pageContent = await this.fetchPage(url);
      if (!pageContent) continue;

      pages.push(pageContent);

      // Add new links to queue (prioritized)
      const newLinks = pageContent.links.filter(
        link => !this.visitedUrls.has(link) && !queue.includes(link)
      );
      const prioritizedLinks = this.prioritizeUrls(newLinks);
      queue.push(...prioritizedLinks.slice(0, this.maxPages - pages.length));
    }

    return {
      pages,
      totalPages: pages.length
    };
  }
}