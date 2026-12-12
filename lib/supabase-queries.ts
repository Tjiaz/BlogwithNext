// Supabase query helpers - Converted from MongoDB queries
import { unstable_cache } from "next/cache";
import { supabase } from "./supabase";

// Cache TTL: 5 min - reduces Supabase egress significantly
const CACHE_REVALIDATE = 300;

export interface Article {
  id: string;
  _id?: string; // For backward compatibility
  title: string;
  slug: string;
  description?: string;
  excerpt?: string;
  summary?: string;
  topic?: string;
  category?: string;
  tags?: string[];
  author?: string;
  authorName?: string;
  date?: string;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  img?: string;
  featuredImage?: string;
  image?: string;
  imageUrl?: string;
  hero_image?: string;
  filtered_images?: string[];
  content?: string;
  views?: number;
  likes?: number;
}

/**
 * Get homepage data - fetches articles for hero, recent posts, and popular articles
 * Cached 5 min to reduce Supabase egress
 */
async function getHomepageDataUncached() {
  try {
    // Simplified query matching the working topic pages query
    // Remove timeout race - let Supabase handle it naturally
    const startTime = Date.now();

    // Exclude image columns - /api/article-image fetches on demand (supports base64, keeps payload small)
    const { data: articles, error } = await supabase
      .from("final_articles")
      .select(
        "id, title, slug, description, excerpt, summary, topic, category, date, published_at, created_at, author, author_name"
      )
      .eq("is_published", true)
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(12);

    const { data: popularRows, error: popularError } = await supabase
      .from("final_articles")
      .select(
        "id, title, slug, description, excerpt, summary, topic, category, date, published_at, created_at, author, author_name, views"
      )
      .eq("is_published", true)
      .order("views", { ascending: false, nullsFirst: false })
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(4);

    const elapsed = Date.now() - startTime;

    if (error) {
      const isQuotaExceeded = String(error.message || "").includes("exceed_egress_quota");
      if (isQuotaExceeded) {
        console.warn(
          `⚠️ [getHomepageData] Supabase egress quota exceeded. Content will resume when quota resets.`
        );
        return {
          heroPosts: [],
          recentPosts: [],
          popularArticles: [],
          quotaExceeded: true,
        };
      }
      console.error(
        `❌ [getHomepageData] Supabase error after ${elapsed}ms:`,
        error.message || error
      );
      return { heroPosts: [], recentPosts: [], popularArticles: [] };
    }

    if (!articles || articles.length === 0) {
      console.log(`⚠️ [getHomepageData] No articles found after ${elapsed}ms`);
      // Try a simpler query to see if RLS is blocking
      const { data: anyArticles, error: anyError } = await supabase
        .from("final_articles")
        .select("id, title, is_published")
        .limit(5);

      console.log(
        `🔍 [getHomepageData] Debug - Any articles (any status):`,
        anyArticles?.length || 0
      );
      if (anyError) {
        console.error(
          `🔍 [getHomepageData] Debug query error:`,
          anyError.message
        );
      }

      return { heroPosts: [], recentPosts: [], popularArticles: [] };
    }

    console.log(
      `✅ [getHomepageData] Fetched ${articles.length} articles in ${elapsed}ms`
    );

    const truncate = (v: string | null | undefined, max = 500): string =>
      typeof v === "string" ? v.slice(0, max) : "";

    // Image proxy - fetches actual image (URL or base64) on demand; API returns default if none
    const imageProxyUrl = (articleId: string) => `/api/article-image?id=${articleId}`;

    // Transform articles - proxy URL for all (API resolves image or default)
    const transformedArticles = articles.map((article: any) => {
      const imgUrl = imageProxyUrl(article.id);

      return {
        _id: article.id,
        id: article.id,
        title: truncate(article.title, 300),
        slug: article.slug || article.id,
        description: truncate(article.description || article.excerpt),
        excerpt: truncate(article.excerpt || article.description),
        summary: truncate(article.summary, 200),
        topic: article.topic || article.category || "",
        category: article.category || article.topic || "",
        date: article.date || article.published_at || article.created_at || "",
        publishedAt:
          article.published_at || article.date || article.created_at || "",
        createdAt:
          article.created_at || article.published_at || article.date || "",
        author: article.author || article.author_name || "Unknown",
        authorName: article.author_name || article.author || "Unknown",
        img: imgUrl,
        featuredImage: imgUrl,
        image: imgUrl,
        imageUrl: imgUrl,
        hero_image: imgUrl,
        filtered_images: imgUrl ? [imgUrl] : [],
      };
    });

    // Articles are already sorted by published_at DESC from the query
    const heroPosts = transformedArticles.slice(0, 10);
    const recentPosts = transformedArticles.slice(0, 8);
    const popularArticles = !popularError && popularRows?.length
      ? popularRows.map((article: any) => {
          const imgUrl = imageProxyUrl(article.id);
          return {
            _id: article.id,
            id: article.id,
            title: truncate(article.title, 300),
            slug: article.slug || article.id,
            description: truncate(article.description || article.excerpt),
            excerpt: truncate(article.excerpt || article.description),
            topic: article.topic || article.category || "",
            category: article.category || article.topic || "",
            date: article.date || article.published_at || article.created_at || "",
            publishedAt: article.published_at || article.date || article.created_at || "",
            createdAt: article.created_at || article.published_at || article.date || "",
            author: article.author || article.author_name || "Unknown",
            authorName: article.author_name || article.author || "Unknown",
            img: imgUrl,
            featuredImage: imgUrl,
            image: imgUrl,
            imageUrl: imgUrl,
            hero_image: imgUrl,
            filtered_images: imgUrl ? [imgUrl] : [],
          };
        })
      : transformedArticles.slice(0, 4);

    return { heroPosts, recentPosts, popularArticles };
  } catch (error: any) {
    const msg = String(error?.message || error || "");
    if (msg.includes("exceed_egress_quota")) {
      console.warn("⚠️ [getHomepageData] Supabase egress quota exceeded.");
      return {
        heroPosts: [],
        recentPosts: [],
        popularArticles: [],
        quotaExceeded: true,
      };
    }
    console.error("❌ [getHomepageData] Failed to fetch homepage data:", error);
    return { heroPosts: [], recentPosts: [], popularArticles: [] };
  }
}

