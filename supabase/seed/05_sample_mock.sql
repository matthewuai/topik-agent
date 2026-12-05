-- Small sample mock test built from the hand-written sample items (NOT official TOPIK items).
-- Real mock tests are assembled in /admin/mock-tests from content you are allowed to use.
insert into public.exercises (id, type, skill, level, prompt, points, origin, status) values
  ('00000000-0000-4000-8000-000000000304', 'writing_51_52', 'writing', 'topik1_2',
   '{"text":"다음을 읽고 ㉠에 들어갈 말을 한 문장으로 쓰십시오.\n\n저는 주말마다 도서관에 갑니다. 도서관은 조용해서 ( ㉠ ). 그래서 저는 도서관을 좋아합니다."}',
   10, 'curated', 'published')
on conflict (id) do nothing;

insert into public.mock_tests (id, title, kind, format, sections, origin, source_reference, status) values
  ('00000000-0000-4000-8000-000000000401', 'Bài thi thử mẫu (mini)', 'mini', 'ibt',
   '[{"skill":"reading","minutes":5},{"skill":"writing","minutes":10}]', 'curated', 'Sample written for this app', 'published')
on conflict (id) do nothing;

insert into public.mock_test_items (mock_test_id, exercise_id, section, position, points) values
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000301', 'reading', 1, 2),
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000302', 'reading', 2, 2),
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000304', 'writing', 1, 10)
on conflict (mock_test_id, section, position) do nothing;
