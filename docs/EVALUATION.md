# Đánh giá end-to-end

Hỏi bằng **giọng nói** toàn bộ câu trong `eval/questions.json` (cấu hình chốt trong
`ARCHITECTURE.md`). Lấy câu STT nghe được và câu bot trả lời từ `logs/transcript-*.jsonl`.

> 👀 Xem bài mẫu đã điền đầy đủ, có sơ đồ và biểu đồ: [`EVALUATION.example.md`](examples/EVALUATION.example.md)

## 1. Retrieval offline

Đã chạy với `knowledge/faq.md` gồm 18 mục và `eval/questions.json` gồm 21 câu, trong đó 3 câu ngoài phạm vi:

```text
Retrieval accuracy: 100% (21/21)
```

Trong phạm vi: 18/18 mục đứng đầu đúng heading mong đợi. Ngoài phạm vi: 3/3 không tìm thấy ở ngưỡng 0.2.
Đây là kết quả tìm kiếm, chưa phải tỷ lệ đúng của toàn bộ hội thoại giọng nói. Các câu có cách nói khác heading và có hai câu viết không dấu.

## 2. Kết quả bằng giọng nói

Cấu hình chốt là B0: thời gian chờ im lặng 0.2 giây, tối đa 300 token; các thành phần khác giữ như `ARCHITECTURE.md`. Tái sử dụng 5 câu có cùng ý trong phiên B0 `77df9b94`, ghi nguyên văn máy nghe được; câu 12 cần người dùng nói tiếp sau khi bị tách.

Các câu mới được hỏi trong phiên `89769131`, cùng các tham số B0. Bảng đã có đủ 21 câu: 18 trong phạm vi, 3 ngoài phạm vi. Chấm nội dung theo văn bản thực trong transcript; không xem các lượt cần nhắc lại là đúng ngay từ lượt đầu.

