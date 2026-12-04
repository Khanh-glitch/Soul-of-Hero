# Soul of Heroes — UX & gameplay audit

**Trạng thái:** đợt polish trên nhánh riêng; chưa phải nghiệm thu production.

- **Nhánh:** `qa/14-day-gameplay-audit`
- **Nền:** `a92ecc2a54e1ea077a3a473d05f3f0c57d371413` (`Polish placement, cabinet UX, and river ambience`).
**Phạm vi phiên này:** trải nghiệm trình duyệt bằng UI/input, truy nguyên các điểm vướng ở Day 1 và lúc quay lại sau khi vắng mặt, kiểm tra mốc Ragnarok bằng QA clock, rà soát âm thanh, bổ sung sửa lỗi và regression tập trung.

## Kết luận trung thực

Đã chơi bằng thao tác bàn phím/chuột trong một lượt sinh tồn thường đến Day 1, thu hoạch gỗ/đá, dùng đồ ăn/nước và kiểm tra quay lại sau khi rời game. Một ngữ cảnh QA cô lập được tua cục bộ tới **312 giờ / Day 14** để kiểm tra Ragnarok HUD. Ngữ cảnh Day 14 **không phải** lượt chơi sinh tồn tự nhiên 14 ngày; các lượt chơi nhiều phong cách và chuỗi 14 ngày tự nhiên chưa hoàn tất. Vì vậy tài liệu này là bằng chứng cho một đợt audit/polish, không tuyên bố “viral”, “production ready” hay nghiệm thu toàn bộ game.

## Phương pháp và tiêu chí

- Tạo save mới và thao tác qua UI như người chơi; quan sát HUD, quickbar, phản hồi sử dụng vật phẩm, thu hoạch và mốc ngày.
- Tách chứng cứ `NATURAL INPUT` khỏi `LOCAL QA CLOCK`; không dùng trạng thái QA để chứng minh tiến trình chơi thường.
- Đọc luồng mã cùng test liên quan, lần ngược từ biểu hiện tới nguồn dữ liệu/state/renderer thay vì chỉ sửa nội dung ảnh.
- Đối chiếu interaction patterns với tài liệu chính thức của Minecraft (quickbar, craft và first-night loop), Valheim (nhịp vá lỗi/feedback gameplay), The Long Dark (survival mode) và Don’t Starve Together (vòng lặp sinh tồn/co-op). Chỉ áp dụng nguyên tắc có thể chuyển giao: input dự đoán được, nhu cầu sinh tồn dễ đọc, hậu quả rõ, tutorial gắn đúng hành động; không sao chép cơ chế hay art direction.

### Chứng cứ chơi trực tiếp

| Nhãn | Quan sát | Giới hạn |
|---|---|---|
| `NATURAL INPUT` | Fresh start Veyra; nhấn `3`, click dùng berry; trang bị rìu, chặt cây; di chuyển bằng WASD tới đá và khai thác. Quickbar/vitals/log cập nhật sau thao tác. | Lượt chơi tự nhiên được ghi đến Day 1; chưa làm hết vòng craft → shelter → cabinet → combat → 14 ngày. |
| `NATURAL INPUT` | Tiếp tục save thường sau khoảng vắng mặt 2,7 giờ. Nhật ký cũ báo 26.202 raw world receipts như sự kiện người chơi; sau sửa còn 7 kết quả liên quan, gộp 4 món nấm nướng và 3 jam, tách tình trạng hiện tại. | Tốc độ và đủ/thiếu receipt của mọi loại world event cần tích hợp regression dài hơn. |
| `LOCAL QA CLOCK` | Fresh Start qua UI, dùng nút QA đồng hồ cục bộ để tới 312/336 giờ (Day 14), rồi kiểm tra Ragnarok strip/giờ sụp đổ/bảo đảm tài sản/đá Elder và bản địa hóa tiếng Việt. | Xác nhận presentation và chuyển trạng thái endgame; không chứng minh người chơi sinh tồn đủ 14 ngày. |

## Phát hiện, nguyên nhân và sửa

