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
      bills: {
        Row: {
          bill_id: string
          billed_at: string
          damage_charges: number
          duration_charges: number
          extra_km_charges: number
          fuel_charges: number
          payment_method: string | null
          payment_status: string
          rental_id: string
          tax_amount: number
          total_amount: number
          vehicle_id: string
        }
        Insert: {
          bill_id?: string
          billed_at?: string
          damage_charges?: number
          duration_charges?: number
          extra_km_charges?: number
          fuel_charges?: number
          payment_method?: string | null
          payment_status?: string
          rental_id: string
          tax_amount?: number
          total_amount?: number
          vehicle_id: string
        }
        Update: {
          bill_id?: string
          billed_at?: string
          damage_charges?: number
          duration_charges?: number
          extra_km_charges?: number
          fuel_charges?: number
          payment_method?: string | null
          payment_status?: string
          rental_id?: string
          tax_amount?: number
          total_amount?: number
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bills_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["rental_id"]
          },
          {
            foreignKeyName: "bills_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["vehicle_id"]
          },
        ]
      }
      branches: {
        Row: {
          address: string | null
          branch_id: string
          branch_name: string
          city_state: string
          created_at: string
          email: string | null
          is_active: boolean
          phone_no: string | null
        }
        Insert: {
          address?: string | null
          branch_id?: string
          branch_name: string
          city_state: string
          created_at?: string
          email?: string | null
          is_active?: boolean
          phone_no?: string | null
        }
        Update: {
          address?: string | null
          branch_id?: string
          branch_name?: string
          city_state?: string
          created_at?: string
          email?: string | null
          is_active?: boolean
          phone_no?: string | null
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          created_at: string
          customer_id: string
          dob: string | null
          email: string
          name: string
          phone_no: string | null
          status: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          customer_id: string
          dob?: string | null
          email: string
          name: string
          phone_no?: string | null
          status?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          customer_id?: string
          dob?: string | null
          email?: string
          name?: string
          phone_no?: string | null
          status?: string
        }
        Relationships: []
      }
      damage_reports: {
        Row: {
          damage_area_severity: string | null
          damage_id: string
          estimated_cost: number
          inspection_id: string
          status: string
        }
        Insert: {
          damage_area_severity?: string | null
          damage_id?: string
          estimated_cost?: number
          inspection_id: string
          status?: string
        }
        Update: {
          damage_area_severity?: string | null
          damage_id?: string
          estimated_cost?: number
          inspection_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "damage_reports_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["inspection_id"]
          },
        ]
      }
      driving_licences: {
        Row: {
          category: string | null
          customer_id: string
          is_verified: boolean
          issuing_date: string | null
          issuing_state: string | null
          licence_id: string
        }
        Insert: {
          category?: string | null
          customer_id: string
          is_verified?: boolean
          issuing_date?: string | null
          issuing_state?: string | null
          licence_id?: string
        }
        Update: {
          category?: string | null
          customer_id?: string
          is_verified?: boolean
          issuing_date?: string | null
          issuing_state?: string | null
          licence_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "driving_licences_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      inspections: {
        Row: {
          fuel_odometer_note: string | null
          inspected_at: string
          inspection_id: string
          inspection_types: string | null
          notes: string | null
          overall_condition: string | null
          reservation_id: string | null
          staff_id: string | null
          vehicle_id: string
        }
        Insert: {
          fuel_odometer_note?: string | null
          inspected_at?: string
          inspection_id?: string
          inspection_types?: string | null
          notes?: string | null
          overall_condition?: string | null
          reservation_id?: string | null
          staff_id?: string | null
          vehicle_id: string
        }
        Update: {
          fuel_odometer_note?: string | null
          inspected_at?: string
          inspection_id?: string
          inspection_types?: string | null
          notes?: string | null
          overall_condition?: string | null
          reservation_id?: string | null
          staff_id?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspections_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["reservation_id"]
          },
          {
            foreignKeyName: "inspections_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "inspections_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["vehicle_id"]
          },
        ]
      }
      maintenance: {
        Row: {
          completed_date: string | null
          cost: number
          maintenance_id: string
          notes: string | null
          scheduled_date: string | null
          staff_id: string | null
          status: string
          type: string | null
          vehicle_id: string
        }
        Insert: {
          completed_date?: string | null
          cost?: number
          maintenance_id?: string
          notes?: string | null
          scheduled_date?: string | null
          staff_id?: string | null
          status?: string
          type?: string | null
          vehicle_id: string
        }
        Update: {
          completed_date?: string | null
          cost?: number
          maintenance_id?: string
          notes?: string | null
          scheduled_date?: string | null
          staff_id?: string | null
          status?: string
          type?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "maintenance_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["vehicle_id"]
          },
        ]
      }
      rentals: {
        Row: {
          actual_dropoff_time: string | null
          actual_pickup_time: string | null
          fuel_level_in: string | null
          fuel_level_out: string | null
          odometer_in_km: number | null
          odometer_out_km: number | null
          rental_id: string
          rental_status: string
          reservation_id: string
          staff_id_issued: string | null
          start_date: string
          vehicle_id: string
        }
        Insert: {
          actual_dropoff_time?: string | null
          actual_pickup_time?: string | null
          fuel_level_in?: string | null
          fuel_level_out?: string | null
          odometer_in_km?: number | null
          odometer_out_km?: number | null
          rental_id?: string
          rental_status?: string
          reservation_id: string
          staff_id_issued?: string | null
          start_date?: string
          vehicle_id: string
        }
        Update: {
          actual_dropoff_time?: string | null
          actual_pickup_time?: string | null
          fuel_level_in?: string | null
          fuel_level_out?: string | null
          odometer_in_km?: number | null
          odometer_out_km?: number | null
          rental_id?: string
          rental_status?: string
          reservation_id?: string
          staff_id_issued?: string | null
          start_date?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentals_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["reservation_id"]
          },
          {
            foreignKeyName: "rentals_staff_id_issued_fkey"
            columns: ["staff_id_issued"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "rentals_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["vehicle_id"]
          },
        ]
      }
      reservations: {
        Row: {
          created_at: string
          customer_id: string
          distance: number | null
          dropoff_branch_id: string
          end_date: string
          pickup_branch_id: string
          price: number
          reservation_id: string
          start_date: string
          status: string
          vehicle_id: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          distance?: number | null
          dropoff_branch_id: string
          end_date: string
          pickup_branch_id: string
          price?: number
          reservation_id?: string
          start_date: string
          status?: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          distance?: number | null
          dropoff_branch_id?: string
          end_date?: string
          pickup_branch_id?: string
          price?: number
          reservation_id?: string
          start_date?: string
          status?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "reservations_dropoff_branch_id_fkey"
            columns: ["dropoff_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "reservations_pickup_branch_id_fkey"
            columns: ["pickup_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "reservations_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["vehicle_id"]
          },
        ]
      }
      staff: {
        Row: {
          branch_id: string | null
          created_at: string
          email: string
          is_active: boolean
          phone_no: string | null
          role: string
          staff_id: string
          staff_name: string
        }
        Insert: {
          branch_id?: string | null
          created_at?: string
          email: string
          is_active?: boolean
          phone_no?: string | null
          role?: string
          staff_id: string
          staff_name: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          email?: string
          is_active?: boolean
          phone_no?: string | null
          role?: string
          staff_id?: string
          staff_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["branch_id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicle_availability: {
        Row: {
          availability_id: string
          blocked_from: string
          blocked_to: string
          reason: string | null
          vehicle_id: string
        }
        Insert: {
          availability_id?: string
          blocked_from: string
          blocked_to: string
          reason?: string | null
          vehicle_id: string
        }
        Update: {
          availability_id?: string
          blocked_from?: string
          blocked_to?: string
          reason?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_availability_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["vehicle_id"]
          },
        ]
      }
      vehicle_categories: {
        Row: {
          base_rate_per_day: number
          category_id: string
          category_name: string
          description: string | null
          extra_km_charge: number
          fuel_surcharge_rate: number
          licence_class_required: string | null
          max_km_per_day: number
        }
        Insert: {
          base_rate_per_day?: number
          category_id?: string
          category_name: string
          description?: string | null
          extra_km_charge?: number
          fuel_surcharge_rate?: number
          licence_class_required?: string | null
          max_km_per_day?: number
        }
        Update: {
          base_rate_per_day?: number
          category_id?: string
          category_name?: string
          description?: string | null
          extra_km_charge?: number
          fuel_surcharge_rate?: number
          licence_class_required?: string | null
          max_km_per_day?: number
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          base_rate_per_day: number | null
          branch_id: string
          category_id: string
          extra_km_charges: number | null
          fuel_type: string | null
          image_url: string | null
          model: string
          reg_no: string
          status: string
          vehicle_id: string
          year: number | null
        }
        Insert: {
          base_rate_per_day?: number | null
          branch_id: string
          category_id: string
          extra_km_charges?: number | null
          fuel_type?: string | null
          image_url?: string | null
          model: string
          reg_no: string
          status?: string
          vehicle_id?: string
          year?: number | null
        }
        Update: {
          base_rate_per_day?: number | null
          branch_id?: string
          category_id?: string
          extra_km_charges?: number | null
          fuel_type?: string | null
          image_url?: string | null
          model?: string
          reg_no?: string
          status?: string
          vehicle_id?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "vehicles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "vehicle_categories"
            referencedColumns: ["category_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      bootstrap_first_admin: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff_or_admin: { Args: { _user_id: string }; Returns: boolean }
      set_user_role: {
        Args: {
          _grant: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "customer" | "staff" | "admin"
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
    Enums: {
      app_role: ["customer", "staff", "admin"],
    },
  },
} as const