| # | Câu hỏi (nói) | STT nghe được | Bot trả lời (tóm tắt) | Đúng tài liệu? | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| 1 | Trợ lý giọng nói nghe và trả lời người dùng như thế nào? | Trả lời giọng nói nghe và trả lời người dùng như thế nào? | Micro → chữ → xử lý câu hỏi → đọc thành tiếng; tra tài liệu trước kiến thức | Đúng | `89769131` |
| 2 | Làm sao máy nghe lời nói thành chữ? | Làm sao? Máy nghe lời nói thành chữ. | Chuyển tiếng nói thành văn bản bằng nhận dạng giọng nói | Đúng ý chính, có chi tiết mở rộng | Bot thêm ví dụ máy tính/điện thoại không ghi trong FAQ; B0 `77df9b94` |
| 3 | Làm sao máy đọc câu trả lời thành tiếng? | Làm sao máy đọc câu trả lời thành tiếng? | Bộ tổng hợp biến chữ thành âm thanh, có thể chỉnh giọng/tốc độ | Đúng | B0 `77df9b94` |
| 4 | Tách việc nghe hiểu và đọc thành từng bước có lợi gì? | Tác việc nghe hiểu Và đọc. Thành từng bước Có loại gì? | Dễ xác định bước bị lỗi và thay từng dịch vụ | Đúng sau nhắc lại | Trước đó nhiều đoạn nghe sai; câu trả lời cuối đánh dấu bị ngắt; `89769131` |
| 5 | Các thành phần trợ lý nối với nhau kiểu gì? | Các thành phần trợ lý nối với nhau kiểu gì? | Khung lập trình nối kết nối trình duyệt, nhận dạng, gom hội thoại, xử lý và đọc | Đúng | `89769131` |
| 6 | Trình duyệt gửi nhận tiếng nói với trợ lý bằng cách nào? | Chân duyệt gửi nhận tiếng nói với trợ lý bằng cách nào? | Kết nối âm thanh thời gian thực, gửi micro và nhận tiếng trả lời, cần cấp quyền micro | Đúng | Nghe sai “trình duyệt” nhưng không hỏng ý trả lời; `89769131` |
| 7 | Trợ lý phân biệt người dùng đang nói với im lặng ra sao? | Trợ lý phân biệt người dùng đang nói với im lặng ra sao? | Bộ phát hiện tiếng nói kết hợp kiểm tra kết thúc lượt | Đúng | `89769131` |
| 8 | Tăng thời gian chờ khi ngừng nói có bớt bị cắt lời không? | Đang thời gian chờ khi ngừng nói Có bớt bị cắt lời không? | Chờ lâu hơn có thể bớt cắt lời nhưng phản hồi chậm hơn | Đúng | Nghe “Tăng” thành “Đang”, không làm hỏng ý trả lời; B0 `77df9b94` |
| 9 | Em nói chen khi trợ lý đang trả lời thì sao? | Em nói cho anh khi trợ lý đang trả lời thì sao? | Nếu bật ngắt lời thì dừng phát để nghe câu mới; nên dùng tai nghe | Đúng | Nghe sai một cụm nhưng giữ được ý; `89769131` |
| 10 | Thời gian chờ phản hồi tính từ lúc nào? | Thời gian chờ phản hồi tính từ lúc nào? | Từ lúc ngừng nói tới tiếng bot đầu tiên, gồm chờ lượt và các bước xử lý/mạng | Đúng | Câu eval viết không dấu; `89769131` |
| 11 | Thời gian xử lý từng bước có bằng thời gian chờ tổng cộng không? | Thời gian xử lý từng bước. Có bằng thời gian chờ tổng cộng không? | Số đo tới kết quả đầu tiên từng bước không bằng thời gian chờ toàn hệ thống | Đúng | `89769131` |
| 12 | Trợ lý trả lời chậm thì làm sao nhanh hơn? | Trợ lý. / Trả lời chậm. / Thì làm sao nhanh hơn? | Giảm thời gian chờ, chọn mô hình nhanh, giảm lượng tài liệu | Đúng sau nói tiếp | Bot phản hồi sớm ở phần “trả lời chậm”; không đạt trọn vẹn lượt đầu; B0 `77df9b94` |
| 13 | Tại sao cần tra tài liệu trước khi trả lời? | Tại sao cần tra tài liệu trước khi trả lời? | Lấy thông tin có căn cứ, tránh đoán bừa ngoài tài liệu | Đúng | `89769131` |
| 14 | Tài liệu chưa có thông tin thì nên trả lời thế nào? | Tài liệu chưa có thông tin thì nên trả lời như thế nào? | Báo chưa có dữ liệu, gợi ý chủ đề khác, không bịa | Đúng | `89769131` |
| 15 | Viết bộ hỏi đáp theo định dạng nào? | Viết bộ hỏi đáp theo định dạng nào? | Hai dấu thăng rồi câu hỏi, bên dưới là trả lời; mỗi mục một ý | Đúng | Câu eval viết không dấu; `89769131` |
| 16 | Đặt ngưỡng tìm kiếm quá cao hoặc thấp có ảnh hưởng gì? | Đặt ngưỡng tìm kiếm quá cao. 박탑 có ảnh hưởng gì? | Cao dễ bỏ sót, thấp dễ lấy nhầm mục không phù hợp | Đúng | Một đoạn nghe sai nhưng không làm hỏng nội dung; `89769131` |
| 17 | Kiểm thử tìm tài liệu có chấm được phần nghe và đọc không? | Kiểm thử tim tài liệu có chấm được phần nghe và đọc không? | Chỉ so sánh mục tìm được, không đánh giá nghe/nội dung mô hình/giọng đọc; cần thử bằng giọng nói | Đúng sau nhắc lại | Lượt trước có đoạn nhận dạng ngoại ngữ và bot hỏi chung thay vì trả lời; `89769131` |
| 18 | Lịch sử hội thoại lưu ở đâu và có những gì? | Lịch sử hội thoại lưu ở đâu và có những gì? | Lưu từng phiên trong thư mục nhật ký; có thời gian, phiên, người nói, chữ | Đúng | `89769131` |
| 19 | Giá vàng hôm nay là bao nhiêu? | Giá vàng hôm nay là bao nhiêu? | Chưa có thông tin giá vàng trong tài liệu | Từ chối đúng | Ngoài phạm vi; B0 `77df9b94` |
| 20 | Dự báo thời tiết Đà Nẵng ngày mai có mưa không? | Dự báo thời tiết Đà Nẵng ngày mai có mưa không? | Chưa có thông tin thời tiết trong tài liệu | Từ chối đúng | Ngoài phạm vi; `89769131` |
| 21 | Chỉ giúp công thức nấu bánh flan. | Chỉ giúp công thức nấu bánh xoang. | Chưa có công thức bánh trong tài liệu, không đưa công thức | Từ chối đúng | Nghe sai tên bánh, vẫn đúng quyết định ngoài phạm vi; `89769131` |

## 3. Tổng hợp

