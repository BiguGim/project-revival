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
      carnes: {
        Row: {
          avancado: NonNullable<Json>
          clientes: NonNullable<Json>
          created_at: string
          id: string
          itens: NonNullable<Json>
          modo: string
          pagas: number
          parcelas: number
          primeiro_vencimento: string
          referencia: string
          regua: string
          status: string
          user_id: string
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          avancado?: NonNullable<Json>
          clientes?: NonNullable<Json>
          created_at?: string
          id?: string
          itens?: NonNullable<Json>
          modo?: string
          pagas?: number
          parcelas?: number
          primeiro_vencimento: string
          referencia?: string
          regua?: string
          status?: string
          user_id?: string
          valor_total?: number
        }
        Update: {
          avancado?: NonNullable<Json>
          clientes?: NonNullable<Json>
          created_at?: string
          id?: string
          itens?: NonNullable<Json>
          modo?: string
          pagas?: number
          parcelas?: number
          primeiro_vencimento?: string
          referencia?: string
          regua?: string
          status?: string
          user_id?: string
          valor_total?: number
        }
        Relationships: []
      }
      carteiras: {
        Row: {
          created_at: string
          id: string
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      clientes: {
        Row: {
          ano_letivo: string
          celular: string
          celulares: NonNullable<Json>
          colegio: string
          created_at: string
          data_matricula: string | null
          data_nascimento: string | null
          desativado_em: string | null
          documento: string
          email: string
          email_secundario: string
          enderecos: NonNullable<Json>
          excluido_em: string | null
          foto: string
          genero: string
          id: string
          matricula_ativa: boolean
          mensalidade: Json | null
          motivo_desativacao: string | null
          nome: string
          perfil: string
          responsavel: string
          sem_email: boolean
          telefone: string
          turma: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ano_letivo?: string
          celular?: string
          celulares?: NonNullable<Json>
          colegio?: string
          created_at?: string
          data_matricula?: string | null
          data_nascimento?: string | null
          desativado_em?: string | null
          documento?: string
          email?: string
          email_secundario?: string
          enderecos?: NonNullable<Json>
          excluido_em?: string | null
          foto?: string
          genero?: string
          id?: string
          matricula_ativa?: boolean
          mensalidade?: Json | null
          motivo_desativacao?: string | null
          nome: string
          perfil?: string
          responsavel?: string
          sem_email?: boolean
          telefone?: string
          turma?: string
          user_id?: string
        }
        Update: {
          ano_letivo?: string
          celular?: string
          celulares?: NonNullable<Json>
          colegio?: string
          created_at?: string
          data_matricula?: string | null
          data_nascimento?: string | null
          desativado_em?: string | null
          documento?: string
          email?: string
          email_secundario?: string
          enderecos?: NonNullable<Json>
          excluido_em?: string | null
          foto?: string
          genero?: string
          id?: string
          matricula_ativa?: boolean
          mensalidade?: Json | null
          motivo_desativacao?: string | null
          nome?: string
          perfil?: string
          responsavel?: string
          sem_email?: boolean
          telefone?: string
          turma?: string
          user_id?: string
        }
        Relationships: []
      }
      cobrancas: {
        Row: {
          avancado: NonNullable<Json>
          clientes: NonNullable<Json>
          created_at: string
          id: string
          itens: NonNullable<Json>
          metodos: string[]
          regua: string
          status: string
          user_id: string
          valor: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          avancado?: NonNullable<Json>
          clientes?: NonNullable<Json>
          created_at?: string
          id?: string
          itens?: NonNullable<Json>
          metodos?: string[]
          regua?: string
          status?: string
          user_id?: string
          valor?: number
          vencimento: string
        }
        Update: {
          avancado?: NonNullable<Json>
          clientes?: NonNullable<Json>
          created_at?: string
          id?: string
          itens?: NonNullable<Json>
          metodos?: string[]
          regua?: string
          status?: string
          user_id?: string
          valor?: number
          vencimento?: string
        }
        Relationships: []
      }
      cobrancas_enviadas: {
        Row: {
          aluno: string
          chave: string
          enviada_em: string
          id: string
          numero: string
          origem: string
          referencia: string
          user_id: string
          valor: number
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          aluno?: string
          chave: string
          enviada_em?: string
          id?: string
          numero?: string
          origem?: string
          referencia?: string
          user_id?: string
          valor?: number
          vencimento?: string | null
        }
        Update: {
          aluno?: string
          chave?: string
          enviada_em?: string
          id?: string
          numero?: string
          origem?: string
          referencia?: string
          user_id?: string
          valor?: number
          vencimento?: string | null
        }
        Relationships: []
      }
      colegios: {
        Row: {
          bairro: string
          cep: string
          cidade: string
          cnpj: string
          complemento: string
          contato: string
          created_at: string
          email: string
          endereco: string
          estado: string
          id: string
          nome: string
          numero: string
          observacoes: string
          rede: string
          telefone: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bairro?: string
          cep?: string
          cidade?: string
          cnpj?: string
          complemento?: string
          contato?: string
          created_at?: string
          email?: string
          endereco?: string
          estado?: string
          id?: string
          nome: string
          numero?: string
          observacoes?: string
          rede?: string
          telefone?: string
          user_id?: string
        }
        Update: {
          bairro?: string
          cep?: string
          cidade?: string
          cnpj?: string
          complemento?: string
          contato?: string
          created_at?: string
          email?: string
          endereco?: string
          estado?: string
          id?: string
          nome?: string
          numero?: string
          observacoes?: string
          rede?: string
          telefone?: string
          user_id?: string
        }
        Relationships: []
      }
      contrato_modelos: {
        Row: {
          texto: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          texto: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          texto?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      despesas: {
        Row: {
          categoria: string
          created_at: string
          data: string
          descricao: string
          id: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          user_id?: string
          valor: number
        }
        Update: {
          categoria?: string
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      diario_config: {
        Row: {
          logo: string
          mostrar_professores: boolean
          titulo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          logo?: string
          mostrar_professores?: boolean
          titulo?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          logo?: string
          mostrar_professores?: boolean
          titulo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      diarios: {
        Row: {
          faltas: NonNullable<Json>
          id: string
          mes: string
          professores: string[]
          sextas_ativas: number[]
          turma: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          faltas?: NonNullable<Json>
          id?: string
          mes: string
          professores?: string[]
          sextas_ativas?: number[]
          turma: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          faltas?: NonNullable<Json>
          id?: string
          mes?: string
          professores?: string[]
          sextas_ativas?: number[]
          turma?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      empresas: {
        Row: {
          bairro: string
          cep: string
          chave_pix: string
          cidade: string
          cnpj: string
          cobrar_de_novo_dias: number
          complemento: string
          created_at: string
          email: string
          endereco: string
          estado: string
          logo: string
          nome_fantasia: string
          numero: string
          observacoes: string
          razao_social: string
          site: string
          telefone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bairro?: string
          cep?: string
          chave_pix?: string
          cidade?: string
          cnpj?: string
          cobrar_de_novo_dias?: number
          complemento?: string
          created_at?: string
          email?: string
          endereco?: string
          estado?: string
          logo?: string
          nome_fantasia?: string
          numero?: string
          observacoes?: string
          razao_social?: string
          site?: string
          telefone?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          bairro?: string
          cep?: string
          chave_pix?: string
          cidade?: string
          cnpj?: string
          cobrar_de_novo_dias?: number
          complemento?: string
          created_at?: string
          email?: string
          endereco?: string
          estado?: string
          logo?: string
          nome_fantasia?: string
          numero?: string
          observacoes?: string
          razao_social?: string
          site?: string
          telefone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fichas_pedagogicas: {
        Row: {
          cliente_id: string
          created_at: string
          desenvolvimento: string
          dificuldades: string[]
          facilidades: string[]
          id: string
          mes: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          desenvolvimento?: string
          dificuldades?: string[]
          facilidades?: string[]
          id?: string
          mes: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          desenvolvimento?: string
          dificuldades?: string[]
          facilidades?: string[]
          id?: string
          mes?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fichas_pedagogicas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      links_pagamento: {
        Row: {
          ativo: boolean
          created_at: string
          expira: boolean
          id: string
          itens: NonNullable<Json>
          nome: string
          regua: string
          tipo: string
          user_id: string
          validade: string | null
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          expira?: boolean
          id?: string
          itens?: NonNullable<Json>
          nome: string
          regua?: string
          tipo?: string
          user_id?: string
          validade?: string | null
          valor_total?: number
        }
        Update: {
          ativo?: boolean
          created_at?: string
          expira?: boolean
          id?: string
          itens?: NonNullable<Json>
          nome?: string
          regua?: string
          tipo?: string
          user_id?: string
          validade?: string | null
          valor_total?: number
        }
        Relationships: []
      }
      materias: {
        Row: {
          created_at: string
          id: string
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      migration_identities: {
        Row: {
          auth_user_id: string | null
          email: string
          linked_at: string | null
          original_user_id: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          email: string
          linked_at?: string | null
          original_user_id: string
        }
        Update: {
          auth_user_id?: string | null
          email?: string
          linked_at?: string | null
          original_user_id?: string
        }
        Relationships: []
      }
      notas_alunos: {
        Row: {
          ano: number
          cliente_id: string
          dados: NonNullable<Json>
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          cliente_id: string
          dados?: NonNullable<Json>
          id?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          ano?: number
          cliente_id?: string
          dados?: NonNullable<Json>
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notas_alunos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      pagadores: {
        Row: {
          cliente_id: string
          created_at: string
          id: string
          nome: string
          parentesco: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          id?: string
          nome: string
          parentesco?: string
          user_id?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          id?: string
          nome?: string
          parentesco?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pagadores_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos: {
        Row: {
          aluno: string
          anexos: NonNullable<Json>
          carteira_id: string | null
          cliente: string
          created_at: string
          dados_pix: NonNullable<Json>
          data: string
          id: string
          obs: string
          status: string
          tipo: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          aluno?: string
          anexos?: NonNullable<Json>
          carteira_id?: string | null
          cliente: string
          created_at?: string
          dados_pix?: NonNullable<Json>
          data?: string
          id?: string
          obs?: string
          status?: string
          tipo?: string
          user_id?: string
          valor: number
        }
        Update: {
          aluno?: string
          anexos?: NonNullable<Json>
          carteira_id?: string | null
          cliente?: string
          created_at?: string
          dados_pix?: NonNullable<Json>
          data?: string
          id?: string
          obs?: string
          status?: string
          tipo?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_carteira_id_fkey"
            columns: ["carteira_id"]
            isOneToOne: false
            referencedRelation: "carteiras"
            referencedColumns: ["id"]
          },
        ]
      }
      professores: {
        Row: {
          codigo: string
          created_at: string
          data_nascimento: string | null
          disciplina: string
          email: string
          endereco: string
          enderecos: NonNullable<Json>
          foto: string
          id: string
          nome: string
          telefone: string
          turmas: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          codigo?: string
          created_at?: string
          data_nascimento?: string | null
          disciplina: string
          email?: string
          endereco?: string
          enderecos?: NonNullable<Json>
          foto?: string
          id?: string
          nome: string
          telefone?: string
          turmas?: string
          user_id?: string
        }
        Update: {
          codigo?: string
          created_at?: string
          data_nascimento?: string | null
          disciplina?: string
          email?: string
          endereco?: string
          enderecos?: NonNullable<Json>
          foto?: string
          id?: string
          nome?: string
          telefone?: string
          turmas?: string
          user_id?: string
        }
        Relationships: []
      }
      recibo_modelos: {
        Row: {
          texto: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          texto: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          texto?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      registros_estudos: {
        Row: {
          assunto: string
          cliente_id: string
          created_at: string
          data: string
          descricao: string
          id: string
          materia_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assunto?: string
          cliente_id: string
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          materia_id: string
          user_id?: string
        }
        Update: {
          assunto?: string
          cliente_id?: string
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          materia_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "registros_estudos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_estudos_materia_id_fkey"
            columns: ["materia_id"]
            isOneToOne: false
            referencedRelation: "materias"
            referencedColumns: ["id"]
          },
        ]
      }
      servicos: {
        Row: {
          codigo_nbs: string
          created_at: string
          disponivel: boolean
          id: string
          nome: string
          user_id: string
          valor: number
          valor_fixo: boolean
        }
        ComputedFields: never
        Insert: {
          codigo_nbs?: string
          created_at?: string
          disponivel?: boolean
          id?: string
          nome: string
          user_id?: string
          valor?: number
          valor_fixo?: boolean
        }
        Update: {
          codigo_nbs?: string
          created_at?: string
          disponivel?: boolean
          id?: string
          nome?: string
          user_id?: string
          valor?: number
          valor_fixo?: boolean
        }
        Relationships: []
      }
      turmas: {
        Row: {
          created_at: string
          dias: string[]
          fim: string
          id: string
          inicio: string
          nome: string
          observacoes: string
          professor: string
          professores: string[]
          rotulo: string
          sala: string
          user_id: string
          vagas: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dias?: string[]
          fim: string
          id?: string
          inicio: string
          nome?: string
          observacoes?: string
          professor?: string
          professores?: string[]
          rotulo: string
          sala?: string
          user_id?: string
          vagas?: number | null
        }
        Update: {
          created_at?: string
          dias?: string[]
          fim?: string
          id?: string
          inicio?: string
          nome?: string
          observacoes?: string
          professor?: string
          professores?: string[]
          rotulo?: string
          sala?: string
          user_id?: string
          vagas?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_migrated_identity: {
        Args: Record<PropertyKey, never>
        Returns: boolean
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
    Enums: {},
  },
} as const
