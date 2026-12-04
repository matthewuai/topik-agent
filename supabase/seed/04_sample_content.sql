-- Small hand-written sample for local development (not official TOPIK items).
insert into public.lessons (id, slug, level, skill, title_ko, title_vi, body, sequence, origin, status) values
  ('00000000-0000-4000-8000-000000000101', 'w01-self-introduction', 'topik1_1', 'grammar',
   '자기소개', 'Giới thiệu bản thân',
   '{"blocks":[{"type":"text","vi":"Dùng N은/는 + N이에요/예요 để giới thiệu tên, quốc tịch và nghề nghiệp."},
               {"type":"example","ko":"안녕하세요. 저는 민이에요. 베트남 사람이에요.","vi":"Xin chào. Tôi là Min. Tôi là người Việt Nam."}]}',
   1, 'curated', 'published')
on conflict (slug) do nothing;

insert into public.lesson_grammar (lesson_id, grammar_id)
select '00000000-0000-4000-8000-000000000101', id from public.grammar_points
where slug in ('particle-eun-neun', 'ieyo-yeyo')
on conflict do nothing;

insert into public.reading_passages (id, level, title, text_ko, source_name, origin, rights_status, status) values
  ('00000000-0000-4000-8000-000000000201', 'topik1_1', '민의 하루',
   '저는 민입니다. 베트남 사람입니다. 아침 일곱 시에 일어나요. 그리고 학교에 가요. 학교에서 한국어를 공부해요. 저녁에는 친구하고 같이 밥을 먹어요.',
   'Sample written for this app', 'curated', 'personal_use', 'published')
on conflict (id) do nothing;

insert into public.exercises (id, type, skill, level, lesson_id, passage_id, prompt, answer_key, explanation, points, origin, status) values
  ('00000000-0000-4000-8000-000000000301', 'mcq', 'reading', 'topik1_1', null, '00000000-0000-4000-8000-000000000201',
   '{"stem_ko":"민은 몇 시에 일어나요?","stem_vi":"Min dậy lúc mấy giờ?","options":["여섯 시","일곱 시","여덟 시","아홉 시"]}',
   '{"correct":[1]}', '{"vi":"Câu thứ ba: 아침 일곱 시에 일어나요 → 7 giờ."}', 2, 'curated', 'published'),
  ('00000000-0000-4000-8000-000000000302', 'mcq', 'reading', 'topik1_1', null, '00000000-0000-4000-8000-000000000201',
   '{"stem_ko":"민은 어디에서 한국어를 공부해요?","stem_vi":"Min học tiếng Hàn ở đâu?","options":["집","도서관","학교","회사"]}',
   '{"correct":[2]}', '{"vi":"학교에서 한국어를 공부해요 → ở trường."}', 2, 'curated', 'published'),
  ('00000000-0000-4000-8000-000000000303', 'mcq', 'grammar', 'topik1_1', '00000000-0000-4000-8000-000000000101', null,
   '{"stem_ko":"저( ) 학생이에요.","stem_vi":"Chọn tiểu từ đúng.","options":["는","은","를","이"]}',
   '{"correct":[0]}', '{"vi":"저 kết thúc bằng nguyên âm → dùng 는."}', 2, 'curated', 'published')
on conflict (id) do nothing;
