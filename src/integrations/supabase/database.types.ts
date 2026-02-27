 
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      analysis_jobs: {
        Row: {
          completed_at: string | null
          error_message: string | null
          id: string
          pages_crawled: number | null
          profile_id: string | null
          started_at: string | null
          status: string | null
          total_pages: number | null
          website_url: string
        }
        Insert: {
          completed_at?: string | null
          error_message?: string | null
          id?: string
          pages_crawled?: number | null
          profile_id?: string | null
          started_at?: string | null
          status?: string | null
          total_pages?: number | null
          website_url: string
        }
        Update: {
          completed_at?: string | null
          error_message?: string | null
          id?: string
          pages_crawled?: number | null
          profile_id?: string | null
          started_at?: string | null
          status?: string | null
          total_pages?: number | null
          website_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "analysis_jobs_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "brand_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_profiles: {
        Row: {
          about_us_text: string | null
          audience_questions: Json | null
          awards_partnerships: string[] | null
          brand_colors: string[] | null
          business_category: string | null
          business_email: string | null
          business_name_address_changed: boolean | null
          business_opening_date: string | null
          business_phone: string | null
          business_secondary_categories: string[] | null
          business_type: string | null
          company_additional_info: string | null
          company_ein: string | null
          company_name: string | null
          contact_additional_info: string | null
          contact_form_fields: string[] | null
          core_services: string[] | null
          created_at: string | null
          hours_of_operation: string | null
          id: string
          industry: string | null
          key_differentiators: string[] | null
          legal_business_name: string | null
          long_description: string | null
          name_address_change_details: string | null
          payment_methods: string[] | null
          process_description: string | null
          projects_completed: number | null
          raw_analysis_data: Json | null
          satisfaction_guarantee_text: string | null
          service_areas: string[] | null
          services_detailed: Json | null
          share_token: string | null
          short_description: string | null
          social_profiles: Json | null
          status: string | null
          tagline: string | null
          target_audience: string | null
          tone_of_voice: string | null
          updated_at: string | null
          user_email: string
          website_url: string
          years_experience: number | null
        }
        Insert: {
          about_us_text?: string | null
          audience_questions?: Json | null
          awards_partnerships?: string[] | null
          brand_colors?: string[] | null
          business_category?: string | null
          business_email?: string | null
          business_name_address_changed?: boolean | null
          business_opening_date?: string | null
          business_phone?: string | null
          business_secondary_categories?: string[] | null
          business_type?: string | null
          company_additional_info?: string | null
          company_ein?: string | null
          company_name?: string | null
          contact_additional_info?: string | null
          contact_form_fields?: string[] | null
          core_services?: string[] | null
          created_at?: string | null
          hours_of_operation?: string | null
          id?: string
          industry?: string | null
          key_differentiators?: string[] | null
          legal_business_name?: string | null
          long_description?: string | null
          name_address_change_details?: string | null
          payment_methods?: string[] | null
          process_description?: string | null
          projects_completed?: number | null
          raw_analysis_data?: Json | null
          satisfaction_guarantee_text?: string | null
          service_areas?: string[] | null
          services_detailed?: Json | null
          share_token?: string | null
          short_description?: string | null
          social_profiles?: Json | null
          status?: string | null
          tagline?: string | null
          target_audience?: string | null
          tone_of_voice?: string | null
          updated_at?: string | null
          user_email: string
          website_url: string
          years_experience?: number | null
        }
        Update: {
          about_us_text?: string | null
          audience_questions?: Json | null
          awards_partnerships?: string[] | null
          brand_colors?: string[] | null
          business_category?: string | null
          business_email?: string | null
          business_name_address_changed?: boolean | null
          business_opening_date?: string | null
          business_phone?: string | null
          business_secondary_categories?: string[] | null
          business_type?: string | null
          company_additional_info?: string | null
          company_ein?: string | null
          company_name?: string | null
          contact_additional_info?: string | null
          contact_form_fields?: string[] | null
          core_services?: string[] | null
          created_at?: string | null
          hours_of_operation?: string | null
          id?: string
          industry?: string | null
          key_differentiators?: string[] | null
          legal_business_name?: string | null
          long_description?: string | null
          name_address_change_details?: string | null
          payment_methods?: string[] | null
          process_description?: string | null
          projects_completed?: number | null
          raw_analysis_data?: Json | null
          satisfaction_guarantee_text?: string | null
          service_areas?: string[] | null
          services_detailed?: Json | null
          share_token?: string | null
          short_description?: string | null
          social_profiles?: Json | null
          status?: string | null
          tagline?: string | null
          target_audience?: string | null
          tone_of_voice?: string | null
          updated_at?: string | null
          user_email?: string
          website_url?: string
          years_experience?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      share_tokens: {
        Row: {
          access_count: number | null
          created_at: string | null
          expires_at: string
          id: string
          last_accessed_at: string | null
          profile_id: string | null
          token: string
        }
        Insert: {
          access_count?: number | null
          created_at?: string | null
          expires_at: string
          id?: string
          last_accessed_at?: string | null
          profile_id?: string | null
          token: string
        }
        Update: {
          access_count?: number | null
          created_at?: string | null
          expires_at?: string
          id?: string
          last_accessed_at?: string | null
          profile_id?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "share_tokens_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "brand_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
