
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "agent_runs": {
                  Row: {
                    "agent": string,"attempts": number,"cache_read_tokens": number | null,"cost_usd": number,"created_at": string,"finished_at": string | null,"id": string,"idempotency_key": string | null,"input": NonNullable<Json>,"input_tokens": number | null,"latency_ms": number | null,"manual_prompt": string | null,"model": string,"output": Json | null,"output_tokens": number | null,"prompt_version": string,"provider": Database["public"]['Enums']["ai_provider"],"status": Database["public"]['Enums']["job_status"],"task": string,"user_id": string | null,"validation_errors": Json | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agent": string,"attempts"?: number,"cache_read_tokens"?: number | null,"cost_usd"?: number,"created_at"?: string,"finished_at"?: string | null,"id"?: string,"idempotency_key"?: string | null,"input": NonNullable<Json>,"input_tokens"?: number | null,"latency_ms"?: number | null,"manual_prompt"?: string | null,"model": string,"output"?: Json | null,"output_tokens"?: number | null,"prompt_version": string,"provider"?: Database["public"]['Enums']["ai_provider"],"status"?: Database["public"]['Enums']["job_status"],"task": string,"user_id"?: string | null,"validation_errors"?: Json | null
                  }
                  Update: {
                    "agent"?: string,"attempts"?: number,"cache_read_tokens"?: number | null,"cost_usd"?: number,"created_at"?: string,"finished_at"?: string | null,"id"?: string,"idempotency_key"?: string | null,"input"?: NonNullable<Json>,"input_tokens"?: number | null,"latency_ms"?: number | null,"manual_prompt"?: string | null,"model"?: string,"output"?: Json | null,"output_tokens"?: number | null,"prompt_version"?: string,"provider"?: Database["public"]['Enums']["ai_provider"],"status"?: Database["public"]['Enums']["job_status"],"task"?: string,"user_id"?: string | null,"validation_errors"?: Json | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_runs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"audio_assets": {
                  Row: {
                    "checksum_sha256": string,"created_at": string,"duration_sec": number | null,"id": string,"level": Database["public"]['Enums']["topik_level"],"rights_notes": string | null,"rights_status": Database["public"]['Enums']["rights_status"],"source_name": string,"source_reference": string | null,"source_url": string | null,"status": Database["public"]['Enums']["content_status"],"storage_path": string,"title": string,"transcript": string | null,"transcript_source": Database["public"]['Enums']["content_origin"] | null,"updated_at": string,"verified_at": string | null,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "checksum_sha256": string,"created_at"?: string,"duration_sec"?: number | null,"id"?: string,"level": Database["public"]['Enums']["topik_level"],"rights_notes"?: string | null,"rights_status"?: Database["public"]['Enums']["rights_status"],"source_name": string,"source_reference"?: string | null,"source_url"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"storage_path": string,"title": string,"transcript"?: string | null,"transcript_source"?: Database["public"]['Enums']["content_origin"] | null,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Update: {
                    "checksum_sha256"?: string,"created_at"?: string,"duration_sec"?: number | null,"id"?: string,"level"?: Database["public"]['Enums']["topik_level"],"rights_notes"?: string | null,"rights_status"?: Database["public"]['Enums']["rights_status"],"source_name"?: string,"source_reference"?: string | null,"source_url"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"storage_path"?: string,"title"?: string,"transcript"?: string | null,"transcript_source"?: Database["public"]['Enums']["content_origin"] | null,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "audio_assets_verified_by_fkey"
      columns: ["verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_tasks": {
                  Row: {
                    "completed_at": string | null,"id": string,"payload": NonNullable<Json>,"planned_minutes": number,"skill": Database["public"]['Enums']["skill"],"sort_order": number,"status": Database["public"]['Enums']["task_status"],"task_date": string,"title": string,"user_id": string,"week_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"id"?: string,"payload"?: NonNullable<Json>,"planned_minutes": number,"skill": Database["public"]['Enums']["skill"],"sort_order"?: number,"status"?: Database["public"]['Enums']["task_status"],"task_date": string,"title": string,"user_id": string,"week_id": string
                  }
                  Update: {
                    "completed_at"?: string | null,"id"?: string,"payload"?: NonNullable<Json>,"planned_minutes"?: number,"skill"?: Database["public"]['Enums']["skill"],"sort_order"?: number,"status"?: Database["public"]['Enums']["task_status"],"task_date"?: string,"title"?: string,"user_id"?: string,"week_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_tasks_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "daily_tasks_week_id_fkey"
      columns: ["week_id"]
isOneToOne: false
      referencedRelation: "study_weeks"
      referencedColumns: ["id"]
    }
                  ]
                },"exercise_attempts": {
                  Row: {
                    "created_at": string,"exercise_id": string,"id": string,"is_correct": boolean | null,"response": NonNullable<Json>,"score": number | null,"session_id": string | null,"time_spent_sec": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exercise_id": string,"id"?: string,"is_correct"?: boolean | null,"response": NonNullable<Json>,"score"?: number | null,"session_id"?: string | null,"time_spent_sec"?: number | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"exercise_id"?: string,"id"?: string,"is_correct"?: boolean | null,"response"?: NonNullable<Json>,"score"?: number | null,"session_id"?: string | null,"time_spent_sec"?: number | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercise_attempts_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercise_attempts_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "study_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercise_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"exercises": {
                  Row: {
                    "agent_run_id": string | null,"answer_key": Json | null,"answer_key_verified_at": string | null,"answer_key_verified_by": string | null,"audio_id": string | null,"created_at": string,"explanation": Json | null,"id": string,"lesson_id": string | null,"level": Database["public"]['Enums']["topik_level"],"origin": Database["public"]['Enums']["content_origin"],"owner_id": string | null,"passage_id": string | null,"points": number,"prompt": NonNullable<Json>,"skill": Database["public"]['Enums']["skill"],"status": Database["public"]['Enums']["content_status"],"topik_question_no": number | null,"type": Database["public"]['Enums']["exercise_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_run_id"?: string | null,"answer_key"?: Json | null,"answer_key_verified_at"?: string | null,"answer_key_verified_by"?: string | null,"audio_id"?: string | null,"created_at"?: string,"explanation"?: Json | null,"id"?: string,"lesson_id"?: string | null,"level": Database["public"]['Enums']["topik_level"],"origin": Database["public"]['Enums']["content_origin"],"owner_id"?: string | null,"passage_id"?: string | null,"points"?: number,"prompt": NonNullable<Json>,"skill": Database["public"]['Enums']["skill"],"status"?: Database["public"]['Enums']["content_status"],"topik_question_no"?: number | null,"type": Database["public"]['Enums']["exercise_type"]
                  }
                  Update: {
                    "agent_run_id"?: string | null,"answer_key"?: Json | null,"answer_key_verified_at"?: string | null,"answer_key_verified_by"?: string | null,"audio_id"?: string | null,"created_at"?: string,"explanation"?: Json | null,"id"?: string,"lesson_id"?: string | null,"level"?: Database["public"]['Enums']["topik_level"],"origin"?: Database["public"]['Enums']["content_origin"],"owner_id"?: string | null,"passage_id"?: string | null,"points"?: number,"prompt"?: NonNullable<Json>,"skill"?: Database["public"]['Enums']["skill"],"status"?: Database["public"]['Enums']["content_status"],"topik_question_no"?: number | null,"type"?: Database["public"]['Enums']["exercise_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercises_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercises_answer_key_verified_by_fkey"
      columns: ["answer_key_verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercises_audio_id_fkey"
      columns: ["audio_id"]
isOneToOne: false
      referencedRelation: "audio_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercises_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercises_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercises_passage_id_fkey"
      columns: ["passage_id"]
isOneToOne: false
      referencedRelation: "reading_passages"
      referencedColumns: ["id"]
    }
                  ]
                },"gks_checklist": {
                  Row: {
                    "created_at": string,"done_at": string | null,"fact_id": string | null,"id": string,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"done_at"?: string | null,"fact_id"?: string | null,"id"?: string,"title": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"done_at"?: string | null,"fact_id"?: string | null,"id"?: string,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "gks_checklist_fact_id_fkey"
      columns: ["fact_id"]
isOneToOne: false
      referencedRelation: "gks_facts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gks_checklist_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"gks_facts": {
                  Row: {
                    "body_vi": string | null,"created_at": string,"fact_date": string | null,"id": string,"intake": string,"kind": string,"source_url": string,"status": Database["public"]['Enums']["content_status"],"title_vi": string,"updated_at": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body_vi"?: string | null,"created_at"?: string,"fact_date"?: string | null,"id"?: string,"intake": string,"kind": string,"source_url": string,"status"?: Database["public"]['Enums']["content_status"],"title_vi": string,"updated_at"?: string,"verified_at"?: string | null
                  }
                  Update: {
                    "body_vi"?: string | null,"created_at"?: string,"fact_date"?: string | null,"id"?: string,"intake"?: string,"kind"?: string,"source_url"?: string,"status"?: Database["public"]['Enums']["content_status"],"title_vi"?: string,"updated_at"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"grammar_points": {
                  Row: {
                    "agent_run_id": string | null,"common_errors": NonNullable<Json>,"created_at": string,"examples": NonNullable<Json>,"form_rules": NonNullable<Json>,"id": string,"level": Database["public"]['Enums']["topik_level"],"meaning_en": string | null,"meaning_vi": string,"origin": Database["public"]['Enums']["content_origin"],"pattern": string,"sequence": number | null,"similar_patterns": (string)[],"slug": string,"status": Database["public"]['Enums']["content_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_run_id"?: string | null,"common_errors"?: NonNullable<Json>,"created_at"?: string,"examples"?: NonNullable<Json>,"form_rules": NonNullable<Json>,"id"?: string,"level": Database["public"]['Enums']["topik_level"],"meaning_en"?: string | null,"meaning_vi": string,"origin"?: Database["public"]['Enums']["content_origin"],"pattern": string,"sequence"?: number | null,"similar_patterns"?: (string)[],"slug": string,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string
                  }
                  Update: {
                    "agent_run_id"?: string | null,"common_errors"?: NonNullable<Json>,"created_at"?: string,"examples"?: NonNullable<Json>,"form_rules"?: NonNullable<Json>,"id"?: string,"level"?: Database["public"]['Enums']["topik_level"],"meaning_en"?: string | null,"meaning_vi"?: string,"origin"?: Database["public"]['Enums']["content_origin"],"pattern"?: string,"sequence"?: number | null,"similar_patterns"?: (string)[],"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "grammar_points_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    }
                  ]
                },"learning_goals": {
                  Row: {
                    "created_at": string,"exam_date": string | null,"exam_format": Database["public"]['Enums']["exam_format"],"gks_intake": string | null,"id": string,"is_active": boolean,"target_level": Database["public"]['Enums']["topik_level"],"target_score": number | null,"target_score_breakdown": Json | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exam_date"?: string | null,"exam_format"?: Database["public"]['Enums']["exam_format"],"gks_intake"?: string | null,"id"?: string,"is_active"?: boolean,"target_level"?: Database["public"]['Enums']["topik_level"],"target_score"?: number | null,"target_score_breakdown"?: Json | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"exam_date"?: string | null,"exam_format"?: Database["public"]['Enums']["exam_format"],"gks_intake"?: string | null,"id"?: string,"is_active"?: boolean,"target_level"?: Database["public"]['Enums']["topik_level"],"target_score"?: number | null,"target_score_breakdown"?: Json | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "learning_goals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_grammar": {
                  Row: {
                    "grammar_id": string,"lesson_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "grammar_id": string,"lesson_id": string
                  }
                  Update: {
                    "grammar_id"?: string,"lesson_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_grammar_grammar_id_fkey"
      columns: ["grammar_id"]
isOneToOne: false
      referencedRelation: "grammar_points"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_grammar_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_vocabulary": {
                  Row: {
                    "lesson_id": string,"vocabulary_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "lesson_id": string,"vocabulary_id": string
                  }
                  Update: {
                    "lesson_id"?: string,"vocabulary_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_vocabulary_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_vocabulary_vocabulary_id_fkey"
      columns: ["vocabulary_id"]
isOneToOne: false
      referencedRelation: "vocabulary"
      referencedColumns: ["id"]
    }
                  ]
                },"lessons": {
                  Row: {
                    "agent_run_id": string | null,"body": NonNullable<Json>,"created_at": string,"id": string,"level": Database["public"]['Enums']["topik_level"],"origin": Database["public"]['Enums']["content_origin"],"sequence": number | null,"skill": Database["public"]['Enums']["skill"],"slug": string,"status": Database["public"]['Enums']["content_status"],"title_ko": string,"title_vi": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_run_id"?: string | null,"body": NonNullable<Json>,"created_at"?: string,"id"?: string,"level": Database["public"]['Enums']["topik_level"],"origin"?: Database["public"]['Enums']["content_origin"],"sequence"?: number | null,"skill": Database["public"]['Enums']["skill"],"slug": string,"status"?: Database["public"]['Enums']["content_status"],"title_ko": string,"title_vi": string,"updated_at"?: string
                  }
                  Update: {
                    "agent_run_id"?: string | null,"body"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"level"?: Database["public"]['Enums']["topik_level"],"origin"?: Database["public"]['Enums']["content_origin"],"sequence"?: number | null,"skill"?: Database["public"]['Enums']["skill"],"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"title_ko"?: string,"title_vi"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lessons_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    }
                  ]
                },"mock_test_items": {
                  Row: {
                    "exercise_id": string,"id": string,"mock_test_id": string,"points": number,"position": number,"section": Database["public"]['Enums']["skill"]
                  }
                  ComputedFields: never
                  Insert: {
                    "exercise_id": string,"id"?: string,"mock_test_id": string,"points": number,"position": number,"section": Database["public"]['Enums']["skill"]
                  }
                  Update: {
                    "exercise_id"?: string,"id"?: string,"mock_test_id"?: string,"points"?: number,"position"?: number,"section"?: Database["public"]['Enums']["skill"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "mock_test_items_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mock_test_items_mock_test_id_fkey"
      columns: ["mock_test_id"]
isOneToOne: false
      referencedRelation: "mock_tests"
      referencedColumns: ["id"]
    }
                  ]
                },"mock_tests": {
                  Row: {
                    "created_at": string,"format": Database["public"]['Enums']["exam_format"],"id": string,"kind": string,"origin": Database["public"]['Enums']["content_origin"],"sections": NonNullable<Json>,"source_reference": string | null,"status": Database["public"]['Enums']["content_status"],"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"format"?: Database["public"]['Enums']["exam_format"],"id"?: string,"kind": string,"origin": Database["public"]['Enums']["content_origin"],"sections": NonNullable<Json>,"source_reference"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"title": string
                  }
                  Update: {
                    "created_at"?: string,"format"?: Database["public"]['Enums']["exam_format"],"id"?: string,"kind"?: string,"origin"?: Database["public"]['Enums']["content_origin"],"sections"?: NonNullable<Json>,"source_reference"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"dedupe_key": string | null,"id": string,"kind": string,"link": string | null,"pushed_at": string | null,"read_at": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"kind": string,"link"?: string | null,"pushed_at"?: string | null,"read_at"?: string | null,"title": string,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"kind"?: string,"link"?: string | null,"pushed_at"?: string | null,"read_at"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "ai_monthly_cap_usd": number,"ai_provider_overrides": NonNullable<Json>,"created_at": string,"current_level": Database["public"]['Enums']["topik_level"],"daily_minutes": number,"display_name": string | null,"exam_format": Database["public"]['Enums']["exam_format"],"id": string,"onboarded_at": string | null,"reminder_time": string,"role": Database["public"]['Enums']["user_role"],"timezone": string,"ui_locale": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_monthly_cap_usd"?: number,"ai_provider_overrides"?: NonNullable<Json>,"created_at"?: string,"current_level"?: Database["public"]['Enums']["topik_level"],"daily_minutes"?: number,"display_name"?: string | null,"exam_format"?: Database["public"]['Enums']["exam_format"],"id": string,"onboarded_at"?: string | null,"reminder_time"?: string,"role"?: Database["public"]['Enums']["user_role"],"timezone"?: string,"ui_locale"?: string,"updated_at"?: string
                  }
                  Update: {
                    "ai_monthly_cap_usd"?: number,"ai_provider_overrides"?: NonNullable<Json>,"created_at"?: string,"current_level"?: Database["public"]['Enums']["topik_level"],"daily_minutes"?: number,"display_name"?: string | null,"exam_format"?: Database["public"]['Enums']["exam_format"],"id"?: string,"onboarded_at"?: string | null,"reminder_time"?: string,"role"?: Database["public"]['Enums']["user_role"],"timezone"?: string,"ui_locale"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"progress_snapshots": {
                  Row: {
                    "accuracy_by_skill": NonNullable<Json>,"agent_run_id": string | null,"created_at": string,"grammar_known": number | null,"id": string,"minutes_by_skill": NonNullable<Json>,"period": string,"period_start": string,"predicted_score": Json | null,"streak_days": number | null,"summary_vi": string | null,"user_id": string,"words_known": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accuracy_by_skill": NonNullable<Json>,"agent_run_id"?: string | null,"created_at"?: string,"grammar_known"?: number | null,"id"?: string,"minutes_by_skill": NonNullable<Json>,"period": string,"period_start": string,"predicted_score"?: Json | null,"streak_days"?: number | null,"summary_vi"?: string | null,"user_id": string,"words_known"?: number | null
                  }
                  Update: {
                    "accuracy_by_skill"?: NonNullable<Json>,"agent_run_id"?: string | null,"created_at"?: string,"grammar_known"?: number | null,"id"?: string,"minutes_by_skill"?: NonNullable<Json>,"period"?: string,"period_start"?: string,"predicted_score"?: Json | null,"streak_days"?: number | null,"summary_vi"?: string | null,"user_id"?: string,"words_known"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "progress_snapshots_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "progress_snapshots_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"user_agent": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"user_agent"?: string | null,"user_id": string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reading_passages": {
                  Row: {
                    "agent_run_id": string | null,"created_at": string,"id": string,"level": Database["public"]['Enums']["topik_level"],"origin": Database["public"]['Enums']["content_origin"],"rights_status": Database["public"]['Enums']["rights_status"],"source_name": string | null,"status": Database["public"]['Enums']["content_status"],"text_ko": string,"title": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_run_id"?: string | null,"created_at"?: string,"id"?: string,"level": Database["public"]['Enums']["topik_level"],"origin": Database["public"]['Enums']["content_origin"],"rights_status"?: Database["public"]['Enums']["rights_status"],"source_name"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"text_ko": string,"title"?: string | null
                  }
                  Update: {
                    "agent_run_id"?: string | null,"created_at"?: string,"id"?: string,"level"?: Database["public"]['Enums']["topik_level"],"origin"?: Database["public"]['Enums']["content_origin"],"rights_status"?: Database["public"]['Enums']["rights_status"],"source_name"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"text_ko"?: string,"title"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reading_passages_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    }
                  ]
                },"study_plans": {
                  Row: {
                    "agent_run_id": string | null,"created_at": string,"daily_split": NonNullable<Json>,"goal_id": string,"id": string,"is_active": boolean,"start_date": string,"updated_at": string,"user_id": string,"version": number,"weeks": number
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_run_id"?: string | null,"created_at"?: string,"daily_split": NonNullable<Json>,"goal_id": string,"id"?: string,"is_active"?: boolean,"start_date": string,"updated_at"?: string,"user_id": string,"version"?: number,"weeks"?: number
                  }
                  Update: {
                    "agent_run_id"?: string | null,"created_at"?: string,"daily_split"?: NonNullable<Json>,"goal_id"?: string,"id"?: string,"is_active"?: boolean,"start_date"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number,"weeks"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "study_plans_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_plans_goal_id_fkey"
      columns: ["goal_id"]
isOneToOne: false
      referencedRelation: "learning_goals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_plans_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"study_sessions": {
                  Row: {
                    "active_seconds": number,"daily_task_id": string | null,"ended_at": string | null,"id": string,"skill": Database["public"]['Enums']["skill"],"started_at": string,"summary": Json | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_seconds"?: number,"daily_task_id"?: string | null,"ended_at"?: string | null,"id"?: string,"skill": Database["public"]['Enums']["skill"],"started_at"?: string,"summary"?: Json | null,"user_id": string
                  }
                  Update: {
                    "active_seconds"?: number,"daily_task_id"?: string | null,"ended_at"?: string | null,"id"?: string,"skill"?: Database["public"]['Enums']["skill"],"started_at"?: string,"summary"?: Json | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "study_sessions_daily_task_id_fkey"
      columns: ["daily_task_id"]
isOneToOne: false
      referencedRelation: "daily_tasks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_sessions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"study_weeks": {
                  Row: {
                    "focus_notes": string | null,"id": string,"phase": string,"plan_id": string,"start_date": string,"targets": NonNullable<Json>,"theme": string | null,"user_id": string,"week_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "focus_notes"?: string | null,"id"?: string,"phase": string,"plan_id": string,"start_date": string,"targets": NonNullable<Json>,"theme"?: string | null,"user_id": string,"week_number": number
                  }
                  Update: {
                    "focus_notes"?: string | null,"id"?: string,"phase"?: string,"plan_id"?: string,"start_date"?: string,"targets"?: NonNullable<Json>,"theme"?: string | null,"user_id"?: string,"week_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "study_weeks_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "study_plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_weeks_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"syllabus_weeks": {
                  Row: {
                    "focus_notes": string | null,"level_target": Database["public"]['Enums']["topik_level"],"phase": string,"targets": NonNullable<Json>,"theme_en": string,"theme_vi": string,"week_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "focus_notes"?: string | null,"level_target": Database["public"]['Enums']["topik_level"],"phase": string,"targets": NonNullable<Json>,"theme_en": string,"theme_vi": string,"week_number": number
                  }
                  Update: {
                    "focus_notes"?: string | null,"level_target"?: Database["public"]['Enums']["topik_level"],"phase"?: string,"targets"?: NonNullable<Json>,"theme_en"?: string,"theme_vi"?: string,"week_number"?: number
                  }
                  Relationships: [
                    
                  ]
                },"test_answers": {
                  Row: {
                    "answered_at": string,"attempt_id": string,"id": string,"is_correct": boolean | null,"item_id": string,"response": Json | null,"score": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answered_at"?: string,"attempt_id": string,"id"?: string,"is_correct"?: boolean | null,"item_id": string,"response"?: Json | null,"score"?: number | null,"user_id": string
                  }
                  Update: {
                    "answered_at"?: string,"attempt_id"?: string,"id"?: string,"is_correct"?: boolean | null,"item_id"?: string,"response"?: Json | null,"score"?: number | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "test_answers_attempt_id_fkey"
      columns: ["attempt_id"]
isOneToOne: false
      referencedRelation: "test_attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "test_answers_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "mock_test_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "test_answers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"test_attempts": {
                  Row: {
                    "agent_run_id": string | null,"analysis": Json | null,"deadline_at": string,"estimated_level": Database["public"]['Enums']["topik_level"] | null,"id": string,"mock_test_id": string,"score_listening": number | null,"score_reading": number | null,"score_total": number | null,"score_writing": number | null,"started_at": string,"status": Database["public"]['Enums']["attempt_status"],"submitted_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_run_id"?: string | null,"analysis"?: Json | null,"deadline_at": string,"estimated_level"?: Database["public"]['Enums']["topik_level"] | null,"id"?: string,"mock_test_id": string,"score_listening"?: number | null,"score_reading"?: number | null,"score_total"?: number | null,"score_writing"?: number | null,"started_at"?: string,"status"?: Database["public"]['Enums']["attempt_status"],"submitted_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "agent_run_id"?: string | null,"analysis"?: Json | null,"deadline_at"?: string,"estimated_level"?: Database["public"]['Enums']["topik_level"] | null,"id"?: string,"mock_test_id"?: string,"score_listening"?: number | null,"score_reading"?: number | null,"score_total"?: number | null,"score_writing"?: number | null,"started_at"?: string,"status"?: Database["public"]['Enums']["attempt_status"],"submitted_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "test_attempts_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "test_attempts_mock_test_id_fkey"
      columns: ["mock_test_id"]
isOneToOne: false
      referencedRelation: "mock_tests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "test_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"vocabulary": {
                  Row: {
                    "agent_run_id": string | null,"created_at": string,"examples": NonNullable<Json>,"frequency_rank": number | null,"hanja": string | null,"id": string,"level": Database["public"]['Enums']["topik_level"],"meaning_en": string | null,"meaning_vi": string,"origin": Database["public"]['Enums']["content_origin"],"pos": string | null,"status": Database["public"]['Enums']["content_status"],"tags": (string)[],"updated_at": string,"word": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_run_id"?: string | null,"created_at"?: string,"examples"?: NonNullable<Json>,"frequency_rank"?: number | null,"hanja"?: string | null,"id"?: string,"level": Database["public"]['Enums']["topik_level"],"meaning_en"?: string | null,"meaning_vi": string,"origin"?: Database["public"]['Enums']["content_origin"],"pos"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"tags"?: (string)[],"updated_at"?: string,"word": string
                  }
                  Update: {
                    "agent_run_id"?: string | null,"created_at"?: string,"examples"?: NonNullable<Json>,"frequency_rank"?: number | null,"hanja"?: string | null,"id"?: string,"level"?: Database["public"]['Enums']["topik_level"],"meaning_en"?: string | null,"meaning_vi"?: string,"origin"?: Database["public"]['Enums']["content_origin"],"pos"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"tags"?: (string)[],"updated_at"?: string,"word"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vocabulary_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    }
                  ]
                },"vocabulary_cards": {
                  Row: {
                    "difficulty": number,"due_at": string,"grammar_id": string | null,"id": string,"lapses": number,"last_review_at": string | null,"reps": number,"stability": number,"state": number,"suspended": boolean,"user_id": string,"vocabulary_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "difficulty"?: number,"due_at"?: string,"grammar_id"?: string | null,"id"?: string,"lapses"?: number,"last_review_at"?: string | null,"reps"?: number,"stability"?: number,"state"?: number,"suspended"?: boolean,"user_id": string,"vocabulary_id"?: string | null
                  }
                  Update: {
                    "difficulty"?: number,"due_at"?: string,"grammar_id"?: string | null,"id"?: string,"lapses"?: number,"last_review_at"?: string | null,"reps"?: number,"stability"?: number,"state"?: number,"suspended"?: boolean,"user_id"?: string,"vocabulary_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "vocabulary_cards_grammar_id_fkey"
      columns: ["grammar_id"]
isOneToOne: false
      referencedRelation: "grammar_points"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vocabulary_cards_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vocabulary_cards_vocabulary_id_fkey"
      columns: ["vocabulary_id"]
isOneToOne: false
      referencedRelation: "vocabulary"
      referencedColumns: ["id"]
    }
                  ]
                },"vocabulary_reviews": {
                  Row: {
                    "card_id": string,"elapsed_days": number | null,"id": string,"rating": number,"review_mode": string,"reviewed_at": string,"scheduled_days": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "card_id": string,"elapsed_days"?: number | null,"id"?: string,"rating": number,"review_mode"?: string,"reviewed_at"?: string,"scheduled_days"?: number | null,"user_id": string
                  }
                  Update: {
                    "card_id"?: string,"elapsed_days"?: number | null,"id"?: string,"rating"?: number,"review_mode"?: string,"reviewed_at"?: string,"scheduled_days"?: number | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vocabulary_reviews_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "vocabulary_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vocabulary_reviews_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"writing_feedback": {
                  Row: {
                    "agent_run_id": string,"confidence": number | null,"corrections": NonNullable<Json>,"created_at": string,"id": string,"max_score": number,"model_answer": string | null,"rubric": NonNullable<Json>,"score": number,"submission_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_run_id": string,"confidence"?: number | null,"corrections": NonNullable<Json>,"created_at"?: string,"id"?: string,"max_score": number,"model_answer"?: string | null,"rubric": NonNullable<Json>,"score": number,"submission_id": string,"user_id": string
                  }
                  Update: {
                    "agent_run_id"?: string,"confidence"?: number | null,"corrections"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"max_score"?: number,"model_answer"?: string | null,"rubric"?: NonNullable<Json>,"score"?: number,"submission_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "writing_feedback_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "writing_feedback_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: true
      referencedRelation: "writing_submissions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "writing_feedback_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"writing_submissions": {
                  Row: {
                    "agent_run_id": string | null,"char_count": number,"created_at": string,"exercise_id": string | null,"id": string,"prompt_snapshot": NonNullable<Json>,"question_type": Database["public"]['Enums']["exercise_type"],"status": Database["public"]['Enums']["job_status"],"test_attempt_id": string | null,"text_ko": string,"time_spent_sec": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_run_id"?: string | null,"char_count": number,"created_at"?: string,"exercise_id"?: string | null,"id"?: string,"prompt_snapshot": NonNullable<Json>,"question_type": Database["public"]['Enums']["exercise_type"],"status"?: Database["public"]['Enums']["job_status"],"test_attempt_id"?: string | null,"text_ko": string,"time_spent_sec"?: number | null,"user_id": string
                  }
                  Update: {
                    "agent_run_id"?: string | null,"char_count"?: number,"created_at"?: string,"exercise_id"?: string | null,"id"?: string,"prompt_snapshot"?: NonNullable<Json>,"question_type"?: Database["public"]['Enums']["exercise_type"],"status"?: Database["public"]['Enums']["job_status"],"test_attempt_id"?: string | null,"text_ko"?: string,"time_spent_sec"?: number | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "writing_submissions_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "writing_submissions_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "writing_submissions_test_attempt_fk"
      columns: ["test_attempt_id"]
isOneToOne: false
      referencedRelation: "test_attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "writing_submissions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "dispatch_cron":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           }
          }
          Enums: {
            "ai_provider": "api"|"manual","attempt_status": "in_progress"|"submitted"|"graded"|"abandoned","content_origin": "curated"|"official"|"ai_generated","content_status": "draft"|"in_review"|"published"|"archived","exam_format": "ibt"|"pbt","exercise_type": "mcq"|"fill_blank"|"ordering"|"short_answer"|"word_insertion"|"sentence_insertion"|"drag_drop"|"writing_51_52"|"writing_53"|"writing_54"|"writing_ibt_short"|"writing_ibt_essay"|"typing_drill","job_status": "queued"|"running"|"awaiting_manual"|"succeeded"|"failed"|"invalid_output","rights_status": "unknown"|"personal_use"|"licensed"|"public_domain"|"prohibited","skill": "vocabulary"|"grammar"|"listening"|"reading"|"writing"|"review","task_status": "pending"|"in_progress"|"done"|"skipped","topik_level": "topik1_1"|"topik1_2"|"topik2_3"|"topik2_4"|"topik2_5"|"topik2_6","user_role": "learner"|"admin"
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
  "public": {
          Enums: {
            "ai_provider": ["api", "manual"],"attempt_status": ["in_progress", "submitted", "graded", "abandoned"],"content_origin": ["curated", "official", "ai_generated"],"content_status": ["draft", "in_review", "published", "archived"],"exam_format": ["ibt", "pbt"],"exercise_type": ["mcq", "fill_blank", "ordering", "short_answer", "word_insertion", "sentence_insertion", "drag_drop", "writing_51_52", "writing_53", "writing_54", "writing_ibt_short", "writing_ibt_essay", "typing_drill"],"job_status": ["queued", "running", "awaiting_manual", "succeeded", "failed", "invalid_output"],"rights_status": ["unknown", "personal_use", "licensed", "public_domain", "prohibited"],"skill": ["vocabulary", "grammar", "listening", "reading", "writing", "review"],"task_status": ["pending", "in_progress", "done", "skipped"],"topik_level": ["topik1_1", "topik1_2", "topik2_3", "topik2_4", "topik2_5", "topik2_6"],"user_role": ["learner", "admin"]
          }
        }
} as const
