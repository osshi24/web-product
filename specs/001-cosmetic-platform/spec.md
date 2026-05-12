# Feature Specification: Nền tảng Đánh giá Mỹ phẩm Thông minh

**Feature Branch**: `001-cosmetic-platform`
**Created**: 2026-05-12
**Status**: Draft
**Input**: description/agent-spec.md

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tra cứu và xem kết quả phân tích sản phẩm (Priority: P1)

Một người dùng muốn mua son dưỡng hoặc serum nhưng không biết sản phẩm nào thực sự
hiệu quả. Họ vào nền tảng, tìm kiếm tên sản phẩm, và ngay lập tức thấy bảng tổng hợp
đánh giá từ nhiều nguồn: điểm tổng hợp (0–10), tỷ lệ bình luận tích cực/tiêu cực, và
điểm cho từng công dụng mà nhà sản xuất đã công bố.

**Why this priority**: Đây là lý do cốt lõi người dùng đến nền tảng. Nếu dữ liệu đã có
sẵn, họ nhận được giá trị ngay lập tức mà không cần chờ đợi. Đây là P1 vì tất cả
user story khác phụ thuộc vào việc hiển thị kết quả này.

**Independent Test**: Có thể kiểm thử độc lập bằng cách seed một sản phẩm đã phân tích
vào hệ thống và xác nhận trang chi tiết hiển thị đầy đủ: điểm tổng, tỷ lệ sentiment,
điểm từng tiêu chí, và danh sách bình luận phân tab.

**Acceptance Scenarios**:

1. **Given** người dùng ở trang chủ, **When** họ tìm kiếm "Some By Mi Vitamin C Serum",
   **Then** danh sách kết quả hiển thị trong dưới 2 giây với tên sản phẩm, điểm tổng,
   và tỷ lệ tích cực.

2. **Given** người dùng click vào một sản phẩm đã phân tích, **When** trang chi tiết
   tải xong, **Then** họ thấy: điểm tổng hợp (0–10), biểu đồ tỷ lệ tích cực/tiêu cực/
   trung tính, điểm từng công dụng nhà sản xuất công bố, và danh sách bình luận
   phân tab theo cảm xúc.

3. **Given** người dùng xem tab "Tích cực", **When** họ đọc từng bình luận,
   **Then** mỗi bình luận hiển thị nội dung, nguồn (Shopee/Tiki/...), và các từ khóa
   nổi bật được trích xuất.

4. **Given** người dùng lọc bình luận theo nguồn "Shopee", **When** bộ lọc được áp dụng,
   **Then** chỉ bình luận từ Shopee được hiển thị và số lượng được cập nhật.

---

### User Story 2 - Yêu cầu phân tích sản phẩm mới (Priority: P2)

Người dùng tìm kiếm một sản phẩm chưa có trong hệ thống. Thay vì thấy trang trống,
họ điền form yêu cầu phân tích (tên sản phẩm, thương hiệu, công dụng nhà sản xuất
công bố), bấm gửi, và theo dõi tiến trình qua thanh trạng thái trực tiếp trên trang.

**Why this priority**: Đây là cơ chế duy nhất để người dùng đưa sản phẩm mới vào hệ
thống. Không có US2, nền tảng bị giới hạn ở dữ liệu seed sẵn và không tự phát triển.

**Independent Test**: Có thể kiểm thử độc lập bằng cách gửi yêu cầu phân tích một sản
phẩm mới và xác nhận: trạng thái chuyển từ "Đang thu thập" → "Đang phân tích" → "Hoàn tất",
và kết quả xuất hiện sau khi pipeline xong.

**Acceptance Scenarios**:

1. **Given** người dùng tìm kiếm sản phẩm không có trong hệ thống, **When** trang kết quả
   trả về 0 kết quả, **Then** một form yêu cầu phân tích xuất hiện với trường tên sản phẩm,
   thương hiệu, và công dụng.

2. **Given** người dùng điền form và bấm "Phân tích ngay", **When** yêu cầu được gửi,
   **Then** họ được chuyển sang trang chi tiết sản phẩm với thanh tiến trình hiển thị
   bước hiện tại: "Đang thu thập bình luận...".

