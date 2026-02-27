import * as cheerio from "cheerio";

interface PageContent {
  url: string;
  title: string;
  description: string;
  text: string;
  headings: string[];
  links: { text: string; url: string }[];
  images: { alt: string; src: string }[];
}

interface SocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
  linkedin?: string;
  tiktok?: string;
  pinterest?: string;
}

interface ExtractedData {
  pages: PageContent[];
  totalPages: number;
  socialLinks?: SocialLinks;
}

export class WebsiteCrawler {
  private baseUrl: string;
  private visitedUrls: Set<string>;
  private maxPages: number;

  constructor(baseUrl: string, maxPages: number = 25) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.visitedUrls = new Set();
    this.maxPages = maxPages;
  }

  private normalizeUrl(url: string): string {
    try {
      const urlObj = new URL(url, this.baseUrl);
      urlObj.hash = "";
      urlObj.search = "";
      return urlObj.href;
    } catch {
      return "";
    }
  }

  private isValidUrl(url: string): boolean {
    try {
      const urlObj = new URL(url, this.baseUrl);
      const baseUrlObj = new URL(this.baseUrl);
      return (
        urlObj.hostname === baseUrlObj.hostname &&
        !url.match(/\.(pdf|jpg|jpeg|png|gif|svg|zip|css|js)$/i)
      );
    } catch {
      return false;
    }
  }

  private extractSocialLinks($: cheerio.CheerioAPI): SocialLinks {
    const socialLinks: SocialLinks = {};
    
    // Strategy 1: Look for common social media link patterns in href attributes
    $("a[href]").each((_, element) => {
      const href = $(element).attr("href") || "";
      
      // Facebook
      if (href.includes("facebook.com/") && !socialLinks.facebook) {
        socialLinks.facebook = href;
      }
      // Instagram
      if (href.includes("instagram.com/") && !socialLinks.instagram) {
        socialLinks.instagram = href;
      }
      // Twitter/X
      if ((href.includes("twitter.com/") || href.includes("x.com/")) && !socialLinks.twitter) {
        socialLinks.twitter = href;
      }
      // LinkedIn
      if (href.includes("linkedin.com/") && !socialLinks.linkedin) {
        socialLinks.linkedin = href;
      }
      // TikTok
      if (href.includes("tiktok.com/") && !socialLinks.tiktok) {
        socialLinks.tiktok = href;
      }
      // Pinterest
      if (href.includes("pinterest.com/") && !socialLinks.pinterest) {
        socialLinks.pinterest = href;
      }
    });

    // Strategy 2: Look specifically in footer, header, and social hub elements
    const socialSelectors = [
      "footer a[href*='facebook']",
      "footer a[href*='instagram']",
      "footer a[href*='twitter']",
      "footer a[href*='x.com']",
      "footer a[href*='linkedin']",
      "footer a[href*='tiktok']",
      "footer a[href*='pinterest']",
      "header a[href*='facebook']",
      "header a[href*='instagram']",
      ".social a[href]",
      ".dmSocialHub a[href]",
      "[class*='social'] a[href]"
    ];

    socialSelectors.forEach(selector => {
      $(selector).each((_, element) => {
        const href = $(element).attr("href") || "";
        
        if (href.includes("facebook.com/") && !socialLinks.facebook) {
          socialLinks.facebook = href;
        }
        if (href.includes("instagram.com/") && !socialLinks.instagram) {
          socialLinks.instagram = href;
        }
        if ((href.includes("twitter.com/") || href.includes("x.com/")) && !socialLinks.twitter) {
          socialLinks.twitter = href;
        }
        if (href.includes("linkedin.com/") && !socialLinks.linkedin) {
          socialLinks.linkedin = href;
        }
        if (href.includes("tiktok.com/") && !socialLinks.tiktok) {
          socialLinks.tiktok = href;
        }
        if (href.includes("pinterest.com/") && !socialLinks.pinterest) {
          socialLinks.pinterest = href;
        }
      });
    });

    // Strategy 3: Look for aria-labels that indicate social media
    $("a[aria-label]").each((_, element) => {
      const label = ($(element).attr("aria-label") || "").toLowerCase();
      const href = $(element).attr("href") || "";
      
      if (label.includes("facebook") && href.includes("facebook.com") && !socialLinks.facebook) {
        socialLinks.facebook = href;
      }
      if (label.includes("instagram") && href.includes("instagram.com") && !socialLinks.instagram) {
        socialLinks.instagram = href;
      }
      if ((label.includes("twitter") || label.includes("x.com")) && !socialLinks.twitter) {
        socialLinks.twitter = href;
      }
      if (label.includes("linkedin") && href.includes("linkedin.com") && !socialLinks.linkedin) {
        socialLinks.linkedin = href;
      }
      if (label.includes("tiktok") && href.includes("tiktok.com") && !socialLinks.tiktok) {
        socialLinks.tiktok = href;
      }
      if (label.includes("pinterest") && href.includes("pinterest.com") && !socialLinks.pinterest) {
        socialLinks.pinterest = href;
      }
    });

    console.log("🔗 Extracted social links:", socialLinks);
    return socialLinks;
  }

  private async fetchPage(url: string): Promise<PageContent | null> {
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; BrandDNABot/1.0)",
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) return null;

      const html = await response.text();
      const $ = cheerio.load(html);

      $("script, style, nav, noscript").remove();

      const title = $("title").text().trim() || $("h1").first().text().trim();
      const description =
        $('meta[name="description"]').attr("content") || "";

      const headings: string[] = [];
      $("h1, h2, h3").each((_, el) => {
        const text = $(el).text().trim();
        if (text) headings.push(text);
      });

      const links: { text: string; url: string }[] = [];
      $("a[href]").each((_, el) => {
        const href = $(el).attr("href");
        if (href) {
          const fullUrl = this.normalizeUrl(href);
          if (fullUrl && this.isValidUrl(fullUrl)) {
            links.push({
              text: $(el).text().trim(),
              url: fullUrl,
            });
          }
        }
      });

      const images: { alt: string; src: string }[] = [];
      $("img[src]").each((_, el) => {
        const src = $(el).attr("src");
        const alt = $(el).attr("alt") || "";
        if (src) {
          images.push({ alt, src });
        }
      });

      const bodyText = $("body")
        .text()
        .replace(/\s+/g, " ")
        .trim()
        .substring(0, 5000);

      return {
        url,
        title,
        description,
        text: bodyText,
        headings,
        links,
        images,
      };
    } catch (error) {
      console.error(`Error fetching ${url}:`, error);
      return null;
    }
  }

  async crawl(): Promise<ExtractedData> {
    const pages: PageContent[] = [];
    const urlsToVisit: string[] = [this.baseUrl];
    let socialLinks: SocialLinks = {};

    while (urlsToVisit.length > 0 && pages.length < this.maxPages) {
      const currentUrl = urlsToVisit.shift()!;

      if (this.visitedUrls.has(currentUrl)) continue;
      this.visitedUrls.add(currentUrl);

      const pageContent = await this.fetchPage(currentUrl);
      if (pageContent) {
        pages.push(pageContent);

        // Extract social links from the first page (homepage)
        if (pages.length === 1) {
          const response = await fetch(currentUrl);
          const html = await response.text();
          const $ = cheerio.load(html);
          socialLinks = this.extractSocialLinks($);
        }

        pageContent.links.forEach((link) => {
          if (
            !this.visitedUrls.has(link.url) &&
            !urlsToVisit.includes(link.url)
          ) {
            urlsToVisit.push(link.url);
          }
        });
      }

      await new Promise((resolve) => setTimeout(resolve, Math.max(500, 1000 - pages.length * 50)));
    }

    return {
      pages,
      totalPages: pages.length,
      socialLinks
    };
  }
}