# Thiết kế lại hệ xây dựng — bản đề xuất 29/11/2026

Trạng thái: **đề xuất, chưa viết mã**. Creator đã chọn hai hướng lớn (tường mỏng trên cạnh ô nền; xây nhanh bằng kéo chuột và mẫu nhà). Tài liệu này mô tả cách làm, phần nào của Last Island được giữ, phần nào bỏ, và **danh sách hình Creator cần vẽ**.

## 1. Hệ hiện tại và vì sao thấy kỳ

- Mọi mảnh chiếm **cả một ô 16×16**: nền, tường, cửa, mái đều là "một ô".
- Tường đặt được trên **đất trống**; chỉ mái mới đòi có nền.
- Tường là một khối đặc. Nhà 3×3 ô nền mà xây tường thì chỉ còn 1 ô bên trong; muốn phòng 2×2 phải chiếm 4×4.
- Mỗi lần đặt là một cú bấm cho một ô; không kéo được, không có mẫu.
- Có 6 mảnh "tam giác / mái dốc / đầu hồi" ghi rõ trong mô tả là *chưa có vật lý riêng* — chúng chỉ khác hình.

## 2. Last Island làm gì cho việc xây nhanh

Từ các hướng dẫn cộng đồng của Last Island of Survival và các game cùng dòng (bản vẽ xây dựng + búa):

1. **Cầm "bản vẽ xây dựng"** trên tay → mở vòng chọn mảnh (nền, tường, khung cửa, khung cửa sổ, cầu thang, mái…).
2. **Nền trước.** Tường, khung cửa, cửa sổ **bám vào cạnh của nền**; trần bám lên đầu tường. Bóng mờ xanh = đặt được, đỏ = không.
3. Mảnh vừa đặt là bậc rẻ nhất. **Cầm búa** để nâng: gỗ → đá → sắt → thép.
4. Cửa chỉ lắp được vào **khung cửa**, không lắp vào tường đặc; thêm khóa.
5. **Tủ dụng cụ** (tool cabinet) giữ quyền xây trong vùng và chứa vật liệu bảo trì.
6. Tường / cửa có bảng "bao nhiêu thuốc nổ thì vỡ" theo bậc vật liệu — đây là phần phục vụ đánh nhà giữa người chơi.

Nguồn đã đọc (29/11): bảng phá tường / cửa của cộng đồng Last Island (xác nhận các bậc gỗ – đá – sắt – thép, tường lớn, cổng lớn, tủ dụng cụ): <https://www.reddit.com/r/LastIslandSurvival/>; hướng dẫn xây của game cùng dòng dùng đúng vòng "bản vẽ → nền → khung cửa → búa nâng cấp": <https://steamcommunity.com/sharedfiles/filedetails/?id=3088908659>. Tôi chưa tự chơi Last Island; phần trên dựa vào các nguồn này và tài liệu nghiên cứu Last Island đã có trong Bible §8.

Điều làm nó **nhanh**: mảnh tự bám vào chỗ hợp lệ, một cú bấm một mảnh, không phải canh từng ô; và việc "làm cho chắc" tách ra thành bước nâng cấp sau.

## 3. Giữ gì, bỏ gì cho Soul of Hero

Game này nhìn từ trên xuống, ô 16 px, một người chơi, đánh quái chứ không đánh nhà nhau; xây dựng là thú vui hơn là sống còn.

