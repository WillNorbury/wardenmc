import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import rehypeRaw from "rehype-raw";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, Share2 } from "lucide-react";
import { toast } from "sonner";
import Footer from "@/components/site/Footer";
import { SEO } from "@/components/site/SEO";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const ogImageFor = (title: string, eyebrow = "Announcement") =>
  `${SUPABASE_URL}/functions/v1/og-image?eyebrow=${encodeURIComponent(eyebrow)}&title=${encodeURIComponent(title)}`;

type Priority = "low" | "normal" | "high" | "urgent";

type Article = {
  id: string;
  title: string;
  content: string;
  cover_url: string | null;
  priority: Priority;
  created_at: string;
};

const priorityStyles: Record<Priority, string> = {
  low: "bg-muted text-muted-foreground border-border",
  normal: "bg-primary/15 text-primary border-primary/30",
  high: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  urgent: "bg-destructive/15 text-destructive border-destructive/30",
};

const NewsArticle = () => {
  const { slug } = useParams<{ slug: string }>();
  const articleQuery = useQuery({
    queryKey: ["published-news-article", slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("news")
        .select("id,title,content,cover_url,priority,created_at")
        .eq("slug", slug!)
        .eq("published", true)
        .maybeSingle();
      if (error) throw error;
      return data as Article | null;
    },
  });
  const article = articleQuery.data;

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: article?.title ?? "Announcement", url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard");
      }
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {article && (
        <>
          <SEO
            title={`${article.title} — Warden Network`}
            description={(article.content || "").slice(0, 155).replace(/\s+/g, " ").trim() || "Warden Network announcement"}
            path={`/news/${slug}`}
            image={article.cover_url || ogImageFor(article.title)}
            type="article"
          />
          <Helmet>
            <script type="application/ld+json">{JSON.stringify({
              "@context": "https://schema.org",
              "@type": "NewsArticle",
              headline: article.title,
              datePublished: article.created_at,
              image: article.cover_url ? [article.cover_url] : [ogImageFor(article.title)],
              mainEntityOfPage: `https://wardenhq.xyz/news/${slug}`,
              publisher: {
                "@type": "Organization",
                name: "Warden Network",
                logo: { "@type": "ImageObject", url: "https://wardenhq.xyz/icon-512.png" },
              },
            })}</script>
          </Helmet>
        </>
      )}
      <main className="container flex-1 pt-10 pb-16 max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link to="/news"><ArrowLeft className="h-4 w-4" /> Back to news</Link>
          </Button>
          <Button variant="outline" size="sm" onClick={share} className="gap-1.5">
            <Share2 className="h-4 w-4" /> Share
          </Button>
        </div>

        {articleQuery.isPending ? (
          <div className="space-y-4" aria-label="Loading article">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : articleQuery.isError ? (
          <div className="text-center py-20" role="alert">
            <h1 className="text-2xl font-bold mb-2">Announcement couldn’t load</h1>
            <p className="text-muted-foreground mb-4">Check your connection and try again.</p>
            <Button variant="outline" onClick={() => articleQuery.refetch()}>Try again</Button>
          </div>
        ) : !article ? (
          <div className="text-center py-20">
            <h1 className="text-2xl font-bold mb-2">Announcement not found</h1>
            <p className="text-muted-foreground">It may have been unpublished or removed.</p>
          </div>
        ) : (
          <article>
            {article.cover_url && (
              <img
                src={article.cover_url}
                alt={article.title}
                className="w-full rounded-xl mb-6 aspect-[16/9] object-cover border border-border/60"
              />
            )}

            <div className="flex items-center gap-3 mb-3 text-sm">
              <Badge variant="outline" className={priorityStyles[article.priority]}>
                {article.priority}
              </Badge>
              <span className="text-muted-foreground">
                {new Date(article.created_at).toLocaleString(undefined, {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            </div>

            <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-5">
              {article.title}
            </h1>

            <div className="prose prose-invert max-w-none text-foreground/85 leading-relaxed text-[15px] prose-headings:font-bold prose-headings:tracking-tight prose-a:text-primary prose-strong:text-foreground prose-code:text-primary">
              <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} rehypePlugins={[rehypeRaw]}>
                {article.content}
              </ReactMarkdown>
            </div>
          </article>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default NewsArticle;