| Ưu tiên | Root cause / tác động | Thay đổi |
|---|---|---|
| P1 UX | Return Chronicle lấy số receipt toàn đảo làm số “event” của người chơi. Một lần resume có thể phình lên 26.202 sự kiện, tăng mức cảnh báo và che khuất việc thực sự đáng chú ý. | Tính số lượng/mức nghiêm trọng từ các hàng receipt có ý nghĩa được hiển thị; tách trạng thái hiện tại khỏi event. Gộp đầu ra job trạm lặp theo station/recipe, giữ toàn bộ receipt ID và hiển thị số lần lặp; gắn vị trí trạm cho event mới. Tương thích an toàn với chronicle cũ qua mẫu message đã biết. |
| P2 UX | Readiness craft chỉ nêu thiếu nguyên liệu đầu tiên, khiến người chơi phải mở từng recipe để tìm toàn bộ deficit; một số input không có nguồn bị mô tả như thể có thể kiếm được. | Liệt kê tất cả nguyên liệu thiếu, ưu tiên nêu nguyên liệu không có nguồn ở layout hiện tại và xử lý crude oil không có mỏ. |
| P2 Discoverability | Gợi ý sinh tồn/xây dựng không khớp input thực tế, nhắc phím build dù thao tác đặt là click trái; người mới dễ chọn item nhưng không biết hành động kế tiếp. | Sửa field note tiếng Anh/Việt để khớp thao tác `LMB`, quickbar và đường craft/deploy thực tế; đồng bộ phrasebook đã sinh. |
| P2 Localization | Ragnarok Strip còn tiêu đề, countdown và nhãn telemetry tiếng Anh trong HUD tiếng Việt. | Bọc chuỗi hiển thị bằng `T()` và thêm phrase tiếng Việt cho Day 14, Ragnarok, countdown, trạng thái bảo đảm và đá Elder. |
| P1 Audio feedback | Catalogue có hành động tương tác NPC và cảnh báo sinh tồn nhưng thiếu sample/fallback nên các cue này có thể im lặng. | Bổ sung fallback tổng hợp nhỏ, biến thiên cho `npc.talk` và sáu cảnh báo HP/đói/khát/lạnh/stamina/phóng xạ; giữ cooldown/priorities của slot để hạn chế spam/chồng âm. Không giả giọng hoặc lời thoại có bản quyền. |
| P2 Performance | Renderer tán lá sồi gọi `getImageData` trên canvas động; đọc pixel có thể buộc đồng bộ GPU→CPU lặp lại khi vẽ. | Thay phép kiểm tra pixel bằng hình học xác định cho speckle tán cây, tránh readback. |
| P3 Shipping polish | Trang không có favicon riêng. | Thêm favicon SVG phù hợp palette game. |

### Hệ thống đã kiểm tra lại trên nền main

- Placement preview một click và Cabinet hai ngăn đã có trên commit nền `Polish placement, cabinet UX, and river ambience`; trong lượt audit, đã xem lại bằng UI và dùng ảnh hiện có làm tham chiếu. Không có sửa code mới vào Cabinet hoặc authority của placement trong nhánh này.
- Đường âm thanh sông đã có sẵn: `riverBedLevel` tính mức theo khoảng cách hữu hạn, bỏ nước đóng băng; director cập nhật ambience định kỳ; `setEnvironment` cross-fade tiếng nước tổng hợp, còn sample file có thể thay thế layer. Test kiểm tra mức ở sát sông, giảm dần và tắt ở ngoài bán kính. Chưa làm được listening test A/B trên loa/tai nghe hoặc chứng minh asset Drive có giấy phép phù hợp.
- Single source of truth cho hình ảnh toàn bộ vòng đời vật phẩm chưa được hợp nhất trong nhánh này; audit hình ảnh còn cần một bảng mapping icon → item key → world/preview sprite và playtest cụ thể từng họ vật phẩm trước khi xác nhận hoàn thành.

## Kết quả kiểm chứng

