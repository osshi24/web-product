
# mô tả về tính năng chính của website
người dùng có thể xem các danh sách sản phẩm về lĩnh vực mỹ phẩm
và có thể xem đánh giá được tổng hợp từ nhiều nguồn khác nhau
và xem được phân loại các bình luận tích cực và tiêu cực về sản phẩm đó
và xem được số điểm về sản phẩm dựa trên kết quả model LLM phân tích các phân 
bình luận dựa trên công dụng mà nhà sản xuất công bố

# backend
- user gửi yêu cầu về sản phẩm => kích hoạt workflow pipeline như sau => crawl sản phẩm theo yêu cầu => chạy qua LLM để phân tích bình luận và phân loại, chấm điểm => trả kết quả ra giao diện 
- ở backend có sẽ các module chính
- crawler: module này sẽ crawl dữ liệu về sản phẩm theo yêu cầu của người dùng
- LLM: module này sẽ sử dụng mô hình ngôn ngữ lớn để phân tích các bình luận về sản phẩm và phân loại chúng thành tích cực và tiêu cực, cũng như chấm điểm dựa trên công dụng mà nhà sản xuất công bố
- database: module này sẽ lưu trữ dữ liệu về sản phẩm, đánh giá và điểm