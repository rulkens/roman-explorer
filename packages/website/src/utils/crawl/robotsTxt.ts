/** The origin's robots.txt: everything allowed, and the programs sitemap named. */
export function robotsTxt(sitemapUrl: string): string {
    return `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;
}
