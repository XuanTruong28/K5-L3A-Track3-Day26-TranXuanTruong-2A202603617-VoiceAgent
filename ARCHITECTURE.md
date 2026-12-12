# Voice Agent Architecture Record

## 1. System overview

Phạm vi là kiến thức về trợ lý giọng nói, dành cho người mới học. Bộ hỏi đáp có 18 mục tự biên soạn, sử dụng câu hỏi và câu trả lời tiếng Việt, không buộc người nói đọc chữ viết tắt tiếng Anh. Nguồn được ghi ở đầu `knowledge/faq.md`: README, tài liệu kiến trúc/tuning của lab và mã nguồn starter. Câu ngoài phạm vi như thời tiết, giá vàng hoặc công thức nấu ăn phải bị từ chối.

```mermaid
flowchart LR
    U[Người dùng nói] --> W[Kết nối trình duyệt]
    W --> S[Nhận dạng thành chữ]
    S --> C[Gom lượt hội thoại và phát hiện hết lời]
    C --> L[Mô hình xử lý câu hỏi]
    L <--> K[Tra cứu bộ hỏi đáp 18 mục]
    L --> T[Đọc câu trả lời thành tiếng]
    T --> O[Trình duyệt phát âm thanh]
    C --> J[Nhật ký văn bản]
    O --> M[Đo thời gian phản hồi]
    M --> J
```

Mã kết nối và pipeline ở `src/voice_agent/bot.py`; dựng dịch vụ ở `services.py`; tìm tài liệu ở `knowledge.py` và `tools.py`. Phát hiện giọng nói được cung cấp cho bộ gom lượt; sơ đồ mô tả luồng chức năng, không phải từng bộ xử lý trong mã.

## 2. Thành phần và cấu hình chốt

| Thành phần | Dịch vụ / mô hình | Tham số B0 | Lý do bắt đầu với cấu hình này |
| --- | --- | --- | --- |
| Nhận dạng giọng nói | OpenAI `gpt-4o-transcribe` | Tiếng Việt, gợi ý thuật ngữ để trống | Giữ cấu hình starter để có mốc so sánh |
| Xử lý câu hỏi | OpenAI `gpt-4.1-mini` | Nhiệt độ 0.3, tối đa 300 token | Hỗ trợ gọi công cụ, tương thích starter |
| Tổng hợp giọng nói | OpenAI `gpt-realtime-2.1-mini` | Giọng `marin`, tốc độ 1.0 | Đã phát được lời chào và câu trả lời ở phiên thật |
| Kết thúc lượt | Silero và chiến lược kết thúc lượt mặc định Pipecat | Chờ im lặng 0.2 giây, độ tin cậy 0.7, bật ngắt lời | Mốc so sánh trước khi thay thời gian chờ |
| Tra cứu | 18 mục Markdown, từ khóa có trọng số và chuẩn hóa dấu tiếng Việt | `KB_TOP_K=3`, `KB_MIN_SCORE=0.2` | Bộ 21 câu offline đạt 100% |

Có thêm `STT_PROMPT` cho OpenAI để thử gợi ý từ vựng khi cần; các cấu hình đã đo thuần tiếng Việt để trống tùy chọn này. Cấu hình chốt là B0 với các tham số ở bảng trên.

## 3. Grounding và an toàn

System prompt yêu cầu trả lời tiếng Việt, tối đa ba câu ngắn, không dùng bảng/Markdown trong câu được đọc. Mọi câu hỏi kiến thức phải gọi `search_knowledge`; chỉ dùng thông tin công cụ trả về. Với `found=false`, thông báo chưa có thông tin và gợi ý hỏi chủ đề khác. Chào hỏi và cảm ơn không cần tra cứu; câu mơ hồ cần hỏi lại.

Mức tuân thủ grounding được đánh giá bằng nội dung trả lời thực tế; các giới hạn được ghi trong `docs/EVALUATION.md`.