// Bypass unstable_cache - payload exceeds 2MB when articles have large image/content fields.
// Page-level revalidate (300s) caches the rendered output instead.
export async function getHomepageData() {
  return getHomepageDataUncached();
}

/**
 * Get articles by year (uncached)
 */
async function getArticlesByYearUncached(years: number[], limit: number = 5) {
  try {
    const results: Record<number, any[]> = {};

    for (const year of years) {
      const startOfYear = `${year}-01-01T00:00:00.000Z`;
      const startOfNextYear = `${year + 1}-01-01T00:00:00.000Z`;

      // Query for articles in this year (check both date and published_at fields)
      // Use or() with proper syntax: "field1.gte.value1,field1.lt.value2,field2.gte.value1,field2.lt.value2"
      const { data: articles, error } = await supabase
        .from("final_articles")
        .select(
          "id, title, description, author, author_name, date, published_at, topic, category, img, featured_image, image, image_url, hero_image, filtered_images"
        )
        .eq("is_published", true)
        .or(
          `and(date.gte.${startOfYear},date.lt.${startOfNextYear}),and(published_at.gte.${startOfYear},published_at.lt.${startOfNextYear})`
        )
        .order("date", { ascending: false, nullsFirst: false })
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(limit * 2); // Get more to filter properly

      if (error) {
        console.error(`❌ [getArticlesByYear] Error for year ${year}:`, error);
        continue;
      }

      if (articles && articles.length > 0) {
        // Filter to ensure articles are actually in the year range
        const filteredArticles = articles
          .filter((article: any) => {
            const articleDate = article.date || article.published_at;
            if (!articleDate) return false;
            const date = new Date(articleDate);
            const yearStart = new Date(startOfYear);
            const yearEnd = new Date(startOfNextYear);
            return date >= yearStart && date < yearEnd;
          })
          .slice(0, limit);

        if (filteredArticles.length > 0) {
          results[year] = filteredArticles.map((article: any) => ({
            id: article.id,
            title: article.title,
            description: article.description,
            author: article.author || article.author_name || "",
            date: article.date || article.published_at || "",
            topic: article.topic || article.category || "",
            img:
              article.img ||
              article.featured_image ||
              article.image ||
              article.image_url ||
              article.hero_image ||
              null,
          }));
        }
      }
    }

    return years
      .map((year) => ({
        year,
        articles: results[year] || [],
      }))
      .filter((yearData) => yearData.articles.length > 0);
  } catch (error: any) {
    console.error("❌ [getArticlesByYear] Error:", error);
    return [];
  }
}

