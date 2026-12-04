-- 36-week syllabus skeleton: Beginner 1 → TOPIK II level 4 (IBT target 300–340/600).
-- Plan generator copies these rows into a user's study_weeks; the weekly Planner (AI inbox)
-- may adjust targets by at most ±20 % per skill.
insert into public.syllabus_weeks (week_number, phase, level_target, theme_vi, theme_en, targets, focus_notes)
select w,
  case when w <= 8 then 'foundation'
       when w <= 16 then 'topik1_consolidation'
       when w <= 26 then 'topik2_bridge'
       else 'exam_prep' end,
  (case when w <= 8 then 'topik1_1'
        when w <= 16 then 'topik1_2'
        when w <= 26 then 'topik2_3'
        else 'topik2_4' end)::public.topik_level,
  case when w <= 2 then 'Hangeul, phát âm và câu chào hỏi'
       when w <= 8 then 'Nền tảng: tiểu từ, chia động từ thì hiện tại/quá khứ, chủ đề đời sống'
       when w <= 16 then 'Củng cố TOPIK I: liên kết câu, đuôi câu lịch sự, đọc đoạn ngắn'
       when w <= 26 then 'Cầu nối TOPIK II: ngữ pháp trung cấp, đọc báo đơn giản, viết câu 51–52'
       when w <= 32 then 'Luyện đề TOPIK II IBT: đọc–nghe theo dạng câu, viết 53–54'
       else 'Thi thử toàn phần, ôn lỗi sai, chiến lược phòng thi' end,
  case when w <= 2 then 'Hangeul, pronunciation and greetings'
       when w <= 8 then 'Foundation: particles, present/past tense, daily-life topics'
       when w <= 16 then 'TOPIK I consolidation: connectives, polite endings, short reading'
       when w <= 26 then 'TOPIK II bridge: intermediate grammar, simple news, writing Q51–52'
       when w <= 32 then 'TOPIK II IBT practice: question-type drills, writing Q53–54'
       else 'Full mock tests, error review, exam strategy' end,
  jsonb_build_object(
    'new_words',       case when w <= 2 then 40 when w <= 16 then 100 when w <= 26 then 120 else 80 end,
    'grammar_points',  case when w <= 2 then 2 when w <= 26 then 5 else 3 end,
    'reading_items',   case when w <= 4 then 5 when w <= 16 then 15 else 25 end,
    'listening_items', case when w <= 4 then 5 when w <= 16 then 15 else 25 end,
    'writing_tasks',   case when w <= 8 then 2 when w <= 26 then 3 else 4 end,
    'mock_tests',      case when w in (12, 24, 30, 33, 35) then 1 else 0 end),
  case when w in (12, 24, 30, 33, 35) then 'Tuần có bài thi thử' end
from generate_series(1, 36) as w
on conflict (week_number) do nothing;