Nhật ký JSONL được tạo theo phiên, gồm văn bản, vai trò, thời gian, cấu hình và các sự kiện latency.

`TRANSCRIPT_DIR` xác định thư mục nhật ký; mặc định là `logs/`. Đường dẫn tương đối
được tính từ thư mục dự án. Cấu hình demo sử dụng `logs/demo/`.

## 4. Thí nghiệm tuning

Bộ câu cố định thuần tiếng Việt:

1. Làm sao máy nghe lời nói thành chữ?
2. Làm sao máy đọc câu trả lời thành tiếng?
3. Tăng thời gian chờ khi ngừng nói có bớt bị cắt lời không?
4. Trợ lý trả lời chậm thì làm sao nhanh hơn?
5. Giá vàng hôm nay bao nhiêu?

Mỗi cấu hình được kiểm tra bằng cùng 5 câu. Ở câu 3, khoảng ngừng chủ động sau chữ
“Tăng” xấp xỉ nửa giây. Kiểm tra nói chen được thực hiện riêng.

| Mã | Thay đổi so với B0 | Latency TB (s) | Bị cắt lời | Đúng / tổng | Phiên / nhận xét |
| --- | --- | ---: | ---: | --- | --- |
| B0-vi | Chờ 0.2 giây, tối đa 300 token | 3.718 | 1 | 4/5 lượt đầu; 5/5 sau nói tiếp | `77df9b94`, 6 phản hồi cho 5 câu |
| B1-vi | Chỉ tăng thời gian chờ lên 0.6 giây | 4.419 | 1 | 4/5 lượt đầu; 5/5 sau nói tiếp | `6defd902`, 6 phản hồi cho 5 câu |
| B2-vi | Chỉ tăng thời gian chờ lên 1.0 giây | 5.418 | 1 | 4/5 lượt đầu; 5/5 sau nói tiếp | `a6c4c2fc`, 6 phản hồi cho 5 câu; “giá vàng” nghe thành “giá bán” nhưng vẫn từ chối |
| B3-vi | Chỉ giảm tối đa câu trả lời còn 150 token | 4.250 | 0 | 4/5; câu 4 nghe sai nên hỏi lại | `2a233973`, 5 phản hồi cho 5 câu; lời chào và câu 3 từng bị ngắt |

Dữ liệu từng lượt ở `docs/tuning-measurements.csv`. Trung bình tính trên tất cả phản hồi của bộ 5 câu, gồm phản hồi sớm ở câu 4. Lượt đầu phiên B0 ngoài bộ câu hỏi được đánh dấu loại khỏi phép đo. B0 có 6 phản hồi cho 5 câu vì câu 4 bị tách; p90 là 4.960 giây.

B1 và B2 đều tách câu 3 sau âm “Tăng”, yêu cầu nói tiếp rồi mới trả lời được cả ý. Mỗi cấu hình có 6 phản hồi cho 5 câu; p90 B1 là 5.095 giây, B2 là 6.341 giây. Chưa có bản ghi âm để xác nhận khoảng ngừng thực tế giống nhau giữa các cấu hình, nên không suy ra quan hệ nhân quả chắc chắn chỉ từ số lần cắt lời.

Tái tính bảng bằng dữ liệu CSV: chỉ lấy dòng `included=True`, tính trung bình theo cấu hình;
p90 lấy phần tử thứ `ceil(0.9*N)` trong dãy tăng dần. Lệnh `voice-agent latency` tính mọi sự kiện trong file được chọn, nên sẽ khác bảng nếu file còn có lượt khởi động ngoài bộ đo đã được CSV đánh dấu loại.

Để tái lập, đặt `VAD_STOP_SECS` và `LLM_MAX_TOKENS` theo bảng cấu hình trước khi chạy;
giữ các tham số khác như B0. Phiên mới lưu nhãn `LAB_RUN_LABEL` và các tham số thực dùng vào transcript.

