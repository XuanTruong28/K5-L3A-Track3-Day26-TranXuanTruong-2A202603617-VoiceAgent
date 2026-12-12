# Trợ lý giọng nói tiếng Việt

Ứng dụng hỏi đáp bằng giọng nói sử dụng Pipecat, bộ dữ liệu 18 mục FAQ và công cụ
lấy ngày giờ hiện tại tại Việt Nam. Giao diện tiếng Việt được phục vụ tại `/app/`;
giao diện Pipecat gốc tại `/client/`.

## Cài đặt và chạy

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
Copy-Item .env.example .env
```

Cấu hình dịch vụ trong `.env`, sau đó chạy:

```powershell
.\.venv\Scripts\voice-agent.exe run
```

Địa chỉ ứng dụng: http://localhost:7860/app/.

## Thành phần

- Nhận dạng tiếng nói, xử lý câu hỏi và tổng hợp giọng nói qua pipeline Pipecat.
- `search_knowledge`: tra cứu bộ hỏi đáp tiếng Việt.
- `get_current_time`: đọc ngày giờ Việt Nam từ đồng hồ máy chủ.
- Giao diện hiển thị hội thoại, chọn/tắt micro và nhập văn bản dự phòng.
- Transcript JSONL theo phiên; hỗ trợ cấu hình thư mục bằng `TRANSCRIPT_DIR`.
- Lệnh `voice-agent latency` tổng hợp trung bình và p90 từ transcript.

## Kiểm tra

```powershell
.\.venv\Scripts\ruff.exe check .
.\.venv\Scripts\pytest.exe -q
.\.venv\Scripts\voice-agent.exe eval
.\.venv\Scripts\voice-agent.exe submission-check
```

Kết quả local: 78 test đạt, retrieval 21/21. Workflow quality chạy kiểm tra Python
và retrieval offline khi push hoặc tạo pull request.

## Giao diện

Source ở `frontend/`, bản build ở `src/voice_agent/web/`. Không cần Node để chạy bản build.

```powershell
npm ci --prefix frontend
npm run build --prefix frontend
```

## Tài liệu bài nộp

- [Báo cáo, video demo và khai báo AI](report/README.md).
- [Kiến trúc và tuning](ARCHITECTURE.md).
- [Kết quả đánh giá và bonus B](docs/EVALUATION.md).