- `npm run typecheck` — đạt.
- `npm run typecheck:tests` — đạt.
- `npm run build` — đạt; Vite còn cảnh báo `catalog.ts` vừa static vừa dynamic import, và một số chunk vượt 500 kB (entry khoảng 6,5 MB minified / 1,355 MB gzip; một số worker khoảng 4,2–4,9 MB). Cần profiling tải/parse trên thiết bị đích trước khi production.
- Focused Vitest: 7 file, **69 test đạt** (`b03-return`, `ui-5pillars`, `sfx-slots`, `craft-order`, `pa1-building-ontology`, `field-notes-guidance`, `i18n-vi`; b03 cũng chạy riêng 10/10 với timeout 30 giây).
- `git diff --check` — sạch; còn warning chuẩn hóa CRLF của phrasebook sinh tự động.
- Browser console sau HMR: không có error trong phiên smoke test.
- SFX catalogue sau thay đổi: 361 slot; 252 có file; 45 mượn file; 28 có synth fallback; 36 chưa có tiếng (8 P2, 28 P3). Nhóm P1 không còn slot im lặng; đây là kiểm kê coverage, không phải đánh giá chất lượng mix chủ quan.
- Full `npm test` — **không đạt nghiệm thu**: chạy quá lâu/timeout tải nặng, có các suite tích hợp và throughput NPC thất bại hoặc quá hạn trong lượt chạy (bao gồm NPC runtime throughput và một số suite power/offline/recycler/gold intake). Focused tests không thay thế full suite; cần triage/rerun theo shard trong môi trường ổn định.

## Hình nghiệm thu

- `NATURAL INPUT — Day 1`: `outputs/acceptance-natural-day1-final.png` (fresh start thường; HUD, quickbar, vitals và thế giới).
- `LOCAL QA CLOCK — Day 14`: `outputs/acceptance-qa-day14.png` (Ragnarok Strip và cảnh báo sinh tồn ở Day 14). Không dùng ảnh này để tuyên bố 14 ngày đã chơi tự nhiên.
- `NATURAL INPUT — resume chronicle`: `outputs/audit-offline-chronicle-grouped.png` (7 sự kiện liên quan, kết quả job gộp và vitals hiện tại tách riêng).
- Ảnh UI QA của preview, sau đặt một click và Cabinet hai ngăn từ lượt kiểm tra baseline có dấu QA: `evidence/day1-campfire-preview.png`, `evidence/day1-campfire-placed.png`, `evidence/audit-cabinet-two-pane.png`. Chúng chứng minh màn hình/interaction pattern đã được kiểm tra, không phải lượt sinh tồn tự nhiên.

## Regression và việc còn lại trước production

1. Chạy các lượt chơi tự nhiên theo phong cách gatherer, builder, combat/explorer và economy/automation, sau đó hoàn tất ít nhất một survival run đủ 14 ngày bằng thời gian game tự nhiên; lưu checkpoint/ngày và receipt để có thể tái hiện.
2. Kiểm tra interaction sau save/load/respawn cho placement: chuyển slot, hết stack, mở inventory/combat, hủy, click vị trí không hợp lệ, vùng cấm, ghost preview. Kiểm tra cabinet transfer bằng drag, shift/right-click, stack partial/full và kho đầy.
3. So khớp inventory icon, quickbar, ground drop, preview, placed sprite, craft và tooltip theo từng item key; ưu tiên structure/resource/tool families. Chưa đủ chứng cứ để tuyên bố một art registry thống nhất.
4. Rerun full test theo shard, triage suite timeout và profiling bundle/worker trên target browser/device.
5. Kiểm tra trực tiếp độ lớn, biến thể và cảm giác cue âm thanh trong game; xin/kiểm tra giấy phép asset nguồn trước khi tích hợp voice/ambience ngoài. Ưu tiên xử lý 36 slot còn im lặng theo hành vi gameplay thực tế.
6. Thu thập playtest người mới, accessibility (độ tương phản/không phụ thuộc âm thanh/điều khiển), telemetry funnel và retention cohort trước khi đưa ra quyết định về khả năng viral. Không có cơ sở dữ liệu hiện tại để hứa hẹn tỷ lệ viral.

## Tài liệu tham khảo

- [Minecraft — Controls](https://www.minecraft.net/en-us/article/minecraft-controls)
- [Minecraft — How to Craft](https://www.minecraft.net/en-us/article/how-craft)
- [Minecraft — How to Survive Your First Night](https://www.minecraft.net/en-us/article/how-survive-your-first-night-minecraft)
- [Valheim — Patch 1.0.30](https://www.valheim.com/news/patch-1-0-30/)
- [Valheim — Hotfix 1.0.10–1.0.12](https://www.valheim.com/news/hotfix-1-0-10-1-0-12/)
- [The Long Dark — Survival Mode](https://www.thelongdark.com/survival-mode/)
- [Don’t Starve Together — What is DST?](https://support.klei.com/hc/en-us/articles/360029556012-What-is-Don-t-Starve-Together)
- [Don’t Starve — How do I play?](https://support.klei.com/hc/en-us/articles/360029880331-How-do-I-play-Don-t-Starve)