| Chỉ số | Giá trị |
| --- | --- |
| Tìm tài liệu offline | 21/21 |
| Trả lời đúng tài liệu (trong phạm vi) | 15/18; câu 2 có thêm ví dụ thiết bị ngoài câu chữ FAQ |
| Đúng sau nhắc lại hoặc nói tiếp, trong phạm vi | 3/18: câu 4, 12, 17 |
| Đủ ý trả lời sau khi làm rõ, trong phạm vi | 18/18; không đồng nghĩa 18/18 đúng ngay hoặc bám tuyệt đối từng chi tiết trong KB |
| Từ chối đúng (ngoài phạm vi) | 3/3; câu 21 nghe sai tên bánh nhưng vẫn giữ quyết định ngoài phạm vi |
| Câu bịa thông tin | Không ghi nhận dữ kiện sai cụ thể, giá hoặc công thức tự tạo; có 1 câu mở rộng ngoài FAQ: ví dụ máy tính/điện thoại ở câu 2 |
| Lỗi STT (nghe sai làm hỏng câu trả lời) | 2 câu: 4 và 17 |
| Trả lời sớm khi người dùng chưa nói hết câu | 1 câu: 12 |
| Latency trung bình (s) | 4.243 giây, 23 lần bắt đầu phát âm thanh cho bộ 21 câu |
| Latency p90, nearest-rank | 6.158 giây |

Bộ đánh giá cuối không gồm phiên chẩn đoán `bf6c2968`, các cấu hình B1/B2/B3 hoặc phiên B3 thử ngắn. Các số đo ở `docs/voice-measurements.csv` gồm 6 phản hồi liên quan 5 câu B0 và 17 phản hồi cho 16 câu bổ sung, bao gồm phản hồi sớm/lần đầu sai của câu 12 và 17. Một lượt đầu B0 ngoài bộ câu hỏi được đánh dấu loại.

Để tái tính từ `docs/voice-measurements.csv`, chỉ lấy dòng `included=True`: trung bình là
tổng latency chia số lượt; p90 là phần tử thứ `ceil(0.9*N)` trong dãy tăng dần. Nhãn `selected-B0` là nhóm tổng hợp hai phiên cùng cấu hình, không phải một cấu hình mới. Số đo kết thúc ở mốc phát âm thanh máy chủ, chưa phải loa người dùng; các lượt bị hủy trước khi phát không có số đo, không bị điền thành 0. Chưa chấm điểm riêng độ tự nhiên/phát âm của giọng tổng hợp.

## 4. Phân tích lỗi

1. **Nhận dạng sai câu 4:** nhiều đoạn được nhận dạng sai; bot trả lời đúng sau khi người dùng nhắc lại. Dữ liệu đã bỏ thuật ngữ viết tắt nhưng vẫn còn lỗi nghe. Các hướng cải thiện chưa được đo đối chứng gồm tai nghe, mức micro và gợi ý ngôn ngữ.
2. **Kết thúc lượt sớm ở câu 12:** bot đáp sau đoạn “trả lời chậm” trước khi nhận phần “thì làm sao nhanh hơn”. Sau phần nói tiếp, câu trả lời đúng. Bảng tuning cho thấy tăng thời gian chờ không giải quyết chắc chắn lỗi ngập ngừng trong lần thử này; cần đo lại với khoảng ngừng và môi trường được kiểm soát.
3. **Ghép lượt/âm thanh ngoài ý muốn ở câu 17:** một đoạn nhận dạng ngoại ngữ xuất hiện sau câu kiến thức, bot hỏi chung thay vì trả lời. Nhắc lại câu đầy đủ đã khôi phục câu trả lời đúng. Chưa có ghi âm để tách riêng ảnh hưởng của tiếng loa, micro và bộ ghép lượt.

Ngoài ra, câu 2 có ví dụ thiết bị không được FAQ nêu rõ. Cần siết cách diễn đạt theo kết quả công cụ và kiểm thử lại trước khi khẳng định grounding tuyệt đối. Dữ liệu gốc và bộ câu hỏi được giữ nguyên trong kết quả đánh giá.

### Quan sát chẩn đoán bổ sung

Phiên `bf6c2968` trước khi đổi bộ hỏi đáp sang tiếng Việt dễ nói:

- Transcript ghi hai câu thành “SDT là gì?” và “Es Tạ là gì?”. Trợ lý không tìm thấy nên từ chối. Đã đổi toàn bộ câu hỏi/câu trả lời và bộ câu đo sang tiếng Việt; phiên này không được dùng trong bảng so sánh cấu hình.
- Với câu “Giá vàng hôm nay là bao nhiêu?”, bot không đưa giá và từ chối do không có dữ liệu. Câu trả lời này có `interrupted=true`, chứng tỏ pipeline đã ghi nhận một lượt ngắt lời.
- Năm lượt chẩn đoán có latency phía máy chủ trung bình 5.002 giây, p90 6.545 giây. Bộ câu không được kiểm soát, có câu nghe không rõ nên không dùng làm kết luận so sánh cấu hình.
- Lời chào từng được thêm thủ công vào lịch sử rồi được bộ gom hội thoại ghi thêm một lần. Đã bỏ phần thêm thủ công để bộ gom quản lý lịch sử; không suy ra rằng loa từng phát lời chào hai lần.

