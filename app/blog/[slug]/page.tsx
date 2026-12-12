import { notFound } from "next/navigation";
import Link from "next/link";
import { Calendar, Clock, Eye, Heart, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import {
  extractFirstImageFromContent,
  removeFirstImageFromContent,
} from "@/lib/utils";
import CommentSection from "@/components/comments/CommentSection";
import RelatedArticles from "@/components/blog/RelatedArticles";
import SocialShare from "@/components/blog/SocialShare";
import ArticleSidebar from "@/components/blog/ArticleSidebar";
import ViewTracker from "@/components/blog/ViewTracker";
import LikeButton from "@/components/blog/LikeButton";
import TableOfContents from "@/components/blog/TableOfContents";
import { processArticleContent } from "@/lib/article-toc";
import type { Metadata } from "next";

const siteUrl = "https://www.azbytegems.com";

// Make article pages dynamic to prevent build-time generation
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Article not found", robots: { index: false, follow: false } };

  const description = (post.description || post.excerpt || post.summary || `${post.title} — a practical guide from AzByteGems.`)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  const canonical = `/blog/${encodeURIComponent(post.slug || slug)}`;
  const image = post.hero_image || post.filtered_images?.[0] || post.featuredImage || post.img || post.imageUrl || extractFirstImageFromContent(post.content || "");
  const socialImage = typeof image === "string" && !image.startsWith("data:") ? image : undefined;

  return {
    title: post.title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      siteName: "AzByteGems",
      title: post.title,
      description,
      url: canonical,
      images: socialImage ? [{ url: socialImage, alt: post.title }] : undefined,
    },
    twitter: {
      card: socialImage ? "summary_large_image" : "summary",
      title: post.title,
      description,
      images: socialImage ? [socialImage] : undefined,
    },
  };
}