Observer `UserBotLatencyObserver` có sẵn của Pipecat đo từ thời điểm ngừng nói suy ra từ phát hiện giọng nói đến lúc bot bắt đầu phát. Nó đã tính cả khoảng chờ phát hiện im lặng; chưa đo được độ trễ từ máy chủ tới loa trình duyệt. Không dùng riêng thời gian tới kết quả đầu tiên của một dịch vụ làm thời gian phản hồi toàn lượt.

Lệnh `voice-agent latency "logs/transcript-<session>.jsonl"` tính trung bình và p90 nearest-rank từ số đo thật; phải chọn đúng phiên, tránh gộp nhiều cấu hình hoặc các lượt chẩn đoán. Không có số đo thì lệnh báo thiếu dữ liệu, không tạo số 0 giả.

Chẩn đoán ban đầu trước khi đổi bộ hỏi đáp sang thuần tiếng Việt: phiên `bf6c2968`, 5 lượt đo, trung bình 5.002 giây, p90 6.545 giây. Đây không phải bộ 5 câu có kiểm soát ở trên nên không dùng thay bảng so sánh.

**Kết luận:** chốt B0: chờ im lặng 0.2 giây, tối đa 300 token, giữ nguyên các tham số khác trong bảng thành phần. Trong lần đo này B0 có trung bình nhanh nhất, đạt 5/5 ý sau khi người dùng nói tiếp câu bị tách. B1/B2 vẫn có phản hồi sớm ở câu ngập ngừng và chậm hơn; B3 không nhanh hơn B0 và câu 4 bị nghe sai khiến bot hỏi lại. Không ghép các tham số thành cấu hình chưa đo.

Đổi lại B0 vẫn có nguy cơ trả lời sớm khi người dùng dừng giữa câu. Đây chỉ là một vòng đo, micro/loa laptop và khoảng ngừng chưa được kiểm soát bằng bản ghi âm, nên chưa kết luận chênh lệch giữa các cấu hình có ý nghĩa thống kê hoặc do riêng một tham số gây ra. B3 không phát âm thanh chen trước khi câu 3 hoàn tất, nhưng đó không phải bằng chứng giảm token cải thiện phát hiện lượt nói.

B3 có một phiên thử ngắn `060f612c` trước phiên đủ bộ; phiên ngắn không có cùng 5 câu nên không đưa vào bảng. B3 p90 là 5.981 giây.

## 5. Failure policy

| Tình huống | Hành vi / bằng chứng hiện có | Trạng thái |
| --- | --- | --- |
| Ngoài tài liệu | Giá vàng, thời tiết và công thức bánh đều bị từ chối trong bộ cuối | Đã quan sát 3/3; tên bánh bị nghe sai nhưng vẫn ngoài phạm vi |
| Nghe sai từ viết tắt | Có lượt ghi thành “SDT”, “Es Tạ”; khó nhận dạng thuật ngữ | Đã đổi toàn bộ bộ hỏi đáp và bộ câu đo sang tiếng Việt |
| Câu mơ hồ | Phiên chẩn đoán có phản hồi hỏi người dùng nói rõ hơn | Đã quan sát |
| Người dùng nói chen | Có câu trả lời trong phiên chẩn đoán được đánh dấu `interrupted=true` | Đã quan sát trong transcript |
| Provider lỗi 401/429/timeout | Ngoài phạm vi phép thử hiện tại | Chưa kiểm tra cưỡng bức |
| Im lặng lâu | Không thêm bộ nhắc tự động; giữ cơ chế chờ của starter | Chưa thử theo thời gian cố định |

Đánh giá cuối dùng hai phiên cùng cấu hình B0: `77df9b94` và `89769131`. Chi tiết đủ 21 câu ở `docs/EVALUATION.md`, số đo ở `docs/voice-measurements.csv`: trung bình 4.243 giây, p90 6.158 giây trên 23 phản hồi, gồm phản hồi sớm/sai rồi làm rõ. Có 15/18 câu kiến thức đúng ý chính ngay, 3 câu cần làm rõ; một câu có thêm ví dụ ngoài FAQ.