export async function getArticlesByYear(years: number[], limit: number = 5) {
  return unstable_cache(
    () => getArticlesByYearUncached(years, limit),
    ["articles-by-year", years.join(","), String(limit)],
    { revalidate: CACHE_REVALIDATE, tags: ["articles"] }
  )();
}

/**
 * Get top articles with pagination (uncached - used by cache wrapper)
 */
async function getTopArticlesUncached(page: number = 1, limit: number = 5) {
  try {
    const skip = (page - 1) * limit;

    const { data: articles, error } = await supabase
      .from("final_articles")
      .select(
        "id, slug, title, description, author, author_name, date, published_at, topic, category, img, featured_image, image, image_url, hero_image, filtered_images"
      )
      .eq("is_published", true)
      .order("published_at", { ascending: false, nullsFirst: false })
      .range(skip, skip + limit - 1);

    if (error) {
      console.error("❌ [getTopArticles] Supabase error:", error);
      return [];
    }

    if (!articles) return [];

    return articles.map((article: any) => {
      const filteredImage =
        article.filtered_images &&
        Array.isArray(article.filtered_images) &&
        article.filtered_images.length > 0
          ? article.filtered_images[0]
          : null;

      let imageUrl =
        article.hero_image ||
        filteredImage ||
        article.img ||
        article.featured_image ||
        article.image ||
        article.image_url ||
        null;

      if (!imageUrl) {
        imageUrl = "/images/azbyte.jpeg";
      }

      return {
        id: article.id,
        _id: article.id,
        slug: article.slug || article.id,
        title: article.title,
        description: article.description,
        author: article.author || article.author_name || "",
        date: article.date || article.published_at || "",
        topic: article.topic || article.category || "",
        img: imageUrl,
      };
    });
  } catch (error: any) {
    console.error("❌ [getTopArticles] Error:", error);
    return [];
  }
}

export async function getTopArticles(page: number = 1, limit: number = 5) {
  return unstable_cache(
    () => getTopArticlesUncached(page, limit),
    ["top-articles", String(page), String(limit)],
    { revalidate: CACHE_REVALIDATE, tags: ["articles"] }
  )();
}

/**
 * Get articles with search, pagination, and filtering (uncached)
 */
async function getArticlesUncached(params: {
  page?: number;
  limit?: number;
  search?: string;
  topic?: string;
}) {
  try {
    const page = params.page || 1;
    const limit = params.limit || 12;
    const skip = (page - 1) * limit;

    // Exclude image columns - they may contain large base64 data
    // Images are fetched on-demand via /api/article-image proxy
    let query = supabase
      .from("final_articles")
      .select(
        "id, title, slug, description, excerpt, topic, category, date, published_at, created_at, author, author_name, tags",
        { count: "exact" }
      )
      .eq("is_published", true);

    // Apply topic filter (case-insensitive exact match)
    if (params.topic) {
      query = query.or(
        `topic.ilike.${params.topic},category.ilike.${params.topic}`
      );
    }

    // Apply search filter - search title/description/excerpt (content excluded - too slow)
    if (params.search) {
      const searchTerm = params.search.trim();
      query = query.or(
        `title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,excerpt.ilike.%${searchTerm}%,topic.ilike.%${searchTerm}%,author.ilike.%${searchTerm}%,category.ilike.%${searchTerm}%`
      );
    }

    // Single order - uses index, faster
    query = query.order("published_at", { ascending: false, nullsFirst: false });

    // Apply pagination
    const {
      data: articles,
      error,
      count,
    } = await query.range(skip, skip + limit - 1);

    if (error) {
      console.error("❌ [getArticles] Supabase error:", error);
      return { data: [], total: 0, page, limit, totalPages: 0 };
    }

    if (!articles) {
      return { data: [], total: count || 0, page, limit, totalPages: 0 };
    }

    // Transform articles - use image proxy URL (fetches image on-demand)
    const imageProxyUrl = (articleId: string) => `/api/article-image?id=${articleId}`;
    
    const transformedArticles = articles.map((article: any) => {
      const imgUrl = imageProxyUrl(article.id);

      return {
        _id: article.id,
        id: article.id,
        title: article.title,
        slug: article.slug || article.id,
        description: article.description,
        excerpt: article.excerpt,
        topic: article.topic || article.category || "",
        category: article.category || article.topic || "",
        date: article.date || article.published_at || article.created_at || "",
        publishedAt:
          article.published_at || article.date || article.created_at || "",
        createdAt: article.created_at || "",
        author: article.author || article.author_name || "Unknown",
        img: imgUrl,
        featuredImage: imgUrl,
        image: imgUrl,
        tags: article.tags || [],
      };
    });

    const total = count || 0;
    const totalPages = Math.ceil(total / limit);

    return {
      data: transformedArticles,
      total,
      page,
      limit,
      totalPages,
    };
  } catch (error: any) {
    console.error("❌ [getArticles] Error:", error);
    return { data: [], total: 0, page: 1, limit: 12, totalPages: 0 };
  }
}

