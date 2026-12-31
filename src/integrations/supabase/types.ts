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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_alerts: {
        Row: {
          acknowledged_at: string | null
          alert_key: string
          body: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          kind: string
          title: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          alert_key: string
          body?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          kind: string
          title: string
        }
        Update: {
          acknowledged_at?: string | null
          alert_key?: string
          body?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          kind?: string
          title?: string
        }
        Relationships: []
      }
      app_events: {
        Row: {
          app_version: string | null
          created_at: string
          id: string
          kind: string
          message: string | null
          name: string
          platform: string | null
          props: NonNullable<Json>
          route: string | null
          session_id: string | null
          stack: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          created_at?: string
          id?: string
          kind: string
          message?: string | null
          name: string
          platform?: string | null
          props?: NonNullable<Json>
          route?: string | null
          session_id?: string | null
          stack?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          app_version?: string | null
          created_at?: string
          id?: string
          kind?: string
          message?: string | null
          name?: string
          platform?: string | null
          props?: NonNullable<Json>
          route?: string | null
          session_id?: string | null
          stack?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      app_shares: {
        Row: {
          channel: string
          created_at: string
          id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          id?: string
          profile_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_shares_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blocks: {
        Row: {
          blocked_profile_id: string
          blocker_profile_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_profile_id: string
          blocker_profile_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_profile_id?: string
          blocker_profile_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      coach_slots: {
        Row: {
          club_name: string
          coach_profile_id: string
          created_at: string
          duration_minutes: number
          group_price_note: string | null
          id: string
          lesson_kind: string | null
          lesson_place: string
          match_event_id: string | null
          offers_group: boolean
          price_note: string | null
          starts_at: string
          status: string
          student_note: string | null
          student_place: string | null
          student_profile_id: string | null
          travel_area: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          club_name: string
          coach_profile_id: string
          created_at?: string
          duration_minutes?: number
          group_price_note?: string | null
          id?: string
          lesson_kind?: string | null
          lesson_place?: string
          match_event_id?: string | null
          offers_group?: boolean
          price_note?: string | null
          starts_at: string
          status?: string
          student_note?: string | null
          student_place?: string | null
          student_profile_id?: string | null
          travel_area?: string | null
          updated_at?: string
        }
        Update: {
          club_name?: string
          coach_profile_id?: string
          created_at?: string
          duration_minutes?: number
          group_price_note?: string | null
          id?: string
          lesson_kind?: string | null
          lesson_place?: string
          match_event_id?: string | null
          offers_group?: boolean
          price_note?: string | null
          starts_at?: string
          status?: string
          student_note?: string | null
          student_place?: string | null
          student_profile_id?: string | null
          travel_area?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_slots_coach_profile_id_fkey"
            columns: ["coach_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_slots_match_event_id_fkey"
            columns: ["match_event_id"]
            isOneToOne: false
            referencedRelation: "match_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_slots_student_profile_id_fkey"
            columns: ["student_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_logos: {
        Row: {
          community_key: string
          created_at: string
          logo_path: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          community_key: string
          created_at?: string
          logo_path: string
          uploaded_by: string
        }
        Update: {
          community_key?: string
          created_at?: string
          logo_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_logos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      compatibility_feedback: {
        Row: {
          created_at: string
          feedback_reason: string | null
          id: string
          rater_profile_id: string
          subject_profile_id: string
          thumbs: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feedback_reason?: string | null
          id?: string
          rater_profile_id: string
          subject_profile_id: string
          thumbs: number
        }
        Update: {
          created_at?: string
          feedback_reason?: string | null
          id?: string
          rater_profile_id?: string
          subject_profile_id?: string
          thumbs?: number
        }
        Relationships: [
          {
            foreignKeyName: "compatibility_feedback_rater_profile_id_fkey"
            columns: ["rater_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compatibility_feedback_subject_profile_id_fkey"
            columns: ["subject_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      compatibility_scores: {
        Row: {
          blurb: string
          created_at: string
          friction: string | null
          model_version: string
          profile_a: string
          profile_b: string
          reasons: string[]
          score: number
          sub_scores: Json | null
        }
        ComputedFields: never
        Insert: {
          blurb: string
          created_at?: string
          friction?: string | null
          model_version?: string
          profile_a: string
          profile_b: string
          reasons?: string[]
          score: number
          sub_scores?: Json | null
        }
        Update: {
          blurb?: string
          created_at?: string
          friction?: string | null
          model_version?: string
          profile_a?: string
          profile_b?: string
          reasons?: string[]
          score?: number
          sub_scores?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "compatibility_scores_profile_a_fkey"
            columns: ["profile_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compatibility_scores_profile_b_fkey"
            columns: ["profile_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_entries: {
        Row: {
          competition_id: string
          created_at: string
          id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          competition_id: string
          created_at?: string
          id?: string
          profile_id: string
        }
        Update: {
          competition_id?: string
          created_at?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_entries_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_entries_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_invites: {
        Row: {
          competition_id: string
          created_at: string
          id: string
          invitee_profile_id: string
          inviter_profile_id: string
        }
        ComputedFields: never
        Insert: {
          competition_id: string
          created_at?: string
          id?: string
          invitee_profile_id: string
          inviter_profile_id: string
        }
        Update: {
          competition_id?: string
          created_at?: string
          id?: string
          invitee_profile_id?: string
          inviter_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_invites_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_invites_invitee_profile_id_fkey"
            columns: ["invitee_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_invites_inviter_profile_id_fkey"
            columns: ["inviter_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_messages: {
        Row: {
          body: string
          competition_id: string
          created_at: string
          edited_at: string | null
          id: string
          sender_profile_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          competition_id: string
          created_at?: string
          edited_at?: string | null
          id?: string
          sender_profile_id: string
        }
        Update: {
          body?: string
          competition_id?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          sender_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_messages_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_messages_sender_profile_id_fkey"
            columns: ["sender_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      competitions: {
        Row: {
          capacity: number
          city: string | null
          club_name: string
          created_at: string
          creator_profile_id: string
          description: string | null
          ends_at: string | null
          format: string
          hosted: boolean
          id: string
          in_app_signup: boolean
          level_note: string | null
          poster_path: string | null
          poster_url: string | null
          signup_closed_at: string | null
          signup_url: string | null
          starts_at: string
          title: string
          updated_at: string
          whatsapp_url: string | null
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          city?: string | null
          club_name: string
          created_at?: string
          creator_profile_id: string
          description?: string | null
          ends_at?: string | null
          format?: string
          hosted?: boolean
          id?: string
          in_app_signup?: boolean
          level_note?: string | null
          poster_path?: string | null
          poster_url?: string | null
          signup_closed_at?: string | null
          signup_url?: string | null
          starts_at: string
          title: string
          updated_at?: string
          whatsapp_url?: string | null
        }
        Update: {
          capacity?: number
          city?: string | null
          club_name?: string
          created_at?: string
          creator_profile_id?: string
          description?: string | null
          ends_at?: string | null
          format?: string
          hosted?: boolean
          id?: string
          in_app_signup?: boolean
          level_note?: string | null
          poster_path?: string | null
          poster_url?: string | null
          signup_closed_at?: string | null
          signup_url?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
          whatsapp_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "competitions_creator_profile_id_fkey"
            columns: ["creator_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      connect_comments: {
        Row: {
          author_profile_id: string | null
          body: string
          created_at: string
          id: string
          post_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_profile_id?: string | null
          body: string
          created_at?: string
          id?: string
          post_id: string
          updated_at?: string
        }
        Update: {
          author_profile_id?: string | null
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "connect_comments_author_profile_id_fkey"
            columns: ["author_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connect_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "connect_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      connect_post_likes: {
        Row: {
          created_at: string
          post_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          profile_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "connect_post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "connect_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connect_post_likes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      connect_posts: {
        Row: {
          author_profile_id: string | null
          body: string
          category: Database["public"]["Enums"]["connect_category"]
          city: string | null
          created_at: string
          expires_at: string | null
          id: string
          photo_path: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_profile_id?: string | null
          body: string
          category?: Database["public"]["Enums"]["connect_category"]
          city?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          photo_path?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_profile_id?: string | null
          body?: string
          category?: Database["public"]["Enums"]["connect_category"]
          city?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          photo_path?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "connect_posts_author_profile_id_fkey"
            columns: ["author_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      device_tokens: {
        Row: {
          created_at: string
          id: string
          last_used_at: string
          platform: string
          profile_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_used_at?: string
          platform: string
          profile_id: string
          token: string
        }
        Update: {
          created_at?: string
          id?: string
          last_used_at?: string
          platform?: string
          profile_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_tokens_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          favorite_profile_id: string
          id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          favorite_profile_id: string
          id?: string
          profile_id: string
        }
        Update: {
          created_at?: string
          favorite_profile_id?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_favorite_profile_id_fkey"
            columns: ["favorite_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          created_at: string
          id: string
          message: string
          profile_id: string | null
          rating: number | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          profile_id?: string | null
          rating?: number | null
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          profile_id?: string | null
          rating?: number | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          addressee_profile_id: string
          created_at: string
          id: string
          requester_profile_id: string
          responded_at: string | null
          status: Database["public"]["Enums"]["friendship_status"]
        }
        ComputedFields: never
        Insert: {
          addressee_profile_id: string
          created_at?: string
          id?: string
          requester_profile_id: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["friendship_status"]
        }
        Update: {
          addressee_profile_id?: string
          created_at?: string
          id?: string
          requester_profile_id?: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["friendship_status"]
        }
        Relationships: [
          {
            foreignKeyName: "friendships_addressee_profile_id_fkey"
            columns: ["addressee_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_requester_profile_id_fkey"
            columns: ["requester_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      guest_participants: {
        Row: {
          created_at: string
          display_name: string
          id: string
          invited_by_profile_id: string | null
          level: string
          match_event_id: string
          phone: string
          session_token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          invited_by_profile_id?: string | null
          level: string
          match_event_id: string
          phone: string
          session_token?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          invited_by_profile_id?: string | null
          level?: string
          match_event_id?: string
          phone?: string
          session_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "guest_participants_invited_by_profile_id_fkey"
            columns: ["invited_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_participants_match_event_id_fkey"
            columns: ["match_event_id"]
            isOneToOne: false
            referencedRelation: "match_events"
            referencedColumns: ["id"]
          },
        ]
      }
      hides: {
        Row: {
          category: string
          created_at: string
          hidden_profile_id: string
          hider_profile_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          hidden_profile_id: string
          hider_profile_id: string
          id?: string
        }
        Update: {
          category?: string
          created_at?: string
          hidden_profile_id?: string
          hider_profile_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hides_hidden_profile_id_fkey"
            columns: ["hidden_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hides_hider_profile_id_fkey"
            columns: ["hider_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      league_poll_contacts: {
        Row: {
          choice: string | null
          created_at: string
          first_name: string
          id: string
          updated_at: string
          voter_key: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          choice?: string | null
          created_at?: string
          first_name: string
          id?: string
          updated_at?: string
          voter_key: string
          whatsapp: string
        }
        Update: {
          choice?: string | null
          created_at?: string
          first_name?: string
          id?: string
          updated_at?: string
          voter_key?: string
          whatsapp?: string
        }
        Relationships: []
      }
      league_poll_votes: {
        Row: {
          choice: string
          created_at: string
          id: string
          profile_id: string | null
          rate_key: string
          source: string
          updated_at: string
          voter_key: string
        }
        ComputedFields: never
        Insert: {
          choice: string
          created_at?: string
          id?: string
          profile_id?: string | null
          rate_key: string
          source: string
          updated_at?: string
          voter_key: string
        }
        Update: {
          choice?: string
          created_at?: string
          id?: string
          profile_id?: string | null
          rate_key?: string
          source?: string
          updated_at?: string
          voter_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_poll_votes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      likes: {
        Row: {
          created_at: string
          id: string
          liked_profile_id: string
          liker_profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          liked_profile_id: string
          liker_profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          liked_profile_id?: string
          liker_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_liked_profile_id_fkey"
            columns: ["liked_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likes_liker_profile_id_fkey"
            columns: ["liker_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_alert_hits: {
        Row: {
          alert_id: string
          created_at: string
          match_event_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          alert_id: string
          created_at?: string
          match_event_id: string
          reason: string
        }
        Update: {
          alert_id?: string
          created_at?: string
          match_event_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_alert_hits_alert_id_fkey"
            columns: ["alert_id"]
            isOneToOne: false
            referencedRelation: "match_alerts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_alert_hits_match_event_id_fkey"
            columns: ["match_event_id"]
            isOneToOne: false
            referencedRelation: "match_events"
            referencedColumns: ["id"]
          },
        ]
      }
      match_alerts: {
        Row: {
          active: boolean
          city: string | null
          created_at: string
          days_of_week: number[]
          hour_end: number
          hour_start: number
          id: string
          label: string | null
          level_only: boolean
          profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          city?: string | null
          created_at?: string
          days_of_week?: number[]
          hour_end?: number
          hour_start?: number
          id?: string
          label?: string | null
          level_only?: boolean
          profile_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          city?: string | null
          created_at?: string
          days_of_week?: number[]
          hour_end?: number
          hour_start?: number
          id?: string
          label?: string | null
          level_only?: boolean
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_alerts_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_event_invites: {
        Row: {
          created_at: string
          id: string
          invitee_profile_id: string | null
          inviter_profile_id: string
          match_event_id: string
          responded_at: string | null
          status: Database["public"]["Enums"]["match_invite_status"]
          token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invitee_profile_id?: string | null
          inviter_profile_id: string
          match_event_id: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["match_invite_status"]
          token?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          invitee_profile_id?: string | null
          inviter_profile_id?: string
          match_event_id?: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["match_invite_status"]
          token?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_event_invites_invitee_profile_id_fkey"
            columns: ["invitee_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_event_invites_inviter_profile_id_fkey"
            columns: ["inviter_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_event_invites_match_event_id_fkey"
            columns: ["match_event_id"]
            isOneToOne: false
            referencedRelation: "match_events"
            referencedColumns: ["id"]
          },
        ]
      }
      match_event_messages: {
        Row: {
          body: string
          created_at: string
          edited_at: string | null
          guest_id: string | null
          id: string
          match_event_id: string
          sender_profile_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          edited_at?: string | null
          guest_id?: string | null
          id?: string
          match_event_id: string
          sender_profile_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          edited_at?: string | null
          guest_id?: string | null
          id?: string
          match_event_id?: string
          sender_profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "match_event_messages_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guest_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_event_messages_match_event_id_fkey"
            columns: ["match_event_id"]
            isOneToOne: false
            referencedRelation: "match_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_event_messages_sender_profile_id_fkey"
            columns: ["sender_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_event_participants: {
        Row: {
          id: string
          joined_at: string
          match_event_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          joined_at?: string
          match_event_id: string
          profile_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          match_event_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_event_participants_match_event_id_fkey"
            columns: ["match_event_id"]
            isOneToOne: false
            referencedRelation: "match_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_event_participants_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_event_reads: {
        Row: {
          last_read_at: string
          match_event_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          last_read_at?: string
          match_event_id: string
          profile_id: string
        }
        Update: {
          last_read_at?: string
          match_event_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_event_reads_match_event_id_fkey"
            columns: ["match_event_id"]
            isOneToOne: false
            referencedRelation: "match_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_event_reads_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_events: {
        Row: {
          auto_slot_id: string | null
          city: string | null
          class_fee: string | null
          class_students: number | null
          club_address: string | null
          club_lat: number | null
          club_lng: number | null
          club_name: string
          club_place_id: string | null
          country: string | null
          court_booked: boolean
          created_at: string
          duration_minutes: number
          extra_confirmed: number
          free_court: boolean
          gender_rule: Database["public"]["Enums"]["match_gender_rule"]
          host_profile_id: string
          id: string
          invite_lock_until: string | null
          is_class: boolean
          is_private_court: boolean
          joins_on_playtomic: boolean
          level_hi: number | null
          level_lo: number | null
          level_max: string
          level_min: string
          note: string | null
          playtomic_link: string | null
          starts_at: string
          status: Database["public"]["Enums"]["match_event_status"]
          tag: string | null
          time_tbd: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_slot_id?: string | null
          city?: string | null
          class_fee?: string | null
          class_students?: number | null
          club_address?: string | null
          club_lat?: number | null
          club_lng?: number | null
          club_name: string
          club_place_id?: string | null
          country?: string | null
          court_booked?: boolean
          created_at?: string
          duration_minutes?: number
          extra_confirmed?: number
          free_court?: boolean
          gender_rule?: Database["public"]["Enums"]["match_gender_rule"]
          host_profile_id: string
          id?: string
          invite_lock_until?: string | null
          is_class?: boolean
          is_private_court?: boolean
          joins_on_playtomic?: boolean
          level_hi?: number | null
          level_lo?: number | null
          level_max?: string
          level_min?: string
          note?: string | null
          playtomic_link?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["match_event_status"]
          tag?: string | null
          time_tbd?: boolean
          updated_at?: string
        }
        Update: {
          auto_slot_id?: string | null
          city?: string | null
          class_fee?: string | null
          class_students?: number | null
          club_address?: string | null
          club_lat?: number | null
          club_lng?: number | null
          club_name?: string
          club_place_id?: string | null
          country?: string | null
          court_booked?: boolean
          created_at?: string
          duration_minutes?: number
          extra_confirmed?: number
          free_court?: boolean
          gender_rule?: Database["public"]["Enums"]["match_gender_rule"]
          host_profile_id?: string
          id?: string
          invite_lock_until?: string | null
          is_class?: boolean
          is_private_court?: boolean
          joins_on_playtomic?: boolean
          level_hi?: number | null
          level_lo?: number | null
          level_max?: string
          level_min?: string
          note?: string | null
          playtomic_link?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["match_event_status"]
          tag?: string | null
          time_tbd?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_events_auto_slot_id_fkey"
            columns: ["auto_slot_id"]
            isOneToOne: false
            referencedRelation: "open_game_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_events_host_profile_id_fkey"
            columns: ["host_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_ratings: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          match_id: string
          rated_profile_id: string
          rater_profile_id: string
          stars: number
          tags: string[]
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          match_id: string
          rated_profile_id: string
          rater_profile_id: string
          stars: number
          tags?: string[]
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          match_id?: string
          rated_profile_id?: string
          rater_profile_id?: string
          stars?: number
          tags?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "match_ratings_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_ratings_rated_profile_id_fkey"
            columns: ["rated_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_ratings_rater_profile_id_fkey"
            columns: ["rater_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_reads: {
        Row: {
          last_read_at: string
          match_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          last_read_at?: string
          match_id: string
          profile_id: string
        }
        Update: {
          last_read_at?: string
          match_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_reads_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_reads_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          accepted_at: string | null
          created_at: string
          id: string
          initiator_profile_id: string | null
          last_message_at: string
          origin: string
          profile_a: string
          profile_b: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          id?: string
          initiator_profile_id?: string | null
          last_message_at?: string
          origin?: string
          profile_a: string
          profile_b: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          id?: string
          initiator_profile_id?: string | null
          last_message_at?: string
          origin?: string
          profile_a?: string
          profile_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_initiator_profile_id_fkey"
            columns: ["initiator_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_profile_a_fkey"
            columns: ["profile_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_profile_b_fkey"
            columns: ["profile_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          id: string
          match_id: string
          sender_profile_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          match_id: string
          sender_profile_id: string
        }
        Update: {
          body?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          match_id?: string
          sender_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_profile_id_fkey"
            columns: ["sender_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      no_shows: {
        Row: {
          created_at: string
          id: string
          match_id: string
          reported_profile_id: string
          reporter_profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          match_id: string
          reported_profile_id: string
          reporter_profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          match_id?: string
          reported_profile_id?: string
          reporter_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "no_shows_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "no_shows_reported_profile_id_fkey"
            columns: ["reported_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "no_shows_reporter_profile_id_fkey"
            columns: ["reporter_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_prefs: {
        Row: {
          coach_requests: boolean
          connect_activity: boolean
          favorite_activity: boolean
          match_participants: boolean
          matches: boolean
          messages: boolean
          profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coach_requests?: boolean
          connect_activity?: boolean
          favorite_activity?: boolean
          match_participants?: boolean
          matches?: boolean
          messages?: boolean
          profile_id: string
          updated_at?: string
        }
        Update: {
          coach_requests?: boolean
          connect_activity?: boolean
          favorite_activity?: boolean
          match_participants?: boolean
          matches?: boolean
          messages?: boolean
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_prefs_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          profile_id: string
          read_at: string | null
          title: string
          type: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          profile_id: string
          read_at?: string | null
          title: string
          type: string
          url?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          profile_id?: string
          read_at?: string | null
          title?: string
          type?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      open_game_runs: {
        Row: {
          created_at: string
          slot_id: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          slot_id: string
          starts_at: string
        }
        Update: {
          created_at?: string
          slot_id?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "open_game_runs_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "open_game_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      open_game_slots: {
        Row: {
          active: boolean
          city: string
          club_name: string
          country: string
          created_at: string
          host_profile_id: string
          id: string
          level_max: string
          level_min: string
          local_start: string
          note: string | null
          series: string
          time_tbd: boolean
          time_zone: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          city: string
          club_name: string
          country: string
          created_at?: string
          host_profile_id: string
          id?: string
          level_max: string
          level_min: string
          local_start: string
          note?: string | null
          series: string
          time_tbd?: boolean
          time_zone: string
        }
        Update: {
          active?: boolean
          city?: string
          club_name?: string
          country?: string
          created_at?: string
          host_profile_id?: string
          id?: string
          level_max?: string
          level_min?: string
          local_start?: string
          note?: string | null
          series?: string
          time_tbd?: boolean
          time_zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "open_game_slots_host_profile_id_fkey"
            columns: ["host_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      play_checkins: {
        Row: {
          area_keys: string[]
          area_label: string | null
          created_at: string
          id: string
          play_date: string
          profile_id: string
          slot: string
        }
        ComputedFields: never
        Insert: {
          area_keys?: string[]
          area_label?: string | null
          created_at?: string
          id?: string
          play_date: string
          profile_id: string
          slot: string
        }
        Update: {
          area_keys?: string[]
          area_label?: string | null
          created_at?: string
          id?: string
          play_date?: string
          profile_id?: string
          slot?: string
        }
        Relationships: [
          {
            foreignKeyName: "play_checkins_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      play_slot_messages: {
        Row: {
          area_key: string
          body: string
          created_at: string
          edited_at: string | null
          id: string
          play_date: string
          sender_profile_id: string
          slot: string
        }
        ComputedFields: never
        Insert: {
          area_key: string
          body: string
          created_at?: string
          edited_at?: string | null
          id?: string
          play_date: string
          sender_profile_id: string
          slot: string
        }
        Update: {
          area_key?: string
          body?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          play_date?: string
          sender_profile_id?: string
          slot?: string
        }
        Relationships: [
          {
            foreignKeyName: "play_slot_messages_sender_profile_id_fkey"
            columns: ["sender_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      played_confirmations: {
        Row: {
          created_at: string
          id: string
          match_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          match_id: string
          profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          match_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "played_confirmations_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "played_confirmations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_gear: {
        Row: {
          brand: string | null
          created_at: string
          id: string
          image_url: string | null
          kind: string
          link_url: string | null
          note: string | null
          profile_id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          kind?: string
          link_url?: string | null
          note?: string | null
          profile_id: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          brand?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          kind?: string
          link_url?: string | null
          note?: string | null
          profile_id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_gear_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_venues: {
        Row: {
          created_at: string
          is_public: boolean
          profile_id: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_public?: boolean
          profile_id: string
          venue_id: string
        }
        Update: {
          created_at?: string
          is_public?: boolean
          profile_id?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_venues_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_venues_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age: number | null
          age_bracket_hi: number | null
          age_bracket_lo: number | null
          age_max: number
          age_min: number
          availability: string[] | null
          away_until: string | null
          bio: string | null
          connect_seen_at: string
          court_side: string | null
          created_at: string
          daily_question_answered_on: string | null
          daily_question_slot: string | null
          favorite_clubs: string[]
          first_name: string
          founding_number: number | null
          free_court_access: boolean
          free_court_note: string | null
          friend_interested_in: string[]
          gender: string | null
          gender_custom: string | null
          id: string
          intents: string[]
          interested_in: string[]
          is_coach: boolean
          is_seed: boolean
          languages: string[]
          league_poll_closed_at: string | null
          level: string
          level_detail: string | null
          level_rating: number | null
          locations: string[]
          looking_for: string
          looking_for_tags: string[]
          main_goal: string | null
          mixed_doubles: boolean | null
          nationality: string | null
          nationality_2: string
          no_show_count: number
          onboarding_stage: string
          other_sports: string[]
          padel_style: string[]
          partner_interested_in: string[]
          personal_traits: string[]
          photo_moderation_reason: string | null
          photo_moderation_status: string
          photo_url: string | null
          play_frequency: string | null
          played_count: number
          priorities: string[]
          questions_snoozed_until: string | null
          sexual_orientation: string | null
          story_hook_en: string | null
          story_hook_es: string | null
          story_hook_fr: string | null
          suspended_at: string | null
          terms_accepted_at: string | null
          updated_at: string
          user_id: string | null
          world_mode: boolean | null
          zone: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          age_bracket_hi?: number | null
          age_bracket_lo?: number | null
          age_max?: number
          age_min?: number
          availability?: string[] | null
          away_until?: string | null
          bio?: string | null
          connect_seen_at?: string
          court_side?: string | null
          created_at?: string
          daily_question_answered_on?: string | null
          daily_question_slot?: string | null
          favorite_clubs?: string[]
          first_name: string
          founding_number?: number | null
          free_court_access?: boolean
          free_court_note?: string | null
          friend_interested_in?: string[]
          gender?: string | null
          gender_custom?: string | null
          id?: string
          intents?: string[]
          interested_in?: string[]
          is_coach?: boolean
          is_seed?: boolean
          languages?: string[]
          league_poll_closed_at?: string | null
          level: string
          level_detail?: string | null
          level_rating?: number | null
          locations?: string[]
          looking_for?: string
          looking_for_tags?: string[]
          main_goal?: string | null
          mixed_doubles?: boolean | null
          nationality?: string | null
          nationality_2?: string
          no_show_count?: number
          onboarding_stage?: string
          other_sports?: string[]
          padel_style?: string[]
          partner_interested_in?: string[]
          personal_traits?: string[]
          photo_moderation_reason?: string | null
          photo_moderation_status?: string
          photo_url?: string | null
          play_frequency?: string | null
          played_count?: number
          priorities?: string[]
          questions_snoozed_until?: string | null
          sexual_orientation?: string | null
          story_hook_en?: string | null
          story_hook_es?: string | null
          story_hook_fr?: string | null
          suspended_at?: string | null
          terms_accepted_at?: string | null
          updated_at?: string
          user_id?: string | null
          world_mode?: boolean | null
          zone?: string | null
        }
        Update: {
          age?: number | null
          age_bracket_hi?: number | null
          age_bracket_lo?: number | null
          age_max?: number
          age_min?: number
          availability?: string[] | null
          away_until?: string | null
          bio?: string | null
          connect_seen_at?: string
          court_side?: string | null
          created_at?: string
          daily_question_answered_on?: string | null
          daily_question_slot?: string | null
          favorite_clubs?: string[]
          first_name?: string
          founding_number?: number | null
          free_court_access?: boolean
          free_court_note?: string | null
          friend_interested_in?: string[]
          gender?: string | null
          gender_custom?: string | null
          id?: string
          intents?: string[]
          interested_in?: string[]
          is_coach?: boolean
          is_seed?: boolean
          languages?: string[]
          league_poll_closed_at?: string | null
          level?: string
          level_detail?: string | null
          level_rating?: number | null
          locations?: string[]
          looking_for?: string
          looking_for_tags?: string[]
          main_goal?: string | null
          mixed_doubles?: boolean | null
          nationality?: string | null
          nationality_2?: string
          no_show_count?: number
          onboarding_stage?: string
          other_sports?: string[]
          padel_style?: string[]
          partner_interested_in?: string[]
          personal_traits?: string[]
          photo_moderation_reason?: string | null
          photo_moderation_status?: string
          photo_url?: string | null
          play_frequency?: string | null
          played_count?: number
          priorities?: string[]
          questions_snoozed_until?: string | null
          sexual_orientation?: string | null
          story_hook_en?: string | null
          story_hook_es?: string | null
          story_hook_fr?: string | null
          suspended_at?: string | null
          terms_accepted_at?: string | null
          updated_at?: string
          user_id?: string | null
          world_mode?: boolean | null
          zone?: string | null
        }
        Relationships: []
      }
      push_outbox: {
        Row: {
          body: string | null
          claimed_at: string | null
          created_at: string
          delivery_attempts: number
          id: number
          profile_id: string
          sent_at: string | null
          title: string
          type: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          claimed_at?: string | null
          created_at?: string
          delivery_attempts?: number
          id?: number
          profile_id: string
          sent_at?: string | null
          title: string
          type: string
          url?: string | null
        }
        Update: {
          body?: string | null
          claimed_at?: string | null
          created_at?: string
          delivery_attempts?: number
          id?: number
          profile_id?: string
          sent_at?: string | null
          title?: string
          type?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_outbox_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string
          p256dh: string
          profile_id: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string
          p256dh: string
          profile_id: string
          user_agent?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string
          p256dh?: string
          profile_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      qa_answers: {
        Row: {
          answer: string
          answer_embedding: string | null
          answer_norm: string
          category: string
          created_at: string
          id: string
          profile_id: string
          question: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          answer_embedding?: string | null
          answer_norm: string
          category?: string
          created_at?: string
          id?: string
          profile_id: string
          question: string
        }
        Update: {
          answer?: string
          answer_embedding?: string | null
          answer_norm?: string
          category?: string
          created_at?: string
          id?: string
          profile_id?: string
          question?: string
        }
        Relationships: [
          {
            foreignKeyName: "qa_answers_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          category: string | null
          created_at: string
          id: string
          reason: string
          reported_profile_id: string
          reported_user_id: string | null
          reporter_profile_id: string
          reviewed_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          reason: string
          reported_profile_id: string
          reported_user_id?: string | null
          reporter_profile_id: string
          reviewed_at?: string | null
          status?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          reason?: string
          reported_profile_id?: string
          reported_user_id?: string | null
          reporter_profile_id?: string
          reviewed_at?: string | null
          status?: string
        }
        Relationships: []
      }
      short_links: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          target_url: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          target_url: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          target_url?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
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
          role: Database["public"]["Enums"]["app_role"]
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
      venues: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          created_by: string | null
          id: string
          name: string
          normalized_name: string
          updated_at: string
          venue_type: Database["public"]["Enums"]["venue_type"]
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          normalized_name: string
          updated_at?: string
          venue_type?: Database["public"]["Enums"]["venue_type"]
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          normalized_name?: string
          updated_at?: string
          venue_type?: Database["public"]["Enums"]["venue_type"]
        }
        Relationships: [
          {
            foreignKeyName: "venues_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_intro: {
        Args: { _acting_user_id: string; _match_id: string }
        Returns: undefined
      }
      admin_ack_app_alert: { Args: { _alert_id: string }; Returns: Json }
      admin_clear_profile_photo: {
        Args: { _profile_id: string }
        Returns: Json
      }
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_delete_content: {
        Args: { _id: string; _kind: string }
        Returns: Json
      }
      admin_get_reported_content: {
        Args: { _id: string; _kind: string }
        Returns: Json
      }
      admin_moderation_feed: { Args: { _limit?: number }; Returns: Json }
      admin_resolve_report: {
        Args: { _report_id: string; _status: string }
        Returns: Json
      }
      admin_set_suspended: {
        Args: { _profile_id: string; _suspend: boolean }
        Returns: Json
      }
      admin_top_sharers: { Args: Record<PropertyKey, never>; Returns: Json }
      announce_play_checkin: {
        Args: {
          _area_key: string
          _day_word: string
          _play_date: string
          _profile_id: string
          _quiet: boolean
          _recipients: string[]
          _slot: string
        }
        Returns: number
      }
      book_coach_slot: {
        Args: { _kind?: string; _note?: string; _place?: string; _slot: string }
        Returns: undefined
      }
      can_read_current_photo: { Args: { _path: string }; Returns: boolean }
      can_use_competition_chat: { Args: { _comp: string }; Returns: boolean }
      cancel_coach_slot: { Args: { _slot: string }; Returns: undefined }
      check_app_health_alerts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      claim_pending_push_delivery: { Args: { _limit?: number }; Returns: Json }
      claim_push_outbox: { Args: { _limit?: number }; Returns: Json }
      cleanup_relationship_with: {
        Args: { _other: string }
        Returns: undefined
      }
      clear_my_compat_scores: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      competition_entry_counts: {
        Args: { _ids: string[] }
        Returns: {
          competition_id: string
          entries: number
        }[]
      }
      connect_area_param: { Args: { _key: string }; Returns: string }
      connect_like_counts: {
        Args: { _ids: string[] }
        Returns: {
          like_count: number
          liked_by_me: boolean
          post_id: string
        }[]
      }
      current_user_is_adult: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      delete_expired_push_subs: {
        Args: { _endpoints: string[] }
        Returns: undefined
      }
      delete_match_thread: { Args: { _match_id: string }; Returns: undefined }
      delete_my_account_data: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_notification: {
        Args: {
          _body: string
          _pref_column: string
          _profile_id: string
          _title: string
          _type: string
          _url: string
        }
        Returns: undefined
      }
      ensure_lesson_thread: {
        Args: { _coach: string; _student: string }
        Returns: string
      }
      ensure_open_games: { Args: { _days_ahead?: number }; Returns: number }
      fanout_match_alerts: {
        Args: { _match_id: string; _reason: string }
        Returns: undefined
      }
      get_my_match_summaries: {
        Args: Record<PropertyKey, never>
        Returns: {
          accepted_at: string
          created_at: string
          initiator_profile_id: string
          last_message_at: string
          last_message_body: string
          last_message_created_at: string
          last_message_sender_profile_id: string
          match_id: string
          other_profile_id: string
          unread: number
        }[]
      }
      get_pair_qa: { Args: { _other: string }; Returns: Json }
      get_player_count: { Args: Record<PropertyKey, never>; Returns: number }
      get_profiles_minimal: { Args: { _ids: string[] }; Returns: Json }
      get_signup_ordinal: { Args: { _user_id: string }; Returns: number }
      guest_get_room: {
        Args: { _event_id: string; _token: string }
        Returns: Json
      }
      guest_join_match: {
        Args: {
          _display_name: string
          _event_id: string
          _level: string
          _phone: string
        }
        Returns: Json
      }
      guest_leave_by_phone: {
        Args: { _event_id: string; _phone: string }
        Returns: boolean
      }
      guest_leave_match: {
        Args: { _event_id: string; _token: string }
        Returns: undefined
      }
      guest_recover_token: {
        Args: { _event_id: string; _phone: string }
        Returns: string
      }
      guest_send_message: {
        Args: { _body: string; _event_id: string; _token: string }
        Returns: string
      }
      handle_report: {
        Args: { _category?: string; _reason: string; _reported: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      host_get_guest_contacts: {
        Args: { _event_id: string }
        Returns: {
          display_name: string
          guest_id: string
          phone: string
        }[]
      }
      house_game_unclaimed: { Args: { _event_id: string }; Returns: boolean }
      ignore_intro: {
        Args: { _acting_user_id: string; _match_id: string }
        Returns: undefined
      }
      invite_to_competition: {
        Args: { _competition: string; _invitees: string[] }
        Returns: number
      }
      is_competition_participant: { Args: { _comp: string }; Returns: boolean }
      is_current_user_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_match_event_member: { Args: { _event_id: string }; Returns: boolean }
      is_safe_match_link: { Args: { _url: string }; Returns: boolean }
      is_verified_pair: { Args: { _other: string }; Returns: boolean }
      league_poll_totals: {
        Args: Record<PropertyKey, never>
        Returns: {
          choice: string
          source: string
          votes: number
        }[]
      }
      list_my_favorite_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      list_public_upcoming_matches: { Args: { _limit?: number }; Returns: Json }
      match_event_capacity: {
        Args: { _class_students: number; _is_class: boolean }
        Returns: number
      }
      my_profile_id: { Args: Record<PropertyKey, never>; Returns: string }
      not_blocked_with_me: { Args: { _other: string }; Returns: boolean }
      open_game_community: { Args: { _location: string }; Returns: Json }
      open_intro_chat: {
        Args: {
          _acting_user_id: string
          _body: string
          _target_profile_id: string
        }
        Returns: string
      }
      open_lesson_chat: { Args: { _slot: string }; Returns: string }
      padel_level_rank: { Args: { lvl: string }; Returns: number }
      profile_feed_city: { Args: { _profile: string }; Returns: string }
      public_match_view: { Args: { _event_id: string }; Returns: Json }
      qa_affinity_scores: {
        Args: { _ids: string[]; _me_id: string }
        Returns: {
          profile_id: string
          q_close: number
          q_same: number
          q_shared: number
          qa_bonus: number
        }[]
      }
      raise_app_alert: {
        Args: {
          _body: string
          _details: Json
          _key: string
          _kind: string
          _title: string
        }
        Returns: boolean
      }
      record_app_share: { Args: { _channel: string }; Returns: undefined }
      request_coach_slot: {
        Args: { _note?: string; _place?: string; _slot: string }
        Returns: undefined
      }
      resolve_short_link: { Args: { _code: string }; Returns: string }
      respond_coach_slot: {
        Args: { _accept: boolean; _slot: string }
        Returns: undefined
      }
      respond_to_intro: {
        Args: { _accept: boolean; _match_id: string }
        Returns: undefined
      }
      save_compat_score: {
        Args: {
          _blurb: string
          _friction: string
          _me: string
          _other: string
          _reasons: Json
          _score: number
          _sub: Json
          _version: string
        }
        Returns: undefined
      }
      save_league_poll_vote: {
        Args: {
          _choice: string
          _key: string
          _profile: string
          _rate: string
          _source: string
        }
        Returns: undefined
      }
      save_my_qa_answer: {
        Args: {
          _answer: string
          _category: string
          _daily_date?: string
          _question: string
        }
        Returns: string
      }
      save_my_qa_answer_slot: {
        Args: {
          _answer: string
          _category: string
          _question: string
          _slot: string
        }
        Returns: string
      }
      send_intro_message: {
        Args: { _body: string; _target_profile_id: string }
        Returns: string
      }
      shared_venues: { Args: { _a: string; _b: string }; Returns: Json }
      snooze_my_questions: { Args: Record<PropertyKey, never>; Returns: string }
      sync_open_game_communities: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      transfer_match_host: {
        Args: { _event: string; _new_host_profile_id: string }
        Returns: undefined
      }
      venue_overlap_for_me: { Args: { _profile_ids: string[] }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      connect_category:
        | "traveling"
        | "selling"
        | "looking_to_play"
        | "question"
        | "news"
        | "other"
        | "looking_for_coach"
      friendship_status: "pending" | "accepted"
      match_event_status: "open" | "full" | "cancelled" | "played"
      match_gender_rule: "mixed" | "men_only" | "women_only" | "open"
      match_invite_status: "pending" | "accepted" | "declined" | "revoked"
      venue_type: "club" | "compound" | "public_court" | "other"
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
      app_role: ["admin", "moderator", "user"],
      connect_category: [
        "traveling",
        "selling",
        "looking_to_play",
        "question",
        "news",
        "other",
        "looking_for_coach",
      ],
      friendship_status: ["pending", "accepted"],
      match_event_status: ["open", "full", "cancelled", "played"],
      match_gender_rule: ["mixed", "men_only", "women_only", "open"],
      match_invite_status: ["pending", "accepted", "declined", "revoked"],
      venue_type: ["club", "compound", "public_court", "other"],
    },
  },
} as const