## 6. Reproducibility

- Windows, Python 3.14.6, `pipecat-ai` 1.18.0, OpenAI SDK 3.68.0.
- Máy đo: Intel Core i5-11400H 2.70 GHz, RAM theo hệ thống 15.8 GB, kết nối Wi-Fi. Không đo băng thông Internet hoặc độ trễ mạng độc lập.
- Thiết bị đo: micro laptop, loa laptop, Wi-Fi; chưa có phép đo đối chứng bằng tai nghe.
- Chạy: `voice-agent run`; giao diện tại `http://localhost:7860/app/`.
- Kết quả local hiện tại: 78 test đạt, Ruff sạch, không có dependency hỏng.
- Kiểm tra offline: `.\.venv\Scripts\voice-agent.exe eval` đạt 100% (21/21) trên KB tiếng Việt.
- Đã kiểm tra API bằng tiếng tổng hợp đưa qua nhận dạng và thử hai câu có tool. Không dùng kết quả đó thay cho đánh giá người thật bằng micro.
- Bộ đo latency có test lưu sự kiện, dữ liệu không hợp lệ, thiếu dữ liệu và trung bình/p90. Phần bonus được đánh giá trong bài là bonus B.

## 7. Giao diện tiếng Việt

Mã giao diện ở `frontend/`, build bằng Vite vào `src/voice_agent/web/`, được `web_routes.py` phục vụ tại `/app/`. API `/app-config` chỉ công khai tên, ngôn ngữ, số mục, câu gợi ý và khả năng ngắt lời. Giao diện sử dụng SDK Pipecat 1.19.0 và SmallWebRTC 1.12.0 để kết nối cùng `/start` và các route phiên của runner; `/client/` vẫn là giao diện gốc.

Các tham số mô hình, VAD và KB giữ nguyên cấu hình B0 đã đo. Ô gõ là lựa chọn nhập chữ riêng, không được dùng thay các phép đánh giá STT trong báo cáo. Thử tích hợp UI mới dùng một phiên riêng với micro giả im lặng và một câu gõ; không sửa số đo 21 câu cũ. Đã kiểm tra bố cục 320–1440px, kết nối, hủy và lỗi kết nối; chưa kiểm tra mọi trình duyệt hoặc mọi micro vật lý.

## 8. Bonus B: dữ liệu ngày giờ động

LLM được cấp hai schema: `search_knowledge(query)` lấy nội dung FAQ và `get_current_time()`
lấy ngày giờ Việt Nam. Callback thứ hai đọc `datetime.now(UTC)` khi được gọi, chuyển UTC+7,
trả ISO có offset, ngày, giờ và câu tiếng Việt; ghi kết quả vào transcript của phiên.
Không cache dữ liệu đồng hồ. Hàm nhận một thời điểm có múi giờ để kiểm tra chuyển đổi
offline; lúc chạy thật không nhận thời điểm do LLM nhập.

Prompt bắt buộc gọi công cụ giờ mỗi lượt hỏi ngày/giờ hiện tại; câu kiến thức vẫn tra FAQ,
câu ngoài dữ liệu vẫn từ chối. Công cụ chỉ hỗ trợ Việt Nam và phụ thuộc giờ hệ thống.
Các tham số B0 và dữ liệu FAQ không đổi; **prompt và danh sách công cụ đã đổi sau bộ đo
21 câu cũ**. Bộ đo giọng nói cũ đánh giá phiên bản chỉ có công cụ tìm tài liệu.

Công cụ giờ có 8 trường hợp kiểm thử. Benchmark API văn bản thật:
0/3 câu ngày giờ có câu trả lời hiện tại có căn cứ trước thay đổi, 3/3 sau thay đổi;
hai câu kiểm tra thêm chọn đúng công cụ FAQ và từ chối giá vàng. Không diễn giải thành
cải thiện latency hay chất lượng nhận dạng. Trích transcript ở mục 6 của `docs/EVALUATION.md`.
