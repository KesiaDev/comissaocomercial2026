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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      acertos: {
        Row: {
          created_at: string
          descricao: string
          id: string
          mes: string
          valor: number
          vendedor: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string
          id?: string
          mes: string
          valor: number
          vendedor: string
        }
        Update: {
          created_at?: string
          descricao?: string
          id?: string
          mes?: string
          valor?: number
          vendedor?: string
        }
        Relationships: []
      }
      avisos_venda: {
        Row: {
          autor: string | null
          autor_nome: string
          created_at: string
          id: string
          mes: string
          resolvido: boolean
          texto: string
          transacao: string
        }
        ComputedFields: never
        Insert: {
          autor?: string | null
          autor_nome?: string
          created_at?: string
          id?: string
          mes: string
          resolvido?: boolean
          texto: string
          transacao: string
        }
        Update: {
          autor?: string | null
          autor_nome?: string
          created_at?: string
          id?: string
          mes?: string
          resolvido?: boolean
          texto?: string
          transacao?: string
        }
        Relationships: []
      }
      conversa: {
        Row: {
          autor: string | null
          autor_nome: string
          created_at: string
          id: string
          mes: string
          parent_id: string | null
          resolvida: boolean
          texto: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          autor?: string | null
          autor_nome?: string
          created_at?: string
          id?: string
          mes: string
          parent_id?: string | null
          resolvida?: boolean
          texto: string
          tipo?: string
        }
        Update: {
          autor?: string | null
          autor_nome?: string
          created_at?: string
          id?: string
          mes?: string
          parent_id?: string | null
          resolvida?: boolean
          texto?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversa_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "conversa"
            referencedColumns: ["id"]
          },
        ]
      }
      convites: {
        Row: {
          created_at: string
          criado_por: string | null
          email: string
          nome: string
          perfil: Database["public"]["Enums"]["app_role"]
          vendedor: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          email: string
          nome?: string
          perfil: Database["public"]["Enums"]["app_role"]
          vendedor?: string | null
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          email?: string
          nome?: string
          perfil?: Database["public"]["Enums"]["app_role"]
          vendedor?: string | null
        }
        Relationships: []
      }
      correcoes: {
        Row: {
          descontar_split: boolean | null
          evento: boolean
          mes: string
          motivo: string
          retirar_do_fecho: boolean
          transacao: string
          updated_at: string
          vendedor: string | null
        }
        ComputedFields: never
        Insert: {
          descontar_split?: boolean | null
          evento?: boolean
          mes: string
          motivo?: string
          retirar_do_fecho?: boolean
          transacao: string
          updated_at?: string
          vendedor?: string | null
        }
        Update: {
          descontar_split?: boolean | null
          evento?: boolean
          mes?: string
          motivo?: string
          retirar_do_fecho?: boolean
          transacao?: string
          updated_at?: string
          vendedor?: string | null
        }
        Relationships: []
      }
      giros: {
        Row: {
          created_at: string
          fatia: number
          id: string
          indice: number
          mes: string
          roda: string
          valor: number
          vendedor: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fatia: number
          id?: string
          indice: number
          mes: string
          roda: string
          valor: number
          vendedor: string
        }
        Update: {
          created_at?: string
          fatia?: number
          id?: string
          indice?: number
          mes?: string
          roda?: string
          valor?: number
          vendedor?: string
        }
        Relationships: []
      }
      historico: {
        Row: {
          autor: string | null
          autor_nome: string
          created_at: string
          de: string | null
          id: string
          mes: string
          para: string
        }
        ComputedFields: never
        Insert: {
          autor?: string | null
          autor_nome?: string
          created_at?: string
          de?: string | null
          id?: string
          mes: string
          para: string
        }
        Update: {
          autor?: string | null
          autor_nome?: string
          created_at?: string
          de?: string | null
          id?: string
          mes?: string
          para?: string
        }
        Relationships: []
      }
      hotmart_estornos: {
        Row: {
          created_at: string
          estado: string
          id: string
          mes: string
          mes_original: string
          resolvido: boolean
          transacao: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estado: string
          id?: string
          mes: string
          mes_original: string
          resolvido?: boolean
          transacao: string
        }
        Update: {
          created_at?: string
          estado?: string
          id?: string
          mes?: string
          mes_original?: string
          resolvido?: boolean
          transacao?: string
        }
        Relationships: []
      }
      hotmart_registos: {
        Row: {
          created_at: string
          detalhe: string
          evento: string
          evento_id: string | null
          id: string
          resultado: string
          transacao: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhe?: string
          evento: string
          evento_id?: string | null
          id?: string
          resultado: string
          transacao?: string | null
        }
        Update: {
          created_at?: string
          detalhe?: string
          evento?: string
          evento_id?: string | null
          id?: string
          resultado?: string
          transacao?: string | null
        }
        Relationships: []
      }
      hotmart_sync: {
        Row: {
          indice_estado: number
          mes: string
          pagina: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          indice_estado?: number
          mes: string
          pagina?: string | null
          updated_at?: string
        }
        Update: {
          indice_estado?: number
          mes?: string
          pagina?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      meses: {
        Row: {
          cotacao_eur: number | null
          created_at: string
          estado: string
          hotmart_quantidade: number
          hotmart_sincronizado_em: string | null
          id: string
          publicado_em: string | null
          roleta_fora: boolean
          updated_at: string
          wise_sincronizado_em: string | null
        }
        ComputedFields: never
        Insert: {
          cotacao_eur?: number | null
          created_at?: string
          estado?: string
          hotmart_quantidade?: number
          hotmart_sincronizado_em?: string | null
          id: string
          publicado_em?: string | null
          roleta_fora?: boolean
          updated_at?: string
          wise_sincronizado_em?: string | null
        }
        Update: {
          cotacao_eur?: number | null
          created_at?: string
          estado?: string
          hotmart_quantidade?: number
          hotmart_sincronizado_em?: string | null
          id?: string
          publicado_em?: string | null
          roleta_fora?: boolean
          updated_at?: string
          wise_sincronizado_em?: string | null
        }
        Relationships: []
      }
      observacoes: {
        Row: {
          autor: string | null
          autor_nome: string
          created_at: string
          id: string
          mes: string
          texto: string
          vendedor: string | null
          visivel_vendedor: boolean
        }
        ComputedFields: never
        Insert: {
          autor?: string | null
          autor_nome?: string
          created_at?: string
          id?: string
          mes: string
          texto: string
          vendedor?: string | null
          visivel_vendedor?: boolean
        }
        Update: {
          autor?: string | null
          autor_nome?: string
          created_at?: string
          id?: string
          mes?: string
          texto?: string
          vendedor?: string | null
          visivel_vendedor?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          nome: string
          vendedor: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id: string
          nome?: string
          vendedor?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          nome?: string
          vendedor?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      vendas: {
        Row: {
          afiliado: string
          dados_csv: boolean
          data_venda: string
          email: string
          hotmart_evento_em: string | null
          mes: string
          moeda: string
          nome: string
          numero_parcelas: number
          origem_checkout: string
          preco_produto: number
          produto: string
          recorrencia: number | null
          status: string
          taxa_cambio_real: number
          taxa_cambio_recebido: number
          transacao: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          afiliado?: string
          dados_csv?: boolean
          data_venda: string
          email?: string
          hotmart_evento_em?: string | null
          mes: string
          moeda?: string
          nome?: string
          numero_parcelas?: number
          origem_checkout?: string
          preco_produto?: number
          produto?: string
          recorrencia?: number | null
          status?: string
          taxa_cambio_real?: number
          taxa_cambio_recebido?: number
          transacao: string
          updated_at?: string
        }
        Update: {
          afiliado?: string
          dados_csv?: boolean
          data_venda?: string
          email?: string
          hotmart_evento_em?: string | null
          mes?: string
          moeda?: string
          nome?: string
          numero_parcelas?: number
          origem_checkout?: string
          preco_produto?: number
          produto?: string
          recorrencia?: number | null
          status?: string
          taxa_cambio_real?: number
          taxa_cambio_recebido?: number
          transacao?: string
          updated_at?: string
        }
        Relationships: []
      }
      wise: {
        Row: {
          conta_meta: boolean
          created_at: string
          data: string
          descricao: string
          evento: boolean
          id: string
          mes: string
          origem_chave: string | null
          produto: string
          recebimento: string
          valor_cheio: number | null
          valor_eur: number
          vendedor: string | null
        }
        ComputedFields: never
        Insert: {
          conta_meta?: boolean
          created_at?: string
          data: string
          descricao?: string
          evento?: boolean
          id?: string
          mes: string
          origem_chave?: string | null
          produto?: string
          recebimento?: string
          valor_cheio?: number | null
          valor_eur?: number
          vendedor?: string | null
        }
        Update: {
          conta_meta?: boolean
          created_at?: string
          data?: string
          descricao?: string
          evento?: boolean
          id?: string
          mes?: string
          origem_chave?: string | null
          produto?: string
          recebimento?: string
          valor_cheio?: number | null
          valor_eur?: number
          vendedor?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      meu_vendedor: { Args: Record<PropertyKey, never>; Returns: string }
      pode_avisar: { Args: { _user_id: string }; Returns: boolean }
      receber_lote_hotmart: {
        Args: { p_evento_em: string; p_vendas: Json }
        Returns: number
      }
      receber_venda_hotmart: {
        Args: { p_evento_em: string; p_evento_id?: string; p_venda: Json }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "vendedor" | "admin" | "aprovador" | "marketing" | "financeiro"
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
      app_role: ["vendedor", "admin", "aprovador", "marketing", "financeiro"],
    },
  },
} as const