3. **Given** quá trình phân tích đang chạy, **When** người dùng giữ nguyên trang,
   **Then** thanh tiến trình tự cập nhật qua các bước: "Đang thu thập" → "Đang phân tích"
   → "Hoàn tất" mà không cần tải lại trang thủ công.

4. **Given** quá trình phân tích hoàn tất, **When** trạng thái chuyển sang "Hoàn tất",
   **Then** trang tự động hiển thị kết quả đầy đủ như User Story 1.

5. **Given** người dùng gửi yêu cầu cho sản phẩm đã tồn tại, **When** hệ thống phát hiện
   trùng lặp, **Then** họ được chuyển thẳng đến trang kết quả đã có mà không phân tích lại.

---

### User Story 3 - Lọc và so sánh bình luận theo tiêu chí (Priority: P3)

Người dùng muốn hiểu rõ hơn về một công dụng cụ thể (ví dụ: "Dưỡng ẩm 24h") của sản
phẩm. Họ xem điểm của tiêu chí đó và nhấn vào để lọc bình luận chỉ đề cập đến công
dụng này — giúp đối chiếu trải nghiệm thực tế với quảng cáo của nhà sản xuất.

**Why this priority**: Đây là tính năng phân biệt nền tảng này với các trang review
thông thường — cho phép đối chiếu công dụng với trải nghiệm thực. Tuy nhiên nó phụ
thuộc hoàn toàn vào US1 nên là P3.

**Independent Test**: Có thể kiểm thử bằng cách click vào một tiêu chí công dụng và
xác nhận danh sách bình luận lọc đúng chỉ những bình luận đề cập tiêu chí đó.

**Acceptance Scenarios**:

1. **Given** người dùng xem trang chi tiết sản phẩm có nhiều tiêu chí,
   **When** họ nhìn vào block "Điểm theo tiêu chí", **Then** mỗi công dụng hiển thị
   điểm (0–10) và số lượng bình luận tích cực/tiêu cực tương ứng.

2. **Given** người dùng click vào tiêu chí "Dưỡng ẩm", **When** bộ lọc được áp dụng,
   **Then** tab bình luận chỉ hiển thị các bình luận có đề cập đến công dụng dưỡng ẩm,
   kèm nhãn sentiment màu sắc rõ ràng.

---

### Edge Cases

- Sản phẩm có ít hơn 10 bình luận: hiển thị kết quả với cảnh báo "Dữ liệu còn hạn chế
  — kết quả có thể chưa đủ độ tin cậy".
- Crawler không tìm thấy sản phẩm trên các nguồn: hiển thị trạng thái "Phân tích thất bại"
  kèm thông báo và gợi ý thử lại với từ khóa khác.
- Người dùng rời trang trong khi pipeline đang chạy: khi quay lại, trang tiếp tục hiển
  thị đúng trạng thái hiện tại của pipeline.
- Nhiều người cùng yêu cầu phân tích một sản phẩm: hệ thống chỉ chạy pipeline một lần,
  các yêu cầu sau được chuyển đến kết quả đang xử lý.
- Tên sản phẩm quá chung chung (ví dụ: "kem dưỡng da"): hệ thống trả về danh sách
  nhiều kết quả khớp và người dùng tự chọn sản phẩm đúng.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống PHẢI cho phép người dùng tìm kiếm sản phẩm mỹ phẩm theo tên
  hoặc thương hiệu và hiển thị danh sách kết quả phù hợp.

- **FR-002**: Hệ thống PHẢI hiển thị điểm tổng hợp (0–10) cho mỗi sản phẩm, được tính
  từ phân tích các bình luận thực tế từ nhiều nguồn.

- **FR-003**: Hệ thống PHẢI phân loại mỗi bình luận thành một trong ba nhóm: tích cực,
  tiêu cực, hoặc trung tính.

- **FR-004**: Hệ thống PHẢI tính điểm riêng cho từng công dụng mà nhà sản xuất công bố
  (ví dụ: "Dưỡng ẩm", "Làm sáng da"), dựa trên tỷ lệ bình luận xác nhận công dụng đó.

