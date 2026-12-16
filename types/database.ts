// Generated from the Supabase schema. Regenerate after every migration:
//   npx supabase gen types typescript --project-id vqlojnnhefjrozwttkgz > types/database.ts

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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      agri_banned_pesticides: {
        Row: {
          category: string
          checked_on: string
          created_at: string
          id: string
          note: string | null
          product: string
          source_code: string
        }
        Insert: {
          category: string
          checked_on: string
          created_at?: string
          id?: string
          note?: string | null
          product: string
          source_code: string
        }
        Update: {
          category?: string
          checked_on?: string
          created_at?: string
          id?: string
          note?: string | null
          product?: string
          source_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "agri_banned_pesticides_source_code_fkey"
            columns: ["source_code"]
            isOneToOne: false
            referencedRelation: "agri_sources"
            referencedColumns: ["code"]
          },
        ]
      }
      agri_crop_stages: {
        Row: {
          code: string
          created_at: string
          crop_code: string
          dap_from: number
          dap_to: number
          id: string
          name_en: string
          name_mr: string
          note: string | null
          stage_order: number
          timing_source_code: string | null
          timing_status: string
          variety_code: string | null
          water_l_per_plant_day: string | null
        }
        Insert: {
          code: string
          created_at?: string
          crop_code: string
          dap_from: number
          dap_to: number
          id?: string
          name_en: string
          name_mr: string
          note?: string | null
          stage_order: number
          timing_source_code?: string | null
          timing_status: string
          variety_code?: string | null
          water_l_per_plant_day?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          crop_code?: string
          dap_from?: number
          dap_to?: number
          id?: string
          name_en?: string
          name_mr?: string
          note?: string | null
          stage_order?: number
          timing_source_code?: string | null
          timing_status?: string
          variety_code?: string | null
          water_l_per_plant_day?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agri_crop_stages_crop_code_fkey"
            columns: ["crop_code"]
            isOneToOne: false
            referencedRelation: "agri_crops"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "agri_crop_stages_timing_source_code_fkey"
            columns: ["timing_source_code"]
            isOneToOne: false
            referencedRelation: "agri_sources"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "agri_crop_stages_variety_code_fkey"
            columns: ["variety_code"]
            isOneToOne: false
            referencedRelation: "agri_crop_varieties"
            referencedColumns: ["code"]
          },
        ]
      }
      agri_crop_varieties: {
        Row: {
          code: string
          created_at: string
          crop_code: string
          id: string
          name: string
          source_codes: string[]
        }
        Insert: {
          code: string
          created_at?: string
          crop_code: string
          id?: string
          name: string
          source_codes?: string[]
        }
        Update: {
          code?: string
          created_at?: string
          crop_code?: string
          id?: string
          name?: string
          source_codes?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "agri_crop_varieties_crop_code_fkey"
            columns: ["crop_code"]
            isOneToOne: false
            referencedRelation: "agri_crops"
            referencedColumns: ["code"]
          },
        ]
      }
      agri_crops: {
        Row: {
          code: string
          created_at: string
          id: string
          name_en: string
          name_mr: string
          scientific_name: string | null
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          name_en: string
          name_mr: string
          scientific_name?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name_en?: string
          name_mr?: string
          scientific_name?: string | null
        }
        Relationships: []
      }
      agri_fertigation_doses: {
        Row: {
          created_at: string
          crop_code: string
          dap: string | null
          dose: string
          id: string
          main_nutrients: string | null
          phase: string
          products_per_acre: string
          sort_order: number
          source_code: string
          source_ref: string | null
          variety_code: string | null
        }
        Insert: {
          created_at?: string
          crop_code: string
          dap?: string | null
          dose: string
          id?: string
          main_nutrients?: string | null
          phase: string
          products_per_acre: string
          sort_order: number
          source_code: string
          source_ref?: string | null
          variety_code?: string | null
        }
        Update: {
          created_at?: string
          crop_code?: string
          dap?: string | null
          dose?: string
          id?: string
          main_nutrients?: string | null
          phase?: string
          products_per_acre?: string
          sort_order?: number
          source_code?: string
          source_ref?: string | null
          variety_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agri_fertigation_doses_crop_code_fkey"
            columns: ["crop_code"]
            isOneToOne: false
            referencedRelation: "agri_crops"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "agri_fertigation_doses_source_code_fkey"
            columns: ["source_code"]
            isOneToOne: false
            referencedRelation: "agri_sources"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "agri_fertigation_doses_variety_code_fkey"
            columns: ["variety_code"]
            isOneToOne: false
            referencedRelation: "agri_crop_varieties"
            referencedColumns: ["code"]
          },
        ]
      }
      agri_pesticide_checks: {
        Row: {
          checked_on: string
          cibrc_dose: string | null
          created_at: string
          crop_code: string
          id: string
          note: string | null
          phi_days: string | null
          product: string
          source_code: string | null
          status: string
          use_in_source: string | null
        }
        Insert: {
          checked_on: string
          cibrc_dose?: string | null
          created_at?: string
          crop_code: string
          id?: string
          note?: string | null
          phi_days?: string | null
          product: string
          source_code?: string | null
          status: string
          use_in_source?: string | null
        }
        Update: {
          checked_on?: string
          cibrc_dose?: string | null
          created_at?: string
          crop_code?: string
          id?: string
          note?: string | null
          phi_days?: string | null
          product?: string
          source_code?: string | null
          status?: string
          use_in_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agri_pesticide_checks_crop_code_fkey"
            columns: ["crop_code"]
            isOneToOne: false
            referencedRelation: "agri_crops"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "agri_pesticide_checks_source_code_fkey"
            columns: ["source_code"]
            isOneToOne: false
            referencedRelation: "agri_sources"
            referencedColumns: ["code"]
          },
        ]
      }
      agri_recommendations: {
        Row: {
          category: string
          code: string
          created_at: string
          id: string
          note: string | null
          risk: string
          role: string
          source_codes: string[]
          stage_code: string
          text_en: string
          text_mr: string
          valid_until: string | null
          verification_status: string
          version: number
        }
        Insert: {
          category: string
          code: string
          created_at?: string
          id?: string
          note?: string | null
          risk: string
          role?: string
          source_codes: string[]
          stage_code: string
          text_en: string
          text_mr: string
          valid_until?: string | null
          verification_status: string
          version?: number
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          id?: string
          note?: string | null
          risk?: string
          role?: string
          source_codes?: string[]
          stage_code?: string
          text_en?: string
          text_mr?: string
          valid_until?: string | null
          verification_status?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "agri_recommendations_stage_code_fkey"
            columns: ["stage_code"]
            isOneToOne: false
            referencedRelation: "agri_crop_stages"
            referencedColumns: ["code"]
          },
        ]
      }
      agri_sources: {
        Row: {
          checked_on: string | null
          code: string
          created_at: string
          geography: string | null
          id: string
          licence_note: string | null
          notes: string | null
          organisation: string
          priority_level: number | null
          published_on: string | null
          source_kind: string
          status: string
          title: string
          url: string | null
        }
        Insert: {
          checked_on?: string | null
          code: string
          created_at?: string
          geography?: string | null
          id?: string
          licence_note?: string | null
          notes?: string | null
          organisation: string
          priority_level?: number | null
          published_on?: string | null
          source_kind: string
          status?: string
          title: string
          url?: string | null
        }
        Update: {
          checked_on?: string | null
          code?: string
          created_at?: string
          geography?: string | null
          id?: string
          licence_note?: string | null
          notes?: string | null
          organisation?: string
          priority_level?: number | null
          published_on?: string | null
          source_kind?: string
          status?: string
          title?: string
          url?: string | null
        }
        Relationships: []
      }
      auth_rate_counters: {
        Row: {
          action: string
          hits: number
          subject: string
          window_start: string
        }
        Insert: {
          action: string
          hits?: number
          subject: string
          window_start: string
        }
        Update: {
          action?: string
          hits?: number
          subject?: string
          window_start?: string
        }
        Relationships: []
      }
      autopilot_posts: {
        Row: {
          business_id: string
          content_item_id: string
          created_at: string
          decided_at: string | null
          id: string
          idea: Json
          job_ids: string[]
          owner_id: string
          planned_for: string
          slot: number
          status: string
          updated_at: string
          week_start: string
        }
        Insert: {
          business_id: string
          content_item_id: string
          created_at?: string
          decided_at?: string | null
          id?: string
          idea?: Json
          job_ids?: string[]
          owner_id: string
          planned_for: string
          slot: number
          status?: string
          updated_at?: string
          week_start: string
        }
        Update: {
          business_id?: string
          content_item_id?: string
          created_at?: string
          decided_at?: string | null
          id?: string
          idea?: Json
          job_ids?: string[]
          owner_id?: string
          planned_for?: string
          slot?: number
          status?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "autopilot_posts_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "autopilot_posts_content_item_id_fkey"
            columns: ["content_item_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      autopilot_settings: {
        Row: {
          account_ids: string[]
          business_id: string
          created_at: string
          enabled: boolean
          include_reel: boolean
          last_run_at: string | null
          last_run_week: string | null
          owner_id: string
          owner_offers: string | null
          post_time: string
          updated_at: string
        }
        Insert: {
          account_ids?: string[]
          business_id: string
          created_at?: string
          enabled?: boolean
          include_reel?: boolean
          last_run_at?: string | null
          last_run_week?: string | null
          owner_id?: string
          owner_offers?: string | null
          post_time?: string
          updated_at?: string
        }
        Update: {
          account_ids?: string[]
          business_id?: string
          created_at?: string
          enabled?: boolean
          include_reel?: boolean
          last_run_at?: string | null
          last_run_week?: string | null
          owner_id?: string
          owner_offers?: string | null
          post_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "autopilot_settings_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      billing_free_months: {
        Row: {
          business_id: string
          ends_at: string
          granted_at: string
          order_id: string
          owner_id: string
          plan_id: string
          starts_at: string
          subscription_id: string
        }
        Insert: {
          business_id: string
          ends_at: string
          granted_at?: string
          order_id: string
          owner_id: string
          plan_id: string
          starts_at: string
          subscription_id: string
        }
        Update: {
          business_id?: string
          ends_at?: string
          granted_at?: string
          order_id?: string
          owner_id?: string
          plan_id?: string
          starts_at?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_free_months_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_free_months_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "billing_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_free_months_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_free_months_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "business_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_orders: {
        Row: {
          amount_paise: number
          business_id: string | null
          created_at: string
          currency: string
          id: string
          owner_id: string | null
          paid_at: string
          product_id: string
          provider: string
          provider_order_id: string
          provider_payment_id: string | null
          status: string
        }
        Insert: {
          amount_paise: number
          business_id?: string | null
          created_at?: string
          currency: string
          id?: string
          owner_id?: string | null
          paid_at?: string
          product_id: string
          provider: string
          provider_order_id: string
          provider_payment_id?: string | null
          status?: string
        }
        Update: {
          amount_paise?: number
          business_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          owner_id?: string | null
          paid_at?: string
          product_id?: string
          provider?: string
          provider_order_id?: string
          provider_payment_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_orders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "billing_products"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_payments: {
        Row: {
          amount_paise: number
          business_id: string | null
          created_at: string
          currency: string
          failure_reason: string | null
          id: string
          order_id: string | null
          owner_id: string | null
          paid_at: string | null
          payment_type: string
          plan_id: string | null
          product_id: string | null
          provider: string
          provider_invoice_id: string | null
          provider_order_id: string | null
          provider_payment_id: string
          status: string
          subscription_id: string | null
          updated_at: string
        }
        Insert: {
          amount_paise: number
          business_id?: string | null
          created_at?: string
          currency: string
          failure_reason?: string | null
          id?: string
          order_id?: string | null
          owner_id?: string | null
          paid_at?: string | null
          payment_type?: string
          plan_id?: string | null
          product_id?: string | null
          provider: string
          provider_invoice_id?: string | null
          provider_order_id?: string | null
          provider_payment_id: string
          status: string
          subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_paise?: number
          business_id?: string | null
          created_at?: string
          currency?: string
          failure_reason?: string | null
          id?: string
          order_id?: string | null
          owner_id?: string | null
          paid_at?: string | null
          payment_type?: string
          plan_id?: string | null
          product_id?: string | null
          provider?: string
          provider_invoice_id?: string | null
          provider_order_id?: string | null
          provider_payment_id?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_payments_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "billing_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_payments_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "billing_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "business_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_plans: {
        Row: {
          billing_interval: string
          created_at: string
          currency: string
          description: string
          id: string
          is_active: boolean
          is_price_final: boolean
          allowed_channels: string[]
          autopilot_posts_per_week: number
          max_accounts_per_channel: number | null
          max_accounts_per_post: number
          max_connected_accounts: number | null
          name: string
          price_paise: number
          slug: string
          sort_order: number
          trial_days: number
          updated_at: string
        }
        Insert: {
          billing_interval?: string
          created_at?: string
          currency?: string
          description?: string
          id?: string
          is_active?: boolean
          is_price_final?: boolean
          allowed_channels?: string[]
          autopilot_posts_per_week?: number
          max_accounts_per_channel?: number | null
          max_accounts_per_post?: number
          max_connected_accounts?: number | null
          name: string
          price_paise: number
          slug: string
          sort_order?: number
          trial_days?: number
          updated_at?: string
        }
        Update: {
          billing_interval?: string
          created_at?: string
          currency?: string
          description?: string
          id?: string
          is_active?: boolean
          is_price_final?: boolean
          allowed_channels?: string[]
          autopilot_posts_per_week?: number
          max_accounts_per_channel?: number | null
          max_accounts_per_post?: number
          max_connected_accounts?: number | null
          name?: string
          price_paise?: number
          slug?: string
          sort_order?: number
          trial_days?: number
          updated_at?: string
        }
        Relationships: [
        ]
      }
      billing_products: {
        Row: {
          created_at: string
          currency: string
          description: string
          free_plan_months: number
          free_plan_slug: string | null
          id: string
          is_active: boolean
          is_price_final: boolean
          name: string
          price_paise: number
          slug: string
          sort_order: number
          updated_at: string
          website_months: number
        }
        Insert: {
          created_at?: string
          currency?: string
          description?: string
          free_plan_months?: number
          free_plan_slug?: string | null
          id?: string
          is_active?: boolean
          is_price_final?: boolean
          name: string
          price_paise: number
          slug: string
          sort_order?: number
          updated_at?: string
          website_months?: number
        }
        Update: {
          created_at?: string
          currency?: string
          description?: string
          free_plan_months?: number
          free_plan_slug?: string | null
          id?: string
          is_active?: boolean
          is_price_final?: boolean
          name?: string
          price_paise?: number
          slug?: string
          sort_order?: number
          updated_at?: string
          website_months?: number
        }
        Relationships: [
          {
            foreignKeyName: "billing_products_free_plan_slug_fkey"
            columns: ["free_plan_slug"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["slug"]
          },
        ]
      }
      billing_webhook_events: {
        Row: {
          attempts: number
          business_id: string | null
          error: string | null
          event_type: string | null
          id: string
          processed_at: string | null
          provider: string
          provider_event_id: string
          provider_subscription_id: string | null
          received_at: string
          status: string
        }
        Insert: {
          attempts?: number
          business_id?: string | null
          error?: string | null
          event_type?: string | null
          id?: string
          processed_at?: string | null
          provider: string
          provider_event_id: string
          provider_subscription_id?: string | null
          received_at?: string
          status: string
        }
        Update: {
          attempts?: number
          business_id?: string | null
          error?: string | null
          event_type?: string | null
          id?: string
          processed_at?: string | null
          provider?: string
          provider_event_id?: string
          provider_subscription_id?: string | null
          received_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_webhook_events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_offerings: {
        Row: {
          business_id: string
          created_at: string
          id: string
          kind: string
          name: string
          owner_id: string
          photo_asset_id: string | null
          price_text: string | null
          sort_order: number
          updated_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          kind: string
          name: string
          owner_id?: string
          photo_asset_id?: string | null
          price_text?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          kind?: string
          name?: string
          owner_id?: string
          photo_asset_id?: string | null
          price_text?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_offerings_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "business_offerings_photo_asset_id_fkey"
            columns: ["photo_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      business_setup: {
        Row: {
          business_id: string
          completed_at: string | null
          created_at: string
          google_review_url: string | null
          google_submitted_at: string | null
          later_steps: string[]
          owner_id: string
          path_chosen_at: string | null
          setup_path: string | null
          updated_at: string
        }
        Insert: {
          business_id: string
          completed_at?: string | null
          created_at?: string
          google_review_url?: string | null
          google_submitted_at?: string | null
          later_steps?: string[]
          owner_id?: string
          path_chosen_at?: string | null
          setup_path?: string | null
          updated_at?: string
        }
        Update: {
          business_id?: string
          completed_at?: string | null
          created_at?: string
          google_review_url?: string | null
          google_submitted_at?: string | null
          later_steps?: string[]
          owner_id?: string
          path_chosen_at?: string | null
          setup_path?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_setup_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      business_subscriptions: {
        Row: {
          business_id: string
          cancel_at_period_end: boolean
          cancel_requested_at: string | null
          cancelled_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          ended_at: string | null
          id: string
          last_event_at: string | null
          owner_id: string
          plan_id: string
          provider: string
          provider_subscription_id: string
          status: string
          updated_at: string
        }
        Insert: {
          business_id: string
          cancel_at_period_end?: boolean
          cancel_requested_at?: string | null
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          ended_at?: string | null
          id?: string
          last_event_at?: string | null
          owner_id: string
          plan_id: string
          provider: string
          provider_subscription_id: string
          status: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          cancel_at_period_end?: boolean
          cancel_requested_at?: string | null
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          ended_at?: string | null
          id?: string
          last_event_at?: string | null
          owner_id?: string
          plan_id?: string
          provider?: string
          provider_subscription_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_subscriptions_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "business_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_entitlements: {
        Row: {
          feature_key: string
          monthly_limit: number
          plan_id: string
        }
        Insert: {
          feature_key: string
          monthly_limit: number
          plan_id: string
        }
        Update: {
          feature_key?: string
          monthly_limit?: number
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_entitlements_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_ledger: {
        Row: {
          amount: number
          business_id: string
          created_at: string
          description: string | null
          feature_key: string
          id: string
          owner_id: string
          period_start: string
          reference_id: string | null
          reference_type: string | null
          state: string
          transaction_type: string
          updated_at: string
        }
        Insert: {
          amount: number
          business_id: string
          created_at?: string
          description?: string | null
          feature_key: string
          id?: string
          owner_id: string
          period_start: string
          reference_id?: string | null
          reference_type?: string | null
          state?: string
          transaction_type: string
          updated_at?: string
        }
        Update: {
          amount?: number
          business_id?: string
          created_at?: string
          description?: string | null
          feature_key?: string
          id?: string
          owner_id?: string
          period_start?: string
          reference_id?: string | null
          reference_type?: string | null
          state?: string
          transaction_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "usage_ledger_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      businesses: {
        Row: {
          address_line: string | null
          brand_accent_color: string | null
          brand_primary_color: string | null
          brand_tagline: string | null
          business_category: string
          business_name: string
          country: string
          created_at: string
          description: string | null
          district: string | null
          email: string | null
          facebook_url: string | null
          google_business_url: string | null
          id: string
          instagram_url: string | null
          logo_asset_id: string | null
          logo_url: string | null
          onboarding_completed_at: string | null
          opening_hours: string | null
          opening_hours_weekly: Json | null
          owner_id: string
          phone: string | null
          pincode: string | null
          state: string | null
          taluka: string | null
          updated_at: string
          village: string | null
          website_url: string | null
          upi_id: string | null
          google_place_id: string | null
          whatsapp_number: string | null
          content_language: string | null
          tone: string | null
          target_customers: string | null
          preferred_cta: string | null
          promotional_style: string | null
          preferred_contact_method: string | null
        }
        Insert: {
          address_line?: string | null
          brand_accent_color?: string | null
          brand_primary_color?: string | null
          brand_tagline?: string | null
          business_category: string
          business_name: string
          country?: string
          created_at?: string
          description?: string | null
          district?: string | null
          email?: string | null
          facebook_url?: string | null
          google_business_url?: string | null
          id?: string
          instagram_url?: string | null
          logo_asset_id?: string | null
          logo_url?: string | null
          onboarding_completed_at?: string | null
          opening_hours?: string | null
          opening_hours_weekly?: Json | null
          owner_id?: string
          phone?: string | null
          pincode?: string | null
          state?: string | null
          taluka?: string | null
          updated_at?: string
          village?: string | null
          website_url?: string | null
          upi_id?: string | null
          google_place_id?: string | null
          whatsapp_number?: string | null
          content_language?: string | null
          tone?: string | null
          target_customers?: string | null
          preferred_cta?: string | null
          promotional_style?: string | null
          preferred_contact_method?: string | null
        }
        Update: {
          address_line?: string | null
          brand_accent_color?: string | null
          brand_primary_color?: string | null
          brand_tagline?: string | null
          business_category?: string
          business_name?: string
          country?: string
          created_at?: string
          description?: string | null
          district?: string | null
          email?: string | null
          facebook_url?: string | null
          google_business_url?: string | null
          id?: string
          instagram_url?: string | null
          logo_asset_id?: string | null
          logo_url?: string | null
          onboarding_completed_at?: string | null
          opening_hours?: string | null
          opening_hours_weekly?: Json | null
          owner_id?: string
          phone?: string | null
          pincode?: string | null
          state?: string | null
          taluka?: string | null
          updated_at?: string
          village?: string | null
          website_url?: string | null
          upi_id?: string | null
          google_place_id?: string | null
          whatsapp_number?: string | null
          content_language?: string | null
          tone?: string | null
          target_customers?: string | null
          preferred_cta?: string | null
          promotional_style?: string | null
          preferred_contact_method?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "businesses_logo_asset_owner_fkey"
            columns: ["logo_asset_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      content_items: {
        Row: {
          ai_video_plan: Json | null
          business_id: string
          call_to_action: string | null
          carousel: Json | null
          content_type: string
          created_at: string
          description: string | null
          id: string
          language: string
          notes: string | null
          offer_text: string | null
          owner_id: string
          price: string | null
          product_name: string | null
          scheduled_for: string | null
          search_text: string | null
          status: string
          storyboard: Json | null
          template_id: string | null
          title: string
          updated_at: string
          voiceover: Json | null
          tone: string | null
          generated_copy: Json | null
          ai_provider: string | null
          ai_model: string | null
          ai_generated_at: string | null
        }
        Insert: {
          ai_video_plan?: Json | null
          business_id: string
          call_to_action?: string | null
          carousel?: Json | null
          content_type: string
          created_at?: string
          description?: string | null
          id?: string
          language?: string
          notes?: string | null
          offer_text?: string | null
          owner_id?: string
          price?: string | null
          product_name?: string | null
          scheduled_for?: string | null
          search_text?: string | null
          status?: string
          storyboard?: Json | null
          template_id?: string | null
          title: string
          updated_at?: string
          voiceover?: Json | null
          tone?: string | null
          generated_copy?: Json | null
          ai_provider?: string | null
          ai_model?: string | null
          ai_generated_at?: string | null
        }
        Update: {
          ai_video_plan?: Json | null
          business_id?: string
          call_to_action?: string | null
          carousel?: Json | null
          content_type?: string
          created_at?: string
          description?: string | null
          id?: string
          language?: string
          notes?: string | null
          offer_text?: string | null
          owner_id?: string
          price?: string | null
          product_name?: string | null
          scheduled_for?: string | null
          search_text?: string | null
          status?: string
          storyboard?: Json | null
          template_id?: string | null
          title?: string
          updated_at?: string
          voiceover?: Json | null
          tone?: string | null
          generated_copy?: Json | null
          ai_provider?: string | null
          ai_model?: string | null
          ai_generated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_items_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "content_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "content_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      content_templates: {
        Row: {
          business_categories: string[]
          content_type: string
          created_at: string
          default_cta: string | null
          description: string
          id: string
          is_active: boolean
          languages: string[]
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          business_categories?: string[]
          content_type: string
          created_at?: string
          default_cta?: string | null
          description: string
          id?: string
          is_active?: boolean
          languages?: string[]
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          business_categories?: string[]
          content_type?: string
          created_at?: string
          default_cta?: string | null
          description?: string
          id?: string
          is_active?: boolean
          languages?: string[]
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string
          endpoint: string
          id: string
          last_sent_at: string | null
          owner_id: string
          p256dh: string
        }
        Insert: {
          auth_key: string
          created_at?: string
          endpoint: string
          id?: string
          last_sent_at?: string | null
          owner_id?: string
          p256dh: string
        }
        Update: {
          auth_key?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_sent_at?: string | null
          owner_id?: string
          p256dh?: string
        }
        Relationships: []
      }
      reminder_deliveries: {
        Row: {
          business_id: string
          channel: string
          created_at: string
          id: string
          kind: string
          period_end: string
          stage: number
          status: string
          updated_at: string
        }
        Insert: {
          business_id: string
          channel: string
          created_at?: string
          id?: string
          kind: string
          period_end: string
          stage: number
          status?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          channel?: string
          created_at?: string
          id?: string
          kind?: string
          period_end?: string
          stage?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_deliveries_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          asset_type: string
          business_id: string
          content_item_id: string | null
          created_at: string
          file_size: number | null
          height: number | null
          id: string
          metadata: Json
          mime_type: string | null
          model: string | null
          owner_id: string
          provider: string | null
          source_type: string
          status: string
          storage_path: string | null
          updated_at: string
          width: number | null
        }
        Insert: {
          asset_type: string
          business_id: string
          content_item_id?: string | null
          created_at?: string
          file_size?: number | null
          height?: number | null
          id?: string
          metadata?: Json
          mime_type?: string | null
          model?: string | null
          owner_id?: string
          provider?: string | null
          source_type: string
          status?: string
          storage_path?: string | null
          updated_at?: string
          width?: number | null
        }
        Update: {
          asset_type?: string
          business_id?: string
          content_item_id?: string | null
          created_at?: string
          file_size?: number | null
          height?: number | null
          id?: string
          metadata?: Json
          mime_type?: string | null
          model?: string | null
          owner_id?: string
          provider?: string | null
          source_type?: string
          status?: string
          storage_path?: string | null
          updated_at?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "media_assets_content_item_id_fkey"
            columns: ["content_item_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      social_accounts: {
        Row: {
          business_id: string
          channel: string
          connected_at: string
          created_at: string
          external_account_id: string
          external_account_name: string | null
          external_parent_id: string | null
          id: string
          last_checked_at: string | null
          last_error_code: string | null
          metadata: Json
          owner_id: string
          provider: string
          scopes: string[]
          status: string
          token_expires_at: string | null
          updated_at: string
        }
        Insert: {
          business_id: string
          channel: string
          connected_at?: string
          created_at?: string
          external_account_id: string
          external_account_name?: string | null
          external_parent_id?: string | null
          id?: string
          last_checked_at?: string | null
          last_error_code?: string | null
          metadata?: Json
          owner_id: string
          provider: string
          scopes?: string[]
          status?: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          business_id?: string
          channel?: string
          connected_at?: string
          created_at?: string
          external_account_id?: string
          external_account_name?: string | null
          external_parent_id?: string | null
          id?: string
          last_checked_at?: string | null
          last_error_code?: string | null
          metadata?: Json
          owner_id?: string
          provider?: string
          scopes?: string[]
          status?: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_accounts_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      publishing_jobs: {
        Row: {
          attempt_count: number
          business_id: string
          cancelled_at: string | null
          caption: string
          channel: string
          content_item_id: string | null
          created_at: string
          error_code: string | null
          error_message: string | null
          external_post_id: string | null
          external_url: string | null
          id: string
          last_attempt_at: string | null
          media_asset_id: string | null
          metadata: Json
          next_attempt_at: string | null
          owner_id: string
          publish_mode: string
          published_at: string | null
          scheduled_for: string
          social_account_id: string | null
          started_at: string | null
          status: string
          title: string
          updated_at: string
          usage_id: string | null
        }
        Insert: {
          attempt_count?: number
          business_id: string
          cancelled_at?: string | null
          caption?: string
          channel: string
          content_item_id?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          external_post_id?: string | null
          external_url?: string | null
          id?: string
          last_attempt_at?: string | null
          media_asset_id?: string | null
          metadata?: Json
          next_attempt_at?: string | null
          owner_id: string
          publish_mode: string
          published_at?: string | null
          scheduled_for?: string
          social_account_id?: string | null
          started_at?: string | null
          status?: string
          title: string
          updated_at?: string
          usage_id?: string | null
        }
        Update: {
          attempt_count?: number
          business_id?: string
          cancelled_at?: string | null
          caption?: string
          channel?: string
          content_item_id?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          external_post_id?: string | null
          external_url?: string | null
          id?: string
          last_attempt_at?: string | null
          media_asset_id?: string | null
          metadata?: Json
          next_attempt_at?: string | null
          owner_id?: string
          publish_mode?: string
          published_at?: string | null
          scheduled_for?: string
          social_account_id?: string | null
          started_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          usage_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publishing_jobs_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "publishing_jobs_content_item_id_fkey"
            columns: ["content_item_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publishing_jobs_social_account_id_fkey"
            columns: ["social_account_id"]
            isOneToOne: false
            referencedRelation: "social_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publishing_jobs_media_asset_id_fkey"
            columns: ["media_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      publishing_attempts: {
        Row: {
          attempt_no: number
          error_code: string | null
          error_message: string | null
          finished_at: string | null
          id: string
          job_id: string
          outcome: string
          owner_id: string
          provider_ref: string | null
          started_at: string
        }
        Insert: {
          attempt_no: number
          error_code?: string | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          job_id: string
          outcome?: string
          owner_id: string
          provider_ref?: string | null
          started_at?: string
        }
        Update: {
          attempt_no?: number
          error_code?: string | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          job_id?: string
          outcome?: string
          owner_id?: string
          provider_ref?: string | null
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "publishing_attempts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "publishing_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_contacts: {
        Row: {
          birthday_day: number | null
          birthday_month: number | null
          business_id: string
          created_at: string
          customer_group: string | null
          id: string
          last_visit_on: string | null
          name: string | null
          opt_in_at: string
          opt_in_source: string
          opted_out_at: string | null
          opted_out_by: string | null
          owner_id: string
          phone_e164: string
          updated_at: string
        }
        Insert: {
          birthday_day?: number | null
          birthday_month?: number | null
          business_id: string
          created_at?: string
          customer_group?: string | null
          id?: string
          last_visit_on?: string | null
          name?: string | null
          opt_in_at?: string
          opt_in_source: string
          opted_out_at?: string | null
          opted_out_by?: string | null
          owner_id?: string
          phone_e164: string
          updated_at?: string
        }
        Update: {
          birthday_day?: number | null
          birthday_month?: number | null
          business_id?: string
          created_at?: string
          customer_group?: string | null
          id?: string
          last_visit_on?: string | null
          name?: string | null
          opt_in_at?: string
          opt_in_source?: string
          opted_out_at?: string | null
          opted_out_by?: string | null
          owner_id?: string
          phone_e164?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_contacts_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      customer_crops: {
        Row: {
          contact_id: string
          created_at: string
          crop: string
          id: string
          owner_id: string
          sown_on: string
        }
        Insert: {
          contact_id: string
          created_at?: string
          crop: string
          id?: string
          owner_id?: string
          sown_on: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          crop?: string
          id?: string
          owner_id?: string
          sown_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_crops_contact_owner_fkey"
            columns: ["contact_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_contacts"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      crop_reminder_steps: {
        Row: {
          business_id: string
          created_at: string
          crop: string
          day_after: number
          id: string
          message: string
          owner_id: string
          updated_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          crop: string
          day_after: number
          id?: string
          message: string
          owner_id?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          crop?: string
          day_after?: number
          id?: string
          message?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crop_reminder_steps_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      local_events: {
        Row: {
          business_id: string
          created_at: string
          ends_on: string
          id: string
          name: string
          owner_id: string
          starts_on: string
        }
        Insert: {
          business_id: string
          created_at?: string
          ends_on: string
          id?: string
          name: string
          owner_id?: string
          starts_on: string
        }
        Update: {
          business_id?: string
          created_at?: string
          ends_on?: string
          id?: string
          name?: string
          owner_id?: string
          starts_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "local_events_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      shop_join_links: {
        Row: { business_id: string; code: string; created_at: string; owner_id: string }
        Insert: { business_id: string; code: string; created_at?: string; owner_id?: string }
        Update: { business_id?: string; code?: string; created_at?: string; owner_id?: string }
        Relationships: [
          {
            foreignKeyName: "shop_join_links_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          contact_id: string | null
          created_at: string
          error_code: string | null
          id: string
          job_id: string
          owner_id: string
          status: string
          updated_at: string
          wamid: string | null
        }
        Insert: {
          contact_id?: string | null
          created_at?: string
          error_code?: string | null
          id?: string
          job_id: string
          owner_id: string
          status: string
          updated_at?: string
          wamid?: string | null
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          error_code?: string | null
          id?: string
          job_id?: string
          owner_id?: string
          status?: string
          updated_at?: string
          wamid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "publishing_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      publishing_metrics: {
        Row: {
          channel: string
          fetched_at: string
          job_id: string
          metrics: Json
          owner_id: string
          status: string
        }
        Insert: {
          channel: string
          fetched_at?: string
          job_id: string
          metrics?: Json
          owner_id: string
          status: string
        }
        Update: {
          channel?: string
          fetched_at?: string
          job_id?: string
          metrics?: Json
          owner_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "publishing_metrics_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "publishing_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      posting_slots: {
        Row: {
          business_id: string
          created_at: string
          id: string
          owner_id: string
          slot_time: string
          weekday: number
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          owner_id?: string
          slot_time: string
          weekday: number
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          owner_id?: string
          slot_time?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "posting_slots_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      referral_codes: {
        Row: {
          business_id: string
          code: string
          created_at: string
          owner_id: string
        }
        Insert: {
          business_id: string
          code: string
          created_at?: string
          owner_id: string
        }
        Update: {
          business_id?: string
          code?: string
          created_at?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_codes_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      referral_rules: {
        Row: {
          bonus_credits: number
          feature_key: string
          id: boolean
          max_per_year: number
          next_month_in_last_days: number
          updated_at: string
        }
        Insert: {
          bonus_credits: number
          feature_key?: string
          id?: boolean
          max_per_year: number
          next_month_in_last_days: number
          updated_at?: string
        }
        Update: {
          bonus_credits?: number
          feature_key?: string
          id?: boolean
          max_per_year?: number
          next_month_in_last_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code: string
          created_at: string
          decided_at: string | null
          id: string
          order_id: string | null
          referred_business_id: string
          referred_owner_id: string
          referrer_business_id: string
          referrer_owner_id: string
          reward_credits: number | null
          reward_period: string | null
          status: string
        }
        Insert: {
          code: string
          created_at?: string
          decided_at?: string | null
          id?: string
          order_id?: string | null
          referred_business_id: string
          referred_owner_id: string
          referrer_business_id: string
          referrer_owner_id: string
          reward_credits?: number | null
          reward_period?: string | null
          status?: string
        }
        Update: {
          code?: string
          created_at?: string
          decided_at?: string | null
          id?: string
          order_id?: string | null
          referred_business_id?: string
          referred_owner_id?: string
          referrer_business_id?: string
          referrer_owner_id?: string
          reward_credits?: number | null
          reward_period?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "billing_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referred_fkey"
            columns: ["referred_business_id", "referred_owner_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "referrals_referrer_fkey"
            columns: ["referrer_business_id", "referrer_owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      shop_website_visits: {
        Row: { business_id: string; day: string; owner_id: string; visits: number }
        Insert: { business_id: string; day: string; owner_id: string; visits?: number }
        Update: { business_id?: string; day?: string; owner_id?: string; visits?: number }
        Relationships: [
          {
            foreignKeyName: "shop_website_visits_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      shop_websites: {
        Row: {
          approved_at: string | null
          business_id: string
          created_at: string
          owner_id: string
          paid_until: string | null
          published_at: string | null
          slug: string
          snapshot: Json | null
          status: string
          template: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          business_id: string
          created_at?: string
          owner_id?: string
          paid_until?: string | null
          published_at?: string | null
          slug: string
          snapshot?: Json | null
          status?: string
          template?: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          business_id?: string
          created_at?: string
          owner_id?: string
          paid_until?: string | null
          published_at?: string | null
          slug?: string
          snapshot?: Json | null
          status?: string
          template?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_websites_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      synqora_studies: {
        Row: {
          business_id: string
          finished_at: string | null
          id: string
          language: string
          owner_id: string
          requested_at: string
          sales_mode: string
          status: string
          study: Json | null
        }
        Insert: {
          business_id: string
          finished_at?: string | null
          id?: string
          language: string
          owner_id: string
          requested_at?: string
          sales_mode: string
          status?: string
          study?: Json | null
        }
        Update: {
          business_id?: string
          finished_at?: string | null
          id?: string
          language?: string
          owner_id?: string
          requested_at?: string
          sales_mode?: string
          status?: string
          study?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "synqora_studies_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      setup_questions: {
        Row: {
          asked_at: string
          business_id: string
          id: string
          owner_id: string
          step: string
        }
        Insert: {
          asked_at?: string
          business_id: string
          id?: string
          owner_id: string
          step: string
        }
        Update: {
          asked_at?: string
          business_id?: string
          id?: string
          owner_id?: string
          step?: string
        }
        Relationships: [
          {
            foreignKeyName: "setup_questions_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      nearby_checks: {
        Row: {
          business_id: string
          checked_at: string
          id: string
          kind: string
          owner_id: string
        }
        Insert: {
          business_id: string
          checked_at?: string
          id?: string
          kind: string
          owner_id: string
        }
        Update: {
          business_id?: string
          checked_at?: string
          id?: string
          kind?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nearby_checks_business_owner_fkey"
            columns: ["business_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      rate_limit_counters: {
        Row: { action: string; hits: number; user_id: string; window_start: string }
        Insert: { action: string; hits?: number; user_id: string; window_start: string }
        Update: { action?: string; hits?: number; user_id?: string; window_start?: string }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          daily_post_hour: number | null
          full_name: string | null
          id: string
          phone: string | null
          preferred_language: string
          preferred_mode: string | null
          pro_switch_granted_at: string | null
          product_update_emails: boolean
          reminder_emails: boolean
          updated_at: string
          user_id: string
          weekly_summary: boolean
        }
        Insert: {
          created_at?: string
          daily_post_hour?: number | null
          full_name?: string | null
          id?: string
          phone?: string | null
          preferred_language?: string
          preferred_mode?: string | null
          pro_switch_granted_at?: string | null
          product_update_emails?: boolean
          reminder_emails?: boolean
          updated_at?: string
          user_id: string
          weekly_summary?: boolean
        }
        Update: {
          created_at?: string
          daily_post_hour?: number | null
          full_name?: string | null
          id?: string
          phone?: string | null
          preferred_language?: string
          preferred_mode?: string | null
          pro_switch_granted_at?: string | null
          product_update_emails?: boolean
          reminder_emails?: boolean
          updated_at?: string
          user_id?: string
          weekly_summary?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_automatic_setups: {
        Args: { p_limit: number; p_offset: number }
        Returns: Json
      }
      auth_rate_hit: {
        Args: {
          p_action: string
          p_limit: number
          p_secret: string
          p_subject: string
          p_window_seconds: number
        }
        Returns: boolean
      }
      autopilot_begin: {
        Args: {
          p_business_id: string
          p_count: number
          p_secret: string
          p_week_start: string
        }
        Returns: string[]
      }
      autopilot_due: {
        Args: { p_secret: string; p_week_start: string }
        Returns: {
          business: Json
          business_id: string
          owner_id: string
          owner_offers: string
          post_time: string
          include_reel: boolean
          posts_per_week: number
          preferred_language: string
        }[]
      }
      autopilot_save: {
        Args: {
          p_business_id: string
          p_commit: string[]
          p_posts: Json
          p_release: string[]
          p_secret: string
          p_week_start: string
        }
        Returns: number
      }
      admin_business_detail: { Args: { p_business_id: string }; Returns: Json }
      admin_is_admin: { Args: never; Returns: boolean }
      admin_list_businesses: {
        Args: { p_category: string | null; p_limit: number; p_offset: number; p_plan: string | null; p_search: string | null }
        Returns: Json
      }
      admin_list_users: { Args: { p_limit: number; p_offset: number; p_search: string | null }; Returns: Json }
      admin_overview: { Args: { p_from: string; p_to: string }; Returns: Json }
      admin_publishing: {
        Args: { p_channel: string | null; p_limit: number; p_offset: number; p_status: string | null }
        Returns: Json
      }
      admin_subscriptions: { Args: { p_limit: number; p_offset: number; p_status: string | null }; Returns: Json }
      admin_system: { Args: { p_hours: number }; Returns: Json }
      admin_usage: { Args: { p_from: string; p_to: string }; Returns: Json }
      admin_user_detail: { Args: { p_user_id: string }; Returns: Json }
      analytics_business_overview: { Args: { p_from: string; p_to: string }; Returns: Json }
      publishing_save_metrics: { Args: { p_rows: Json; p_secret: string }; Returns: number }
      billing_commit_usage: { Args: { p_usage_id: string }; Returns: undefined }
      billing_mark_cancel_requested: { Args: { p_subscription_id: string }; Returns: undefined }
      billing_grant_free_month: {
        Args: { p_business_id: string; p_secret: string; p_social_required?: boolean }
        Returns: Json
      }
      billing_process_webhook: {
        Args: { p_body: string; p_event_id: string; p_provider: string; p_signature: string }
        Returns: Json
      }
      billing_release_usage: { Args: { p_usage_id: string }; Returns: undefined }
      billing_settle_my_trial: { Args: never; Returns: undefined }
      billing_start_trial: { Args: { p_plan_slug: string }; Returns: string }
      billing_reserve_usage: {
        Args: { p_feature: string; p_reference_id?: string; p_reference_type?: string }
        Returns: string
      }
      billing_usage_summary: {
        Args: never
        Returns: {
          feature_key: string
          monthly_limit: number
          period_start: string
          remaining: number
          reserved: number
          used: number
        }[]
      }
      publishing_begin_attempt: { Args: { p_job_id: string; p_secret: string }; Returns: Json }
      publishing_cancel_job: { Args: { p_job_id: string }; Returns: string | null }
      publishing_claim_due: { Args: { p_limit: number; p_secret: string }; Returns: string[] }
      publishing_complete_attempt: {
        Args: {
          p_account_status: string | null
          p_attempt_id: string
          p_error_code: string | null
          p_error_message: string | null
          p_external_id: string | null
          p_external_url: string | null
          p_messages: Json | null
          p_metadata: Json | null
          p_provider_ref: string | null
          p_retry_in_seconds: number | null
          p_secret: string
          p_success: boolean
        }
        Returns: string
      }
      publishing_connect_account: {
        Args: {
          p_channel: string
          p_ciphertext: string
          p_external_id: string
          p_metadata: Json
          p_name: string
          p_parent_id: string | null
          p_provider: string
          p_scopes: string[]
          p_secret: string
          p_token_expires_at: string | null
        }
        Returns: string
      }
      publishing_create_job: {
        Args: {
          p_account_id: string
          p_allow_repeat: boolean
          p_caption: string
          p_content_id: string
          p_media_asset_id: string | null
          p_media_path: string | null
          p_media_url: string | null
          p_metadata: Json
          p_payload: Json
          p_scheduled_for: string | null
          p_secret: string
        }
        Returns: string
      }
      publishing_disconnect_account: { Args: { p_account_id: string }; Returns: undefined }
      publishing_get_credentials: {
        Args: { p_account_id: string; p_secret: string }
        Returns: {
          channel: string
          ciphertext: string
          external_account_id: string
          external_parent_id: string | null
          metadata: Json
          provider: string
          status: string
          token_expires_at: string | null
        }[]
      }
      publishing_mark_account: {
        Args: { p_account_id: string; p_error_code: string | null; p_secret: string; p_status: string }
        Returns: undefined
      }
      publishing_process_whatsapp_webhook: {
        Args: { p_event_hash: string; p_optouts: Json; p_phone_number_id: string; p_secret: string; p_statuses: Json }
        Returns: string
      }
      publishing_retry_job: {
        Args: { p_carousel_urls?: Json; p_job_id: string; p_media_url: string | null; p_secret: string }
        Returns: undefined
      }
      publishing_revoke_provider_user: {
        Args: { p_provider: string; p_provider_user_id: string; p_secret: string }
        Returns: number
      }
      publishing_whatsapp_recipients: {
        Args: { p_job_id: string; p_secret: string }
        Returns: { contact_id: string; phone_e164: string }[]
      }
      publishing_update_credentials: {
        Args: { p_account_id: string; p_ciphertext: string; p_secret: string; p_token_expires_at: string | null }
        Returns: undefined
      }
      push_save_subscription: {
        Args: { p_auth: string; p_endpoint: string; p_p256dh: string }
        Returns: string
      }
      rate_limit_hit: {
        Args: { p_action: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      is_reserved_site_slug: {
        Args: { p_slug: string }
        Returns: boolean
      }
      public_shop_website: {
        Args: { p_slug: string }
        Returns: { published_at: string | null; snapshot: Json | null; status: string; template: string | null }[]
      }
      setup_mark_finished: { Args: { p_secret: string }; Returns: string }
      setup_question_begin: {
        Args: { p_day_limit: number; p_minute_limit: number; p_step: string }
        Returns: Json
      }
      setup_question_release: {
        Args: { p_id: string }
        Returns: undefined
      }
      nearby_begin: { Args: { p_kind: string; p_secret: string }; Returns: Json }
      nearby_release: { Args: { p_id: string; p_secret: string }; Returns: undefined }
      referral_claim: { Args: { p_code: string }; Returns: string }
      referral_my_code: { Args: never; Returns: string }
      referral_reward: {
        Args: { p_at: string; p_business: string; p_order: string }
        Returns: string
      }
      referral_summary: {
        Args: never
        Returns: {
          bonus_credits: number
          can_claim: boolean
          code: string
          credits_this_year: number
          joined: number
          max_per_year: number
          next_month_in_last_days: number
          paid: number
          referred_by_someone: boolean
          rewarded_this_year: number
        }[]
      }
      reminders_begin: {
        Args: {
          p_business_id: string
          p_channel: string
          p_kind: string
          p_period_end: string
          p_secret: string
          p_stage: number
        }
        Returns: string
      }
      daily_post_due: {
        Args: { p_now?: string; p_secret: string }
        Returns: {
          business_id: string
          category: string
          day_start: string
          language: string
          owner_id: string
          push: Json
          ready_title: string | null
        }[]
      }
      reminders_due: {
        Args: { p_now?: string; p_secret: string }
        Returns: {
          business_id: string
          business_name: string
          email: string
          free_month_end: string
          language: string
          owner_id: string
          push: Json
          reminder_emails: boolean
          sent: Json
          site_paid_until: string
          trial_end: string
        }[]
      }
      reminders_email_off: {
        Args: { p_owner_id: string; p_secret: string }
        Returns: boolean
      }
      reminders_finish: {
        Args: { p_id: string; p_secret: string; p_status: string }
        Returns: undefined
      }
      reminders_push_result: {
        Args: { p_endpoint: string; p_gone: boolean; p_secret: string }
        Returns: undefined
      }
      shop_website_slug_free: {
        Args: { p_slug: string }
        Returns: boolean
      }
      synqora_study_begin: {
        Args: { p_language: string; p_sales_mode: string; p_secret: string }
        Returns: Json
      }
      synqora_study_finish: {
        Args: { p_id: string; p_secret: string; p_status: string; p_study: Json | null }
        Returns: string
      }
      synqora_study_forget: { Args: { p_id: string }; Returns: boolean }
      synqora_study_release: {
        Args: { p_id: string; p_secret: string }
        Returns: undefined
      }
      website_count_visit: { Args: { p_slug: string }; Returns: boolean }
      week_summary: {
        Args: { p_business_id: string; p_from: string; p_to: string }
        Returns: {
          has_website: boolean
          new_customers: number
          posts_made: number
          posts_published: number
          visits: number
        }[]
      }
      weekly_summary_due: {
        Args: { p_now?: string; p_secret: string }
        Returns: {
          business_id: string
          has_website: boolean
          language: string
          new_customers: number
          owner_id: string
          posts_made: number
          posts_published: number
          push: Json
          visits: number
          week_end: string
          week_start: string
        }[]
      }
      join_link_my_code: { Args: { p_new?: boolean }; Returns: string }
      public_join_shop: {
        Args: { p_code: string }
        Returns: {
          content_language: string | null
          district: string | null
          phone: string | null
          shop_name: string
          taluka: string | null
          village: string | null
          whatsapp_number: string | null
        }[]
      }
      customer_join: {
        Args: { p_code: string; p_name: string | null; p_phone: string; p_secret: string }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"]
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"]
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"]
