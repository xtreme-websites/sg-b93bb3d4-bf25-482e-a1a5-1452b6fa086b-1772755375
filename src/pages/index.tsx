import { useState } from "react";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Sparkles, CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [url, setUrl] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "processing" | "completed" | "failed">("idle");
  const { toast } = useToast();

  const handleAnalyze = async () => {
    if (!url || !email) {
      toast({
        title: "Required Fields",
        description: "Please enter both website URL and your email",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    setStatus("processing");

    try {
      const response = await fetch("/api/analyze-website", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          website_url: url,
          user_email: email
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Analysis failed");
      }

      setJobId(data.jobId);
      pollJobStatus(data.jobId);
    } catch (error) {
      setStatus("failed");
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Something went wrong",
        variant: "destructive"
      });
      setLoading(false);
    }
  };

  const pollJobStatus = async (id: string) => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/job-status/${id}`);
        const job = await response.json();

        if (job.status === "completed") {
          clearInterval(interval);
          setStatus("completed");
          setLoading(false);
          
          // Redirect to dashboard
          window.location.href = `/dashboard?profileId=${job.profile_id}`;
        } else if (job.status === "failed") {
          clearInterval(interval);
          setStatus("failed");
          setLoading(false);
          toast({
            title: "Analysis Failed",
            description: job.error_message || "Something went wrong",
            variant: "destructive"
          });
        }
      } catch (error) {
        clearInterval(interval);
        setStatus("failed");
        setLoading(false);
      }
    }, 2000);
  };

  return (
    <>
      <SEO
        title="Xtreme Brand DNA Engine - AI-Powered Brand Analysis"
        description="Extract your complete brand identity from your website using AI"
      />

      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
        <div className="max-w-4xl mx-auto px-4 py-16">
          {/* Hero */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Sparkles className="h-4 w-4" />
              AI-Powered Brand Intelligence
            </div>
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-4 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Xtreme Brand DNA Engine
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Transform your website into a comprehensive brand identity profile. 
              AI analyzes up to 25 pages to extract your core values, services, and unique voice.
            </p>
          </div>

          {/* Main Card */}
          <Card className="shadow-2xl">
            <CardHeader>
              <CardTitle>Analyze Your Website</CardTitle>
              <CardDescription>
                Enter your website URL and we'll crawl up to 25 pages to build your complete Brand DNA
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  type="url"
                  placeholder="https://yourwebsite.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  disabled={loading}
                  className="text-lg"
                />
                <Button
                  onClick={handleAnalyze}
                  disabled={loading}
                  size="lg"
                  className="min-w-32"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Analyze
                    </>
                  )}
                </Button>
              </div>

              <Input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="text-lg"
              />

              {/* Status Messages */}
              {status === "processing" && (
                <Alert>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <AlertDescription>
                    Crawling your website and analyzing brand identity... This may take 30-60 seconds.
                  </AlertDescription>
                </Alert>
              )}

              {status === "completed" && (
                <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-700 dark:text-green-300">
                    Analysis complete! Redirecting to your Brand DNA dashboard...
                  </AlertDescription>
                </Alert>
              )}

              {status === "failed" && (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    Analysis failed. Please check the URL and try again.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            {[
              {
                title: "Multi-Page Analysis",
                description: "Crawls up to 25 pages including About, Services, and Team"
              },
              {
                title: "AI-Powered Extraction",
                description: "Gemini AI synthesizes your brand identity from all content"
              },
              {
                title: "Shareable Context",
                description: "Generate links for AI agents to instantly understand your brand"
              }
            ].map((feature, idx) => (
              <Card key={idx} className="border-2">
                <CardHeader>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}