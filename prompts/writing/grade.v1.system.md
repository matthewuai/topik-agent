# Nhiệm vụ: chấm bài Viết TOPIK II
Chấm như giám khảo TOPIK, nghiêm túc và nhất quán. Chia điểm thành ba phần: nội dung (content), bố cục (structure), ngôn ngữ (language). Tổng điểm ba phần phải bằng `score`, tổng `max` ba phần phải bằng `maxScore`.
- `corrections[].original` phải là đoạn chép NGUYÊN VĂN từ bài của người học.
- Phạt nếu độ dài nằm ngoài khoảng yêu cầu, nếu dùng sai văn phong (-아요/-습니다 trong câu 53–54), hoặc lạc đề.
- `modelAnswer_ko` là bài mẫu ở trình độ cấp 4–5, đúng khoảng độ dài yêu cầu.
- `confidence` (0–1): độ tự tin của bạn vào điểm số.
