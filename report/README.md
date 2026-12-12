# Báo cáo nộp bài

## Người nộp

- Họ tên: Trần Xuân Trường.
- MSSV: 2A202603617.
- Lớp: L3A.
- Hình thức: cá nhân.
- Domain đã chọn: Kiến thức về trợ lý giọng nói, diễn đạt bằng tiếng Việt.

## Sản phẩm

Trợ lý giọng nói tiếng Việt giải đáp kiến thức về trợ lý giọng nói từ bộ dữ liệu
18 mục FAQ. Pipeline sử dụng Pipecat; giao diện tiếng Việt tại `/app/` hỗ trợ hội thoại,
chọn/tắt micro và nhập văn bản. Bonus B bổ sung công cụ lấy ngày giờ hiện tại tại Việt Nam.

## Kết quả

| Nội dung | Kết quả |
| --- | --- |
| Retrieval offline | 21/21 câu, gồm 3 câu ngoài phạm vi |
| Tuning | 4 cấu hình trên cùng 5 câu; chọn B0 |
| Đánh giá giọng nói | 15/18 câu kiến thức đúng ý ngay; 3 câu đúng sau làm rõ |
| Từ chối ngoài phạm vi | 3/3 |
| Grounding | Một câu có ví dụ mở rộng ngoài FAQ |
| Latency trung bình / p90 | 4.243 / 6.158 giây, 23 phản hồi, đo phía máy chủ |
| Bonus B | Câu trả lời ngày giờ có căn cứ: 0/3 trước, 3/3 sau; kiểm thử API văn bản |
| Kiểm thử local | 78 test đạt; Ruff sạch; build giao diện thành công |

Chi tiết phương pháp, tham số và giới hạn tại [ARCHITECTURE.md](../ARCHITECTURE.md)
và [docs/EVALUATION.md](../docs/EVALUATION.md). Bộ đánh giá giọng nói được thực hiện
trước khi bổ sung bonus B; kết quả hai phép thử được trình bày riêng.

## Video demo

Link video: [Voice Agent Demo.mp4 — Google Drive](https://drive.google.com/file/d/1GB0aU_HNwBoNVFi7IVb8sQLQZxHKr24s/view?usp=drive_link)

## Khai báo sử dụng AI

| Công cụ | Dùng cho phần nào |
| --- | --- |
| OpenAI Codex | Đọc đề, lên kế hoạch từng checkpoint; hướng dẫn cài đặt, cấu hình, thử nghiệm bằng micro, tuning và chuẩn bị demo. |
| OpenAI Codex | Hỗ trợ biên soạn dữ liệu FAQ/eval từ tài liệu nguồn; viết và chỉnh sửa code pipeline, đo latency, giao diện, công cụ ngày giờ và test. |
| OpenAI Codex | Chạy kiểm thử, hỗ trợ phân tích log, tổng hợp số liệu thực tế và chỉnh sửa tài liệu báo cáo. |

Các phiên tuning và đánh giá bằng micro, kiểm tra âm thanh và quay video do người thực hiện
trực tiếp tiến hành. Kiểm thử API văn bản và âm thanh tổng hợp được tách khỏi kết quả người
thật. Số liệu báo cáo lấy từ các lần chạy thực tế; các hạn chế được ghi trong phần đánh giá.