// Bypass unstable_cache - payload exceeds 2MB when articles have large base64 image fields.
// Page-level revalidate and Cache-Control headers handle caching instead.
export async function getArticles(params: {
  page?: number;
  limit?: number;
  search?: string;
  topic?: string;
}) {
  return getArticlesUncached(params);
}

/**
 * Get a single article by slug or ID (uncached - article pages need fresh views/likes)
 */
async function getArticleUncached(slug: string): Promise<Article | null> {
  try {
    console.log("🔍 [getArticle] Fetching article with slug:", slug);

    // Try to find by slug first
    let { data: article, error } = await supabase
      .from("final_articles")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    // Only UUID-shaped values can be compared against the id column.
    // Passing a normal slug to this UUID column creates avoidable PostgREST 400s.
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);
    if (!error && !article && isUuid) {
      const { data: articleById, error: errorById } = await supabase
        .from("final_articles")
        .select("*")
        .eq("id", slug)
        .eq("is_published", true)
        .maybeSingle();

      if (errorById) {
        console.error("❌ [getArticle] Supabase ID lookup error:", errorById);
        return null;
      }
      article = articleById;
    }

    if (error) {
      console.error("❌ [getArticle] Supabase slug lookup error:", error);
      return null;
    }

    if (!article) {
      console.log("❌ [getArticle] Article not found for slug:", slug);
      return null;
    }

    console.log("✅ [getArticle] Found article:", article.title);

    // Transform to match expected format
    return {
      id: article.id,
      _id: article.id,
      title: article.title,
      slug: article.slug,
      description: article.description || "",
      excerpt: article.excerpt || "",
      summary: article.summary || "",
      topic: article.topic || article.category || "",
      category: article.category || article.topic || "",
      date: article.date || article.published_at || article.created_at || "",
      publishedAt:
        article.published_at || article.date || article.created_at || "",
      createdAt: article.created_at || "",
      updatedAt: article.updated_at || "",
      author: article.author || article.author_name || "Unknown",
      authorName: article.author_name || article.author || "Unknown",
      img:
        article.img ||
        article.featured_image ||
        article.image ||
        article.image_url ||
        article.hero_image ||
        null,
      featuredImage:
        article.featured_image ||
        article.img ||
        article.image ||
        article.image_url ||
        article.hero_image ||
        null,
      image:
        article.image ||
        article.img ||
        article.featured_image ||
        article.image_url ||
        article.hero_image ||
        null,
      imageUrl:
        article.image_url ||
        article.img ||
        article.featured_image ||
        article.image ||
        article.hero_image ||
        null,
      hero_image:
        article.hero_image ||
        article.img ||
        article.featured_image ||
        article.image ||
        article.image_url ||
        null,
      filtered_images: article.filtered_images || [],
      content: article.content || "",
      views: article.views || 0,
      likes: article.likes || 0,
    };
  } catch (error: any) {
    console.error("❌ [getArticle] Error fetching article:", error);
    return null;
  }
}

// Slugs that exceed 2MB cache limit - fetch directly without caching
const UNCACHED_ARTICLE_SLUGS = new Set([
  "7-ai-coding-subscription-plans-that-let-you-build-without-worrying-about-api-costs",
  "buiding-modern-apps-with-tech-stack-vibe-coding",
]);

/** Get article - cached 2 min, except for known large articles (>2MB) */
export async function getArticle(slug: string): Promise<Article | null> {
  if (UNCACHED_ARTICLE_SLUGS.has(slug)) {
    return getArticleUncached(slug);
  }
  return unstable_cache(
    () => getArticleUncached(slug),
    ["article", slug],
    { revalidate: 120, tags: ["articles", `article-${slug}`] }
  )();
}