| Của Last Island | Quyết định | Lý do |
|---|---|---|
| Nền trước, tường bám cạnh nền | **Giữ** | Đúng điều Creator yêu cầu; phòng dùng trọn diện tích |
| Bóng mờ xanh / đỏ, một bấm một mảnh | **Giữ**, thêm kéo chuột | Nhìn từ trên xuống thì kéo chuột còn nhanh hơn góc nhìn thứ ba |
| Khung cửa rồi mới lắp cửa | **Gộp**: đặt "cửa" lên cạnh là có luôn khung | Bớt một bước không đem lại lựa chọn nào |
| Búa nâng cấp gỗ → đá → sắt | **Giữ 3 bậc** (bỏ thép) | Quái ban đêm là lý do để nâng; 3 bậc đủ |
| Tủ dụng cụ | **Đã có** (Territory Cabinet) | Giữ nguyên luật bảo trì hiện tại |
| Tầng lầu, gác mái, cầu thang | **Bỏ** | Chiều cao không thêm lối chơi trong góc nhìn này |
| Nền / tường tam giác, mái dốc, đầu hồi | **Bỏ** (6 mảnh hiện có nghỉ hưu) | Hiện chỉ là hình, không có vật lý; làm rối bảng chọn |
| Bảng thuốc nổ theo bậc | **Bỏ** | Không có đánh nhà giữa người chơi |
| Bậc "cành cây" tạm trước khi nâng | **Bỏ** | Bậc gỗ là bậc đầu |

## 4. Mô hình mới

**Nền** vẫn là ô 16×16. **Mọi thứ dựng đứng nằm trên CẠNH của ô nền.**

```
   cạnh Bắc
  ┌────────┐
  │        │  cạnh Đông        Mỗi ô nền có 4 cạnh: B, Đ, N, T.
  │  nền   │                   Cạnh chung giữa hai ô nền chỉ chứa một mảnh.
  └────────┘
```

- **Mảnh cạnh:** Tường, Tường cửa sổ, Cửa (kèm khung), Tường thấp.
  Va chạm là một dải mỏng **16×3 px** nằm trên đường biên ô, không phải cả ô.
- **Hàng rào** là mảnh cạnh duy nhất đặt được trên đất trống (để quây chuồng).
- **Mái:** vẫn là mảnh theo ô, đặt trên ô nền; mờ đi khi người chơi đứng dưới.
- **Phòng kín:** loang trên các ô nền, bị chặn bởi mảnh cạnh. Kín + có mái = chỗ trú (như luật hiện tại).
- **Đồ đặt trong nhà** (giường, rương, bàn chế tạo…) vẫn theo ô như bây giờ.
- **Tìm đường của quái và NPC:** mỗi ô có 4 bit "cạnh bị chặn"; đi từ ô này sang ô kề bị cấm nếu cạnh chung có tường hoặc cửa đóng.
- **Quái phá nhà:** đánh vào mảnh cạnh gần nhất, như đánh tường hiện tại.

**Bản lưu cũ:** tường khối đã xây vẫn đứng nguyên và hoạt động như cũ (ghi nhãn "tường kiểu cũ"), tháo ra được hoàn vật liệu. Chỉ không đặt mới được nữa.

## 5. Xây nhanh

Cầm **Búa xây** (thay cho việc mở bảng rồi bấm từng ô):

1. **Nền:** kéo chuột thành hình chữ nhật → bóng mờ cả mảng, hiện tổng vật liệu; thả ra là đặt hết phần đủ vật liệu.
2. **Tường:** kéo dọc theo cạnh → cả dãy tường. Phím tắt **"Bao quanh"**: bấm vào một mảng nền → tường mọc trên mọi cạnh ngoài của mảng đó.
3. **Cửa / cửa sổ:** bấm vào một đoạn tường đã có để đổi nó thành cửa hoặc cửa sổ (trả phần chênh vật liệu).
4. **Mái:** kéo hình chữ nhật như nền; hoặc "Lợp kín" cho cả phòng.
5. **Nâng cấp:** giữ phím nâng và kéo qua các mảnh: gỗ → đá → sắt.
6. **Mẫu nhà:** chọn mẫu → bóng mờ cả căn, phím **R** xoay → bấm để đặt. Thiếu vật liệu thì dựng phần đủ, phần còn lại **giữ bóng mờ** để quay lại xây tiếp.

Mẫu đề xuất: Lều 2×2 (1 cửa) · Nhà 3×3 (1 cửa, 2 cửa sổ) · Xưởng 3×4 · Chuồng 4×4 (hàng rào, 1 cổng).

