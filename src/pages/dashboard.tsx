import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Check, ExternalLink, Copy, Save } from "lucide-react";
import { brandAnalysisService } from "@/services/brandAnalysisService";
import { useToast } from "@/hooks/use-toast";

interface BrandDNA {
  company_name: string;
  tagline?: string;
  core_services: string[];
  target_audience: string;
  tone_of_voice: string;
  key_differentiators: string[];
  color_palette?: string[];
  industry?: string;
}

export default function Dashboard() {
  const router = useRouter();
  const { profileId } = router.query;
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [brandDNA, setBrandDNA] = useState<BrandDNA | null>(null);
  const [shareToken, setShareToken] = useState<string>("");

  useEffect(() => {
    if (profileId && typeof profileId === "string") {
      loadProfile(profileId);
    }
  }, [profileId]);

  const loadProfile = async (id: string) => {
    try {
      const profile = await brandAnalysisService.getProfile(id);
      // Map database columns back to BrandDNA interface if raw_analysis_data is missing properties
      // or prioritize raw_analysis_data if available
      const rawData = profile.raw_analysis_data as unknown as BrandDNA;
      
      const mergedData: BrandDNA = {
        company_name: profile.company_name || rawData?.company_name || "",
        tagline: profile.tagline || rawData?.tagline,
        core_services: profile.core_services || rawData?.core_services || [],
        target_audience: profile.target_audience || rawData?.target_audience || "",
        tone_of_voice: profile.tone_of_voice || rawData?.tone_of_voice || "",
        key_differentiators: profile.key_differentiators || rawData?.key_differentiators || [],
        color_palette: profile.brand_colors || rawData?.color_palette || [],
        industry: profile.industry || rawData?.industry
      };

      setBrandDNA(mergedData);
      
      // Generate share token if not exists
      const token = await brandAnalysisService.generateShareToken(id);
      setShareToken(token.token);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load brand profile",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profileId || !brandDNA) return;

    setSaving(true);
    try {
      await brandAnalysisService.updateProfile(profileId as string, brandDNA);
      toast({
        title: "Saved!",
        description: "Your brand DNA has been updated"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save changes",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const copyShareLink = () => {
    const shareUrl = `${window.location.origin}/share/${shareToken}`;
    navigator.clipboard.writeText(shareUrl);
    toast({
      title: "Copied!",
      description: "Share link copied to clipboard"
    });
  };

  const copyContextLink = () => {
    const contextUrl = `${window.location.origin}/api/dna/${profileId}/context`;
    navigator.clipboard.writeText(contextUrl);
    toast({
      title: "Copied!",
      description: "AI context link copied to clipboard"
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!brandDNA) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Brand profile not found</p>
      </div>
    );
  }

  return (
    <>
      <SEO
        title={`${brandDNA.company_name} - Brand DNA Dashboard`}
        description="Review and edit your brand identity profile"
      />
      
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 py-12 px-4">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold tracking-tight">{brandDNA.company_name}</h1>
              <p className="text-muted-foreground mt-2">Review and refine your brand identity</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={copyShareLink} variant="outline" size="sm">
                <Copy className="h-4 w-4 mr-2" />
                Share Link
              </Button>
              <Button onClick={copyContextLink} variant="outline" size="sm">
                <ExternalLink className="h-4 w-4 mr-2" />
                AI Context
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </Button>
            </div>
          </div>

          {/* Core Identity */}
          <Card>
            <CardHeader>
              <CardTitle>Core Identity</CardTitle>
              <CardDescription>The foundation of your brand</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="company_name">Company Name</Label>
                <Input
                  id="company_name"
                  value={brandDNA.company_name}
                  onChange={(e) => setBrandDNA({ ...brandDNA, company_name: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="tagline">Tagline / Value Proposition</Label>
                <Input
                  id="tagline"
                  value={brandDNA.tagline || ""}
                  onChange={(e) => setBrandDNA({ ...brandDNA, tagline: e.target.value })}
                  placeholder="Your main value proposition"
                />
              </div>

              <div>
                <Label htmlFor="industry">Industry</Label>
                <Input
                  id="industry"
                  value={brandDNA.industry || ""}
                  onChange={(e) => setBrandDNA({ ...brandDNA, industry: e.target.value })}
                  placeholder="e.g., Digital Marketing, SaaS, E-commerce"
                />
              </div>
            </CardContent>
          </Card>

          {/* Services */}
          <Card>
            <CardHeader>
              <CardTitle>Core Services</CardTitle>
              <CardDescription>What you offer to clients</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={brandDNA.core_services.join("\n")}
                onChange={(e) => setBrandDNA({
                  ...brandDNA,
                  core_services: e.target.value.split("\n").filter(s => s.trim())
                })}
                rows={6}
                placeholder="One service per line"
              />
            </CardContent>
          </Card>

          {/* Audience & Voice */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Target Audience</CardTitle>
                <CardDescription>Who you serve</CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={brandDNA.target_audience}
                  onChange={(e) => setBrandDNA({ ...brandDNA, target_audience: e.target.value })}
                  rows={4}
                  placeholder="Describe your ideal customer"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tone of Voice</CardTitle>
                <CardDescription>How you communicate</CardDescription>
              </CardHeader>
              <CardContent>
                <Input
                  value={brandDNA.tone_of_voice}
                  onChange={(e) => setBrandDNA({ ...brandDNA, tone_of_voice: e.target.value })}
                  placeholder="e.g., Professional, Friendly, Technical"
                />
                <div className="mt-4 flex flex-wrap gap-2">
                  {["Professional", "Casual", "Technical", "Friendly", "Authoritative", "Playful"].map((tone) => (
                    <Badge
                      key={tone}
                      variant={brandDNA.tone_of_voice.toLowerCase().includes(tone.toLowerCase()) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => setBrandDNA({ ...brandDNA, tone_of_voice: tone })}
                    >
                      {tone}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Differentiators */}
          <Card>
            <CardHeader>
              <CardTitle>Key Differentiators</CardTitle>
              <CardDescription>What makes you unique</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={brandDNA.key_differentiators.join("\n")}
                onChange={(e) => setBrandDNA({
                  ...brandDNA,
                  key_differentiators: e.target.value.split("\n").filter(s => s.trim())
                })}
                rows={5}
                placeholder="One differentiator per line"
              />
            </CardContent>
          </Card>

          {/* Color Palette */}
          {brandDNA.color_palette && brandDNA.color_palette.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Brand Colors</CardTitle>
                <CardDescription>Detected color palette</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4">
                  {brandDNA.color_palette.map((color, idx) => (
                    <div key={idx} className="text-center">
                      <div
                        className="w-16 h-16 rounded-lg border-2 border-slate-200 dark:border-slate-700"
                        style={{ backgroundColor: color }}
                      />
                      <p className="text-xs mt-2 font-mono">{color}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Bar */}
          <div className="flex justify-end gap-2 pt-4">
            <Button onClick={handleSave} size="lg" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Save & Approve
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}