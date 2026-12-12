# Bộ hỏi đáp về trợ lý giọng nói

Tài liệu tự biên soạn cho người mới học, sử dụng câu hỏi và câu trả lời thuần tiếng Việt.
Nguồn đối chiếu: README.md, docs/01-framework-choice.md, docs/02-tuning.md
và mã nguồn trong src/voice_agent/. Thuật ngữ gốc được giải thích bằng tiếng Việt
để thuận tiện khi nói qua micro. Phạm vi là kiến thức về trợ lý giọng nói.

## Trợ lý giọng nói nghe và trả lời người dùng như thế nào?
Trợ lý nhận tiếng nói qua micro, chuyển thành chữ, xử lý câu hỏi rồi đọc câu trả lời thành tiếng. Với câu hỏi kiến thức, trợ lý tra tài liệu trước khi trả lời.

## Làm sao máy nghe lời nói thành chữ?
Bộ nhận dạng giọng nói nhận âm thanh và chuyển lời nói thành văn bản để bước xử lý tiếp theo đọc được. Nếu nghe nhầm từ quan trọng, trợ lý có thể hiểu sai câu hỏi và tìm nhầm tài liệu.

## Làm sao máy đọc câu trả lời thành tiếng?
Bộ tổng hợp giọng nói biến câu trả lời dạng chữ thành âm thanh để người dùng nghe. Có thể điều chỉnh giọng đọc, tốc độ và phong cách nói khi dịch vụ hỗ trợ.

## Vì sao tách việc nghe hiểu và đọc thành từng bước?
Tách thành từng bước giúp biết lỗi nằm ở khâu nghe, xử lý câu hỏi hay đọc câu trả lời. Người phát triển cũng có thể thay dịch vụ của từng bước mà không phải xây lại toàn bộ ứng dụng.

## Các thành phần của trợ lý được nối với nhau ra sao?
Một khung lập trình nối các bộ xử lý âm thanh và văn bản thành luồng liên tiếp. Trong dự án này, âm thanh đi từ kết nối trình duyệt qua bước nhận dạng, gom hội thoại, xử lý câu hỏi rồi tới bước đọc thành tiếng.

## Trình duyệt gửi và nhận tiếng nói với trợ lý thế nào?
Kết nối âm thanh thời gian thực đưa tiếng từ micro của trình duyệt tới trợ lý và đưa tiếng trả lời trở lại. Khi chạy trên máy cá nhân, cần mở trang kết nối của ứng dụng và cho phép dùng micro.

## Trợ lý biết khi nào người dùng nói hoặc im lặng bằng cách nào?
Bộ phát hiện tiếng nói phân biệt đoạn có giọng nói với khoảng im lặng. Kết quả này kết hợp với bước kiểm tra kết thúc lượt để quyết định lúc nào trợ lý bắt đầu xử lý câu hỏi.

## Tăng thời gian chờ khi ngừng nói có bớt bị cắt lời không?
Tăng khoảng chờ im lặng có thể giúp trợ lý không vội trả lời khi bạn đang ngập ngừng. Đổi lại, bạn có thể phải chờ lâu hơn; bước kiểm tra kết thúc lượt vẫn tham gia quyết định bạn đã nói xong chưa.

## Tôi nói chen khi trợ lý đang trả lời thì chuyện gì xảy ra?
Khi bật cho phép ngắt lời, trợ lý dừng phát câu trả lời để nghe câu mới của bạn. Nên dùng tai nghe để tránh trợ lý nghe lại tiếng loa của chính nó.

## Thời gian chờ phản hồi được tính từ lúc nào?
Thời gian chờ phản hồi được tính từ khi bạn ngừng nói đến khi nghe tiếng đầu tiên của trợ lý. Nó gồm thời gian chờ hết lượt, nhận dạng, xử lý câu hỏi, tra tài liệu, tạo giọng nói và truyền qua mạng.

## Thời gian xử lý riêng từng bước có bằng thời gian chờ tổng không?
Mỗi bước có thể báo thời gian tới kết quả đầu tiên của riêng nó, chẳng hạn chữ đầu tiên hoặc âm thanh đầu tiên. Một số đo riêng lẻ không thể hiện toàn bộ thời gian người dùng chờ qua cả hệ thống.

## Trợ lý trả lời chậm thì làm sao phản hồi nhanh hơn?
Có thể thử giảm khoảng chờ im lặng, chọn mô hình xử lý nhanh hơn và giảm lượng tài liệu đưa vào câu hỏi. Giới hạn độ dài giúp câu trả lời ngắn hơn nhưng không bảo đảm tiếng đầu tiên luôn tới sớm hơn; cần đo thực tế.

## Vì sao trợ lý phải tra tài liệu trước khi trả lời?
Việc tra cứu giúp trợ lý lấy thông tin có sẵn trong bộ hỏi đáp làm căn cứ trả lời. Cách này hạn chế việc mô hình tự đoán thông tin không được tài liệu xác nhận.

## Tài liệu không có thông tin thì trợ lý trả lời thế nào?
Trợ lý cần nói lịch sự rằng tài liệu chưa có thông tin và gợi ý bạn hỏi chủ đề khác. Trợ lý không được tự bịa câu trả lời để lấp chỗ thiếu.

## Viết bộ hỏi đáp theo định dạng nào để máy đọc được?
Mỗi mục bắt đầu bằng một dòng gồm hai dấu thăng rồi đến câu hỏi, bên dưới là câu trả lời. Nên viết mỗi mục một ý và dùng từ người dùng thường nói trong câu hỏi để việc tìm kiếm thuận lợi hơn.

## Ngưỡng tìm kiếm cao hay thấp ảnh hưởng kết quả ra sao?
Ngưỡng tìm kiếm là điểm tối thiểu để một mục tài liệu được coi là liên quan tới câu hỏi. Đặt quá cao có thể bỏ sót câu đúng, còn quá thấp có thể lấy nhầm mục; cần thử cả câu thuộc tài liệu và câu ngoài phạm vi.

## Kiểm thử tìm tài liệu có đánh giá được nghe và đọc không?
Kiểm thử tìm kiếm so sánh mục tài liệu được tìm thấy với mục mong đợi, hoặc kiểm tra không tìm thấy với câu ngoài phạm vi. Nó chưa đánh giá khả năng nghe, nội dung câu trả lời do mô hình tạo hay chất lượng giọng đọc; những phần đó cần thử bằng giọng nói.

## Lịch sử hội thoại được lưu ở đâu và chứa những gì?
Lịch sử được lưu theo từng phiên trong thư mục nhật ký của dự án. Mỗi bản ghi có thời gian, mã phiên, người nói và nội dung chữ; không lưu âm thanh hoặc khóa truy cập, nhưng vẫn cần xóa thông tin cá nhân trước khi trích vào báo cáo.
