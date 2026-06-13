import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "Missing URL" }, { status: 400 });
  }

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
      },
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Failed to fetch target URL" }, { status: response.status });
    }

    const contentType = response.headers.get("content-type") || "";

    // If it's already an image, just return it directly in an array
    if (contentType.startsWith("image/")) {
      return NextResponse.json({ urls: [url] });
    }

    // If it's HTML, try to scrape image links
    if (contentType.includes("text/html")) {
      const html = await response.text();
      let extractedUrls: string[] = [];

      // 1. Try Google Photos Album format (multiple high-res images)
      const gPhotosMatches = html.match(/https:\/\/lh3\.googleusercontent\.com\/pw\/[a-zA-Z0-9_-]+/g);
      if (gPhotosMatches && gPhotosMatches.length > 0) {
        // Remove duplicates and append '=d' to ensure high resolution download
        extractedUrls = [...new Set(gPhotosMatches)].map(u => u + "=d");
      } else {
        // 2. Fallback to single image from meta tags (og:image or twitter:image)
        const ogImageMatch = html.match(/<meta property="og:image" content="([^"]+)"/i);
        const twitterImageMatch = html.match(/<meta name="twitter:image" content="([^"]+)"/i);
        const metaUrl = (ogImageMatch && ogImageMatch[1]) || (twitterImageMatch && twitterImageMatch[1]);
        
        if (metaUrl) {
          extractedUrls.push(metaUrl);
        }
      }

      if (extractedUrls.length > 0) {
        console.log("Extracted URLs:", extractedUrls);
        return NextResponse.json({ urls: extractedUrls });
      } else {
        return NextResponse.json({ error: "Could not find any images on this page" }, { status: 404 });
      }
    }

    return NextResponse.json({ error: "Unsupported content type" }, { status: 415 });
  } catch (error) {
    console.error("Error in scrape-urls API:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