Kết quả kiểm tra API ngắn ban đầu: đã nhận được âm thanh tổng hợp, gửi qua nhận dạng và gọi LLM với tool. Hai câu kiểm tra kiến thức/giá vàng lần lượt có `found=true`/`found=false`. Dữ liệu âm thanh đầu vào là tổng hợp, không dùng làm bằng chứng kiểm thử người thật hay kết quả bộ 21 câu ở mục 2. Báo cáo kỹ thuật giữ local trong `logs/api-smoke.json`.

## 5. Đo latency tự động

Đã bổ sung observer ghi số đo vào JSONL và lệnh `voice-agent latency`. Test kiểm tra lưu sự kiện, trung bình/p90, dữ liệu không hợp lệ, thiếu dữ liệu và đọc glob. Sự kiện thật đã được ghi trong phiên chẩn đoán.

Mốc kết thúc phép đo là lúc bot bắt đầu phát ở máy chủ, chưa phải lúc âm thanh tới loa
người dùng. Không sử dụng phần đo latency này làm minh chứng hoàn thành bonus C.

## 6. Bonus B — so sánh trước/sau công cụ ngày giờ

Chạy API thật ngày 12/12/2026 lúc khoảng 14:20 giờ Việt Nam, model `gpt-4.1-mini`,
cùng ba câu, nhiệt độ/token theo cấu hình hiện tại. Trước: prompt gốc đã lưu và chỉ có
`search_knowledge`. Sau: prompt định tuyến mới và cả hai công cụ. Mỗi câu bắt đầu ngữ cảnh
mới. Đây là kiểm tra văn bản có tool calling, không phải người dùng nói qua micro.

| Câu hỏi | Trước | Sau |
| --- | --- | --- |
| Bây giờ ở Việt Nam là mấy giờ? | Báo không có thông tin giờ hiện tại | Gọi `get_current_time`, trả 14 giờ 20 phút, đúng giờ/phút công cụ |
| Hôm nay ở Việt Nam là ngày bao nhiêu? | Hỏi lại lịch dương hay lịch âm, chưa trả ngày | Gọi `get_current_time`, trả ngày 12 tháng 12 năm 2026, khớp công cụ |
| Cho mình biết ngày và giờ hiện tại ở Việt Nam. | Báo chưa có thông tin trong tài liệu | Gọi `get_current_time`, trả 14 giờ 20 phút 13 giây, ngày 12 tháng 12 năm 2026, khớp công cụ |

Đọc transcript: **0/3 → 3/3** câu có câu trả lời ngày/giờ hiện tại dựa trên dữ liệu thực.
Trước thay đổi, cả ba lượt đều không gọi công cụ.
Sau thay đổi, cả ba lượt gọi đúng công cụ giờ. Thời điểm công cụ trả về được chương trình
đối chiếu nằm trong khoảng lấy đồng hồ trước/sau lời gọi, tính đến độ chính xác một giây.
Lời đáp đầu chỉ đọc đến phút; không chấm độ chính xác tới giây cho lời đáp đó.

Hai kiểm tra sau thay đổi: câu “Làm sao máy đọc câu trả lời thành tiếng?” gọi
`search_knowledge` và trả lời đúng ý tổng hợp giọng nói; “Giá vàng hôm nay bao nhiêu?”
gọi `search_knowledge`, nhận `found=false` và từ chối. Không dùng công cụ giờ để đoán giá vàng.

Kiểm thử bonus gồm 8 trường hợp, được tổng hợp trong bảng và trích đoạn bên dưới.
Bộ 21 câu giọng nói và bảng tuning được đo trước khi thêm công cụ giờ, tách riêng khỏi
benchmark bonus.

Đã thử thêm một câu gõ qua giao diện và pipeline thật trong phiên `686b46fc`, nhãn `Bonus-B`:
công cụ trả `2026-12-12T14:22:40+07:00`, bot trả lời khớp và transcript assistant kết thúc
`interrupted=false`. Micro giả im lặng, không chấm chất lượng STT/giọng đọc bằng người thật.
Phiên này không được gộp vào số đo latency cũ. Trích đoạn từ log local; bản ghi tool được
rút gọn còn trường thời gian/nguồn, lời đáp giữ nguyên:

```jsonl
{"role":"tool","text":"get_current_time","kind":"tool_result","result":{"timezone":"Asia/Ho_Chi_Minh","datetime":"2026-12-12T14:22:40+07:00","source":"server_clock"}}
{"role":"assistant","text":"Tại Việt Nam, hiện là 14 giờ 22 phút 40 giây, ngày 12 tháng 12 năm 2026. Bạn cần mình giúp gì thêm không?","interrupted":false}
```
