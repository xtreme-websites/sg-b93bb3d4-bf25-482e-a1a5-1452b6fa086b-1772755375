import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Check, ExternalLink, Copy, Save, Building2, Phone, Briefcase, Users, ChevronRight, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface BrandProfile {
  id: string;
  company_name: string;
  tagline?: string;
  website_url: string;
  
  // Company Info
  short_description?: string;
  long_description?: string;
  about_us?: string;
  process_explanation?: string;
  years_experience?: number;
  projects_completed?: number;
  legal_name?: string;
  business_type?: string;
  satisfaction_guarantee?: string;
  awards_partnerships?: string[];
  
  // Contact Info
  business_email?: string;
  business_phone?: string;
  business_category?: string;
  secondary_categories?: string[];
  hours_operation?: string;
  service_areas?: string[];
  social_links?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    tiktok?: string;
    linkedin?: string;
    pinterest?: string;
  };
  payment_methods?: string[];
  
  // Services
  core_services?: string[];
  services_detailed?: Array<{
    name: string;
    target_demographic?: string;
    client_problems?: string;
    solution?: string;
    key_point?: string;
    process?: string;
    faqs?: Array<{ question: string; answer: string }>;
  }>;
  
  // Audience
  target_audience?: string;
  tone_of_voice?: string;
  key_differentiators?: string[];
  audience_questions?: Array<{ question: string; answer: string }>;
  
  industry?: string;
  color_palette?: string[];

  raw_analysis_data?: any;
}

type Section = "company" | "contact" | "services" | "audience";

const sections = [
  { id: "company" as Section, label: "Company Info", icon: Building2 },
  { id: "contact" as Section, label: "Contact Info", icon: Phone },
  { id: "services" as Section, label: "Services Info", icon: Briefcase },
  { id: "audience" as Section, label: "Audience Info", icon: Users }
];

const PAYMENT_METHODS = [
  "Cash",
  "Check", 
  "Credit Cards",
  "Bank Account",
  "Insurance",
  "PayPal",
  "Google Pay",
  "Apple Pay",
  "Other"
];

