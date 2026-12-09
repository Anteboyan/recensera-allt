
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admins": {
                  Row: {
                    "skapad": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "skapad"?: string,"user_id": string
                  }
                  Update: {
                    "skapad"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"alias": {
                  Row: {
                    "id": string,"namn": string,"sak_id": string,"skapad": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"namn": string,"sak_id": string,"skapad"?: string
                  }
                  Update: {
                    "id"?: string,"namn"?: string,"sak_id"?: string,"skapad"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "alias_sak_id_fkey"
      columns: ["sak_id"]
isOneToOne: false
      referencedRelation: "saker"
      referencedColumns: ["id"]
    }
                  ]
                },"profiler": {
                  Row: {
                    "id": string,"skapad": string,"smeknamn": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"skapad"?: string,"smeknamn": string
                  }
                  Update: {
                    "id"?: string,"skapad"?: string,"smeknamn"?: string
                  }
                  Relationships: [
                    
                  ]
                },"recensioner": {
                  Row: {
                    "andrad": string | null,"betyg": number,"id": string,"profil_id": string,"rubrik": string | null,"sak_id": string,"skapad": string,"status": Database["public"]['Enums']["recension_status"],"svar_till": string | null,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "andrad"?: string | null,"betyg": number,"id"?: string,"profil_id"?: string,"rubrik"?: string | null,"sak_id": string,"skapad"?: string,"status"?: Database["public"]['Enums']["recension_status"],"svar_till"?: string | null,"text": string
                  }
                  Update: {
                    "andrad"?: string | null,"betyg"?: number,"id"?: string,"profil_id"?: string,"rubrik"?: string | null,"sak_id"?: string,"skapad"?: string,"status"?: Database["public"]['Enums']["recension_status"],"svar_till"?: string | null,"text"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recensioner_profil_id_fkey"
      columns: ["profil_id"]
isOneToOne: false
      referencedRelation: "profiler"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recensioner_sak_id_fkey"
      columns: ["sak_id"]
isOneToOne: false
      referencedRelation: "saker"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recensioner_svar_till_fkey"
      columns: ["svar_till"]
isOneToOne: false
      referencedRelation: "recensioner"
      referencedColumns: ["id"]
    }
                  ]
                },"sak_relationer": {
                  Row: {
                    "barn_id": string,"foralder_id": string,"id": string,"primar": boolean,"skapad": string,"status": Database["public"]['Enums']["sak_relation_status"],"typ": Database["public"]['Enums']["sak_relation_typ"]
                  }
                  ComputedFields: never
                  Insert: {
                    "barn_id": string,"foralder_id": string,"id"?: string,"primar"?: boolean,"skapad"?: string,"status"?: Database["public"]['Enums']["sak_relation_status"],"typ": Database["public"]['Enums']["sak_relation_typ"]
                  }
                  Update: {
                    "barn_id"?: string,"foralder_id"?: string,"id"?: string,"primar"?: boolean,"skapad"?: string,"status"?: Database["public"]['Enums']["sak_relation_status"],"typ"?: Database["public"]['Enums']["sak_relation_typ"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "sak_relationer_barn_id_fkey"
      columns: ["barn_id"]
isOneToOne: false
      referencedRelation: "saker"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sak_relationer_foralder_id_fkey"
      columns: ["foralder_id"]
isOneToOne: false
      referencedRelation: "saker"
      referencedColumns: ["id"]
    }
                  ]
                },"sak_taggar": {
                  Row: {
                    "id": string,"sak_id": string,"satt_av": string | null,"skapad": string,"tagg_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"sak_id": string,"satt_av"?: string | null,"skapad"?: string,"tagg_id": string
                  }
                  Update: {
                    "id"?: string,"sak_id"?: string,"satt_av"?: string | null,"skapad"?: string,"tagg_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sak_taggar_sak_id_fkey"
      columns: ["sak_id"]
isOneToOne: false
      referencedRelation: "saker"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sak_taggar_tagg_id_fkey"
      columns: ["tagg_id"]
isOneToOne: false
      referencedRelation: "taggar"
      referencedColumns: ["id"]
    }
                  ]
                },"saker": {
                  Row: {
                    "beskrivning": string | null,"id": string,"namn": string,"skapad": string,"skapad_av": string | null,"slug": string,"status": Database["public"]['Enums']["sak_status"],"toppkategori": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "beskrivning"?: string | null,"id"?: string,"namn": string,"skapad"?: string,"skapad_av"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["sak_status"],"toppkategori"?: boolean
                  }
                  Update: {
                    "beskrivning"?: string | null,"id"?: string,"namn"?: string,"skapad"?: string,"skapad_av"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["sak_status"],"toppkategori"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"saksiffror": {
                  Row: {
                    "antal": number,"sak_id": string,"skapad": string,"snitt": number,"spridning": number | null,"uppdaterad": string,"viktat": number
                  }
                  ComputedFields: never
                  Insert: {
                    "antal": number,"sak_id": string,"skapad"?: string,"snitt": number,"spridning"?: number | null,"uppdaterad"?: string,"viktat": number
                  }
                  Update: {
                    "antal"?: number,"sak_id"?: string,"skapad"?: string,"snitt"?: number,"spridning"?: number | null,"uppdaterad"?: string,"viktat"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "saksiffror_sak_id_fkey"
      columns: ["sak_id"]
isOneToOne: true
      referencedRelation: "saker"
      referencedColumns: ["id"]
    }
                  ]
                },"taggar": {
                  Row: {
                    "id": string,"namn": string,"skapad": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"namn": string,"skapad"?: string,"slug": string
                  }
                  Update: {
                    "id"?: string,"namn"?: string,"skapad"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "brodsmulor":
{ Args: { "sak": string }; Returns: {
              "id": string,"namn": string,"niva": number,"slug": string
            }[]
                           },
"byt_primar_foralder":
{ Args: { "barn": string,"foralder": string }; Returns: undefined
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"koppla_foralder":
{ Args: { "barn": string,"foralder": string,"primar"?: boolean,"typ": Database["public"]['Enums']["sak_relation_typ"] }; Returns: string
                           },
"rakna_om_saksiffror":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           }
          }
          Enums: {
            "recension_status": "synlig"|"granskas"|"dold","sak_relation_status": "godkand"|"foreslagen","sak_relation_typ": "variant"|"underart","sak_status": "synlig"|"granskas"|"dold"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "recension_status": ["synlig", "granskas", "dold"],"sak_relation_status": ["godkand", "foreslagen"],"sak_relation_typ": ["variant", "underart"],"sak_status": ["synlig", "granskas", "dold"]
          }
        }
} as const