- **FR-005**: Người dùng PHẢI có thể lọc bình luận theo cảm xúc (tích cực/tiêu cực/trung
  tính) và theo nguồn thu thập (Shopee, Tiki,...).

- **FR-006**: Hệ thống PHẢI cho phép người dùng gửi yêu cầu phân tích sản phẩm mới
  chưa có trong hệ thống, kèm thông tin công dụng nhà sản xuất công bố.

- **FR-007**: Hệ thống PHẢI cung cấp thông tin trạng thái theo thời gian thực trong quá
  trình phân tích: ít nhất hai bước trung gian giữa "Bắt đầu" và "Hoàn tất".

- **FR-008**: Hệ thống PHẢI hiển thị nguồn gốc của từng bình luận để người dùng có thể
  đánh giá độ tin cậy.

- **FR-009**: Hệ thống PHẢI lọc và loại bỏ bình luận trùng lặp trước khi đưa vào phân tích.

- **FR-010**: Hệ thống PHẢI phân trang danh sách bình luận — không tải toàn bộ cùng lúc.

### Key Entities *(include if feature involves data)*

- **Sản phẩm** (Product): đại diện cho một sản phẩm mỹ phẩm cụ thể. Thuộc tính chính:
  tên, thương hiệu, danh mục, danh sách công dụng nhà sản xuất công bố, điểm tổng hợp,
  trạng thái phân tích (đang chờ / đang xử lý / hoàn tất / thất bại).

- **Bình luận** (Review): một đánh giá thực tế từ người dùng thực trên một nền tảng cụ
  thể. Thuộc tính chính: nội dung, nguồn, ngày đăng, nhãn cảm xúc, từ khóa nổi bật,
  danh sách công dụng được đề cập.

- **Điểm tiêu chí** (Criteria Score): điểm số của một công dụng cụ thể cho một sản phẩm,
  gồm: tên công dụng, điểm (0–10), số bình luận xác nhận, số bình luận phủ nhận.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Người dùng có thể xem kết quả phân tích của một sản phẩm đã có trong hệ
  thống trong vòng dưới 2 giây.

- **SC-002**: Người dùng có thể phân biệt ngay sản phẩm tốt và kém bằng cách nhìn vào
  điểm tổng và tỷ lệ tích cực mà không cần đọc từng bình luận.

- **SC-003**: Toàn bộ quá trình phân tích (từ khi gửi yêu cầu đến khi kết quả hiển thị)
  hoàn tất trong vòng dưới 10 phút.

- **SC-004**: Người dùng nhận được cập nhật trạng thái ít nhất mỗi 5 giây trong suốt quá
  trình phân tích — không có khoảng thời gian "im lặng" khiến người dùng lo ngại hệ
  thống bị treo.

- **SC-005**: Mỗi sản phẩm được phân tích từ tối thiểu 50 bình luận thực tế, đảm bảo
  kết quả có độ tin cậy thống kê cơ bản.

- **SC-006**: Tỷ lệ phân loại cảm xúc (tích cực/tiêu cực/trung tính) đạt độ chính xác
  trên 80% so với đánh giá của người đọc thực tế trên tập kiểm thử tiếng Việt.

---

## Assumptions

- Người dùng mục tiêu là người tiêu dùng Việt Nam — toàn bộ giao diện bằng tiếng Việt.
- Không yêu cầu đăng nhập hay tài khoản trong phiên bản MVP.
- Bình luận được thu thập từ ít nhất một nguồn thương mại điện tử lớn (Shopee là ưu tiên).
- "Công dụng nhà sản xuất công bố" được người dùng tự nhập khi gửi yêu cầu phân tích,
  không crawl tự động từ trang sản phẩm.
- Phân tích mỗi sản phẩm chỉ chạy một lần; kết quả được lưu lại vĩnh viễn và không
  tự động làm mới định kỳ trong MVP.
- Sản phẩm được xác định là trùng lặp khi cùng tên + thương hiệu (không phân biệt
  chữ hoa/thường).
- Người dùng chấp nhận chờ pipeline hoàn tất (< 10 phút) — không có yêu cầu về kết
  quả tức thì.