export default function Dashboard() {
  const router = useRouter();
  const { profileId } = router.query;
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState<Section>("company");
  const [profile, setProfile] = useState<BrandProfile | null>(null);
  const [shareToken, setShareToken] = useState<string>("");
  const [enhancingSection, setEnhancingSection] = useState<Section | null>(null);

  const loadProfile = async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      
      console.log("Fetching profile with ID:", id);
      
      const { data, error: fetchError } = await supabase
        .from("brand_profiles")
        .select("*")
        .eq("id", id)
        .single();

      if (fetchError) {
        console.error("Error fetching profile:", fetchError);
        setError(`Failed to load profile: ${fetchError.message}`);
        setLoading(false);
        return;
      }

      if (!data) {
        console.error("No profile data found");
        setError("Profile not found");
        setLoading(false);
        return;
      }

      console.log("Profile data loaded:", data);

      setProfile({
        id: data.id,
        company_name: data.company_name || "",
        tagline: data.tagline || "",
        website_url: data.website_url || "",
        
        // Company Info
        short_description: data.short_description || "",
        long_description: data.long_description || "",
        about_us: data.about_us_text || "",
        process_explanation: data.process_description || "",
        years_experience: data.years_experience || undefined,
        projects_completed: data.projects_completed || undefined,
        legal_name: data.legal_business_name || "",
        business_type: data.business_type || "",
        satisfaction_guarantee: data.satisfaction_guarantee_text || "",
        awards_partnerships: (data.awards_partnerships as string[]) || [],
        
        // Contact Info
        business_email: data.business_email || "",
        business_phone: data.business_phone || "",
        business_category: data.business_category || "",
        secondary_categories: (data.business_secondary_categories as string[]) || [],
        hours_operation: data.hours_of_operation || "",
        service_areas: (data.service_areas as string[]) || [],
        social_links: (data.social_profiles as any) || {},
        payment_methods: (data.payment_methods as string[]) || [],
        
        // Services
        core_services: (data.core_services as string[]) || [],
        services_detailed: (data.services_detailed as any[]) || [],
        
        // Audience
        target_audience: data.target_audience || "",
        tone_of_voice: data.tone_of_voice || "",
        key_differentiators: (data.key_differentiators as string[]) || [],
        audience_questions: (data.audience_questions as any[]) || [],
        
        industry: data.industry || "",
        color_palette: (data.brand_colors as string[]) || [],
        
        raw_analysis_data: data.raw_analysis_data
      });

      setLoading(false);
    } catch (err: any) {
      console.error("Unexpected error loading profile:", err);
      setError(`Unexpected error: ${err.message}`);
      setLoading(false);
    }
  };

  // Load profile data
  useEffect(() => {
    if (!router.isReady) return;
    
    // Handle array or string profileId
    const id = Array.isArray(profileId) ? profileId[0] : profileId;
    
    if (id) {
      console.log("Router ready, loading profile:", id);
      loadProfile(id);
    } else {
      console.log("No profileId in URL yet");
      // Don't set error immediately, wait a bit or handle differently if needed
      // setError("No profile ID provided");
      // setLoading(false);
    }
  }, [profileId, router.isReady]);

  const handleSave = async () => {
    const id = Array.isArray(profileId) ? profileId[0] : profileId;
    if (!id || !profile) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from("brand_profiles")
        .update({
          company_name: profile.company_name,
          tagline: profile.tagline,
          short_description: profile.short_description,
          long_description: profile.long_description,
          about_us_text: profile.about_us,
          process_description: profile.process_explanation,
          years_experience: profile.years_experience,
          projects_completed: profile.projects_completed,
          legal_business_name: profile.legal_name,
          business_type: profile.business_type,
          satisfaction_guarantee_text: profile.satisfaction_guarantee,
          awards_partnerships: profile.awards_partnerships,
          business_email: profile.business_email,
          business_phone: profile.business_phone,
          business_category: profile.business_category,
          business_secondary_categories: profile.secondary_categories,
          hours_of_operation: profile.hours_operation,
          service_areas: profile.service_areas,
          social_profiles: profile.social_links,
          payment_methods: profile.payment_methods,
          core_services: profile.core_services,
          target_audience: profile.target_audience,
          tone_of_voice: profile.tone_of_voice,
          key_differentiators: profile.key_differentiators,
          audience_questions: profile.audience_questions,
          industry: profile.industry,
          brand_colors: profile.color_palette
        })
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Saved!",
        description: "Your changes have been saved successfully"
      });
    } catch (error) {
      console.error("Save error:", error);
      toast({
        title: "Error",
        description: "Failed to save changes",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEnhanceSection = async (section: Section) => {
    const id = Array.isArray(profileId) ? profileId[0] : profileId;
    if (!id || !profile) return;

    setEnhancingSection(section);
    try {
      const response = await fetch("/api/enhance-section", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile_id: id,
          section,
          website_url: profile.website_url
        })
      });

      if (!response.ok) {
        throw new Error("Enhancement failed");
      }

      const result = await response.json();
      
      // Reload profile to get updated data
      await loadProfile(id);
      
      toast({
        title: "Enhanced!",
        description: `${section.charAt(0).toUpperCase() + section.slice(1)} section has been enhanced with AI`
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to enhance section",
        variant: "destructive"
      });
    } finally {
      setEnhancingSection(null);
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

  const calculateProgress = (section: Section): number => {
    if (!profile) return 0;
    
    const fields: Record<Section, string[]> = {
      company: ["company_name", "short_description", "long_description", "about_us", "process_explanation", "years_experience", "legal_name", "business_type"],
      contact: ["business_email", "business_phone", "website_url", "business_category", "hours_operation"],
      services: ["core_services", "services_detailed"],
      audience: ["target_audience", "tone_of_voice", "key_differentiators", "audience_questions"]
    };
    
    const sectionFields = fields[section];
    const completed = sectionFields.filter(field => {
      const value = profile[field as keyof BrandProfile];
      if (Array.isArray(value)) return value.length > 0;
      if (typeof value === "object") return value !== null && Object.keys(value).length > 0;
      return !!value;
    }).length;
    
    return Math.round((completed / sectionFields.length) * 100);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg text-muted-foreground">Loading your Brand DNA profile...</p>
        <p className="text-sm text-muted-foreground mt-2">This may take a moment</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <Alert variant="destructive" className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <p className="font-semibold mb-2">Error Loading Profile</p>
            <p className="text-sm">{error}</p>
            <Button 
              onClick={() => router.push("/")} 
              variant="outline" 
              size="sm"
              className="mt-4"
            >
              Return to Home
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Brand profile not found</p>
          <Button onClick={() => router.push("/")} variant="outline">
            Return to Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <SEO
        title={`${profile.company_name} - Brand DNA Dashboard`}
        description="Review and edit your brand identity profile"
      />
      
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex">
        {/* Left Sidebar Navigation */}
        <aside className="w-80 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-6 space-y-2 h-screen overflow-y-auto sticky top-0">
          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight">{profile.company_name}</h2>
            <p className="text-sm text-muted-foreground mt-1">Brand DNA Profile</p>
          </div>

          {sections.map((section) => {
            const progress = calculateProgress(section.id);
            const isActive = activeSection === section.id;
            const Icon = section.icon;

            return (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={cn(
                  "w-full flex items-center justify-between p-4 rounded-lg transition-all text-left",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700"
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon className={cn("h-5 w-5", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                  <div>
                    <p className={cn("font-medium", isActive ? "text-primary-foreground" : "text-foreground")}>
                      {section.label}
                    </p>
                    <p className={cn("text-xs", isActive ? "text-primary-foreground/80" : "text-muted-foreground")}>
                      {progress}% complete
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-12 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        "h-full transition-all",
                        isActive ? "bg-primary-foreground" : "bg-primary"
                      )}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <ChevronRight className={cn("h-4 w-4", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                </div>
              </button>
            );
          })}

          <div className="pt-6 mt-6 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <Button onClick={copyShareLink} variant="outline" size="sm" className="w-full justify-start">
              <Copy className="h-4 w-4 mr-2" />
              Copy Share Link
            </Button>
            <Button onClick={copyContextLink} variant="outline" size="sm" className="w-full justify-start">
              <ExternalLink className="h-4 w-4 mr-2" />
              Copy AI Context URL
            </Button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-8 overflow-y-auto h-screen">
          <div className="max-w-4xl mx-auto space-y-6 pb-20">
            {/* Header Actions */}
            <div className="flex justify-end gap-2 sticky top-0 bg-slate-50 dark:bg-slate-950 py-4 z-10 border-b border-slate-200 dark:border-slate-800 mb-4">
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </Button>
            </div>

            {/* Company Info Section */}
            {activeSection === "company" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Company Information</h1>
                  <p className="text-muted-foreground mt-2">Core details about your business</p>
                </div>

                <Card className="border-primary/20 bg-primary/5">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">Want more detailed company information?</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          AI will analyze 25 pages of your website to extract comprehensive business details
                        </p>
                      </div>
                      <Button 
                        onClick={() => handleEnhanceSection("company")}
                        disabled={enhancingSection === "company"}
                        size="lg"
                      >
                        {enhancingSection === "company" ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Enhancing...
                          </>
                        ) : (
                          "Enhance with AI"
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Basic Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="company_name">Company Name *</Label>
                      <Input
                        id="company_name"
                        value={profile.company_name || ""}
                        onChange={(e) => setProfile({ ...profile, company_name: e.target.value })}
                        placeholder="Your Company Name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="tagline">Tagline / Value Proposition</Label>
                      <Input
                        id="tagline"
                        value={profile.tagline || ""}
                        onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
                        placeholder="Your main tagline or value proposition"
                      />
                    </div>

                    <div>
                      <Label htmlFor="legal_name">Legal Business Name</Label>
                      <Input
                        id="legal_name"
                        value={profile.legal_name || ""}
                        onChange={(e) => setProfile({ ...profile, legal_name: e.target.value })}
                        placeholder="Legal name if different from company name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="business_type">Business Type</Label>
                      <Input
                        id="business_type"
                        value={profile.business_type || ""}
                        onChange={(e) => setProfile({ ...profile, business_type: e.target.value })}
                        placeholder="LLC, Corporation, Sole Proprietorship, etc."
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Company Description</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="short_description">Short Description (1-2 sentences)</Label>
                      <Textarea
                        id="short_description"
                        value={profile.short_description || ""}
                        onChange={(e) => setProfile({ ...profile, short_description: e.target.value })}
                        rows={2}
                        placeholder="Brief elevator pitch about your company"
                      />
                    </div>

                    <div>
                      <Label htmlFor="long_description">Long Description (2-3 paragraphs)</Label>
                      <Textarea
                        id="long_description"
                        value={profile.long_description || ""}
                        onChange={(e) => setProfile({ ...profile, long_description: e.target.value })}
                        rows={5}
                        placeholder="Detailed description of your company, what you do, and who you serve"
                      />
                    </div>

                    <div>
                      <Label htmlFor="about_us">About Us Story</Label>
                      <Textarea
                        id="about_us"
                        value={profile.about_us || ""}
                        onChange={(e) => setProfile({ ...profile, about_us: e.target.value })}
                        rows={6}
                        placeholder="Your company's story, mission, and values"
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Process & Experience</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="process_explanation">How You Work With Clients</Label>
                      <Textarea
                        id="process_explanation"
                        value={profile.process_explanation || ""}
                        onChange={(e) => setProfile({ ...profile, process_explanation: e.target.value })}
                        rows={5}
                        placeholder="Step-by-step explanation of your process"
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="years_experience">Years of Experience</Label>
                        <Input
                          id="years_experience"
                          type="number"
                          value={profile.years_experience || ""}
                          onChange={(e) => setProfile({ ...profile, years_experience: parseInt(e.target.value) || undefined })}
                          placeholder="10"
                        />
                      </div>

                      <div>
                        <Label htmlFor="projects_completed">Projects Completed</Label>
                        <Input
                          id="projects_completed"
                          type="number"
                          value={profile.projects_completed || ""}
                          onChange={(e) => setProfile({ ...profile, projects_completed: parseInt(e.target.value) || undefined })}
                          placeholder="500"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="satisfaction_guarantee">Satisfaction Guarantee</Label>
                      <Textarea
                        id="satisfaction_guarantee"
                        value={profile.satisfaction_guarantee || ""}
                        onChange={(e) => setProfile({ ...profile, satisfaction_guarantee: e.target.value })}
                        rows={3}
                        placeholder="Your guarantee or promise to clients"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label>Awards & Partnerships</Label>
                        <Button
                          onClick={() => {
                            const newAward = prompt("Enter award or partnership:");
                            if (newAward?.trim()) {
                              setProfile({
                                ...profile,
                                awards_partnerships: [...(profile.awards_partnerships || []), newAward.trim()]
                              });
                            }
                          }}
                          variant="outline"
                          size="sm"
                        >
                          + Add
                        </Button>
                      </div>
                      {profile.awards_partnerships && profile.awards_partnerships.length > 0 ? (
                        <div className="space-y-2">
                          {profile.awards_partnerships.map((award, idx) => (
                            <div key={idx} className="flex items-center gap-2 p-2 border rounded">
                              <Input
                                value={award}
                                onChange={(e) => {
                                  const updated = [...profile.awards_partnerships!];
                                  updated[idx] = e.target.value;
                                  setProfile({ ...profile, awards_partnerships: updated });
                                }}
                                className="flex-1"
                              />
                              <Button
                                onClick={() => {
                                  const updated = profile.awards_partnerships!.filter((_, i) => i !== idx);
                                  setProfile({ ...profile, awards_partnerships: updated });
                                }}
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                              >
                                Remove
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground p-4 border rounded bg-muted/50">
                          No awards or partnerships added yet
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Contact Info Section */}
            {activeSection === "contact" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Contact Information</h1>
                  <p className="text-muted-foreground mt-2">How customers can reach you</p>
                </div>

                <Card className="border-primary/20 bg-primary/5">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">Want more detailed contact information?</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          AI will analyze your website to extract hours, locations, social links, and more
                        </p>
                      </div>
                      <Button 
                        onClick={() => handleEnhanceSection("contact")}
                        disabled={enhancingSection === "contact"}
                        size="lg"
                      >
                        {enhancingSection === "contact" ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Enhancing...
                          </>
                        ) : (
                          "Enhance with AI"
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Primary Contact Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="business_email">Business Email *</Label>
                      <Input
                        id="business_email"
                        type="email"
                        value={profile.business_email || ""}
                        onChange={(e) => setProfile({ ...profile, business_email: e.target.value })}
                        placeholder="contact@company.com"
                      />
                    </div>

                    <div>
                      <Label htmlFor="business_phone">Business Phone *</Label>
                      <Input
                        id="business_phone"
                        type="tel"
                        value={profile.business_phone || ""}
                        onChange={(e) => setProfile({ ...profile, business_phone: e.target.value })}
                        placeholder="(555) 123-4567"
                      />
                    </div>

                    <div>
                      <Label htmlFor="website_url">Website URL</Label>
                      <Input
                        id="website_url"
                        type="url"
                        value={profile.website_url || ""}
                        onChange={(e) => setProfile({ ...profile, website_url: e.target.value })}
                        placeholder="https://yourwebsite.com"
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Business Categories</CardTitle>
                    <CardDescription>Help customers find you</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="business_category">Primary Business Category</Label>
                      <Input
                        id="business_category"
                        value={profile.business_category || ""}
                        onChange={(e) => setProfile({ ...profile, business_category: e.target.value })}
                        placeholder="e.g., lawyer, plumber, consultant"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label>Secondary Categories</Label>
                        <Button
                          onClick={() => {
                            if ((profile.secondary_categories || []).length >= 5) {
                              toast({
                                title: "Limit Reached",
                                description: "Maximum 5 secondary categories allowed",
                                variant: "destructive"
                              });
                              return;
                            }
                            const newCategory = prompt("Enter category:");
                            if (newCategory?.trim()) {
                              setProfile({
                                ...profile,
                                secondary_categories: [...(profile.secondary_categories || []), newCategory.trim()]
                              });
                            }
                          }}
                          variant="outline"
                          size="sm"
                          disabled={(profile.secondary_categories || []).length >= 5}
                        >
                          + Add
                        </Button>
                      </div>
                      {profile.secondary_categories && profile.secondary_categories.length > 0 ? (
                        <div className="space-y-2">
                          {profile.secondary_categories.map((category, idx) => (
                            <div key={idx} className="flex items-center gap-2 p-2 border rounded">
                              <Input
                                value={category}
                                onChange={(e) => {
                                  const updated = [...profile.secondary_categories!];
                                  updated[idx] = e.target.value;
                                  setProfile({ ...profile, secondary_categories: updated });
                                }}
                                className="flex-1"
                              />
                              <Button
                                onClick={() => {
                                  const updated = profile.secondary_categories!.filter((_, i) => i !== idx);
                                  setProfile({ ...profile, secondary_categories: updated });
                                }}
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                              >
                                Remove
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground p-4 border rounded bg-muted/50">
                          No secondary categories added yet (max 5)
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Hours & Service Areas</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="hours_operation">Hours of Operation</Label>
                      <Textarea
                        id="hours_operation"
                        value={profile.hours_operation || ""}
                        onChange={(e) => setProfile({ ...profile, hours_operation: e.target.value })}
                        rows={3}
                        placeholder="Monday: 9am to 5pm | Tuesday: 10am to 7pm | Wednesday: 9am to 6pm..."
                      />
                    </div>

                    <div>
                      <Label htmlFor="service_areas">Service Areas</Label>
                      <Textarea
                        id="service_areas"
                        value={profile.service_areas?.join("\n") || ""}
                        onChange={(e) => setProfile({
                          ...profile,
                          service_areas: e.target.value.split("\n").filter(s => s.trim())
                        })}
                        rows={3}
                        placeholder="New York City&#10;Brooklyn&#10;Queens&#10;Manhattan"
                      />
                      <p className="text-xs text-muted-foreground mt-1">One location per line</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Social Media Links</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="facebook">Facebook URL</Label>
                        <Input
                          id="facebook"
                          type="url"
                          value={profile.social_links?.facebook || ""}
                          onChange={(e) => setProfile({
                            ...profile,
                            social_links: { ...profile.social_links, facebook: e.target.value }
                          })}
                          placeholder="https://facebook.com/yourpage"
                        />
                      </div>

                      <div>
                        <Label htmlFor="instagram">Instagram URL</Label>
                        <Input
                          id="instagram"
                          type="url"
                          value={profile.social_links?.instagram || ""}
                          onChange={(e) => setProfile({
                            ...profile,
                            social_links: { ...profile.social_links, instagram: e.target.value }
                          })}
                          placeholder="https://instagram.com/yourprofile"
                        />
                      </div>

                      <div>
                        <Label htmlFor="twitter">Twitter URL</Label>
                        <Input
                          id="twitter"
                          type="url"
                          value={profile.social_links?.twitter || ""}
                          onChange={(e) => setProfile({
                            ...profile,
                            social_links: { ...profile.social_links, twitter: e.target.value }
                          })}
                          placeholder="https://twitter.com/yourhandle"
                        />
                      </div>

                      <div>
                        <Label htmlFor="linkedin">LinkedIn URL</Label>
                        <Input
                          id="linkedin"
                          type="url"
                          value={profile.social_links?.linkedin || ""}
                          onChange={(e) => setProfile({
                            ...profile,
                            social_links: { ...profile.social_links, linkedin: e.target.value }
                          })}
                          placeholder="https://linkedin.com/company/yourcompany"
                        />
                      </div>

                      <div>
                        <Label htmlFor="tiktok">TikTok URL</Label>
                        <Input
                          id="tiktok"
                          type="url"
                          value={profile.social_links?.tiktok || ""}
                          onChange={(e) => setProfile({
                            ...profile,
                            social_links: { ...profile.social_links, tiktok: e.target.value }
                          })}
                          placeholder="https://tiktok.com/@yourprofile"
                        />
                      </div>

                      <div>
                        <Label htmlFor="pinterest">Pinterest URL</Label>
                        <Input
                          id="pinterest"
                          type="url"
                          value={profile.social_links?.pinterest || ""}
                          onChange={(e) => setProfile({
                            ...profile,
                            social_links: { ...profile.social_links, pinterest: e.target.value }
                          })}
                          placeholder="https://pinterest.com/yourprofile"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Payment Methods Accepted</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col space-y-4">
                      <Label htmlFor="payment_methods" className="text-sm font-medium">
                        Select Accepted Payment Methods
                      </Label>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {PAYMENT_METHODS.map((method) => (
                          <div key={method} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id={`payment-${method}`}
                              checked={(profile.payment_methods || []).includes(method)}
                              onChange={(e) => {
                                const currentMethods = profile.payment_methods || [];
                                const newMethods = e.target.checked
                                  ? [...currentMethods, method]
                                  : currentMethods.filter(m => m !== method);
                                setProfile({ ...profile, payment_methods: newMethods });
                              }}
                              className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
                            />
                            <label htmlFor={`payment-${method}`} className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                              {method}
                            </label>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t mt-2">
                        <Label className="text-xs text-muted-foreground mb-2 block">Or add custom method:</Label>
                        <div className="flex gap-2">
                          <Input 
                            id="custom-payment" 
                            placeholder="Enter other payment method" 
                            className="max-w-xs h-8 text-sm"
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                const input = e.currentTarget;
                                const val = input.value.trim();
                                if (val && !(profile.payment_methods || []).includes(val)) {
                                  setProfile({
                                    ...profile,
                                    payment_methods: [...(profile.payment_methods || []), val]
                                  });
                                  input.value = "";
                                }
                              }
                            }}
                          />
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              const input = document.getElementById("custom-payment") as HTMLInputElement;
                              const val = input.value.trim();
                              if (val && !(profile.payment_methods || []).includes(val)) {
                                setProfile({
                                  ...profile,
                                  payment_methods: [...(profile.payment_methods || []), val]
                                });
                                input.value = "";
                              }
                            }}
                          >
                            Add
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Services Info Section */}
            {activeSection === "services" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Services Information</h1>
                  <p className="text-muted-foreground mt-2">What you offer to clients</p>
                </div>

                <Card className="border-primary/20 bg-primary/5">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">Want detailed service breakdowns?</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          AI will analyze your service pages to extract demographics, problems, solutions, and FAQs
                        </p>
                      </div>
                      <Button 
                        onClick={() => handleEnhanceSection("services")}
                        disabled={enhancingSection === "services"}
                        size="lg"
                      >
                        {enhancingSection === "services" ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Enhancing...
                          </>
                        ) : (
                          "Enhance with AI"
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Core Services Overview */}
                <Card>
                  <CardHeader>
                    <CardTitle>Core Services Overview</CardTitle>
                    <CardDescription>List your main services (one per line)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Textarea
                      id="core_services"
                      value={Array.isArray(profile.core_services) ? profile.core_services.join("\n") : ""}
                      onChange={(e) => setProfile({
                        ...profile,
                        core_services: e.target.value.split("\n")
                      })}
                      rows={8}
                      placeholder="Service 1&#10;Service 2&#10;Service 3"
                    />
                  </CardContent>
                </Card>

                <div>
                  <div className="flex items-center justify-between mb-4 mt-8">
                    <h2 className="text-xl font-semibold">Detailed Service Breakdown</h2>
                    <Button
                      onClick={() => {
                        const newService = {
                          name: "",
                          target_demographic: "",
                          client_problems: "",
                          solution: "",
                          key_point: "",
                          process: "",
                          faqs: []
                        };
                        setProfile({
                          ...profile,
                          services_detailed: [...(profile.services_detailed || []), newService]
                        });
                      }}
                      variant="outline"
                      size="sm"
                    >
                      + Add Service
                    </Button>
                  </div>

                  {profile.services_detailed && profile.services_detailed.length > 0 ? (
                    <div className="space-y-6">
                      {profile.services_detailed.map((service, idx) => (
                        <Card key={idx}>
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-lg">Service #{idx + 1}</CardTitle>
                              <Button
                                onClick={() => {
                                  const updated = profile.services_detailed!.filter((_, i) => i !== idx);
                                  setProfile({ ...profile, services_detailed: updated });
                                }}
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                              >
                                Remove
                              </Button>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div>
                              <Label>Service Name *</Label>
                              <Input
                                value={service.name}
                                onChange={(e) => {
                                  const updated = [...profile.services_detailed!];
                                  updated[idx].name = e.target.value;
                                  setProfile({ ...profile, services_detailed: updated });
                                }}
                                placeholder="e.g., Website Design, SEO Optimization"
                              />
                            </div>

                            <div>
                              <Label>Target Demographic</Label>
                              <Input
                                value={service.target_demographic || ""}
                                onChange={(e) => {
                                  const updated = [...profile.services_detailed!];
                                  updated[idx].target_demographic = e.target.value;
                                  setProfile({ ...profile, services_detailed: updated });
                                }}
                                placeholder="Who is this service for?"
                              />
                            </div>

                            <div>
                              <Label>Client Problems (Before Service)</Label>
                              <Textarea
                                value={service.client_problems || ""}
                                onChange={(e) => {
                                  const updated = [...profile.services_detailed!];
                                  updated[idx].client_problems = e.target.value;
                                  setProfile({ ...profile, services_detailed: updated });
                                }}
                                rows={2}
                                placeholder="What problems do clients face before using this service?"
                              />
                            </div>

                            <div>
                              <Label>Solution (How Service Helps)</Label>
                              <Textarea
                                value={service.solution || ""}
                                onChange={(e) => {
                                  const updated = [...profile.services_detailed!];
                                  updated[idx].solution = e.target.value;
                                  setProfile({ ...profile, services_detailed: updated });
                                }}
                                rows={2}
                                placeholder="How does this service solve those problems?"
                              />
                            </div>

                            <div>
                              <Label>Most Important Thing to Know</Label>
                              <Input
                                value={service.key_point || ""}
                                onChange={(e) => {
                                  const updated = [...profile.services_detailed!];
                                  updated[idx].key_point = e.target.value;
                                  setProfile({ ...profile, services_detailed: updated });
                                }}
                                placeholder="The #1 thing clients should know about this service"
                              />
                            </div>

                            <div>
                              <Label>Service Process (Step-by-Step)</Label>
                              <Textarea
                                value={service.process || ""}
                                onChange={(e) => {
                                  const updated = [...profile.services_detailed!];
                                  updated[idx].process = e.target.value;
                                  setProfile({ ...profile, services_detailed: updated });
                                }}
                                rows={3}
                                placeholder="1. Discovery call&#10;2. Strategy development&#10;3. Implementation..."
                              />
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <Card>
                      <CardContent className="py-12 text-center text-muted-foreground">
                        <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No detailed services added yet</p>
                        <p className="text-sm">Click "+ Add Service" to create your first service breakdown</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {/* Audience Info Section */}
            {activeSection === "audience" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Audience Information</h1>
                  <p className="text-muted-foreground mt-2">Understanding your customers</p>
                </div>

                <Card className="border-primary/20 bg-primary/5">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">Want deeper audience insights?</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          AI will analyze your content to identify target demographics, pain points, and FAQs
                        </p>
                      </div>
                      <Button 
                        onClick={() => handleEnhanceSection("audience")}
                        disabled={enhancingSection === "audience"}
                        size="lg"
                      >
                        {enhancingSection === "audience" ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Enhancing...
                          </>
                        ) : (
                          "Enhance with AI"
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Target Audience</CardTitle>
                    <CardDescription>Who are your ideal customers?</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Textarea
                      value={profile.target_audience || ""}
                      onChange={(e) => setProfile({ ...profile, target_audience: e.target.value })}
                      rows={5}
                      placeholder="Describe your ideal customer - demographics, pain points, goals, behaviors..."
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Brand Voice & Positioning</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="tone_of_voice">Tone of Voice</Label>
                      <Input
                        id="tone_of_voice"
                        value={profile.tone_of_voice || ""}
                        onChange={(e) => setProfile({ ...profile, tone_of_voice: e.target.value })}
                        placeholder="e.g., Professional, Friendly, Technical, Casual"
                      />
                      <div className="mt-3 flex flex-wrap gap-2">
                        {["Professional", "Casual", "Technical", "Friendly", "Authoritative", "Playful", "Empathetic"].map((tone) => (
                          <Badge
                            key={tone}
                            variant={profile.tone_of_voice?.toLowerCase().includes(tone.toLowerCase()) ? "default" : "outline"}
                            className="cursor-pointer"
                            onClick={() => setProfile({ ...profile, tone_of_voice: tone })}
                          >
                            {tone}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="key_differentiators">Key Differentiators</Label>
                      <Textarea
                        id="key_differentiators"
                        value={profile.key_differentiators?.join("\n") || ""}
                        onChange={(e) => setProfile({
                          ...profile,
                          key_differentiators: e.target.value.split("\n").filter(s => s.trim())
                        })}
                        rows={5}
                        placeholder="What makes you unique?&#10;One differentiator per line..."
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Frequently Asked Questions</CardTitle>
                        <CardDescription>Common questions from your audience</CardDescription>
                      </div>
                      <Button
                        onClick={() => {
                          const newFAQ = { question: "", answer: "" };
                          setProfile({
                            ...profile,
                            audience_questions: [...(profile.audience_questions || []), newFAQ]
                          });
                        }}
                        variant="outline"
                        size="sm"
                      >
                        + Add FAQ
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {profile.audience_questions && profile.audience_questions.length > 0 ? (
                      profile.audience_questions.map((faq, idx) => (
                        <div key={idx} className="p-4 border rounded-lg space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 space-y-3">
                              <div>
                                <Label className="text-xs text-muted-foreground">Question</Label>
                                <Input
                                  value={faq.question}
                                  onChange={(e) => {
                                    const updated = [...profile.audience_questions!];
                                    updated[idx].question = e.target.value;
                                    setProfile({ ...profile, audience_questions: updated });
                                  }}
                                  placeholder="What makes you different?"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-muted-foreground">Answer</Label>
                                <Textarea
                                  value={faq.answer}
                                  onChange={(e) => {
                                    const updated = [...profile.audience_questions!];
                                    updated[idx].answer = e.target.value;
                                    setProfile({ ...profile, audience_questions: updated });
                                  }}
                                  rows={2}
                                  placeholder="Our unique approach..."
                                />
                              </div>
                            </div>
                            <Button
                              onClick={() => {
                                const updated = profile.audience_questions!.filter((_, i) => i !== idx);
                                setProfile({ ...profile, audience_questions: updated });
                              }}
                              variant="ghost"
                              size="sm"
                              className="text-destructive"
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-12 text-center text-muted-foreground">
                        <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No FAQs added yet</p>
                        <p className="text-sm">Click "+ Add FAQ" to create your first question & answer</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Bottom Save Button */}
            <div className="flex justify-end pt-6">
              <Button onClick={handleSave} size="lg" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Save & Continue
                  </>
                )}
              </Button>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}