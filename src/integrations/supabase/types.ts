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
      admin_audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          id: string
          ip_hash: string | null
          metadata: Json | null
          resource_id: string | null
          resource_type: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          id?: string
          ip_hash?: string | null
          metadata?: Json | null
          resource_id?: string | null
          resource_type?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          id?: string
          ip_hash?: string | null
          metadata?: Json | null
          resource_id?: string | null
          resource_type?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      admin_team: {
        Row: {
          admin_role: string
          assigned_by: string | null
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_role?: string
          assigned_by?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_role?: string
          assigned_by?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_compatibility_scores: {
        Row: {
          activity_score: number
          compatibility_factors: Json | null
          created_at: string
          cuisine_score: number
          id: string
          overall_score: number
          price_score: number
          timing_score: number
          updated_at: string
          user1_id: string
          user2_id: string
          vibe_score: number
        }
        ComputedFields: never
        Insert: {
          activity_score?: number
          compatibility_factors?: Json | null
          created_at?: string
          cuisine_score?: number
          id?: string
          overall_score?: number
          price_score?: number
          timing_score?: number
          updated_at?: string
          user1_id: string
          user2_id: string
          vibe_score?: number
        }
        Update: {
          activity_score?: number
          compatibility_factors?: Json | null
          created_at?: string
          cuisine_score?: number
          id?: string
          overall_score?: number
          price_score?: number
          timing_score?: number
          updated_at?: string
          user1_id?: string
          user2_id?: string
          vibe_score?: number
        }
        Relationships: []
      }
      ai_date_recommendations: {
        Row: {
          ai_reasoning: string | null
          backup_venues: string[] | null
          confidence_level: number
          created_at: string
          id: string
          optimal_time: string | null
          overall_match_score: number
          recommendation_factors: Json | null
          status: string
          updated_at: string
          user1_id: string
          user2_id: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          ai_reasoning?: string | null
          backup_venues?: string[] | null
          confidence_level?: number
          created_at?: string
          id?: string
          optimal_time?: string | null
          overall_match_score?: number
          recommendation_factors?: Json | null
          status?: string
          updated_at?: string
          user1_id: string
          user2_id: string
          venue_id: string
        }
        Update: {
          ai_reasoning?: string | null
          backup_venues?: string[] | null
          confidence_level?: number
          created_at?: string
          id?: string
          optimal_time?: string | null
          overall_match_score?: number
          recommendation_factors?: Json | null
          status?: string
          updated_at?: string
          user1_id?: string
          user2_id?: string
          venue_id?: string
        }
        Relationships: []
      }
      ai_experiment_events: {
        Row: {
          ai_accuracy_rating: number | null
          created_at: string
          event_type: string
          experiment: string
          id: string
          metadata: NonNullable<Json>
          rating: number | null
          user_id: string
          variant: string
          venue_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_accuracy_rating?: number | null
          created_at?: string
          event_type: string
          experiment: string
          id?: string
          metadata?: NonNullable<Json>
          rating?: number | null
          user_id: string
          variant: string
          venue_id?: string | null
        }
        Update: {
          ai_accuracy_rating?: number | null
          created_at?: string
          event_type?: string
          experiment?: string
          id?: string
          metadata?: NonNullable<Json>
          rating?: number | null
          user_id?: string
          variant?: string
          venue_id?: string | null
        }
        Relationships: []
      }
      ai_learning_data: {
        Row: {
          actual_rating: number | null
          ai_accuracy_rating: number | null
          context_data: Json | null
          created_at: string
          failure_factors: Json | null
          id: string
          invitation_id: string | null
          partner_id: string | null
          predicted_factors: Json | null
          predicted_score: number
          prediction_error: number | null
          success_factors: Json | null
          updated_at: string
          user_id: string
          venue_id: string
          venue_rating: number | null
          would_recommend: boolean | null
        }
        ComputedFields: never
        Insert: {
          actual_rating?: number | null
          ai_accuracy_rating?: number | null
          context_data?: Json | null
          created_at?: string
          failure_factors?: Json | null
          id?: string
          invitation_id?: string | null
          partner_id?: string | null
          predicted_factors?: Json | null
          predicted_score?: number
          prediction_error?: number | null
          success_factors?: Json | null
          updated_at?: string
          user_id: string
          venue_id: string
          venue_rating?: number | null
          would_recommend?: boolean | null
        }
        Update: {
          actual_rating?: number | null
          ai_accuracy_rating?: number | null
          context_data?: Json | null
          created_at?: string
          failure_factors?: Json | null
          id?: string
          invitation_id?: string | null
          partner_id?: string | null
          predicted_factors?: Json | null
          predicted_score?: number
          prediction_error?: number | null
          success_factors?: Json | null
          updated_at?: string
          user_id?: string
          venue_id?: string
          venue_rating?: number | null
          would_recommend?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_learning_data_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "date_invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_venue_scores: {
        Row: {
          ai_score: number
          contextual_score: number
          created_at: string
          crowd_factor: number | null
          event_factor: number | null
          id: string
          match_factors: Json | null
          time_factor: number | null
          updated_at: string
          user_id: string
          venue_id: string
          weather_factor: number | null
        }
        ComputedFields: never
        Insert: {
          ai_score?: number
          contextual_score?: number
          created_at?: string
          crowd_factor?: number | null
          event_factor?: number | null
          id?: string
          match_factors?: Json | null
          time_factor?: number | null
          updated_at?: string
          user_id: string
          venue_id: string
          weather_factor?: number | null
        }
        Update: {
          ai_score?: number
          contextual_score?: number
          created_at?: string
          crowd_factor?: number | null
          event_factor?: number | null
          id?: string
          match_factors?: Json | null
          time_factor?: number | null
          updated_at?: string
          user_id?: string
          venue_id?: string
          weather_factor?: number | null
        }
        Relationships: []
      }
      api_budget_limits: {
        Row: {
          api_name: string
          created_at: string
          enabled: boolean
          id: string
          monthly_limit_usd: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_name: string
          created_at?: string
          enabled?: boolean
          id?: string
          monthly_limit_usd?: number
          updated_at?: string
        }
        Update: {
          api_name?: string
          created_at?: string
          enabled?: boolean
          id?: string
          monthly_limit_usd?: number
          updated_at?: string
        }
        Relationships: []
      }
      api_usage_logs: {
        Row: {
          api_name: string
          cache_hit: boolean | null
          created_at: string | null
          endpoint: string | null
          estimated_cost: number | null
          id: string
          request_metadata: Json | null
          response_status: number | null
          response_time_ms: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          api_name: string
          cache_hit?: boolean | null
          created_at?: string | null
          endpoint?: string | null
          estimated_cost?: number | null
          id?: string
          request_metadata?: Json | null
          response_status?: number | null
          response_time_ms?: number | null
          user_id?: string | null
        }
        Update: {
          api_name?: string
          cache_hit?: boolean | null
          created_at?: string | null
          endpoint?: string | null
          estimated_cost?: number | null
          id?: string
          request_metadata?: Json | null
          response_status?: number | null
          response_time_ms?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      coding_conversations: {
        Row: {
          created_at: string | null
          id: string
          metadata: Json | null
          title: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          metadata?: Json | null
          title?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          metadata?: Json | null
          title?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      coding_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string | null
          id: string
          metadata: Json | null
          role: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "coding_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "coding_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      coding_task_logs: {
        Row: {
          completed_at: string | null
          conversation_id: string
          created_at: string | null
          error_message: string | null
          id: string
          input_data: Json | null
          output_data: Json | null
          status: string
          task_type: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          conversation_id: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          input_data?: Json | null
          output_data?: Json | null
          status: string
          task_type: string
        }
        Update: {
          completed_at?: string | null
          conversation_id?: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          input_data?: Json | null
          output_data?: Json | null
          status?: string
          task_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "coding_task_logs_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "coding_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      date_feedback: {
        Row: {
          ai_accuracy_rating: number | null
          created_at: string
          feedback_text: string | null
          id: string
          invitation_id: string
          rating: number | null
          user_id: string
          venue_rating: number | null
          visit_verification_method: string | null
          visit_verified: boolean
          would_recommend_venue: boolean | null
          would_use_ai_again: boolean | null
        }
        ComputedFields: never
        Insert: {
          ai_accuracy_rating?: number | null
          created_at?: string
          feedback_text?: string | null
          id?: string
          invitation_id: string
          rating?: number | null
          user_id: string
          venue_rating?: number | null
          visit_verification_method?: string | null
          visit_verified?: boolean
          would_recommend_venue?: boolean | null
          would_use_ai_again?: boolean | null
        }
        Update: {
          ai_accuracy_rating?: number | null
          created_at?: string
          feedback_text?: string | null
          id?: string
          invitation_id?: string
          rating?: number | null
          user_id?: string
          venue_rating?: number | null
          visit_verification_method?: string | null
          visit_verified?: boolean
          would_recommend_venue?: boolean | null
          would_use_ai_again?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "date_feedback_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "date_invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      date_group_locations: {
        Row: {
          created_at: string
          group_id: string
          latitude: number
          longitude: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          latitude: number
          longitude: number
        }
        Update: {
          created_at?: string
          group_id?: string
          latitude?: number
          longitude?: number
        }
        Relationships: [
          {
            foreignKeyName: "date_group_locations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "date_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      date_group_members: {
        Row: {
          created_at: string
          group_id: string
          id: string
          invitation_status: string
          joined_at: string | null
          preferences_data: Json | null
          preferences_submitted: boolean
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          invitation_status?: string
          joined_at?: string | null
          preferences_data?: Json | null
          preferences_submitted?: boolean
          role?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          invitation_status?: string
          joined_at?: string | null
          preferences_data?: Json | null
          preferences_submitted?: boolean
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "date_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "date_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      date_group_messages: {
        Row: {
          created_at: string | null
          group_id: string
          id: string
          message: string
          read_by: string[] | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          group_id: string
          id?: string
          message: string
          read_by?: string[] | null
          sender_id: string
        }
        Update: {
          created_at?: string | null
          group_id?: string
          id?: string
          message?: string
          read_by?: string[] | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "date_group_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "date_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      date_groups: {
        Row: {
          category: string
          created_at: string
          creator_id: string
          group_compatibility_score: number | null
          id: string
          invite_token: string | null
          max_members: number
          merged_preferences: Json | null
          name: string
          planning_session_id: string | null
          proposed_date: string | null
          results: Json | null
          results_at: string | null
          status: string
          updated_at: string
          venue_id: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          creator_id: string
          group_compatibility_score?: number | null
          id?: string
          invite_token?: string | null
          max_members?: number
          merged_preferences?: Json | null
          name: string
          planning_session_id?: string | null
          proposed_date?: string | null
          results?: Json | null
          results_at?: string | null
          status?: string
          updated_at?: string
          venue_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          creator_id?: string
          group_compatibility_score?: number | null
          id?: string
          invite_token?: string | null
          max_members?: number
          merged_preferences?: Json | null
          name?: string
          planning_session_id?: string | null
          proposed_date?: string | null
          results?: Json | null
          results_at?: string | null
          status?: string
          updated_at?: string
          venue_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "date_groups_planning_session_id_fkey"
            columns: ["planning_session_id"]
            isOneToOne: false
            referencedRelation: "date_planning_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      date_invitations: {
        Row: {
          actual_date_time: string | null
          ai_compatibility_score: number | null
          ai_generated_message: string | null
          ai_reasoning: string | null
          created_at: string
          date_status: string | null
          id: string
          message: string | null
          planning_session_id: string | null
          proposed_date: string | null
          recipient_id: string
          sender_id: string
          status: string
          title: string
          updated_at: string
          venue_id: string | null
          venue_match_factors: Json | null
        }
        ComputedFields: never
        Insert: {
          actual_date_time?: string | null
          ai_compatibility_score?: number | null
          ai_generated_message?: string | null
          ai_reasoning?: string | null
          created_at?: string
          date_status?: string | null
          id?: string
          message?: string | null
          planning_session_id?: string | null
          proposed_date?: string | null
          recipient_id: string
          sender_id: string
          status?: string
          title: string
          updated_at?: string
          venue_id?: string | null
          venue_match_factors?: Json | null
        }
        Update: {
          actual_date_time?: string | null
          ai_compatibility_score?: number | null
          ai_generated_message?: string | null
          ai_reasoning?: string | null
          created_at?: string
          date_status?: string | null
          id?: string
          message?: string | null
          planning_session_id?: string | null
          proposed_date?: string | null
          recipient_id?: string
          sender_id?: string
          status?: string
          title?: string
          updated_at?: string
          venue_id?: string | null
          venue_match_factors?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "date_invitations_planning_session_id_fkey"
            columns: ["planning_session_id"]
            isOneToOne: false
            referencedRelation: "date_planning_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "date_invitations_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "date_invitations_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "date_invitations_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "date_invitations_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      date_links: {
        Row: {
          area_label: string | null
          category: string
          created_at: string
          creator_id: string
          creator_mood: NonNullable<Json>
          creator_name: string
          expires_at: string
          guest_mood: Json | null
          guest_name: string | null
          guest_submitted_at: string | null
          id: string
          latitude: number
          longitude: number
          results: Json | null
          results_at: string | null
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_label?: string | null
          category: string
          created_at?: string
          creator_id: string
          creator_mood?: NonNullable<Json>
          creator_name: string
          expires_at?: string
          guest_mood?: Json | null
          guest_name?: string | null
          guest_submitted_at?: string | null
          id?: string
          latitude: number
          longitude: number
          results?: Json | null
          results_at?: string | null
          token?: string
          updated_at?: string
        }
        Update: {
          area_label?: string | null
          category?: string
          created_at?: string
          creator_id?: string
          creator_mood?: NonNullable<Json>
          creator_name?: string
          expires_at?: string
          guest_mood?: Json | null
          guest_name?: string | null
          guest_submitted_at?: string | null
          id?: string
          latitude?: number
          longitude?: number
          results?: Json | null
          results_at?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      date_planning_sessions: {
        Row: {
          ai_compatibility_score: number | null
          both_preferences_complete: boolean | null
          created_at: string
          expires_at: string
          id: string
          initiator_id: string
          initiator_preferences: Json | null
          initiator_preferences_complete: boolean | null
          mutual_venue_selection: boolean | null
          participant_ids: Json | null
          partner_id: string
          partner_preferences: Json | null
          partner_preferences_complete: boolean | null
          planning_mode: string
          preferences_data: Json | null
          selected_venue_id: string | null
          session_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_compatibility_score?: number | null
          both_preferences_complete?: boolean | null
          created_at?: string
          expires_at?: string
          id?: string
          initiator_id: string
          initiator_preferences?: Json | null
          initiator_preferences_complete?: boolean | null
          mutual_venue_selection?: boolean | null
          participant_ids?: Json | null
          partner_id: string
          partner_preferences?: Json | null
          partner_preferences_complete?: boolean | null
          planning_mode?: string
          preferences_data?: Json | null
          selected_venue_id?: string | null
          session_status?: string
          updated_at?: string
        }
        Update: {
          ai_compatibility_score?: number | null
          both_preferences_complete?: boolean | null
          created_at?: string
          expires_at?: string
          id?: string
          initiator_id?: string
          initiator_preferences?: Json | null
          initiator_preferences_complete?: boolean | null
          mutual_venue_selection?: boolean | null
          participant_ids?: Json | null
          partner_id?: string
          partner_preferences?: Json | null
          partner_preferences_complete?: boolean | null
          planning_mode?: string
          preferences_data?: Json | null
          selected_venue_id?: string | null
          session_status?: string
          updated_at?: string
        }
        Relationships: []
      }
      date_proposals: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          message: string | null
          planning_session_id: string | null
          proposed_date: string
          proposer_id: string
          recipient_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          message?: string | null
          planning_session_id?: string | null
          proposed_date: string
          proposer_id: string
          recipient_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          message?: string | null
          planning_session_id?: string | null
          proposed_date?: string
          proposer_id?: string
          recipient_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "date_proposals_planning_session_id_fkey"
            columns: ["planning_session_id"]
            isOneToOne: false
            referencedRelation: "date_planning_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      dehoga_invitation_codes: {
        Row: {
          code: string
          created_at: string
          id: string
          landesverband: string | null
          notes: string | null
          updated_at: string
          used_at: string | null
          used_by: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          landesverband?: string | null
          notes?: string | null
          updated_at?: string
          used_at?: string | null
          used_by?: string | null
          valid_until?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          landesverband?: string | null
          notes?: string | null
          updated_at?: string
          used_at?: string | null
          used_by?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      error_logs: {
        Row: {
          component_name: string | null
          created_at: string
          error_message: string
          error_stack: string | null
          error_type: string
          id: string
          metadata: Json | null
          resolution_note: string | null
          resolved: boolean
          resolved_at: string | null
          resolved_by: string | null
          route: string | null
          severity: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          component_name?: string | null
          created_at?: string
          error_message: string
          error_stack?: string | null
          error_type?: string
          id?: string
          metadata?: Json | null
          resolution_note?: string | null
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          route?: string | null
          severity?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          component_name?: string | null
          created_at?: string
          error_message?: string
          error_stack?: string | null
          error_type?: string
          id?: string
          metadata?: Json | null
          resolution_note?: string | null
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          route?: string | null
          severity?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      feature_flags: {
        Row: {
          created_at: string
          description: string | null
          enabled: boolean
          flag_key: string
          id: string
          metadata: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          enabled?: boolean
          flag_key: string
          id?: string
          metadata?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          enabled?: boolean
          flag_key?: string
          id?: string
          metadata?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      feedback_rewards: {
        Row: {
          badges_earned: NonNullable<Json>
          both_rated_bonus: boolean | null
          completion_level: string
          created_at: string
          feedback_id: string
          id: string
          points_earned: number
          speed_bonus: boolean | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badges_earned?: NonNullable<Json>
          both_rated_bonus?: boolean | null
          completion_level: string
          created_at?: string
          feedback_id: string
          id?: string
          points_earned?: number
          speed_bonus?: boolean | null
          user_id: string
        }
        Update: {
          badges_earned?: NonNullable<Json>
          both_rated_bonus?: boolean | null
          completion_level?: string
          created_at?: string
          feedback_id?: string
          id?: string
          points_earned?: number
          speed_bonus?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_feedback_rewards_feedback"
            columns: ["feedback_id"]
            isOneToOne: false
            referencedRelation: "date_feedback"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          created_at: string
          friend_id: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          friend_id: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_friend_id_fkey"
            columns: ["friend_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_friend_id_fkey"
            columns: ["friend_id"]
            isOneToOne: false
            referencedRelation: "profiles_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_messages: {
        Row: {
          created_at: string | null
          id: string
          invitation_id: string
          message: string
          read_at: string | null
          sender_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          invitation_id: string
          message: string
          read_at?: string | null
          sender_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          invitation_id?: string
          message?: string
          read_at?: string | null
          sender_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitation_messages_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "date_invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_funnel_events: {
        Row: {
          action: string
          created_at: string
          funnel_name: string
          id: string
          metadata: NonNullable<Json>
          session_id: string
          step_index: number
          step_key: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          funnel_name?: string
          id?: string
          metadata?: NonNullable<Json>
          session_id: string
          step_index: number
          step_key: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          funnel_name?: string
          id?: string
          metadata?: NonNullable<Json>
          session_id?: string
          step_index?: number
          step_key?: string
          user_id?: string | null
        }
        Relationships: []
      }
      partner_exclusive_vouchers: {
        Row: {
          code: string
          created_at: string
          description: string | null
          discount_type: string
          discount_value: number
          id: string
          offering_partner_id: string
          offering_venue_id: string | null
          receiving_partner_id: string
          redeemed_at: string | null
          status: string
          title: string
          updated_at: string
          valid_until: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          description?: string | null
          discount_type?: string
          discount_value?: number
          id?: string
          offering_partner_id: string
          offering_venue_id?: string | null
          receiving_partner_id: string
          redeemed_at?: string | null
          status?: string
          title: string
          updated_at?: string
          valid_until?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          discount_type?: string
          discount_value?: number
          id?: string
          offering_partner_id?: string
          offering_venue_id?: string | null
          receiving_partner_id?: string
          redeemed_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_exclusive_vouchers_offering_venue_id_fkey"
            columns: ["offering_venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_profiles: {
        Row: {
          address: string | null
          address_verified: boolean
          business_email: string
          business_name: string
          city: string | null
          contact_person: string
          country: string | null
          created_at: string
          dehoga_landesverband: string | null
          dehoga_member_id: string | null
          dehoga_verification_method: string | null
          dehoga_verified_at: string | null
          description: string | null
          founding_partner_claimed_at: string | null
          id: string
          is_dehoga_member: boolean
          is_founding_partner: boolean
          logo_url: string | null
          loyalty_bonus_awarded: boolean
          loyalty_bonus_awarded_at: string | null
          loyalty_bonus_months: number | null
          membership_tier: string
          membership_valid_until: string | null
          network_discount_value: number
          paid_pro_since: string | null
          phone: string | null
          postal_code: string | null
          privacy_accepted_at: string | null
          privacy_version: string | null
          tax_id: string | null
          tax_id_type: string | null
          tax_id_verified: boolean
          terms_accepted_at: string | null
          terms_version: string | null
          updated_at: string
          user_id: string
          verification_deadline: string | null
          verification_method: string | null
          verification_notes: string | null
          verification_status: string
          verified_at: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          address_verified?: boolean
          business_email?: string
          business_name?: string
          city?: string | null
          contact_person?: string
          country?: string | null
          created_at?: string
          dehoga_landesverband?: string | null
          dehoga_member_id?: string | null
          dehoga_verification_method?: string | null
          dehoga_verified_at?: string | null
          description?: string | null
          founding_partner_claimed_at?: string | null
          id?: string
          is_dehoga_member?: boolean
          is_founding_partner?: boolean
          logo_url?: string | null
          loyalty_bonus_awarded?: boolean
          loyalty_bonus_awarded_at?: string | null
          loyalty_bonus_months?: number | null
          membership_tier?: string
          membership_valid_until?: string | null
          network_discount_value?: number
          paid_pro_since?: string | null
          phone?: string | null
          postal_code?: string | null
          privacy_accepted_at?: string | null
          privacy_version?: string | null
          tax_id?: string | null
          tax_id_type?: string | null
          tax_id_verified?: boolean
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
          user_id: string
          verification_deadline?: string | null
          verification_method?: string | null
          verification_notes?: string | null
          verification_status?: string
          verified_at?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          address_verified?: boolean
          business_email?: string
          business_name?: string
          city?: string | null
          contact_person?: string
          country?: string | null
          created_at?: string
          dehoga_landesverband?: string | null
          dehoga_member_id?: string | null
          dehoga_verification_method?: string | null
          dehoga_verified_at?: string | null
          description?: string | null
          founding_partner_claimed_at?: string | null
          id?: string
          is_dehoga_member?: boolean
          is_founding_partner?: boolean
          logo_url?: string | null
          loyalty_bonus_awarded?: boolean
          loyalty_bonus_awarded_at?: string | null
          loyalty_bonus_months?: number | null
          membership_tier?: string
          membership_valid_until?: string | null
          network_discount_value?: number
          paid_pro_since?: string | null
          phone?: string | null
          postal_code?: string | null
          privacy_accepted_at?: string | null
          privacy_version?: string | null
          tax_id?: string | null
          tax_id_type?: string | null
          tax_id_verified?: boolean
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
          user_id?: string
          verification_deadline?: string | null
          verification_method?: string | null
          verification_notes?: string | null
          verification_status?: string
          verified_at?: string | null
          website?: string | null
        }
        Relationships: []
      }
      passkey_challenges: {
        Row: {
          challenge: string
          created_at: string
          expires_at: string
          id: string
          purpose: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          challenge: string
          created_at?: string
          expires_at?: string
          id?: string
          purpose: string
          user_id?: string | null
        }
        Update: {
          challenge?: string
          created_at?: string
          expires_at?: string
          id?: string
          purpose?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          id: string
          is_paused: boolean
          name: string
          paused_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          id: string
          is_paused?: boolean
          name: string
          paused_at?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          id?: string
          is_paused?: boolean
          name?: string
          paused_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string | null
          endpoint: string
          id: string
          last_used_at: string | null
          p256dh_key: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth_key: string
          created_at?: string | null
          endpoint: string
          id?: string
          last_used_at?: string | null
          p256dh_key: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth_key?: string
          created_at?: string | null
          endpoint?: string
          id?: string
          last_used_at?: string | null
          p256dh_key?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          completed_at: string | null
          completion_points_awarded: boolean | null
          created_at: string
          id: string
          referee_id: string | null
          referral_code: string
          referrer_id: string
          signup_points_awarded: boolean | null
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completion_points_awarded?: boolean | null
          created_at?: string
          id?: string
          referee_id?: string | null
          referral_code: string
          referrer_id: string
          signup_points_awarded?: boolean | null
          status?: string
        }
        Update: {
          completed_at?: string | null
          completion_points_awarded?: boolean | null
          created_at?: string
          id?: string
          referee_id?: string | null
          referral_code?: string
          referrer_id?: string
          signup_points_awarded?: boolean | null
          status?: string
        }
        Relationships: []
      }
      request_logs: {
        Row: {
          abuse_score: number | null
          client_ip_hash: string | null
          function_name: string
          id: string
          identifier_hash: string
          limit_threshold: number | null
          metadata: Json | null
          request_count: number | null
          timestamp: string | null
          user_agent: string | null
          was_rate_limited: boolean | null
        }
        ComputedFields: never
        Insert: {
          abuse_score?: number | null
          client_ip_hash?: string | null
          function_name: string
          id?: string
          identifier_hash: string
          limit_threshold?: number | null
          metadata?: Json | null
          request_count?: number | null
          timestamp?: string | null
          user_agent?: string | null
          was_rate_limited?: boolean | null
        }
        Update: {
          abuse_score?: number | null
          client_ip_hash?: string | null
          function_name?: string
          id?: string
          identifier_hash?: string
          limit_threshold?: number | null
          metadata?: Json | null
          request_count?: number | null
          timestamp?: string | null
          user_agent?: string | null
          was_rate_limited?: boolean | null
        }
        Relationships: []
      }
      reward_redemptions: {
        Row: {
          created_at: string
          id: string
          points_spent: number
          reward_type: string
          user_id: string
          voucher_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          points_spent?: number
          reward_type: string
          user_id: string
          voucher_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          points_spent?: number
          reward_type?: string
          user_id?: string
          voucher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reward_redemptions_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      security_access_baseline: {
        Row: {
          created_at: string
          kind: string
          object: string
          reason: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind: string
          object: string
          reason?: string | null
          role: string
        }
        Update: {
          created_at?: string
          kind?: string
          object?: string
          reason?: string | null
          role?: string
        }
        Relationships: []
      }
      security_access_checks: {
        Row: {
          error_message: string | null
          findings: NonNullable<Json>
          functions_checked: number
          id: string
          notified_at: string | null
          ran_at: string
          relations_checked: number
          status: string
        }
        ComputedFields: never
        Insert: {
          error_message?: string | null
          findings?: NonNullable<Json>
          functions_checked?: number
          id?: string
          notified_at?: string | null
          ran_at?: string
          relations_checked?: number
          status: string
        }
        Update: {
          error_message?: string | null
          findings?: NonNullable<Json>
          functions_checked?: number
          id?: string
          notified_at?: string | null
          ran_at?: string
          relations_checked?: number
          status?: string
        }
        Relationships: []
      }
      shared_board_votes: {
        Row: {
          board_id: string
          created_at: string
          id: string
          venue_key: string
          vote: number
          voter_key: string
          voter_name: string | null
        }
        ComputedFields: never
        Insert: {
          board_id: string
          created_at?: string
          id?: string
          venue_key: string
          vote?: number
          voter_key: string
          voter_name?: string | null
        }
        Update: {
          board_id?: string
          created_at?: string
          id?: string
          venue_key?: string
          vote?: number
          voter_key?: string
          voter_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shared_board_votes_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "shared_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_boards: {
        Row: {
          city: string | null
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          note: string | null
          owner_id: string
          slug: string
          title: string
          updated_at: string
          venues: NonNullable<Json>
          view_count: number
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          note?: string | null
          owner_id: string
          slug: string
          title: string
          updated_at?: string
          venues?: NonNullable<Json>
          view_count?: number
        }
        Update: {
          city?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          note?: string | null
          owner_id?: string
          slug?: string
          title?: string
          updated_at?: string
          venues?: NonNullable<Json>
          view_count?: number
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          admin_notes: string | null
          category: string
          contact_email: string | null
          created_at: string
          id: string
          message: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          category?: string
          contact_email?: string | null
          created_at?: string
          id?: string
          message: string
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          category?: string
          contact_email?: string | null
          created_at?: string
          id?: string
          message?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_favorites: {
        Row: {
          created_at: string
          id: string
          user_id: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          venue_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          venue_id?: string
        }
        Relationships: []
      }
      user_passkeys: {
        Row: {
          backed_up: boolean
          counter: number
          created_at: string
          credential_id: string
          device_name: string
          id: string
          last_used_at: string | null
          public_key: string
          transports: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          backed_up?: boolean
          counter?: number
          created_at?: string
          credential_id: string
          device_name?: string
          id?: string
          last_used_at?: string | null
          public_key: string
          transports?: string[]
          user_id: string
        }
        Update: {
          backed_up?: boolean
          counter?: number
          created_at?: string
          credential_id?: string
          device_name?: string
          id?: string
          last_used_at?: string | null
          public_key?: string
          transports?: string[]
          user_id?: string
        }
        Relationships: []
      }
      user_point_awards: {
        Row: {
          award_key: string
          created_at: string
          id: string
          points: number
          source: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          award_key: string
          created_at?: string
          id?: string
          points: number
          source: string
          user_id: string
          xp: number
        }
        Update: {
          award_key?: string
          created_at?: string
          id?: string
          points?: number
          source?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      user_points: {
        Row: {
          badges: NonNullable<Json>
          created_at: string
          id: string
          last_review_date: string | null
          level: number
          lifetime_xp: number
          notified_badges: NonNullable<Json>
          premium_until: string | null
          referral_code: string | null
          referral_count: number
          referral_points_earned: number
          streak_count: number
          total_points: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badges?: NonNullable<Json>
          created_at?: string
          id?: string
          last_review_date?: string | null
          level?: number
          lifetime_xp?: number
          notified_badges?: NonNullable<Json>
          premium_until?: string | null
          referral_code?: string | null
          referral_count?: number
          referral_points_earned?: number
          streak_count?: number
          total_points?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          badges?: NonNullable<Json>
          created_at?: string
          id?: string
          last_review_date?: string | null
          level?: number
          lifetime_xp?: number
          notified_badges?: NonNullable<Json>
          premium_until?: string | null
          referral_code?: string | null
          referral_count?: number
          referral_points_earned?: number
          streak_count?: number
          total_points?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preference_vectors: {
        Row: {
          activity_vector: number[] | null
          ai_accuracy: number | null
          cuisine_vector: number[] | null
          feature_weights: Json | null
          id: string
          last_updated: string
          learning_data: Json | null
          price_vector: number[] | null
          successful_predictions: number | null
          time_vector: number[] | null
          total_ratings: number | null
          user_id: string
          vibe_vector: number[] | null
        }
        ComputedFields: never
        Insert: {
          activity_vector?: number[] | null
          ai_accuracy?: number | null
          cuisine_vector?: number[] | null
          feature_weights?: Json | null
          id?: string
          last_updated?: string
          learning_data?: Json | null
          price_vector?: number[] | null
          successful_predictions?: number | null
          time_vector?: number[] | null
          total_ratings?: number | null
          user_id: string
          vibe_vector?: number[] | null
        }
        Update: {
          activity_vector?: number[] | null
          ai_accuracy?: number | null
          cuisine_vector?: number[] | null
          feature_weights?: Json | null
          id?: string
          last_updated?: string
          learning_data?: Json | null
          price_vector?: number[] | null
          successful_predictions?: number | null
          time_vector?: number[] | null
          total_ratings?: number | null
          user_id?: string
          vibe_vector?: number[] | null
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          accessibility_needs: string[] | null
          created_at: string
          dietary_restrictions: string[] | null
          excluded_cuisines: string[] | null
          home_address: string | null
          home_latitude: number | null
          home_longitude: number | null
          id: string
          lifestyle_data: Json | null
          max_distance: number | null
          personality_traits: Json | null
          preferred_activities: string[] | null
          preferred_cuisines: string[] | null
          preferred_duration: string | null
          preferred_entertainment: string[] | null
          preferred_price_range: string[] | null
          preferred_times: string[] | null
          preferred_venue_types: string[] | null
          preferred_vibes: string[] | null
          relationship_goal: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accessibility_needs?: string[] | null
          created_at?: string
          dietary_restrictions?: string[] | null
          excluded_cuisines?: string[] | null
          home_address?: string | null
          home_latitude?: number | null
          home_longitude?: number | null
          id?: string
          lifestyle_data?: Json | null
          max_distance?: number | null
          personality_traits?: Json | null
          preferred_activities?: string[] | null
          preferred_cuisines?: string[] | null
          preferred_duration?: string | null
          preferred_entertainment?: string[] | null
          preferred_price_range?: string[] | null
          preferred_times?: string[] | null
          preferred_venue_types?: string[] | null
          preferred_vibes?: string[] | null
          relationship_goal?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          accessibility_needs?: string[] | null
          created_at?: string
          dietary_restrictions?: string[] | null
          excluded_cuisines?: string[] | null
          home_address?: string | null
          home_latitude?: number | null
          home_longitude?: number | null
          id?: string
          lifestyle_data?: Json | null
          max_distance?: number | null
          personality_traits?: Json | null
          preferred_activities?: string[] | null
          preferred_cuisines?: string[] | null
          preferred_duration?: string | null
          preferred_entertainment?: string[] | null
          preferred_price_range?: string[] | null
          preferred_times?: string[] | null
          preferred_venue_types?: string[] | null
          preferred_vibes?: string[] | null
          relationship_goal?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      user_recovery_codes: {
        Row: {
          batch_label: string
          code_hash: string
          created_at: string
          id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          batch_label?: string
          code_hash: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          batch_label?: string
          code_hash?: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_venue_feedback: {
        Row: {
          context: Json | null
          created_at: string
          feedback_type: string
          id: string
          updated_at: string
          user_id: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          context?: Json | null
          created_at?: string
          feedback_type: string
          id?: string
          updated_at?: string
          user_id: string
          venue_id: string
        }
        Update: {
          context?: Json | null
          created_at?: string
          feedback_type?: string
          id?: string
          updated_at?: string
          user_id?: string
          venue_id?: string
        }
        Relationships: []
      }
      venue_import_audit: {
        Row: {
          category: string | null
          city: string | null
          country: string | null
          created_at: string
          dedupe_key: string | null
          details: NonNullable<Json>
          duplicate_of: string | null
          event_type: string
          id: string
          job_id: string | null
          message: string | null
          severity: string
          tag_key: string | null
          tag_value: string | null
          venue_id: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          dedupe_key?: string | null
          details?: NonNullable<Json>
          duplicate_of?: string | null
          event_type: string
          id?: string
          job_id?: string | null
          message?: string | null
          severity?: string
          tag_key?: string | null
          tag_value?: string | null
          venue_id?: string | null
        }
        Update: {
          category?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          dedupe_key?: string | null
          details?: NonNullable<Json>
          duplicate_of?: string | null
          event_type?: string
          id?: string
          job_id?: string | null
          message?: string | null
          severity?: string
          tag_key?: string | null
          tag_value?: string | null
          venue_id?: string | null
        }
        Relationships: []
      }
      venue_import_control: {
        Row: {
          cron_token: string
          id: boolean
          last_run_at: string | null
          lease_until: string | null
          paused: boolean
          paused_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cron_token?: string
          id?: boolean
          last_run_at?: string | null
          lease_until?: string | null
          paused?: boolean
          paused_reason?: string | null
          updated_at?: string
        }
        Update: {
          cron_token?: string
          id?: boolean
          last_run_at?: string | null
          lease_until?: string | null
          paused?: boolean
          paused_reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      venue_import_jobs: {
        Row: {
          attempts: number
          category: string
          chunk_offset: number
          city: string
          country: string
          created_at: string
          fetched_count: number
          finished_at: string | null
          id: string
          last_error: string | null
          latitude: number
          longitude: number
          priority: number
          radius_km: number
          saved_count: number
          started_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          category: string
          chunk_offset?: number
          city: string
          country: string
          created_at?: string
          fetched_count?: number
          finished_at?: string | null
          id?: string
          last_error?: string | null
          latitude: number
          longitude: number
          priority?: number
          radius_km?: number
          saved_count?: number
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          category?: string
          chunk_offset?: number
          city?: string
          country?: string
          created_at?: string
          fetched_count?: number
          finished_at?: string | null
          id?: string
          last_error?: string | null
          latitude?: number
          longitude?: number
          priority?: number
          radius_km?: number
          saved_count?: number
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      venue_partnerships: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          partner_id: string
          status: string
          updated_at: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          partner_id: string
          status?: string
          updated_at?: string
          venue_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          partner_id?: string
          status?: string
          updated_at?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_partnerships_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_photo_attempts: {
        Row: {
          api_calls: number
          attempted_at: string
          estimated_cost: number
          id: string
          message: string | null
          next_retry_at: string | null
          photo_count: number
          source: string
          status: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          api_calls?: number
          attempted_at?: string
          estimated_cost?: number
          id?: string
          message?: string | null
          next_retry_at?: string | null
          photo_count?: number
          source: string
          status: string
          venue_id: string
        }
        Update: {
          api_calls?: number
          attempted_at?: string
          estimated_cost?: number
          id?: string
          message?: string | null
          next_retry_at?: string | null
          photo_count?: number
          source?: string
          status?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_photo_attempts_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_search_cache: {
        Row: {
          cache_key: string
          cache_type: string
          created_at: string
          expires_at: string
          hit_count: number
          id: string
          last_hit_at: string | null
          payload: NonNullable<Json>
          result_count: number
          source: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          cache_type: string
          created_at?: string
          expires_at: string
          hit_count?: number
          id?: string
          last_hit_at?: string | null
          payload: NonNullable<Json>
          result_count?: number
          source: string
        }
        Update: {
          cache_key?: string
          cache_type?: string
          created_at?: string
          expires_at?: string
          hit_count?: number
          id?: string
          last_hit_at?: string | null
          payload?: NonNullable<Json>
          result_count?: number
          source?: string
        }
        Relationships: []
      }
      venue_staff: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_at: string
          last_scan_at: string | null
          name: string
          partner_id: string
          qr_code_token: string
          staff_role: string
          status: string
          updated_at: string
          user_id: string | null
          venue_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_at?: string
          last_scan_at?: string | null
          name?: string
          partner_id: string
          qr_code_token?: string
          staff_role?: string
          status?: string
          updated_at?: string
          user_id?: string | null
          venue_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_at?: string
          last_scan_at?: string | null
          name?: string
          partner_id?: string
          qr_code_token?: string
          staff_role?: string
          status?: string
          updated_at?: string
          user_id?: string | null
          venue_id?: string | null
        }
        Relationships: []
      }
      venue_visits: {
        Row: {
          arrived_at: string
          closest_distance_m: number | null
          created_at: string
          first_seen_at: string | null
          id: string
          invitation_id: string | null
          last_seen_at: string | null
          left_at: string | null
          rating_prompt_at: string | null
          rating_prompted: boolean
          updated_at: string
          user_id: string
          venue_id: string
          venue_latitude: number | null
          venue_longitude: number | null
          venue_name: string | null
          verification_method: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          arrived_at?: string
          closest_distance_m?: number | null
          created_at?: string
          first_seen_at?: string | null
          id?: string
          invitation_id?: string | null
          last_seen_at?: string | null
          left_at?: string | null
          rating_prompt_at?: string | null
          rating_prompted?: boolean
          updated_at?: string
          user_id: string
          venue_id: string
          venue_latitude?: number | null
          venue_longitude?: number | null
          venue_name?: string | null
          verification_method?: string
          verified?: boolean
        }
        Update: {
          arrived_at?: string
          closest_distance_m?: number | null
          created_at?: string
          first_seen_at?: string | null
          id?: string
          invitation_id?: string | null
          last_seen_at?: string | null
          left_at?: string | null
          rating_prompt_at?: string | null
          rating_prompted?: boolean
          updated_at?: string
          user_id?: string
          venue_id?: string
          venue_latitude?: number | null
          venue_longitude?: number | null
          venue_name?: string | null
          verification_method?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "venue_visits_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "date_invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      venues: {
        Row: {
          address: string
          best_times: Json | null
          capacity: number | null
          created_at: string
          created_by: string | null
          cuisine_type: string | null
          data_quality_issues: Json | null
          data_quality_score: number | null
          dedupe_key: string | null
          description: string | null
          foursquare_data: Json | null
          foursquare_id: string | null
          google_place_id: string | null
          has_separee: boolean | null
          id: string
          image_url: string | null
          is_active: boolean
          last_validated_at: string | null
          latitude: number | null
          longitude: number | null
          menu_highlights: string[] | null
          name: string
          nominatim_match_name: string | null
          opening_hours: Json | null
          pair_friendly_features: string[] | null
          phone: string | null
          photos: Json | null
          price_range: string | null
          rating: number | null
          seasonal_specials: Json | null
          source: string | null
          tags: string[] | null
          updated_at: string
          verified: boolean | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          best_times?: Json | null
          capacity?: number | null
          created_at?: string
          created_by?: string | null
          cuisine_type?: string | null
          data_quality_issues?: Json | null
          data_quality_score?: number | null
          dedupe_key?: string | null
          description?: string | null
          foursquare_data?: Json | null
          foursquare_id?: string | null
          google_place_id?: string | null
          has_separee?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          last_validated_at?: string | null
          latitude?: number | null
          longitude?: number | null
          menu_highlights?: string[] | null
          name: string
          nominatim_match_name?: string | null
          opening_hours?: Json | null
          pair_friendly_features?: string[] | null
          phone?: string | null
          photos?: Json | null
          price_range?: string | null
          rating?: number | null
          seasonal_specials?: Json | null
          source?: string | null
          tags?: string[] | null
          updated_at?: string
          verified?: boolean | null
          website?: string | null
        }
        Update: {
          address?: string
          best_times?: Json | null
          capacity?: number | null
          created_at?: string
          created_by?: string | null
          cuisine_type?: string | null
          data_quality_issues?: Json | null
          data_quality_score?: number | null
          dedupe_key?: string | null
          description?: string | null
          foursquare_data?: Json | null
          foursquare_id?: string | null
          google_place_id?: string | null
          has_separee?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          last_validated_at?: string | null
          latitude?: number | null
          longitude?: number | null
          menu_highlights?: string[] | null
          name?: string
          nominatim_match_name?: string | null
          opening_hours?: Json | null
          pair_friendly_features?: string[] | null
          phone?: string | null
          photos?: Json | null
          price_range?: string | null
          rating?: number | null
          seasonal_specials?: Json | null
          source?: string | null
          tags?: string[] | null
          updated_at?: string
          verified?: boolean | null
          website?: string | null
        }
        Relationships: []
      }
      voucher_qr_tokens: {
        Row: {
          created_at: string
          expires_at: string
          token: string
          user_id: string
          voucher_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          token?: string
          user_id: string
          voucher_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          token?: string
          user_id?: string
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voucher_qr_tokens_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      voucher_redemptions: {
        Row: {
          booking_value: number | null
          discount_applied: number
          id: string
          invitation_id: string | null
          metadata: Json | null
          redeemed_at: string
          status: string
          user_id: string
          voucher_id: string
        }
        ComputedFields: never
        Insert: {
          booking_value?: number | null
          discount_applied: number
          id?: string
          invitation_id?: string | null
          metadata?: Json | null
          redeemed_at?: string
          status?: string
          user_id: string
          voucher_id: string
        }
        Update: {
          booking_value?: number | null
          discount_applied?: number
          id?: string
          invitation_id?: string | null
          metadata?: Json | null
          redeemed_at?: string
          status?: string
          user_id?: string
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voucher_redemptions_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "date_invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voucher_redemptions_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      vouchers: {
        Row: {
          applicable_days: string[] | null
          applicable_times: string[] | null
          code: string
          created_at: string
          current_redemptions: number
          description: string | null
          discount_type: string
          discount_value: number
          id: string
          max_redemptions: number | null
          min_booking_value: number | null
          partner_id: string
          status: string
          terms_conditions: string | null
          title: string
          updated_at: string
          valid_from: string
          valid_until: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          applicable_days?: string[] | null
          applicable_times?: string[] | null
          code: string
          created_at?: string
          current_redemptions?: number
          description?: string | null
          discount_type: string
          discount_value: number
          id?: string
          max_redemptions?: number | null
          min_booking_value?: number | null
          partner_id: string
          status?: string
          terms_conditions?: string | null
          title: string
          updated_at?: string
          valid_from?: string
          valid_until: string
          venue_id: string
        }
        Update: {
          applicable_days?: string[] | null
          applicable_times?: string[] | null
          code?: string
          created_at?: string
          current_redemptions?: number
          description?: string | null
          discount_type?: string
          discount_value?: number
          id?: string
          max_redemptions?: number | null
          min_booking_value?: number | null
          partner_id?: string
          status?: string
          terms_conditions?: string | null
          title?: string
          updated_at?: string
          valid_from?: string
          valid_until?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vouchers_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      api_usage_daily: {
        Row: {
          api_name: string | null
          avg_response_time: number | null
          cache_hits: number | null
          date: string | null
          total_cost: number | null
          total_requests: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      leaderboard_view: {
        Row: {
          level: number | null
          streak_count: number | null
          total_points: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      potential_abusers: {
        Row: {
          identifier_hash: string | null
          last_seen: string | null
          max_abuse_score: number | null
          targeted_functions: string[] | null
          total_blocked: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      profiles_safe: {
        Row: {
          avatar_url: string | null
          id: string | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          id?: string | null
          name?: string | null
        }
        Update: {
          avatar_url?: string | null
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
      rate_limit_daily_summary: {
        Row: {
          avg_abuse_score: number | null
          blocked_requests: number | null
          date: string | null
          function_name: string | null
          total_requests: number | null
          unique_identifiers: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      user_preferences_safe: {
        Row: {
          accessibility_needs: string[] | null
          created_at: string | null
          dietary_restrictions: string[] | null
          excluded_cuisines: string[] | null
          id: string | null
          lifestyle_data: Json | null
          max_distance: number | null
          personality_traits: Json | null
          preferred_activities: string[] | null
          preferred_cuisines: string[] | null
          preferred_duration: string | null
          preferred_entertainment: string[] | null
          preferred_price_range: string[] | null
          preferred_times: string[] | null
          preferred_venue_types: string[] | null
          preferred_vibes: string[] | null
          relationship_goal: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          accessibility_needs?: string[] | null
          created_at?: string | null
          dietary_restrictions?: string[] | null
          excluded_cuisines?: string[] | null
          id?: string | null
          lifestyle_data?: Json | null
          max_distance?: number | null
          personality_traits?: Json | null
          preferred_activities?: string[] | null
          preferred_cuisines?: string[] | null
          preferred_duration?: string | null
          preferred_entertainment?: string[] | null
          preferred_price_range?: string[] | null
          preferred_times?: string[] | null
          preferred_venue_types?: string[] | null
          preferred_vibes?: string[] | null
          relationship_goal?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          accessibility_needs?: string[] | null
          created_at?: string | null
          dietary_restrictions?: string[] | null
          excluded_cuisines?: string[] | null
          id?: string | null
          lifestyle_data?: Json | null
          max_distance?: number | null
          personality_traits?: Json | null
          preferred_activities?: string[] | null
          preferred_cuisines?: string[] | null
          preferred_duration?: string | null
          preferred_entertainment?: string[] | null
          preferred_price_range?: string[] | null
          preferred_times?: string[] | null
          preferred_venue_types?: string[] | null
          preferred_vibes?: string[] | null
          relationship_goal?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles_safe"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      award_points_for_action: {
        Args: { _ref?: string; _source: string }
        Returns: Json
      }
      award_user_points:
        | {
            Args: {
              new_badges?: Json
              points_to_add: number
              target_user_id: string
            }
            Returns: boolean
          }
        | {
            Args: {
              new_badges?: Json
              points_to_add: number
              target_user_id: string
              xp_to_add?: number
            }
            Returns: boolean
          }
      can_view_error_logs: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      cleanup_old_implicit_signals: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cleanup_old_request_logs: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_stale_sessions: {
        Args: Record<PropertyKey, never>
        Returns: {
          deleted_messages: number
          deleted_proposals: number
          expired_sessions: number
        }[]
      }
      cleanup_venue_search_cache: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      collect_access_exposure: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      compute_date_group_results: { Args: { _group_id: string }; Returns: Json }
      compute_date_link_results: { Args: { _link_id: string }; Returns: Json }
      confirm_visit_presence: {
        Args: { _distance_m: number; _visit_id: string }
        Returns: Json
      }
      count_perfect_pairs: { Args: { target_user_id: string }; Returns: number }
      create_test_venues: { Args: { venues_data: Json }; Returns: boolean }
      date_group_candidates: {
        Args: { _group_id: string; _radius_km: number }
        Returns: Json
      }
      date_link_candidates: {
        Args: { _link_id: string; _radius_km: number }
        Returns: Json
      }
      date_link_pick_labels: { Args: { _pick: string }; Returns: string[] }
      date_link_venue_in_category: {
        Args: { _category: string; _cuisine: string; _tags: string[] }
        Returns: boolean
      }
      date_link_vibe_tags: { Args: { _vibe: string }; Returns: string[] }
      delete_user_data: { Args: { target_user_id: string }; Returns: boolean }
      get_admin_role: { Args: { _user_id: string }; Returns: string }
      get_api_monthly_spend: { Args: { _api_name: string }; Returns: number }
      get_city_venue_rankings: {
        Args: { _city: string }
        Returns: {
          avg_rating: number
          cuisine_type: string
          price_range: string
          review_count: number
          venue_address: string
          venue_id: string
          venue_name: string
          visit_count: number
        }[]
      }
      get_cron_jobs_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          failed_runs_24h: number
          jobid: number
          jobname: string
          last_run_end: string
          last_run_message: string
          last_run_start: string
          last_run_status: string
          schedule: string
          total_runs_24h: number
        }[]
      }
      get_date_link: { Args: { _token: string }; Returns: Json }
      get_duplicate_candidates: {
        Args: { _limit?: number }
        Returns: {
          cities: string[]
          latitude: number
          longitude: number
          normalized_name: string
          venue_count: number
          venue_ids: string[]
          venue_names: string[]
        }[]
      }
      get_experiment_summary: {
        Args: { _experiment: string }
        Returns: {
          avg_ai_accuracy: number
          avg_rating: number
          negative_feedback: number
          positive_feedback: number
          recommendations: number
          users: number
          variant: string
        }[]
      }
      get_feature_flag: {
        Args: { _flag_key: string; _preview_token?: string }
        Returns: Json
      }
      get_friend_preferences: { Args: { _friend_id: string }; Returns: Json }
      get_group_invite_preview: { Args: { _token: string }; Returns: Json }
      get_import_audit_summary: { Args: { days_back?: number }; Returns: Json }
      get_photo_backfill_metrics: {
        Args: { days_back?: number }
        Returns: Json
      }
      get_retention_metrics: { Args: { days_back?: number }; Returns: Json }
      get_signal_activation_metrics: {
        Args: { days_back?: number }
        Returns: Json
      }
      get_venue_density_metrics: {
        Args: {
          _city?: string
          _max_lat?: number
          _max_lon?: number
          _min_lat?: number
          _min_lon?: number
        }
        Returns: Json
      }
      get_visit_verification_metrics: {
        Args: { days_back?: number }
        Returns: Json
      }
      get_wikimedia_photo_candidates: {
        Args: { p_cuisine_types?: string[]; p_limit?: number }
        Returns: {
          id: string
          latitude: number
          longitude: number
          name: string
          photos: Json
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_shared_board_view: {
        Args: { _slug: string }
        Returns: undefined
      }
      insert_request_log: {
        Args: {
          p_abuse_score?: number
          p_client_ip_hash?: string
          p_function_name: string
          p_identifier_hash: string
          p_limit_threshold?: number
          p_metadata?: Json
          p_request_count?: number
          p_user_agent?: string
          p_was_rate_limited?: boolean
        }
        Returns: undefined
      }
      is_admin_owner: { Args: { _user_id: string }; Returns: boolean }
      is_group_participant: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      is_pro_partner: { Args: { _user_id: string }; Returns: boolean }
      join_group_via_invite: { Args: { _token: string }; Returns: Json }
      log_admin_action: {
        Args: {
          _action: string
          _metadata?: Json
          _resource_id?: string
          _resource_type?: string
        }
        Returns: string
      }
      merge_duplicate_venues: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reset_user_preferences_to_default: {
        Args: { target_user_id: string }
        Returns: boolean
      }
      run_access_audit: { Args: Record<PropertyKey, never>; Returns: string }
      setup_test_user_preferences: {
        Args: {
          cuisines?: string[]
          dietary?: string[]
          max_dist?: number
          price_range?: string[]
          target_user_id: string
          times?: string[]
          vibes?: string[]
        }
        Returns: boolean
      }
      submit_date_link_mood: {
        Args: {
          _cuisines: string[]
          _guest_name: string
          _token: string
          _venue_types: string[]
          _vibes: string[]
        }
        Returns: string
      }
      submit_group_mood: {
        Args: {
          _cuisines: string[]
          _group_id: string
          _venue_types: string[]
          _vibes: string[]
        }
        Returns: string
      }
      update_user_streak: {
        Args: {
          new_streak: number
          review_date?: string
          target_user_id: string
        }
        Returns: boolean
      }
      venue_dedupe_key: {
        Args: { _lat: number; _lon: number; _name: string }
        Returns: string
      }
      verify_admin_access: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      verify_admin_access_logged: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      verify_admin_access_mfa: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
    }
    Enums: {
      app_role: "regular" | "venue_partner" | "admin"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["regular", "venue_partner", "admin"],
    },
  },
} as const
