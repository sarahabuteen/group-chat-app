export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      channel_members: {
        Row: {
          channel_id: string;
          joined_at: string;
          last_read_at: string;
          notify: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id: string;
          joined_at?: string;
          last_read_at?: string;
          notify?: string;
          profile_id: string;
        };
        Update: {
          channel_id?: string;
          joined_at?: string;
          last_read_at?: string;
          notify?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "channel_members_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "channel_members_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      channels: {
        Row: {
          club_id: string;
          created_at: string;
          creator_id: string | null;
          dm_pair: string | null;
          id: string;
          is_dm: boolean;
          is_private: boolean;
          last_message_at: string | null;
          name: string | null;
          topic: string | null;
        };
        ComputedFields: never;
        Insert: {
          club_id: string;
          created_at?: string;
          creator_id?: string | null;
          dm_pair?: string | null;
          id?: string;
          is_dm?: boolean;
          is_private?: boolean;
          last_message_at?: string | null;
          name?: string | null;
          topic?: string | null;
        };
        Update: {
          club_id?: string;
          created_at?: string;
          creator_id?: string | null;
          dm_pair?: string | null;
          id?: string;
          is_dm?: boolean;
          is_private?: boolean;
          last_message_at?: string | null;
          name?: string | null;
          topic?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "channels_club_id_fkey";
            columns: ["club_id"];
            isOneToOne: false;
            referencedRelation: "clubs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "channels_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      club_members: {
        Row: {
          club_id: string;
          joined_at: string;
          profile_id: string;
          role: string;
        };
        ComputedFields: never;
        Insert: {
          club_id: string;
          joined_at?: string;
          profile_id: string;
          role?: string;
        };
        Update: {
          club_id?: string;
          joined_at?: string;
          profile_id?: string;
          role?: string;
        };
        Relationships: [
          {
            foreignKeyName: "club_members_club_id_fkey";
            columns: ["club_id"];
            isOneToOne: false;
            referencedRelation: "clubs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "club_members_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      clubs: {
        Row: {
          accent_color: string;
          club_color: string;
          color_pair: string;
          created_at: string;
          crest: string;
          description: string;
          id: string;
          invite_code: string;
          name: string;
          owner_id: string;
        };
        ComputedFields: never;
        Insert: {
          accent_color: string;
          club_color: string;
          color_pair: string;
          created_at?: string;
          crest: string;
          description?: string;
          id?: string;
          invite_code: string;
          name: string;
          owner_id: string;
        };
        Update: {
          accent_color?: string;
          club_color?: string;
          color_pair?: string;
          created_at?: string;
          crest?: string;
          description?: string;
          id?: string;
          invite_code?: string;
          name?: string;
          owner_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "clubs_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      link_previews: {
        Row: {
          fetched_at: string;
          preview: Json | null;
          requested_by: string | null;
          status: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          fetched_at?: string;
          preview?: Json | null;
          requested_by?: string | null;
          status: string;
          url: string;
        };
        Update: {
          fetched_at?: string;
          preview?: Json | null;
          requested_by?: string | null;
          status?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "link_previews_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      meetup_rsvps: {
        Row: {
          channel_id: string;
          created_at: string;
          meetup_id: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id: string;
          created_at?: string;
          meetup_id: string;
          profile_id: string;
        };
        Update: {
          channel_id?: string;
          created_at?: string;
          meetup_id?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meetup_rsvps_meetup_id_channel_id_fkey";
            columns: ["meetup_id", "channel_id"];
            isOneToOne: false;
            referencedRelation: "meetups";
            referencedColumns: ["id", "channel_id"];
          },
          {
            foreignKeyName: "meetup_rsvps_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      meetups: {
        Row: {
          canceled_reason: string | null;
          channel_id: string;
          created_at: string;
          id: string;
          measure: string;
          organizer_id: string | null;
          place: string;
          starts_at: string;
          time_zone: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          canceled_reason?: string | null;
          channel_id: string;
          created_at?: string;
          id?: string;
          measure: string;
          organizer_id?: string | null;
          place: string;
          starts_at: string;
          time_zone: string;
          title: string;
        };
        Update: {
          canceled_reason?: string | null;
          channel_id?: string;
          created_at?: string;
          id?: string;
          measure?: string;
          organizer_id?: string | null;
          place?: string;
          starts_at?: string;
          time_zone?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meetups_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meetups_organizer_id_fkey";
            columns: ["organizer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          author_id: string;
          body: string;
          channel_id: string;
          client_id: string;
          created_at: string;
          edited_at: string | null;
          id: string;
          link_preview: Json | null;
          parent_id: string | null;
          photo_alt: string | null;
          photo_height: number | null;
          photo_path: string | null;
          photo_width: number | null;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body: string;
          channel_id: string;
          client_id: string;
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          link_preview?: Json | null;
          parent_id?: string | null;
          photo_alt?: string | null;
          photo_height?: number | null;
          photo_path?: string | null;
          photo_width?: number | null;
        };
        Update: {
          author_id?: string;
          body?: string;
          channel_id?: string;
          client_id?: string;
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          link_preview?: Json | null;
          parent_id?: string | null;
          photo_alt?: string | null;
          photo_height?: number | null;
          photo_path?: string | null;
          photo_width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_parent_id_channel_id_fkey";
            columns: ["parent_id", "channel_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id", "channel_id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          avatar_seed: string;
          created_at: string;
          display_name: string;
          id: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          avatar_seed?: string;
          created_at?: string;
          display_name: string;
          id?: string;
          user_id?: string | null;
        };
        Update: {
          avatar_path?: string | null;
          avatar_seed?: string;
          created_at?: string;
          display_name?: string;
          id?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      reactions: {
        Row: {
          channel_id: string;
          created_at: string;
          emoji: string;
          message_id: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id: string;
          created_at?: string;
          emoji: string;
          message_id: string;
          profile_id: string;
        };
        Update: {
          channel_id?: string;
          created_at?: string;
          emoji?: string;
          message_id?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reactions_message_id_channel_id_fkey";
            columns: ["message_id", "channel_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id", "channel_id"];
          },
          {
            foreignKeyName: "reactions_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      thread_reads: {
        Row: {
          last_read_at: string;
          parent_id: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          last_read_at: string;
          parent_id: string;
          profile_id: string;
        };
        Update: {
          last_read_at?: string;
          parent_id?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "thread_reads_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "thread_reads_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      add_channel_member: {
        Args: { channel: string; profile: string };
        Returns: undefined;
      };
      cancel_meetup: {
        Args: { meetup: string; reason: string };
        Returns: undefined;
      };
      club_invite: {
        Args: { code: string };
        Returns: {
          accent_color: string;
          club_color: string;
          color_pair: string;
          crest: string;
          description: string;
          id: string;
          joined: boolean;
          members: number;
          name: string;
        }[];
      };
      create_channel: {
        Args: {
          club: string;
          is_private: boolean;
          name: string;
          topic: string;
        };
        Returns: string;
      };
      create_club: {
        Args: {
          color_pair: string;
          crest: string;
          description: string;
          name: string;
        };
        Returns: string;
      };
      delete_channel: { Args: { channel: string }; Returns: undefined };
      delete_club: { Args: { club: string }; Returns: undefined };
      join_channel: { Args: { channel: string }; Returns: undefined };
      join_club: { Args: { code: string }; Returns: string };
      leave_channel: { Args: { channel: string }; Returns: undefined };
      leave_club: { Args: { club: string }; Returns: undefined };
      mark_read: {
        Args: { channel: string; read_at: string };
        Returns: string;
      };
      mark_thread_read: {
        Args: { parent: string; read_at: string };
        Returns: string;
      };
      open_dm: { Args: { club: string; other: string }; Returns: string };
      plan_meetup: {
        Args: {
          channel: string;
          measure: string;
          place: string;
          starts_at: string;
          time_zone: string;
          title: string;
        };
        Returns: string;
      };
      search_messages: {
        Args: { club: string; query: string };
        Returns: {
          author_id: string;
          body: string;
          channel_id: string;
          client_id: string;
          created_at: string;
          edited_at: string | null;
          id: string;
          link_preview: Json | null;
          parent_id: string | null;
          photo_alt: string | null;
          photo_height: number | null;
          photo_path: string | null;
          photo_width: number | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "messages";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      set_channel_notify: {
        Args: { channel: string; level: string };
        Returns: undefined;
      };
      set_club_colors: {
        Args: {
          accent_color?: string;
          club: string;
          club_color?: string;
          color_pair: string;
        };
        Returns: undefined;
      };
      unread_counts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          channel_id: string;
          last_read_at: string;
          mentions: number;
          notify: string;
          threads: number;
          unread: number;
        }[];
      };
      update_channel: {
        Args: { channel: string; name: string; topic: string };
        Returns: undefined;
      };
      update_club: {
        Args: {
          club: string;
          color_pair: string;
          crest: string;
          description: string;
          name: string;
        };
        Returns: undefined;
      };
      update_meetup: {
        Args: {
          measure: string;
          meetup: string;
          place: string;
          starts_at: string;
          time_zone: string;
          title: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
