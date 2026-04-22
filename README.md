# Đối Thơ AI (CodeChallenge)

Ứng dụng HTML/CSS/JS cho trò chơi **đối thơ cùng AI**:

- AI đưa ra 1 câu thơ, người chơi nhập câu đối.
- Kiểm tra theo luật: **âm (bằng/trắc), vần cuối, nhịp, cấu trúc dấu câu, số từ**.
- Mỗi lần đối đúng cộng **1 điểm**.
- Sai **2 lần** sẽ dừng bài thi.
- Có bảng xếp hạng realtime (đồng bộ giữa các tab bằng `BroadcastChannel` + `localStorage`).
- Cho phép đặt tên và lưu điểm.
- Giao diện hiện đại nhưng tối giản.

## Chạy dự án

Mở trực tiếp file `index.html` bằng trình duyệt.

> Tuỳ chọn: nhập OpenAI API key để AI sinh câu thơ mới qua API; nếu không nhập sẽ dùng bộ câu mẫu nội bộ.