Vật liệu vẫn trừ **theo từng mảnh**; không có giảm giá khi dùng mẫu.

## 6. Hình cần vẽ (bộ mới của Creator)

Kích thước theo điểm ảnh của game: ô = 16×16; nhân vật cao khoảng 24. Tường nên cao **20–24 px** phần mặt đứng để che được nửa thân nhân vật đứng sau.

**Mỗi bậc vật liệu (Gỗ, Đá, Sắt) cần:**

| Mảnh | Hướng ngang (chạy Đông–Tây) | Hướng dọc (chạy Bắc–Nam) |
|---|---|---|
| Tường | 16 rộng × ~24 cao (4 px mặt trên + mặt đứng) | 4 rộng × 16 dài + mặt đứng |
| Tường cửa sổ | như trên, có ô trống | như trên |
| Cửa đóng | như trên | như trên |
| Cửa mở | cánh xoay 90° | cánh xoay 90° |
| Tường thấp | cao ~10 | cao ~10 |
| Cột góc | 4×4 mặt trên + mặt đứng (nối hai tường vuông góc) | — |

Thêm, không theo bậc:

- **Nền:** 1 ô lặp được + viền 4 cạnh và 4 góc (9 mảnh) cho mỗi bậc Gỗ, Đá.
- **Mái:** 1 ô lặp được + viền 4 cạnh và 4 góc cho Mái lá, Mái gỗ, Mái ngói.
- **Hàng rào gỗ:** ngang, dọc, cột góc, cổng đóng, cổng mở.
- **Hư hại:** 2 lớp vết nứt đè lên (nhẹ, nặng) dùng chung cho mọi tường.
- **Bóng mờ khi đặt:** không cần vẽ, game tự tô xanh / đỏ.

Tổng: khoảng **33 hình cho ba bậc tường** (11 hình × 3) + 18 nền + 27 mái + 5 hàng rào + 2 vết nứt ≈ **85 hình nhỏ**. Có thể giao trước chỉ bậc **Gỗ** (11 + 9 + 9 + 5 + 2 = 36 hình) để chạy được, các bậc khác bổ sung sau.

Định dạng: PNG nền trong suốt, không khử răng cưa, một tệp một hình hoặc một tấm ghép có lưới đều; đặt tên theo `wall_wood_h.png`, `wall_wood_v.png`, `door_wood_h_open.png`…

## 7. Thứ tự làm

| Bước | Nội dung | Cần hình mới? |
|---|---|---|
| 1 | Động cơ mảnh cạnh: dữ liệu, va chạm dải mỏng, tìm đường theo cạnh, phòng kín, lưu / đọc, bản lưu cũ | Không (vẽ tạm bằng khối màu) |
| 2 | Búa xây: kéo nền, kéo tường, "Bao quanh", đổi tường thành cửa | Không |
| 3 | Mái theo mảng, mờ khi đứng dưới | Không |
| 4 | Nâng cấp gỗ → đá → sắt bằng búa | Không |
| 5 | Mẫu nhà + bóng mờ chờ vật liệu | Không |
| 6 | Thay khối màu bằng bộ hình của Creator | **Có** |

Bước 1 là bước rủi ro nhất: 47 tệp kiểm thử hiện đang dựng tường theo ô, và quái, NPC, ánh sáng, chỗ trú đều đọc tường theo ô.

## 8. Việc cần Creator quyết thêm

1. Giữ 3 bậc Gỗ → Đá → Sắt, hay chỉ 2?
2. Bản lưu cũ: để tường khối cũ đứng nguyên (đề xuất) hay tự đổi sang tường cạnh?
3. Cửa: gộp khung và cánh thành một mảnh (đề xuất) hay giữ hai bước như Last Island?
4. Có cần "Tường thấp" không, hay hàng rào là đủ?
5. Mẫu nhà: 4 mẫu ở mục 5 đã đủ chưa?
