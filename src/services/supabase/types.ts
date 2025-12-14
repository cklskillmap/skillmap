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
    PostgrestVersion: "13.0.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      achievement_rules: {
        Row: {
          achievement_id: string
          created_at: string
          id: string
          is_active: boolean
          priority: number
          rule_config: Json
          rule_type: Database["public"]["Enums"]["achievement_rule_type"]
          updated_at: string
        }
        Insert: {
          achievement_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          priority?: number
          rule_config?: Json
          rule_type: Database["public"]["Enums"]["achievement_rule_type"]
          updated_at?: string
        }
        Update: {
          achievement_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          priority?: number
          rule_config?: Json
          rule_type?: Database["public"]["Enums"]["achievement_rule_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "achievement_rules_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      achievements: {
        Row: {
          created_at: string
          description: string
          icon: string
          id: string
          title: string
          xp_value: number
        }
        Insert: {
          created_at?: string
          description: string
          icon: string
          id: string
          title: string
          xp_value?: number
        }
        Update: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          title?: string
          xp_value?: number
        }
        Relationships: []
      }
      levels: {
        Row: {
          created_at: string
          level: number
          min_xp: number
          title: string | null
        }
        Insert: {
          created_at?: string
          level: number
          min_xp: number
          title?: string | null
        }
        Update: {
          created_at?: string
          level?: number
          min_xp?: number
          title?: string | null
        }
        Relationships: []
      }
      skills: {
        Row: {
          category: Database["public"]["Enums"]["skill_category"]
          color: string
          created_at: string
          icon: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          category: Database["public"]["Enums"]["skill_category"]
          color: string
          created_at?: string
          icon: string
          id: string
          name: string
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["skill_category"]
          color?: string
          created_at?: string
          icon?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          achievement_id: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_xp_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_skills: {
        Row: {
          created_at: string
          level: Database["public"]["Enums"]["skill_level"]
          skill_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          level?: Database["public"]["Enums"]["skill_level"]
          skill_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          level?: Database["public"]["Enums"]["skill_level"]
          skill_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_xp_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      users: {
        Row: {
          avatar: string | null
          created_at: string
          email: string
          id: string
          joined_at: string | null
          last_project: string | null
          most_used_tech: string | null
          name: string
          role: Database["public"]["Enums"]["user_role"]
          title: string | null
          total_xp: number
          updated_at: string
        }
        Insert: {
          avatar?: string | null
          created_at?: string
          email: string
          id: string
          joined_at?: string | null
          last_project?: string | null
          most_used_tech?: string | null
          name: string
          role?: Database["public"]["Enums"]["user_role"]
          title?: string | null
          total_xp?: number
          updated_at?: string
        }
        Update: {
          avatar?: string | null
          created_at?: string
          email?: string
          id?: string
          joined_at?: string | null
          last_project?: string | null
          most_used_tech?: string | null
          name?: string
          role?: Database["public"]["Enums"]["user_role"]
          title?: string | null
          total_xp?: number
          updated_at?: string
        }
        Relationships: []
      }
      xp_config: {
        Row: {
          created_at: string
          description: string | null
          id: string
          updated_at: string
          xp_value: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          id: string
          updated_at?: string
          xp_value: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          updated_at?: string
          xp_value?: number
        }
        Relationships: []
      }
      xp_events: {
        Row: {
          created_at: string
          id: string
          metadata: Json
          source_id: string | null
          source_type: Database["public"]["Enums"]["xp_source_type"]
          user_id: string
          xp_amount: number
        }
        Insert: {
          created_at?: string
          id?: string
          metadata?: Json
          source_id?: string | null
          source_type: Database["public"]["Enums"]["xp_source_type"]
          user_id: string
          xp_amount: number
        }
        Update: {
          created_at?: string
          id?: string
          metadata?: Json
          source_id?: string | null
          source_type?: Database["public"]["Enums"]["xp_source_type"]
          user_id?: string
          xp_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "xp_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "xp_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_xp_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      user_xp_summary: {
        Row: {
          current_level: number | null
          progress_percentage: number | null
          total_xp: number | null
          user_id: string | null
          xp_for_next_level: number | null
          xp_in_current_level: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      calculate_level_from_xp: {
        Args: {
          p_xp: number
        }
        Returns: number
      }
      calculate_user_total_xp: {
        Args: {
          p_user_id: string
        }
        Returns: number
      }
      get_level_progress: {
        Args: {
          p_xp: number
        }
        Returns: {
          current_level: number
          xp_in_current_level: number
          xp_for_next_level: number
          progress_percentage: number
        }[]
      }
    }
    Enums: {
      achievement_rule_type:
        | "skill_count"
        | "category_mastery"
        | "specific_skills"
        | "total_skills"
        | "level_threshold"
        | "multi_category"
      skill_category:
        | "frontend"
        | "backend"
        | "mobile"
        | "cloud"
        | "database"
        | "tools"
        | "language"
      skill_level:
        | "expert"
        | "good"
        | "beginner"
        | "interested"
        | "notInterested"
      user_role: "engineer" | "manager"
      xp_source_type:
        | "skill_rating"
        | "achievement_unlock"
        | "daily_login"
        | "challenge_complete"
        | "bonus"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      achievement_rule_type: [
        "skill_count",
        "category_mastery",
        "specific_skills",
        "total_skills",
        "level_threshold",
        "multi_category",
      ],
      skill_category: [
        "frontend",
        "backend",
        "mobile",
        "cloud",
        "database",
        "tools",
        "language",
      ],
      skill_level: [
        "expert",
        "good",
        "beginner",
        "interested",
        "notInterested",
      ],
      user_role: ["engineer", "manager"],
      xp_source_type: [
        "skill_rating",
        "achievement_unlock",
        "daily_login",
        "challenge_complete",
        "bonus",
      ],
    },
  },
} as const
