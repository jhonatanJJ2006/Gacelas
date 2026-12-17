/** Generado con `supabase gen types typescript --schema public` tras la migracion 061. No editar a mano. */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.18'
  }
  public: {
    Tables: {
      activities: {
        Row: {
          activity_type: Database['public']['Enums']['activity_type'] | null
          avg_pace_seconds_per_km: number | null
          client_id: string | null
          comments_count: number | null
          created_at: string | null
          description: string | null
          distance_meters: number | null
          duration_seconds: number | null
          elevation_gain_meters: number | null
          end_time: string | null
          ended_location: unknown
          id: string
          is_live_shared: boolean | null
          is_public: boolean | null
          likes_count: number | null
          metricas_cliente: Json | null
          public_points: NonNullable<Json>
          reposts_count: number
          splits: NonNullable<Json>
          start_time: string
          started_location: unknown
          title: string
          updated_at: string | null
          user_id: string
          verificacion: string
          verificada: boolean
        }
        ComputedFields: never
        Insert: {
          activity_type?: Database['public']['Enums']['activity_type'] | null
          avg_pace_seconds_per_km?: number | null
          client_id?: string | null
          comments_count?: number | null
          created_at?: string | null
          description?: string | null
          distance_meters?: number | null
          duration_seconds?: number | null
          elevation_gain_meters?: number | null
          end_time?: string | null
          ended_location?: unknown
          id?: string
          is_live_shared?: boolean | null
          is_public?: boolean | null
          likes_count?: number | null
          metricas_cliente?: Json | null
          public_points?: NonNullable<Json>
          reposts_count?: number
          splits?: NonNullable<Json>
          start_time: string
          started_location?: unknown
          title: string
          updated_at?: string | null
          user_id: string
          verificacion?: string
          verificada?: boolean
        }
        Update: {
          activity_type?: Database['public']['Enums']['activity_type'] | null
          avg_pace_seconds_per_km?: number | null
          client_id?: string | null
          comments_count?: number | null
          created_at?: string | null
          description?: string | null
          distance_meters?: number | null
          duration_seconds?: number | null
          elevation_gain_meters?: number | null
          end_time?: string | null
          ended_location?: unknown
          id?: string
          is_live_shared?: boolean | null
          is_public?: boolean | null
          likes_count?: number | null
          metricas_cliente?: Json | null
          public_points?: NonNullable<Json>
          reposts_count?: number
          splits?: NonNullable<Json>
          start_time?: string
          started_location?: unknown
          title?: string
          updated_at?: string | null
          user_id?: string
          verificacion?: string
          verificada?: boolean
        }
        Relationships: []
      }
      club_posts: {
        Row: {
          body: string
          club_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          club_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          body?: string
          club_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'club_posts_club_id_fkey'
            columns: ['club_id']
            isOneToOne: false
            referencedRelation: 'clubs'
            referencedColumns: ['id']
          },
        ]
      }
      follows: {
        Row: {
          created_at: string | null
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string | null
          follower_id?: string
          following_id?: string
        }
        Relationships: []
      }
      live_sessions: {
        Row: {
          audience: string
          distance_m: number
          elapsed_s: number
          ended_at: string | null
          event_id: string | null
          hidden: boolean
          id: string
          last_at: string | null
          last_lat: number | null
          last_lng: number | null
          points: NonNullable<Json>
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          distance_m?: number
          elapsed_s?: number
          ended_at?: string | null
          event_id?: string | null
          hidden?: boolean
          id?: string
          last_at?: string | null
          last_lat?: number | null
          last_lng?: number | null
          points?: NonNullable<Json>
          started_at?: string
          user_id: string
        }
        Update: {
          audience?: string
          distance_m?: number
          elapsed_s?: number
          ended_at?: string | null
          event_id?: string | null
          hidden?: boolean
          id?: string
          last_at?: string | null
          last_lat?: number | null
          last_lng?: number | null
          points?: NonNullable<Json>
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'live_sessions_event_id_fkey'
            columns: ['event_id']
            isOneToOne: false
            referencedRelation: 'events'
            referencedColumns: ['id']
          },
        ]
      }
      post_comments: {
        Row: {
          body: string
          created_at: string | null
          id: string
          post_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string | null
          id?: string
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string | null
          id?: string
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      post_likes: {
        Row: {
          created_at: string | null
          post_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      post_reposts: {
        Row: {
          activity_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'post_reposts_activity_id_fkey'
            columns: ['activity_id']
            isOneToOne: false
            referencedRelation: 'activities'
            referencedColumns: ['id']
          },
        ]
      }
      runner_positions: {
        Row: {
          lat: number
          lng: number
          running: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          lat: number
          lng: number
          running?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          lat?: number
          lng?: number
          running?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      spatial_ref_sys: {
        Row: {
          auth_name: string | null
          auth_srid: number | null
          proj4text: string | null
          srid: number
          srtext: string | null
        }
        ComputedFields: never
        Insert: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid: number
          srtext?: string | null
        }
        Update: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid?: number
          srtext?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      activity_summaries: {
        Row: {
          activity_id: string | null
          distance_meters: number | null
          duration_seconds: number | null
          point_count: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          distance_meters?: number | null
          duration_seconds?: number | null
          point_count?: number | null
          updated_at?: string | null
        }
        Update: {
          activity_id?: string | null
          distance_meters?: number | null
          duration_seconds?: number | null
          point_count?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      activity_tracks: {
        Row: {
          activity_id: string | null
          points: Json | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          points?: Json | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          activity_id?: string | null
          points?: Json | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string | null
          updated_at: string | null
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Update: {
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: []
      }
      catalogo_logros: {
        Row: {
          categoria: string | null
          code: string | null
          como_conseguirlo: string | null
          descripcion: string | null
          medalla_origen: string | null
          meta: number | null
          orden: number | null
          titulo: string | null
          unidad: string | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          code?: string | null
          como_conseguirlo?: string | null
          descripcion?: string | null
          medalla_origen?: string | null
          meta?: number | null
          orden?: number | null
          titulo?: string | null
          unidad?: string | null
        }
        Update: {
          categoria?: string | null
          code?: string | null
          como_conseguirlo?: string | null
          descripcion?: string | null
          medalla_origen?: string | null
          meta?: number | null
          orden?: number | null
          titulo?: string | null
          unidad?: string | null
        }
        Relationships: []
      }
      club_images: {
        Row: {
          caption: string | null
          club_id: string | null
          created_at: string | null
          created_by: string | null
          id: string | null
          link_url: string | null
          path: string | null
          position: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          club_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          link_url?: string | null
          path?: string | null
          position?: number | null
          updated_at?: string | null
        }
        Update: {
          caption?: string | null
          club_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          link_url?: string | null
          path?: string | null
          position?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      club_members: {
        Row: {
          club_id: string | null
          created_at: string | null
          role: string | null
          status: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          club_id?: string | null
          created_at?: string | null
          role?: string | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          club_id?: string | null
          created_at?: string | null
          role?: string | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      clubs: {
        Row: {
          city: string | null
          community_id: string | null
          contact: string | null
          cover_path: string | null
          created_at: string | null
          description: string | null
          frase: string | null
          hidden_at: string | null
          id: string | null
          kind: string | null
          level: string | null
          link_url: string | null
          location: string | null
          logo_path: string | null
          max_members: number | null
          meeting_lat: number | null
          meeting_lng: number | null
          meeting_place: string | null
          members_count: number | null
          name: string | null
          owner_id: string | null
          pace_s_km: number | null
          requires_approval: boolean | null
          training_days: number[] | null
          training_time: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          community_id?: string | null
          contact?: string | null
          cover_path?: string | null
          created_at?: string | null
          description?: string | null
          frase?: string | null
          hidden_at?: string | null
          id?: string | null
          kind?: string | null
          level?: string | null
          link_url?: string | null
          location?: string | null
          logo_path?: string | null
          max_members?: number | null
          meeting_lat?: number | null
          meeting_lng?: number | null
          meeting_place?: string | null
          members_count?: number | null
          name?: string | null
          owner_id?: string | null
          pace_s_km?: number | null
          requires_approval?: boolean | null
          training_days?: number[] | null
          training_time?: string | null
          updated_at?: string | null
        }
        Update: {
          city?: string | null
          community_id?: string | null
          contact?: string | null
          cover_path?: string | null
          created_at?: string | null
          description?: string | null
          frase?: string | null
          hidden_at?: string | null
          id?: string | null
          kind?: string | null
          level?: string | null
          link_url?: string | null
          location?: string | null
          logo_path?: string | null
          max_members?: number | null
          meeting_lat?: number | null
          meeting_lng?: number | null
          meeting_place?: string | null
          members_count?: number | null
          name?: string | null
          owner_id?: string | null
          pace_s_km?: number | null
          requires_approval?: boolean | null
          training_days?: number[] | null
          training_time?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      consents: {
        Row: {
          created_at: string | null
          granted: boolean | null
          id: string | null
          kind: string | null
          user_id: string | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          granted?: boolean | null
          id?: string | null
          kind?: string | null
          user_id?: string | null
          version?: string | null
        }
        Update: {
          created_at?: string | null
          granted?: boolean | null
          id?: string | null
          kind?: string | null
          user_id?: string | null
          version?: string | null
        }
        Relationships: []
      }
      content_report_actions: {
        Row: {
          action: string | null
          created_at: string | null
          id: string | null
          moderator_id: string | null
          note: string | null
          report_id: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          created_at?: string | null
          id?: string | null
          moderator_id?: string | null
          note?: string | null
          report_id?: string | null
        }
        Update: {
          action?: string | null
          created_at?: string | null
          id?: string | null
          moderator_id?: string | null
          note?: string | null
          report_id?: string | null
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          assigned_to: string | null
          created_at: string | null
          detail: string | null
          id: string | null
          legacy_post_report_id: string | null
          priority: string | null
          reason: string | null
          reporter_id: string | null
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string | null
          target_id: string | null
          target_type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string | null
          detail?: string | null
          id?: string | null
          legacy_post_report_id?: string | null
          priority?: string | null
          reason?: string | null
          reporter_id?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string | null
          target_id?: string | null
          target_type?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          created_at?: string | null
          detail?: string | null
          id?: string | null
          legacy_post_report_id?: string | null
          priority?: string | null
          reason?: string | null
          reporter_id?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string | null
          target_id?: string | null
          target_type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      event_payments: {
        Row: {
          comprobante_path: string | null
          created_at: string | null
          estado: string | null
          event_id: string | null
          id: string | null
          monto: number | null
          motivo_rechazo: string | null
          referencia: string | null
          revisado_at: string | null
          revisado_por: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          comprobante_path?: string | null
          created_at?: string | null
          estado?: string | null
          event_id?: string | null
          id?: string | null
          monto?: number | null
          motivo_rechazo?: string | null
          referencia?: string | null
          revisado_at?: string | null
          revisado_por?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          comprobante_path?: string | null
          created_at?: string | null
          estado?: string | null
          event_id?: string | null
          id?: string | null
          monto?: number | null
          motivo_rechazo?: string | null
          referencia?: string | null
          revisado_at?: string | null
          revisado_por?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      event_reminders: {
        Row: {
          event_id: string | null
          kind: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          event_id?: string | null
          kind?: string | null
          user_id?: string | null
        }
        Update: {
          event_id?: string | null
          kind?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      event_results: {
        Row: {
          created_at: string | null
          distance_km: number | null
          event_id: string | null
          position: number | null
          time_seconds: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          distance_km?: number | null
          event_id?: string | null
          position?: number | null
          time_seconds?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          distance_km?: number | null
          event_id?: string | null
          position?: number | null
          time_seconds?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      event_rsvps: {
        Row: {
          created_at: string | null
          event_id: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          event_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      events: {
        Row: {
          base_participants: number | null
          club_id: string | null
          cover_url: string | null
          created_at: string | null
          created_by: string | null
          date_label: string | null
          description: string | null
          distance_km: number | null
          es_pagado: boolean | null
          id: string | null
          is_official: boolean | null
          kind: string | null
          location: string | null
          max_participants: number | null
          meeting_lat: number | null
          meeting_lng: number | null
          moneda: string | null
          pago_banco: string | null
          pago_identificacion: string | null
          pago_instrucciones: string | null
          pago_numero_cuenta: string | null
          pago_tipo_cuenta: string | null
          pago_titular: string | null
          precio: number | null
          published: boolean | null
          route_id: string | null
          source_url: string | null
          starts_at: string | null
          time_label: string | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          base_participants?: number | null
          club_id?: string | null
          cover_url?: string | null
          created_at?: string | null
          created_by?: string | null
          date_label?: string | null
          description?: string | null
          distance_km?: number | null
          es_pagado?: boolean | null
          id?: string | null
          is_official?: boolean | null
          kind?: string | null
          location?: string | null
          max_participants?: number | null
          meeting_lat?: number | null
          meeting_lng?: number | null
          moneda?: string | null
          pago_banco?: string | null
          pago_identificacion?: string | null
          pago_instrucciones?: string | null
          pago_numero_cuenta?: string | null
          pago_tipo_cuenta?: string | null
          pago_titular?: string | null
          precio?: number | null
          published?: boolean | null
          route_id?: string | null
          source_url?: string | null
          starts_at?: string | null
          time_label?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          base_participants?: number | null
          club_id?: string | null
          cover_url?: string | null
          created_at?: string | null
          created_by?: string | null
          date_label?: string | null
          description?: string | null
          distance_km?: number | null
          es_pagado?: boolean | null
          id?: string | null
          is_official?: boolean | null
          kind?: string | null
          location?: string | null
          max_participants?: number | null
          meeting_lat?: number | null
          meeting_lng?: number | null
          moneda?: string | null
          pago_banco?: string | null
          pago_identificacion?: string | null
          pago_instrucciones?: string | null
          pago_numero_cuenta?: string | null
          pago_tipo_cuenta?: string | null
          pago_titular?: string | null
          precio?: number | null
          published?: boolean | null
          route_id?: string | null
          source_url?: string | null
          starts_at?: string | null
          time_label?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      geography_columns: {
        Row: {
          coord_dimension: number | null
          f_geography_column: unknown
          f_table_catalog: unknown
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      geometry_columns: {
        Row: {
          coord_dimension: number | null
          f_geometry_column: unknown
          f_table_catalog: string | null
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Update: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Relationships: []
      }
      importaciones_ecu911: {
        Row: {
          archivo: string | null
          estado: string | null
          fecha: string | null
          filas: number | null
          filas_loja: number | null
          id: number | null
          mensaje: string | null
          periodo: string | null
        }
        ComputedFields: never
        Insert: {
          archivo?: string | null
          estado?: string | null
          fecha?: string | null
          filas?: number | null
          filas_loja?: number | null
          id?: number | null
          mensaje?: string | null
          periodo?: string | null
        }
        Update: {
          archivo?: string | null
          estado?: string | null
          fecha?: string | null
          filas?: number | null
          filas_loja?: number | null
          id?: number | null
          mensaje?: string | null
          periodo?: string | null
        }
        Relationships: []
      }
      incidentes_agregados: {
        Row: {
          anio: number | null
          cod_parroquia: string | null
          conteo: number | null
          dia_semana: number | null
          fecha_carga: string | null
          fuente: string | null
          id: number | null
          mes: number | null
          servicio: string | null
          subtipo: string | null
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          cod_parroquia?: string | null
          conteo?: number | null
          dia_semana?: number | null
          fecha_carga?: string | null
          fuente?: string | null
          id?: number | null
          mes?: number | null
          servicio?: string | null
          subtipo?: string | null
        }
        Update: {
          anio?: number | null
          cod_parroquia?: string | null
          conteo?: number | null
          dia_semana?: number | null
          fecha_carga?: string | null
          fuente?: string | null
          id?: number | null
          mes?: number | null
          servicio?: string | null
          subtipo?: string | null
        }
        Relationships: []
      }
      incidentes_confirmaciones: {
        Row: {
          created_at: string | null
          incidente_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          incidente_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          incidente_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      incidentes_publicos: {
        Row: {
          confirmaciones: number | null
          descripcion: string | null
          estado: string | null
          fotos: string[] | null
          id: string | null
          lat: number | null
          lng: number | null
          ocurrido_hora: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          confirmaciones?: number | null
          descripcion?: never
          estado?: string | null
          fotos?: string[] | null
          id?: string | null
          lat?: never
          lng?: never
          ocurrido_hora?: never
          tipo?: string | null
        }
        Update: {
          confirmaciones?: number | null
          descripcion?: never
          estado?: string | null
          fotos?: string[] | null
          id?: string | null
          lat?: never
          lng?: never
          ocurrido_hora?: never
          tipo?: string | null
        }
        Relationships: []
      }
      incidentes_usuario: {
        Row: {
          confirmaciones: number | null
          created_at: string | null
          descripcion: string | null
          direccion: string | null
          estado: string | null
          fotos: string[] | null
          geom: unknown
          id: string | null
          ocurrido_at: string | null
          tipo: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          confirmaciones?: number | null
          created_at?: string | null
          descripcion?: string | null
          direccion?: string | null
          estado?: string | null
          fotos?: string[] | null
          geom?: unknown
          id?: string | null
          ocurrido_at?: string | null
          tipo?: string | null
          user_id?: string | null
        }
        Update: {
          confirmaciones?: number | null
          created_at?: string | null
          descripcion?: string | null
          direccion?: string | null
          estado?: string | null
          fotos?: string[] | null
          geom?: unknown
          id?: string | null
          ocurrido_at?: string | null
          tipo?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      legal_versions: {
        Row: {
          kind: string | null
          published_at: string | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          kind?: string | null
          published_at?: string | null
          version?: string | null
        }
        Update: {
          kind?: string | null
          published_at?: string | null
          version?: string | null
        }
        Relationships: []
      }
      live_private: {
        Row: {
          session_id: string | null
          start_lat: number | null
          start_lng: number | null
        }
        ComputedFields: never
        Insert: {
          session_id?: string | null
          start_lat?: number | null
          start_lng?: number | null
        }
        Update: {
          session_id?: string | null
          start_lat?: number | null
          start_lng?: number | null
        }
        Relationships: []
      }
      live_sharing_settings: {
        Row: {
          audience: string | null
          enabled: boolean | null
          notify_followers: boolean | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          audience?: string | null
          enabled?: boolean | null
          notify_followers?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          audience?: string | null
          enabled?: boolean | null
          notify_followers?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          created_at: string | null
          data: Json | null
          id: string | null
          link: string | null
          message: string | null
          read: boolean | null
          type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string | null
          data?: Json | null
          id?: string | null
          link?: string | null
          message?: string | null
          read?: boolean | null
          type?: string | null
          user_id?: string | null
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string | null
          data?: Json | null
          id?: string | null
          link?: string | null
          message?: string | null
          read?: boolean | null
          type?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      parroquias: {
        Row: {
          canton: string | null
          cod_parroquia: string | null
          geom: unknown
          nombre: string | null
          poblacion: number | null
          provincia: string | null
        }
        ComputedFields: never
        Insert: {
          canton?: string | null
          cod_parroquia?: string | null
          geom?: unknown
          nombre?: string | null
          poblacion?: number | null
          provincia?: string | null
        }
        Update: {
          canton?: string | null
          cod_parroquia?: string | null
          geom?: unknown
          nombre?: string | null
          poblacion?: number | null
          provincia?: string | null
        }
        Relationships: []
      }
      post_images: {
        Row: {
          activity_id: string | null
          created_at: string | null
          id: string | null
          path: string | null
          position: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          created_at?: string | null
          id?: string | null
          path?: string | null
          position?: number | null
          user_id?: string | null
        }
        Update: {
          activity_id?: string | null
          created_at?: string | null
          id?: string | null
          path?: string | null
          position?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      post_reports: {
        Row: {
          created_at: string | null
          detail: string | null
          id: string | null
          post_id: string | null
          reason: string | null
          reporter_id: string | null
          resolved_by: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          detail?: string | null
          id?: string | null
          post_id?: string | null
          reason?: string | null
          reporter_id?: string | null
          resolved_by?: string | null
          status?: string | null
        }
        Update: {
          created_at?: string | null
          detail?: string | null
          id?: string | null
          post_id?: string | null
          reason?: string | null
          reporter_id?: string | null
          resolved_by?: string | null
          status?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          frase: string | null
          full_name: string | null
          gender: string | null
          id: string | null
          location: string | null
          privacy_level: Database['public']['Enums']['privacy_level'] | null
          qr_code: string | null
          suspended_at: string | null
          updated_at: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          age?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          frase?: string | null
          full_name?: string | null
          gender?: string | null
          id?: string | null
          location?: string | null
          privacy_level?: Database['public']['Enums']['privacy_level'] | null
          qr_code?: string | null
          suspended_at?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          age?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          frase?: string | null
          full_name?: string | null
          gender?: string | null
          id?: string | null
          location?: string | null
          privacy_level?: Database['public']['Enums']['privacy_level'] | null
          qr_code?: string | null
          suspended_at?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      report_target_types: {
        Row: {
          autor_fn: unknown
          created_at: string | null
          etiqueta: string | null
          key: string | null
          ocultar_fn: unknown
          referencia: string | null
          resolver_fn: unknown
          resumen_fn: unknown
        }
        ComputedFields: never
        Insert: {
          autor_fn?: unknown
          created_at?: string | null
          etiqueta?: string | null
          key?: string | null
          ocultar_fn?: unknown
          referencia?: string | null
          resolver_fn?: unknown
          resumen_fn?: unknown
        }
        Update: {
          autor_fn?: unknown
          created_at?: string | null
          etiqueta?: string | null
          key?: string | null
          ocultar_fn?: unknown
          referencia?: string | null
          resolver_fn?: unknown
          resumen_fn?: unknown
        }
        Relationships: []
      }
      respuestas_rapidas: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string | null
          texto: string | null
          titulo: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          texto?: string | null
          titulo?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          texto?: string | null
          titulo?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      route_likes: {
        Row: {
          created_at: string | null
          route_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          route_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          route_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      route_photos: {
        Row: {
          created_at: string | null
          id: string | null
          path: string | null
          route_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          path?: string | null
          route_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          path?: string | null
          route_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      route_reviews: {
        Row: {
          comment: string | null
          created_at: string | null
          id: string | null
          rating: number | null
          route_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string | null
          id?: string | null
          rating?: number | null
          route_id?: string | null
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          id?: string | null
          rating?: number | null
          route_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      route_runs: {
        Row: {
          activity_id: string | null
          created_at: string | null
          route_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          created_at?: string | null
          route_id?: string | null
          user_id?: string | null
        }
        Update: {
          activity_id?: string | null
          created_at?: string | null
          route_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      route_suggestions: {
        Row: {
          created_at: string | null
          dia: string | null
          indice: number | null
          nivel: string | null
          objetivo_km: number | null
          route_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dia?: string | null
          indice?: number | null
          nivel?: string | null
          objetivo_km?: number | null
          route_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          dia?: string | null
          indice?: number | null
          nivel?: string | null
          objetivo_km?: number | null
          route_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      routes: {
        Row: {
          author_id: string | null
          category: string | null
          created_at: string | null
          description: string | null
          difficulty: string | null
          distance_km: number | null
          elevation_loss_m: number | null
          elevation_m: number | null
          elevation_profile: Json | null
          geom: unknown
          id: string | null
          is_official: boolean | null
          is_public: boolean | null
          license: string | null
          likes_count: number | null
          name: string | null
          origin: string | null
          path: Json | null
          rating_avg: number | null
          rating_count: number | null
          slug: string | null
          source: string | null
          source_activity_id: string | null
          start_point: unknown
          surface: string | null
          tags: string[] | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          category?: string | null
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          distance_km?: number | null
          elevation_loss_m?: number | null
          elevation_m?: number | null
          elevation_profile?: Json | null
          geom?: unknown
          id?: string | null
          is_official?: boolean | null
          is_public?: boolean | null
          license?: string | null
          likes_count?: number | null
          name?: string | null
          origin?: string | null
          path?: Json | null
          rating_avg?: number | null
          rating_count?: number | null
          slug?: string | null
          source?: string | null
          source_activity_id?: string | null
          start_point?: unknown
          surface?: string | null
          tags?: string[] | null
        }
        Update: {
          author_id?: string | null
          category?: string | null
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          distance_km?: number | null
          elevation_loss_m?: number | null
          elevation_m?: number | null
          elevation_profile?: Json | null
          geom?: unknown
          id?: string | null
          is_official?: boolean | null
          is_public?: boolean | null
          license?: string | null
          likes_count?: number | null
          name?: string | null
          origin?: string | null
          path?: Json | null
          rating_avg?: number | null
          rating_count?: number | null
          slug?: string | null
          source?: string | null
          source_activity_id?: string | null
          start_point?: unknown
          surface?: string | null
          tags?: string[] | null
        }
        Relationships: []
      }
      saved_routes: {
        Row: {
          created_at: string | null
          route_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          route_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          route_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      seguridad_rutas_cache: {
        Row: {
          dia: string | null
          hora: number | null
          indice: number | null
          nivel: string | null
          puntaje: number | null
          reportes_30d: number | null
          reportes_7d: number | null
          route_id: string | null
        }
        ComputedFields: never
        Insert: {
          dia?: string | null
          hora?: number | null
          indice?: number | null
          nivel?: string | null
          puntaje?: number | null
          reportes_30d?: number | null
          reportes_7d?: number | null
          route_id?: string | null
        }
        Update: {
          dia?: string | null
          hora?: number | null
          indice?: number | null
          nivel?: string | null
          puntaje?: number | null
          reportes_30d?: number | null
          reportes_7d?: number | null
          route_id?: string | null
        }
        Relationships: []
      }
      sos_alertas: {
        Row: {
          ended_at: string | null
          id: string | null
          last_at: string | null
          last_lat: number | null
          last_lng: number | null
          points: Json | null
          started_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ended_at?: string | null
          id?: string | null
          last_at?: string | null
          last_lat?: number | null
          last_lng?: number | null
          points?: Json | null
          started_at?: string | null
          user_id?: string | null
        }
        Update: {
          ended_at?: string | null
          id?: string | null
          last_at?: string | null
          last_lat?: number | null
          last_lng?: number | null
          points?: Json | null
          started_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      sync_borrados: {
        Row: {
          clave: string | null
          deleted_at: string | null
          id: number | null
          tabla: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          clave?: string | null
          deleted_at?: string | null
          id?: number | null
          tabla?: string | null
          user_id?: string | null
        }
        Update: {
          clave?: string | null
          deleted_at?: string | null
          id?: number | null
          tabla?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      track_batches: {
        Row: {
          activity_id: string | null
          client_batch_id: string | null
          created_at: string | null
          id: string | null
          point_count: number | null
        }
        ComputedFields: never
        Insert: {
          activity_id?: string | null
          client_batch_id?: string | null
          created_at?: string | null
          id?: string | null
          point_count?: number | null
        }
        Update: {
          activity_id?: string | null
          client_batch_id?: string | null
          created_at?: string | null
          id?: string | null
          point_count?: number | null
        }
        Relationships: []
      }
      track_points: {
        Row: {
          accuracy_meters: number | null
          activity_id: string | null
          bearing_degrees: number | null
          created_at: string | null
          elevation_meters: number | null
          id: string | null
          location: unknown
          speed_mps: number | null
          timestamp: string | null
        }
        ComputedFields: never
        Insert: {
          accuracy_meters?: number | null
          activity_id?: string | null
          bearing_degrees?: number | null
          created_at?: string | null
          elevation_meters?: number | null
          id?: string | null
          location?: unknown
          speed_mps?: number | null
          timestamp?: string | null
        }
        Update: {
          accuracy_meters?: number | null
          activity_id?: string | null
          bearing_degrees?: number | null
          created_at?: string | null
          elevation_meters?: number | null
          id?: string | null
          location?: unknown
          speed_mps?: number | null
          timestamp?: string | null
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          code: string | null
          unlocked_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          unlocked_at?: string | null
          user_id?: string | null
        }
        Update: {
          code?: string | null
          unlocked_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          granted_at: string | null
          role: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          granted_at?: string | null
          role?: string | null
          user_id?: string | null
        }
        Update: {
          granted_at?: string | null
          role?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          hide_home: boolean | null
          home_radius_m: number | null
          precise_location: boolean | null
          prefs: Json | null
          updated_at: string | null
          user_id: string | null
          visibility: Database['public']['Enums']['privacy_level'] | null
          weekly_goal_km: number | null
          weekly_goal_runs: number | null
        }
        ComputedFields: never
        Insert: {
          hide_home?: boolean | null
          home_radius_m?: number | null
          precise_location?: boolean | null
          prefs?: Json | null
          updated_at?: string | null
          user_id?: string | null
          visibility?: Database['public']['Enums']['privacy_level'] | null
          weekly_goal_km?: number | null
          weekly_goal_runs?: number | null
        }
        Update: {
          hide_home?: boolean | null
          home_radius_m?: number | null
          precise_location?: boolean | null
          prefs?: Json | null
          updated_at?: string | null
          user_id?: string | null
          visibility?: Database['public']['Enums']['privacy_level'] | null
          weekly_goal_km?: number | null
          weekly_goal_runs?: number | null
        }
        Relationships: []
      }
      user_streaks: {
        Row: {
          best_daily: number | null
          best_weekly: number | null
          current_daily: number | null
          current_weekly: number | null
          last_active_date: string | null
          runs_this_week: number | null
          updated_at: string | null
          user_id: string | null
          weekly_goal_runs: number | null
        }
        ComputedFields: never
        Insert: {
          best_daily?: number | null
          best_weekly?: number | null
          current_daily?: number | null
          current_weekly?: number | null
          last_active_date?: string | null
          runs_this_week?: number | null
          updated_at?: string | null
          user_id?: string | null
          weekly_goal_runs?: number | null
        }
        Update: {
          best_daily?: number | null
          best_weekly?: number | null
          current_daily?: number | null
          current_weekly?: number | null
          last_active_date?: string | null
          runs_this_week?: number | null
          updated_at?: string | null
          user_id?: string | null
          weekly_goal_runs?: number | null
        }
        Relationships: []
      }
      uso_app: {
        Row: {
          plataforma: string | null
          user_id: string | null
          version_code: number | null
          version_name: string | null
          visto_en: string | null
        }
        ComputedFields: never
        Insert: {
          plataforma?: string | null
          user_id?: string | null
          version_code?: number | null
          version_name?: string | null
          visto_en?: string | null
        }
        Update: {
          plataforma?: string | null
          user_id?: string | null
          version_code?: number | null
          version_name?: string | null
          visto_en?: string | null
        }
        Relationships: []
      }
      versiones_app: {
        Row: {
          apk_bytes: number | null
          canal: string | null
          notas: string | null
          plataforma: string | null
          publicada_en: string | null
          version_code: number | null
          version_name: string | null
        }
        ComputedFields: never
        Insert: {
          apk_bytes?: number | null
          canal?: string | null
          notas?: string | null
          plataforma?: string | null
          publicada_en?: string | null
          version_code?: number | null
          version_name?: string | null
        }
        Update: {
          apk_bytes?: number | null
          canal?: string | null
          notas?: string | null
          plataforma?: string | null
          publicada_en?: string | null
          version_code?: number | null
          version_name?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _postgis_deprecate: {
        Args: { newname: string; oldname: string; version: string }
        Returns: undefined
      }
      _postgis_index_extent: {
        Args: { col: string; tbl: unknown }
        Returns: unknown
      }
      _postgis_pgsql_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _postgis_scripts_pgsql_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _postgis_selectivity: {
        Args: { att_name: string; geom: unknown; mode?: string; tbl: unknown }
        Returns: number
      }
      _postgis_stats: {
        Args: { ''?: string; att_name: string; tbl: unknown }
        Returns: string
      }
      _st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_crosses: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      _st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_intersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      _st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      _st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      _st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_sortablehash: { Args: { geom: unknown }; Returns: number }
      _st_touches: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_voronoi: {
        Args: {
          clip?: unknown
          g1: unknown
          return_polygons?: boolean
          tolerance?: number
        }
        Returns: unknown
      }
      _st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      addauth: { Args: { '': string }; Returns: boolean }
      addgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              new_dim: number
              new_srid_in: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
      admin_actividad_reciente: { Args: { limite?: number }; Returns: Json }
      admin_borrar_respuesta_rapida: {
        Args: { p_id: string }
        Returns: undefined
      }
      admin_club_ficha: { Args: { club: string }; Returns: Json }
      admin_cola_reportes: {
        Args: { estado?: string; tipo?: string }
        Returns: {
          acciones: Json
          created_at: string
          detail: string
          id: string
          reason: string
          reportante: string
          resumen: string
          status: string
          target_id: string
          target_type: string
          total_reportes: number
          updated_at: string
        }[]
      }
      admin_cola_reportes_sla: {
        Args: { estado?: string; tipo?: string }
        Returns: {
          acciones: Json
          created_at: string
          detail: string
          id: string
          prioridad: string
          reason: string
          reportante: string
          resumen: string
          status: string
          target_id: string
          target_type: string
          total_reportes: number
          updated_at: string
          vence_en: string
        }[]
      }
      admin_comprobantes: {
        Args: { p_estado?: string; p_event_id?: string }
        Returns: {
          avatar_url: string
          comprobante_path: string
          created_at: string
          estado: string
          event_id: string
          evento: string
          full_name: string
          id: string
          moneda: string
          monto: number
          motivo_rechazo: string
          precio: number
          referencia: string
          revisado_at: string
          revisado_por: string
          user_id: string
          username: string
        }[]
      }
      admin_editar_perfil: {
        Args: {
          p_bio: string
          p_full_name: string
          p_location: string
          p_username: string
          uid: string
        }
        Returns: undefined
      }
      admin_estadisticas: {
        Args: { desde: string; hasta: string }
        Returns: Json
      }
      admin_evento_ficha: { Args: { evento: string }; Returns: Json }
      admin_guardar_respuesta_rapida: {
        Args: { p_id: string; p_texto: string; p_titulo: string }
        Returns: string
      }
      admin_horas_sla: { Args: { prioridad: string }; Returns: number }
      admin_metricas: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_muestra_trazo: { Args: { n?: number; trazo: Json }; Returns: Json }
      admin_prioridad_reporte: {
        Args: { prioridad: string; reporte: string }
        Returns: undefined
      }
      admin_rachas: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_respuestas_rapidas: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          texto: string
          titulo: string
          updated_at: string
        }[]
      }
      admin_revisar_comprobante: {
        Args: { p_aprobar: boolean; p_motivo?: string; p_pago: string }
        Returns: string
      }
      admin_ruta_ficha: { Args: { ruta: string }; Returns: Json }
      admin_sos_alertas: {
        Args: { horas?: number }
        Returns: {
          activa: boolean
          ended_at: string
          id: string
          last_at: string
          lat: number
          lng: number
          nombre: string
          puntos: number
          started_at: string
          user_id: string
        }[]
      }
      admin_suspender: {
        Args: { suspender: boolean; uid: string }
        Returns: undefined
      }
      admin_ultimo_acceso: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          plataforma: string
          ultimo_acceso: string
          ultimo_inicio_sesion: string
          version_name: string
        }[]
      }
      admin_usuario_ficha: { Args: { uid: string }; Returns: Json }
      admin_usuarios: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          carreras: number
          created_at: string
          full_name: string
          id: string
          km: number
          role: string
          suspended_at: string
          username: string
        }[]
      }
      admin_versiones_en_uso: {
        Args: { dias?: number }
        Returns: {
          plataforma: string
          ultimo: string
          usuarios: number
          version_code: number
          version_name: string
        }[]
      }
      admin_versiones_publicadas: {
        Args: Record<PropertyKey, never>
        Returns: {
          apk_bytes: number
          canal: string
          notas: string
          plataforma: string
          publicada_en: string
          version_code: number
          version_name: string
        }[]
      }
      append_track_batch: {
        Args: {
          p_activity_id: string
          p_client_batch_id: string
          p_points: Json
        }
        Returns: number
      }
      avisar_rachas_en_riesgo: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      can_view_user: { Args: { owner: string }; Returns: boolean }
      comentarios_publicacion: {
        Args: { p_post: string }
        Returns: {
          autor: string
          body: string
          created_at: string
          id: string
          user_id: string
        }[]
      }
      consentimiento_vigente: {
        Args: { tipo: string; uid: string }
        Returns: boolean
      }
      corredores_ruta: {
        Args: { ruta: string }
        Returns: {
          nombre: string
          total: number
          ultima: string
          user_id: string
          usuario: string
          veces: number
        }[]
      }
      disablelongtransactions: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      dropgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { column_name: string; table_name: string }; Returns: string }
      dropgeometrytable:
        | {
            Args: {
              catalog_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { schema_name: string; table_name: string }; Returns: string }
        | { Args: { table_name: string }; Returns: string }
      eliminar_mi_cuenta: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enablelongtransactions: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      enviar_comprobante: {
        Args: {
          p_event_id: string
          p_monto?: number
          p_path: string
          p_referencia?: string
        }
        Returns: string
      }
      equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      es_moderador: { Args: { uid?: string }; Returns: boolean }
      event_participants: { Args: { eid: string }; Returns: number }
      evento_en_vivo: {
        Args: { evento: string }
        Returns: {
          distance_m: number
          elapsed_s: number
          ended: boolean
          hidden: boolean
          last_lat: number
          last_lng: number
          nombre: string
          points: Json
          session_id: string
          user_id: string
        }[]
      }
      evento_estado: {
        Args: { evento: string }
        Returns: {
          cupo: number
          en_espera: number
          inscritos: number
          mi_estado: string
          mi_posicion: number
        }[]
      }
      eventos_recordatorios: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      feed_comunidad: {
        Args: { p_antes?: string; p_limite?: number }
        Returns: {
          autor: string
          autor_km: number
          avatar_url: string
          client_id: string
          comments_count: number
          distance_meters: number
          duration_seconds: number
          elevation_gain: number
          id: string
          images: Json
          likes_count: number
          me_gusta: boolean
          propia: boolean
          public_points: Json
          reposteada: boolean
          reposts_count: number
          sigo: boolean
          start_time: string
          title: string
          ultimo_comentario: Json
          user_id: string
        }[]
      }
      geometry: { Args: { '': string }; Returns: unknown }
      geometry_above: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_below: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_cmp: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_contained_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_distance_box: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_distance_centroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_eq: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_ge: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_gt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_le: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_left: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_lt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overabove: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overbelow: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overleft: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overright: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_right: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_within: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geomfromewkt: { Args: { '': string }; Returns: unknown }
      gettransactionid: { Args: Record<PropertyKey, never>; Returns: unknown }
      is_admin: { Args: { uid?: string }; Returns: boolean }
      km_grupos: {
        Args: { p_semanas?: number }
        Returns: {
          club_id: string
          corredores: number
          km: number
          semana: string
        }[]
      }
      live_cerrar_inactivas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      live_enviar: {
        Args: {
          distancia_m: number
          lat: number
          lng: number
          segundos: number
          sesion: string
        }
        Returns: boolean
      }
      live_iniciar: { Args: { audiencia?: string }; Returns: string }
      live_iniciar_evento: { Args: { evento: string }; Returns: string }
      live_terminar: { Args: { sesion: string }; Returns: undefined }
      longtransactionsenabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      mapa_publicar: {
        Args: { corriendo: boolean; lat: number; lng: number }
        Returns: boolean
      }
      marcar_notificaciones_leidas: {
        Args: { p_ids?: string[] }
        Returns: number
      }
      mi_racha: {
        Args: Record<PropertyKey, never>
        Returns: Database['public']['Views']['user_streaks']['Row']
        SetofOptions: {
          from: '*'
          to: 'user_streaks'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      moderacion_autor_club: { Args: { objetivo: string }; Returns: string }
      moderacion_autor_comentario: {
        Args: { objetivo: string }
        Returns: string
      }
      moderacion_autor_evento: { Args: { objetivo: string }; Returns: string }
      moderacion_autor_incidente: {
        Args: { objetivo: string }
        Returns: string
      }
      moderacion_autor_post: { Args: { objetivo: string }; Returns: string }
      moderacion_autor_usuario: { Args: { objetivo: string }; Returns: string }
      moderacion_ocultar_club: {
        Args: { objetivo: string }
        Returns: undefined
      }
      moderacion_ocultar_comentario: {
        Args: { objetivo: string }
        Returns: undefined
      }
      moderacion_ocultar_evento: {
        Args: { objetivo: string }
        Returns: undefined
      }
      moderacion_ocultar_incidente: {
        Args: { objetivo: string }
        Returns: undefined
      }
      moderacion_ocultar_post: {
        Args: { objetivo: string }
        Returns: undefined
      }
      moderacion_ocultar_usuario: {
        Args: { objetivo: string }
        Returns: undefined
      }
      moderacion_resolver_incidente: {
        Args: { objetivo: string; resultado: string }
        Returns: undefined
      }
      moderacion_resumen: {
        Args: { objetivo: string; tipo: string }
        Returns: string
      }
      moderacion_resumen_club: { Args: { objetivo: string }; Returns: string }
      moderacion_resumen_comentario: {
        Args: { objetivo: string }
        Returns: string
      }
      moderacion_resumen_evento: { Args: { objetivo: string }; Returns: string }
      moderacion_resumen_incidente: {
        Args: { objetivo: string }
        Returns: string
      }
      moderacion_resumen_post: { Args: { objetivo: string }; Returns: string }
      moderacion_resumen_usuario: {
        Args: { objetivo: string }
        Returns: string
      }
      moderar_reporte: {
        Args: { accion: string; nota?: string; reporte: string }
        Returns: Database['public']['Views']['content_reports']['Row']
        SetofOptions: {
          from: '*'
          to: 'content_reports'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      nivel_seguridad_ruta: {
        Args: { p_dia_semana: number; p_hora?: number; p_ruta_id: string }
        Returns: {
          cod_parroquia: string
          indice: number
          nivel: string
          parroquia: string
          reportes_usuarios: number
          tramo: number
        }[]
      }
      participantes_eventos: {
        Args: Record<PropertyKey, never>
        Returns: {
          event_id: string
          otros: number
        }[]
      }
      perfil_por_qr: {
        Args: { p_codigo: string }
        Returns: {
          avatar_url: string
          frase: string
          full_name: string
          id: string
          location: string
          username: string
        }[]
      }
      populate_geometry_columns:
        | { Args: { tbl_oid: unknown; use_typmod?: boolean }; Returns: number }
        | { Args: { use_typmod?: boolean }; Returns: string }
      postgis_constraint_dims: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_srid: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_type: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: string
      }
      postgis_extensions_upgrade: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_full_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_geos_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_build_date: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_revision: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_libjson_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_liblwgeom_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_libprotobuf_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_libxml_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_proj_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_build_date: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_installed: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_released: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_svn_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_type_name: {
        Args: {
          coord_dimension: number
          geomname: string
          use_new_name?: boolean
        }
        Returns: string
      }
      postgis_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_wagyu_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      puede_editar_club: { Args: { club: string }; Returns: boolean }
      puede_editar_club_carpeta: { Args: { carpeta: string }; Returns: boolean }
      puede_subir_vista_previa: { Args: { nombre: string }; Returns: boolean }
      puede_ver_en_vivo: {
        Args: { audiencia: string; dueno: string }
        Returns: boolean
      }
      recalcular_racha: {
        Args: { notificar?: boolean; uid: string }
        Returns: Database['public']['Views']['user_streaks']['Row']
        SetofOptions: {
          from: '*'
          to: 'user_streaks'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reemplazar_incidentes_ecu911: {
        Args: {
          p_agregados: Json
          p_archivo: string
          p_filas: number
          p_filas_loja: number
        }
        Returns: number
      }
      regenerar_qr: { Args: Record<PropertyKey, never>; Returns: string }
      registrar_error_ecu911: {
        Args: { p_archivo: string; p_mensaje: string }
        Returns: undefined
      }
      registrar_uso_app: {
        Args: {
          p_plataforma: string
          p_version_code?: number
          p_version_name?: string
        }
        Returns: undefined
      }
      registrar_version_app: {
        Args: {
          p_apk_bytes?: number
          p_canal: string
          p_notas?: string
          p_plataforma?: string
          p_version_code: number
          p_version_name: string
        }
        Returns: undefined
      }
      reporte_personal: {
        Args: { periodo: string; referencia?: string }
        Returns: Json
      }
      resumen_seguridad_zona: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      rol_club: { Args: { club: string; usuario?: string }; Returns: string }
      ruta_sugerida_hoy: {
        Args: { p_lat?: number; p_lng?: number }
        Returns: Json
      }
      rutas_cercanas: {
        Args: { lat: number; lng: number; radio_km?: number }
        Returns: {
          distancia_km: number
          id: string
        }[]
      }
      seguir_por_qr: { Args: { p_codigo: string }; Returns: string }
      seguridad_rutas: {
        Args: Record<PropertyKey, never>
        Returns: {
          indice: number
          nivel: string
          puntaje: number
          reportes_30d: number
          reportes_7d: number
          route_id: string
        }[]
      }
      seguridad_zona_ruta: { Args: { p_ruta_id: string }; Returns: Json }
      sos_cerrar_inactivas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      sos_enviar: {
        Args: { alerta: string; lat: number; lng: number }
        Returns: boolean
      }
      sos_iniciar: { Args: { lat?: number; lng?: number }; Returns: string }
      sos_terminar: { Args: { alerta: string }; Returns: undefined }
      sos_ver: {
        Args: { alerta: string }
        Returns: {
          activa: boolean
          last_at: string
          lat: number
          lng: number
          nombre: string
          points: Json
          started_at: string
        }[]
      }
      st_3dclosestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3ddistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_3dlongestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmakebox: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmaxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dshortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_addpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_angle:
        | { Args: { line1: unknown; line2: unknown }; Returns: number }
        | {
            Args: { pt1: unknown; pt2: unknown; pt3: unknown; pt4?: unknown }
            Returns: number
          }
      st_area:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { '': string }; Returns: number }
      st_asencodedpolyline: {
        Args: { geom: unknown; nprecision?: number }
        Returns: string
      }
      st_asewkt: { Args: { '': string }; Returns: string }
      st_asgeojson:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: {
              geom_column?: string
              maxdecimaldigits?: number
              pretty_bool?: boolean
              r: Record<string, unknown>
            }
            Returns: string
          }
        | { Args: { '': string }; Returns: string }
      st_asgml:
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
            }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | { Args: { '': string }; Returns: string }
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
      st_askml:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | { Args: { '': string }; Returns: string }
      st_aslatlontext: {
        Args: { geom: unknown; tmpl?: string }
        Returns: string
      }
      st_asmarc21: { Args: { format?: string; geom: unknown }; Returns: string }
      st_asmvtgeom: {
        Args: {
          bounds: unknown
          buffer?: number
          clip_geom?: boolean
          extent?: number
          geom: unknown
        }
        Returns: unknown
      }
      st_assvg:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | { Args: { '': string }; Returns: string }
      st_astext: { Args: { '': string }; Returns: string }
      st_astwkb:
        | {
            Args: {
              geom: unknown
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown[]
              ids: number[]
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
      st_asx3d: {
        Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
        Returns: string
      }
      st_azimuth:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: number }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_boundingdiagonal: {
        Args: { fits?: boolean; geom: unknown }
        Returns: unknown
      }
      st_buffer:
        | {
            Args: { geom: unknown; options?: string; radius: number }
            Returns: unknown
          }
        | {
            Args: { geom: unknown; quadsegs: number; radius: number }
            Returns: unknown
          }
      st_centroid: { Args: { '': string }; Returns: unknown }
      st_clipbybox2d: {
        Args: { box: unknown; geom: unknown }
        Returns: unknown
      }
      st_closestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_collect: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_concavehull: {
        Args: {
          param_allow_holes?: boolean
          param_geom: unknown
          param_pctconvex: number
        }
        Returns: unknown
      }
      st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_coorddim: { Args: { geometry: unknown }; Returns: number }
      st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_crosses: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_curvetoline: {
        Args: { flags?: number; geom: unknown; tol?: number; toltype?: number }
        Returns: unknown
      }
      st_delaunaytriangles: {
        Args: { flags?: number; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_difference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_disjoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_distance:
        | {
            Args: { geog1: unknown; geog2: unknown; use_spheroid?: boolean }
            Returns: number
          }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_distancesphere:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
        | {
            Args: { geom1: unknown; geom2: unknown; radius: number }
            Returns: number
          }
      st_distancespheroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_expand:
        | { Args: { box: unknown; dx: number; dy: number }; Returns: unknown }
        | {
            Args: { box: unknown; dx: number; dy: number; dz?: number }
            Returns: unknown
          }
        | {
            Args: {
              dm?: number
              dx: number
              dy: number
              dz?: number
              geom: unknown
            }
            Returns: unknown
          }
      st_force3d: { Args: { geom: unknown; zvalue?: number }; Returns: unknown }
      st_force3dm: {
        Args: { geom: unknown; mvalue?: number }
        Returns: unknown
      }
      st_force3dz: {
        Args: { geom: unknown; zvalue?: number }
        Returns: unknown
      }
      st_force4d: {
        Args: { geom: unknown; mvalue?: number; zvalue?: number }
        Returns: unknown
      }
      st_generatepoints:
        | { Args: { area: unknown; npoints: number }; Returns: unknown }
        | {
            Args: { area: unknown; npoints: number; seed: number }
            Returns: unknown
          }
      st_geogfromtext: { Args: { '': string }; Returns: unknown }
      st_geographyfromtext: { Args: { '': string }; Returns: unknown }
      st_geohash:
        | { Args: { geog: unknown; maxchars?: number }; Returns: string }
        | { Args: { geom: unknown; maxchars?: number }; Returns: string }
      st_geomcollfromtext: { Args: { '': string }; Returns: unknown }
      st_geometricmedian: {
        Args: {
          fail_if_not_converged?: boolean
          g: unknown
          max_iter?: number
          tolerance?: number
        }
        Returns: unknown
      }
      st_geometryfromtext: { Args: { '': string }; Returns: unknown }
      st_geomfromewkt: { Args: { '': string }; Returns: unknown }
      st_geomfromgeojson:
        | { Args: { '': Json }; Returns: unknown }
        | { Args: { '': Json }; Returns: unknown }
        | { Args: { '': string }; Returns: unknown }
      st_geomfromgml: { Args: { '': string }; Returns: unknown }
      st_geomfromkml: { Args: { '': string }; Returns: unknown }
      st_geomfrommarc21: { Args: { marc21xml: string }; Returns: unknown }
      st_geomfromtext: { Args: { '': string }; Returns: unknown }
      st_gmltosql: { Args: { '': string }; Returns: unknown }
      st_hasarc: { Args: { geometry: unknown }; Returns: boolean }
      st_hausdorffdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_hexagon: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_hexagongrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_interpolatepoint: {
        Args: { line: unknown; point: unknown }
        Returns: number
      }
      st_intersection: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_intersects:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_isvaliddetail: {
        Args: { flags?: number; geom: unknown }
        Returns: Database['public']['CompositeTypes']['valid_detail']
        SetofOptions: {
          from: '*'
          to: 'valid_detail'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      st_length:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { '': string }; Returns: number }
      st_letters: { Args: { font?: Json; letters: string }; Returns: unknown }
      st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      st_linefromencodedpolyline: {
        Args: { nprecision?: number; txtin: string }
        Returns: unknown
      }
      st_linefromtext: { Args: { '': string }; Returns: unknown }
      st_linelocatepoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_linetocurve: { Args: { geometry: unknown }; Returns: unknown }
      st_locatealong: {
        Args: { geometry: unknown; leftrightoffset?: number; measure: number }
        Returns: unknown
      }
      st_locatebetween: {
        Args: {
          frommeasure: number
          geometry: unknown
          leftrightoffset?: number
          tomeasure: number
        }
        Returns: unknown
      }
      st_locatebetweenelevations: {
        Args: { fromelevation: number; geometry: unknown; toelevation: number }
        Returns: unknown
      }
      st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makebox2d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makeline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makevalid: {
        Args: { geom: unknown; params: string }
        Returns: unknown
      }
      st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_minimumboundingcircle: {
        Args: { inputgeom: unknown; segs_per_quarter?: number }
        Returns: unknown
      }
      st_mlinefromtext: { Args: { '': string }; Returns: unknown }
      st_mpointfromtext: { Args: { '': string }; Returns: unknown }
      st_mpolyfromtext: { Args: { '': string }; Returns: unknown }
      st_multilinestringfromtext: { Args: { '': string }; Returns: unknown }
      st_multipointfromtext: { Args: { '': string }; Returns: unknown }
      st_multipolygonfromtext: { Args: { '': string }; Returns: unknown }
      st_node: { Args: { g: unknown }; Returns: unknown }
      st_normalize: { Args: { geom: unknown }; Returns: unknown }
      st_offsetcurve: {
        Args: { distance: number; line: unknown; params?: string }
        Returns: unknown
      }
      st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_perimeter: {
        Args: { geog: unknown; use_spheroid?: boolean }
        Returns: number
      }
      st_pointfromtext: { Args: { '': string }; Returns: unknown }
      st_pointm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
        }
        Returns: unknown
      }
      st_pointz: {
        Args: {
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_pointzm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_polyfromtext: { Args: { '': string }; Returns: unknown }
      st_polygonfromtext: { Args: { '': string }; Returns: unknown }
      st_project: {
        Args: { azimuth: number; distance: number; geog: unknown }
        Returns: unknown
      }
      st_quantizecoordinates: {
        Args: {
          g: unknown
          prec_m?: number
          prec_x: number
          prec_y?: number
          prec_z?: number
        }
        Returns: unknown
      }
      st_reduceprecision: {
        Args: { geom: unknown; gridsize: number }
        Returns: unknown
      }
      st_relate: { Args: { geom1: unknown; geom2: unknown }; Returns: string }
      st_removerepeatedpoints: {
        Args: { geom: unknown; tolerance?: number }
        Returns: unknown
      }
      st_segmentize: {
        Args: { geog: unknown; max_segment_length: number }
        Returns: unknown
      }
      st_setsrid:
        | { Args: { geog: unknown; srid: number }; Returns: unknown }
        | { Args: { geom: unknown; srid: number }; Returns: unknown }
      st_sharedpaths: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_shortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_simplifypolygonhull: {
        Args: { geom: unknown; is_outer?: boolean; vertex_fraction: number }
        Returns: unknown
      }
      st_split: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_square: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_squaregrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_srid:
        { Args: { geog: unknown }; Returns: number } | { Args: { geom: unknown }; Returns: number }
      st_subdivide: {
        Args: { geom: unknown; gridsize?: number; maxvertices?: number }
        Returns: unknown[]
      }
      st_swapordinates: {
        Args: { geom: unknown; ords: unknown }
        Returns: unknown
      }
      st_symdifference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_symmetricdifference: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_tileenvelope: {
        Args: {
          bounds?: unknown
          margin?: number
          x: number
          y: number
          zoom: number
        }
        Returns: unknown
      }
      st_touches: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_transform:
        | {
            Args: { from_proj: string; geom: unknown; to_proj: string }
            Returns: unknown
          }
        | {
            Args: { from_proj: string; geom: unknown; to_srid: number }
            Returns: unknown
          }
        | { Args: { geom: unknown; to_proj: string }; Returns: unknown }
      st_triangulatepolygon: { Args: { g1: unknown }; Returns: unknown }
      st_union:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
        | {
            Args: { geom1: unknown; geom2: unknown; gridsize: number }
            Returns: unknown
          }
      st_voronoilines: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_voronoipolygons: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_wkbtosql: { Args: { wkb: string }; Returns: unknown }
      st_wkttosql: { Args: { '': string }; Returns: unknown }
      st_wrapx: {
        Args: { geom: unknown; move: number; wrap: number }
        Returns: unknown
      }
      sync_reloj: { Args: Record<PropertyKey, never>; Returns: string }
      unlockrows: { Args: { '': string }; Returns: number }
      updategeometrysrid: {
        Args: {
          catalogn_name: string
          column_name: string
          new_srid_in: number
          schema_name: string
          table_name: string
        }
        Returns: string
      }
    }
    Enums: {
      activity_type: 'run' | 'walk' | 'hike' | 'bike' | 'other'
      privacy_level: 'public' | 'followers' | 'private'
    }
    CompositeTypes: {
      geometry_dump: {
        path: number[] | null
        geom: unknown
      }
      valid_detail: {
        valid: boolean | null
        reason: string | null
        location: unknown
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      activity_type: ['run', 'walk', 'hike', 'bike', 'other'],
      privacy_level: ['public', 'followers', 'private'],
    },
  },
} as const