async function getPost(slug: string): Promise<any | null> {
  try {
    console.log("🔍 [getPost] Fetching post with slug:", slug);
    
    // Get client - MongoDB driver handles timeouts internally
    let client;
    try {
      client = await clientPromise;
      console.log("🔍 [getPost] MongoDB client connected");
    } catch (connError: any) {
      console.error("❌ [getPost] Failed to connect to MongoDB:", connError);
      if (connError.name === "MongoServerSelectionError" || connError.name === "MongoNetworkTimeoutError") {
        console.error("❌ [getPost] MongoDB connection timeout. Check:");
        console.error("   1. MongoDB Atlas cluster is running (not paused)");
        console.error("   2. IP whitelist includes your IP (or 0.0.0.0/0 for testing)");
        console.error("   3. DATABASE_URL environment variable is correct");
      }
      return null;
    }
    
    const db = client.db("ARTICLES");
    const collection = db.collection("final_articles");

    let post: any = null;

    // Try by ObjectId first (for MongoDB ObjectIds)
    if (ObjectId.isValid(slug)) {
      try {
        const objectId = new ObjectId(slug);
        post = await collection.findOne({ _id: objectId }, { maxTimeMS: 5000 });
        if (post) {
          console.log("✅ Found post by _id (ObjectId)");
        }
      } catch (e) {
        console.error("Error searching by _id (ObjectId):", e);
      }
    }

    // Try by string _id (for documents with string IDs like Prisma CUIDs)
    if (!post) {
      try {
        // Use type assertion since MongoDB can accept string _id values
        post = await collection.findOne({ _id: slug as any }, { maxTimeMS: 5000 });
        if (post) {
          console.log("✅ Found post by _id (string)");
        }
      } catch (e) {
        console.error("Error searching by _id (string):", e);
      }
    }

    // Try by slug field
    if (!post) {
      try {
        post = await collection.findOne({ slug: slug }, { maxTimeMS: 5000 });
        if (post) {
          console.log("✅ Found post by slug field");
        }
      } catch (e) {
        console.error("Error searching by slug:", e);
      }
    }

    // Try case-insensitive slug
    if (!post) {
      try {
        post = await collection.findOne(
          { slug: { $regex: new RegExp(`^${slug}$`, "i") } },
          { maxTimeMS: 5000 }
        );
      } catch (e) {
        console.error("Error in case-insensitive search:", e);
      }
    }

    if (!post) {
      return null;
    }

    return {
      ...post,
      _id: post._id.toString(),
    };
  } catch (error: any) {
    console.error("❌ [getPost] Error fetching post:", error);
    if (error?.name === "MongoNetworkTimeoutError" || error?.name === "MongoServerSelectionError") {
      console.error("❌ [getPost] MongoDB timeout error - article may exist but connection is slow");
      console.error("❌ [getPost] Check MongoDB Atlas dashboard - cluster may be paused or slow");
    }
    return null;
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  try {
    const { slug: rawSlug } = await params;
    const slug = decodeURIComponent(rawSlug);

    const post = await getPost(slug);

    if (!post) {
      notFound();
    }

    const postDate = post.date || post.publishedAt || post.createdAt;
    const rawContent = post.content || post.description || "";

    // Extract first image from content if no img field exists
    const extractedImage = extractFirstImageFromContent(rawContent);

    // Get first image from filtered_images array if it exists
    const filteredImage =
      post.filtered_images &&
      Array.isArray(post.filtered_images) &&
      post.filtered_images.length > 0
        ? post.filtered_images[0]
        : null;

    // Determine the cover image - prioritize hero_image, then filtered_images, then existing img fields, then extracted image
    const postImage =
      post.hero_image ||
      filteredImage ||
      post.img ||
      post.featuredImage ||
      post.image ||
      post.imageUrl ||
      extractedImage ||
      null; // Don't set default here, we'll handle it in the render

    // Remove the first image from content to prevent duplicate display
    // If we have a cover image (either from img field or extracted), remove first image from content
    const postContent = postImage
      ? removeFirstImageFromContent(rawContent)
      : rawContent;
    const { html: articleHtml, headings } = processArticleContent(postContent || "");
    const showToc = headings.length > 0;

    const postTopic = post.topic || post.category || "";

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <ViewTracker slug={slug} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div
            className={
              showToc
                ? "lg:grid lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:gap-12"
                : "grid grid-cols-1 lg:grid-cols-4 gap-8"
            }
          >
            {/* Main Article Content */}
            <article className={showToc ? "min-w-0" : "lg:col-span-3"}>
              {/* Back Button */}
              <Link
                href="/blog"
                className="inline-flex items-center text-[#0a73b0] dark:text-blue-400 hover:text-[#2a9bd0] dark:hover:text-blue-300 mb-6 transition-colors"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Blog
              </Link>

              {/* Header */}
              <header className="mb-8">
                {postTopic && (
                  <span className="inline-block px-3 py-1 mb-4 text-sm font-medium text-[#0a73b0] dark:text-blue-400 bg-[#0a73b0]/10 dark:bg-blue-400/20 rounded-full">
                    {postTopic}
                  </span>
                )}

                <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-gray-100 mb-4">
                  {post.title}
                </h1>

                {/* Meta Information */}
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-6">
                  {post.author && (
                    <div className="flex items-center">
                      <span className="font-medium">{post.author}</span>
                    </div>
                  )}
                  {postDate && (
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1" />
                      {format(new Date(postDate), "MMMM dd, yyyy")}
                    </div>
                  )}
                  {post.readingTime && (
                    <div className="flex items-center">
                      <Clock className="w-4 h-4 mr-1" />
                      {post.readingTime}
                    </div>
                  )}
                  <div className="flex items-center">
                    <Eye className="w-4 h-4 mr-1" />
                    <span data-view-count>{post.views || 0} views</span>
                  </div>
                  <LikeButton
                    slug={slug}
                    initialLikes={post.likes || 0}
                  />
                </div>
              </header>

              {/* Featured Image - Only show if we have an image, otherwise skip */}
              {postImage && postImage !== "/images/azbyte.jpeg" && (
                <div className="relative w-full h-64 md:h-96 mb-8 rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-700">
                  <img
                    src={postImage}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {showToc && (
                <div className="mb-8 lg:hidden">
                  <TableOfContents headings={headings} variant="inline" />
                </div>
              )}

              {/* Content */}
              <div className="article-prose prose prose-lg max-w-none dark:prose-invert prose-headings:font-bold prose-headings:text-gray-900 dark:prose-headings:text-gray-100 prose-p:text-gray-700 dark:prose-p:text-gray-300 prose-a:text-[#0a73b0] dark:prose-a:text-blue-400 prose-a:no-underline hover:prose-a:underline prose-strong:font-bold prose-em:italic prose-ul:list-disc prose-ol:list-decimal">
                {articleHtml ? (
                  <div
                    dangerouslySetInnerHTML={{ __html: articleHtml }}
                    className="article-body text-gray-700 dark:text-gray-300 leading-relaxed"
                  />
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">
                    {post.description || post.excerpt}
                  </p>
                )}
              </div>

              {/* Tags */}
              {post.tags && post.tags.length > 0 && (
                <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
                    Tags
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {post.tags.map((tag: string, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Social Share */}
              <SocialShare
                title={post.title}
                url={`${siteUrl}/blog/${encodeURIComponent(post.slug || slug)}`}
                description={post.description}
              />

              {/* Related Articles */}
              {postTopic && (
                <RelatedArticles topic={postTopic} currentPostId={post._id} />
              )}

              {/* Comments Section */}
              <CommentSection postSlug={slug} />
            </article>

            {showToc ? (
              <aside className="hidden lg:block">
                <div className="sticky top-24">
                  <div className="sticky top-24 rounded-xl border border-slate-200/80 bg-white/75 p-4 shadow-sm backdrop-blur-md dark:border-slate-700/80 dark:bg-gray-900/70">
                    <TableOfContents headings={headings} />
                  </div>
                  <ArticleSidebar currentPostId={post._id} placement="under-toc" />
                </div>
              </aside>
            ) : (
              <ArticleSidebar currentPostId={post._id} />
            )}
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error("Error in BlogPostPage:", error);
    notFound();
  }
}
