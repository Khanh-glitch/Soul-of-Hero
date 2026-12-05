# Soul of Heroes — UX & gameplay audit

**Trạng thái:** đợt polish trên nhánh riêng; chưa phải nghiệm thu production.

- **Nhánh:** `qa/14-day-gameplay-audit`
- **Nền:** `a92ecc2a54e1ea077a3a473d05f3f0c57d371413` (`Polish placement, cabinet UX, and river ambience`).
**Phạm vi phiên này:** trải nghiệm trình duyệt bằng UI/input, truy nguyên các điểm vướng ở Day 1 và khi quay lại sau khi vắng mặt, kiểm tra mốc Ragnarok bằng QA clock, rà soát âm thanh, bổ sung sửa lỗi và regression tập trung. Trong phiên tiếp tục, đã kiểm tra luồng phục hồi death bag bằng UI thật và sửa việc map lưu nhưng không phân giải destination.

## Kết luận trung thực

Đã chơi bằng thao tác bàn phím/chuột trong lượt sinh tồn thường đến Day 1: thu hoạch gỗ/đá, dùng đồ ăn/nước, đặt/xóa tuyến death bag, đi tới túi, mở giao diện container và chuyển 6 stack về túi người chơi. Sau đó craft Campfire, chọn slot để mở placement preview ngay, đặt bằng một click rồi thu hoạch Oak bằng rìu. Một ngữ cảnh QA cô lập được tua cục bộ tới **312 giờ / Day 14** để kiểm tra Ragnarok HUD. Ngữ cảnh Day 14 **không phải** lượt chơi sinh tồn tự nhiên 14 ngày; các lượt chơi nhiều phong cách và chuỗi 14 ngày tự nhiên chưa hoàn tất. Đồng hồ run của game đi theo thời gian thực (Ragnarok ở 264h, Elder thức tỉnh ở 312h, giới hạn 336h), nên không thể chứng thực 14 ngày sinh tồn tự nhiên trong một đêm. Vì vậy tài liệu này là bằng chứng cho một đợt audit/polish, không tuyên bố “viral”, “production ready” hay nghiệm thu toàn bộ game.

## Phương pháp và tiêu chí

- Tạo save mới và thao tác qua UI như người chơi; quan sát HUD, quickbar, phản hồi sử dụng vật phẩm, thu hoạch và mốc ngày.
- Tách chứng cứ `NATURAL INPUT` khỏi `LOCAL QA CLOCK`; không dùng trạng thái QA để chứng minh tiến trình chơi thường.
- Đọc luồng mã cùng test liên quan, lần ngược từ biểu hiện tới nguồn dữ liệu/state/renderer thay vì chỉ sửa nội dung ảnh.
- Đối chiếu interaction patterns với tài liệu chính thức của Minecraft (quickbar, craft và first-night loop), Valheim (nhịp vá lỗi/feedback gameplay), The Long Dark (survival mode) và Don’t Starve Together (vòng lặp sinh tồn/co-op). Chỉ áp dụng nguyên tắc có thể chuyển giao: input dự đoán được, nhu cầu sinh tồn dễ đọc, hậu quả rõ, tutorial gắn đúng hành động; không sao chép cơ chế hay art direction.

### Chứng cứ chơi trực tiếp

| Nhãn | Quan sát | Giới hạn |
|---|---|---|
| `NATURAL INPUT` | Fresh start Veyra; nhấn `3`, click dùng berry; trang bị rìu, chặt cây; di chuyển bằng WASD tới đá và khai thác. Quickbar/vitals/log cập nhật sau thao tác. | Lượt chơi tự nhiên được ghi đến Day 1; chưa làm hết vòng craft → shelter → cabinet → combat → 14 ngày. |
| `NATURAL INPUT · save QA cô lập` | Mở túi bằng UI, chọn recipe Fruit Juice, xác nhận đủ 3/3 Berries, bấm `Chế tạo`; item lên slot 3. Chọn slot 3 và click mặt đất; no 68→74, nước 60→85. Đi trong mưa/đêm, thấy gợi ý lạnh và đói/khát. | Ghi nhận thêm một vòng gather→craft→consume trên Day 1; chưa chế/đặt Campfire, chưa tới làng hoặc nói chuyện NPC trong lượt mới. |
| `NATURAL INPUT` | Tiếp tục save thường sau khoảng vắng mặt 2,7 giờ. Nhật ký cũ báo 26.202 raw world receipts như sự kiện người chơi; sau sửa còn 7 kết quả liên quan, gộp 4 món nấm nướng và 3 jam, tách tình trạng hiện tại. | Tốc độ và đủ/thiếu receipt của mọi loại world event cần tích hợp regression dài hơn. |
| `NATURAL INPUT` | Trên save thường Day 1, đặt đích death bag qua map, đi tới túi, mở UI bằng `E`, chuyển 6 stack bằng Quick Transfer; sau đó craft Campfire, nhấn slot 6 để hiện preview, rê tới nền hợp lệ và click trái để đặt. Đánh Oak bằng Stone Axe cho log và cập nhật durability. | Đây là một đoạn gameplay Day 1, không phải run 14 ngày. Các screenshot placement cũ chụp trước bản địa hóa nhãn status; ảnh ngôn ngữ mới ở QA sandbox. |
| `LOCAL QA CLOCK` | Fresh Start qua UI, dùng nút QA đồng hồ cục bộ để tới 312/336 giờ (Day 14), rồi kiểm tra Ragnarok strip/giờ sụp đổ/bảo đảm tài sản/đá Elder và bản địa hóa tiếng Việt. | Xác nhận presentation và chuyển trạng thái endgame; không chứng minh người chơi sinh tồn đủ 14 ngày. |

## Phát hiện, nguyên nhân và sửa

| Ưu tiên | Root cause / tác động | Thay đổi |
|---|---|---|
| P1 UX | Return Chronicle lấy số receipt toàn đảo làm số “event” của người chơi. Một lần resume có thể phình lên 26.202 sự kiện, tăng mức cảnh báo và che khuất việc thực sự đáng chú ý. | Tính số lượng/mức nghiêm trọng từ các hàng receipt có ý nghĩa được hiển thị; tách trạng thái hiện tại khỏi event. Gộp đầu ra job trạm lặp theo station/recipe, giữ toàn bộ receipt ID và hiển thị số lần lặp; gắn vị trí trạm cho event mới. Tương thích an toàn với chronicle cũ qua mẫu message đã biết. |
| P2 UX | Readiness craft chỉ nêu thiếu nguyên liệu đầu tiên, khiến người chơi phải mở từng recipe để tìm toàn bộ deficit; một số input không có nguồn bị mô tả như thể có thể kiếm được. | Liệt kê tất cả nguyên liệu thiếu, ưu tiên nêu nguyên liệu không có nguồn ở layout hiện tại và xử lý crude oil không có mỏ. |
| P2 Discoverability | Gợi ý sinh tồn/xây dựng không khớp input thực tế, nhắc phím build dù thao tác đặt là click trái; người mới dễ chọn item nhưng không biết hành động kế tiếp. | Sửa field note tiếng Anh/Việt để khớp thao tác `LMB`, quickbar và đường craft/deploy thực tế; đồng bộ phrasebook đã sinh. |
| P2 Localization | Ragnarok Strip còn tiêu đề, countdown và nhãn telemetry tiếng Anh trong HUD tiếng Việt. | Bọc chuỗi hiển thị bằng `T()` và thêm phrase tiếng Việt cho Day 14, Ragnarok, countdown, trạng thái bảo đảm và đá Elder. |
| P2 Localization | Câu trả lời NPC được ghép từ nhiều câu có thể chỉ dịch câu đầu; template có `{}` nuốt phần còn lại trước khi translator xử lý từng câu. | Tách câu trước khi thử template; giữ nguyên dấu câu/khoảng trắng và dịch từng đoạn đã có trong phrasebook. Thêm hồi quy với câu trả lời NPC thực tế; i18n suite đạt 8/8. |
| P2 Test reliability | Hồi quy phrasebook chỉ hard-code 7 file nguồn và chỉ khẳng định chúng xuất hiện; khi thêm các file i18n mới, test không kiểm chứng toàn bộ book được sinh. | Tự tìm tất cả `.txt` trong `i18n/vi`, so sánh thứ tự/nội dung chính xác với `VI_BOOK`; chạy lại generator từ nguồn và xác nhận i18n suite 8/8. Book đã trùng nguồn đầy đủ, đây là lỗ hổng test chứ không phải 500 chuỗi runtime bị thiếu. |
| P2 Recovery UX | Sau khi chết, mục death bag chỉ đưa camera tới túi; người chơi phải tự đặt marker thủ công. Nút destination ghi ID nhưng `ExpeditionMap` chỉ phân giải điểm tùy chỉnh dạng waypoint, nên route đã lưu không thành `destPlace`/HUD route. | Thêm hành động đặt/xóa đích ngay cạnh death bag; thêm resolver cho ID gắn với death-bag entity hiện tại; khi entity không còn tồn tại thì không tạo marker giả. Xác nhận bằng UI: đặt → route pill/mũi tên → xóa với thông báo → đặt lại; thêm regression cho resolver và nút. |
| P2 Visual Consistency | Pack công trình thiếu atlas art dùng `icon:'parts'` trong túi đồ/quickbar/đồ rơi, trong khi preview và công trình đã đặt dùng `A.st[type]`; cùng một pack đổi nhận diện theo ngữ cảnh. | Thêm resolver `itemVisualArtKey`: atlas cell theo ID vẫn là chuẩn; pack không có cell dùng sprite `st:<type>` trong Icon/Quickbar và ground drop, trùng fallback preview/world. Regression duyệt mọi pack cấu trúc để bảo vệ mapping. |
| P2 Localization | Route death bag thêm nhãn `Your Death Bag`, `Recovery bag` và mô tả nhưng phrasebook thiếu, khiến các nhãn đó rơi về tiếng Anh trong giao diện Việt. | Thêm vào nguồn phrasebook `16-playtest.txt`, dựng lại book theo generator; map regression bao phủ nhãn route. Lỗ hổng kiểm thử đã được bắt và đóng trước khi cập nhật phrasebook. |
| P1 Audio feedback | Catalogue có hành động tương tác NPC và cảnh báo sinh tồn nhưng thiếu sample/fallback nên các cue này có thể im lặng. | Bổ sung fallback tổng hợp nhỏ, biến thiên cho `npc.talk` và sáu cảnh báo HP/đói/khát/lạnh/stamina/phóng xạ; giữ cooldown/priorities của slot để hạn chế spam/chồng âm. Không giả giọng hoặc lời thoại có bản quyền. |
| P2 Performance | Renderer tán lá sồi gọi `getImageData` trên canvas động; đọc pixel có thể buộc đồng bộ GPU→CPU lặp lại khi vẽ. | Thay phép kiểm tra pixel bằng hình học xác định cho speckle tán cây, tránh readback. |
| P3 Shipping polish | Trang không có favicon riêng. | Thêm favicon SVG phù hợp palette game. |

### Hệ thống đã kiểm tra lại trên nền main

- Placement preview một click và Cabinet hai ngăn đã có trên commit nền `Polish placement, cabinet UX, and river ambience`. Kiểm tra browser UI trong QA sandbox: chế Territory Cabinet, kéo từ ba lô lên quickbar rồi nhấn `8`; Placement Mode bật ngay, không cần `B`, và phản hồi rõ khi quá xa/đứng trên ô/ô có vật khác/bị tường chắn. Khu compound quá chật nên không xác nhận click đặt hợp lệ trong lượt này; ảnh green-preview và ảnh sau khi đặt từ baseline vẫn được giữ là bằng chứng QA tham chiếu. Không có sửa code mới vào authority của placement.
- Luồng phục hồi death bag đã được chơi lại bằng thao tác UI thường trong save Day 1: đặt đích trên map, đi theo route, nhặt ở khoảng cách gần và dùng “Lấy hết” để chuyển 6 stack. Sau thao tác, map báo túi cũ không còn và marker được gỡ. Ảnh `evidence/acceptance-natural-deathbag-destination.png` ghi lại phần routing; ảnh `evidence/acceptance-natural-deathbag-recovered.png` ghi state người chơi sau khi nhặt.
- Vòng build tự nhiên đã được xác nhận: Crafting cho Campfire vào slot 6; chọn slot bật preview tức thì, mặt sàn hợp lệ cho trạng thái xanh, một click đặt structure và tự thoát placement khi stack về 0. Nhấn Oak bằng Stone Axe tạo wood event và giảm durability. Đây là hành vi quan sát trong save thường Day 1.
- Placement feedback vừa được bản địa hóa cho title/status/cancel hint. Trong QA sandbox, vị trí Territory Cabinet bị tường chắn hiển thị lý do màu đỏ; `Esc` thoát mode, chọn Machete không giữ ghost preview. Không tìm thấy vị trí Cabinet hợp lệ trong compound chật của QA map, nên chưa xác nhận click đặt Cabinet trong phiên này.
- Trong lượt NPC trước, câu trả lời “This is my community at Mossbrook Mill. I can only tell you what I have personally seen.” chỉ hiện nửa đầu tiếng Việt. Sau sửa, test xác nhận tên địa điểm giữ nguyên và cả câu thứ hai được dịch; UI replay sau HMR vẫn chưa đạt kiểm chứng trực tiếp. Một save QA sạch đã xác nhận vòng craft/consume Fruit Juice qua UI: 3 Berries thành 1 Juice ở slot 3, dùng xong no/nước tăng như dự kiến.
- Đọc lại nguồn i18n cho thấy translator runtime đã chứa các danh sách mới; thiếu sót nằm ở bài test phrasebook liệt kê thủ công 7 file. Test nay tự liệt kê toàn bộ 17 file `.txt` và so sánh chính xác theo thứ tự generator; regenerated output trùng với nguồn. Không tính đây là phần dịch mới của sản phẩm.
- Khi dò tới Mossbrook Mill, HUD distance/arrow giảm theo đường thẳng nhưng chỉ điểm qua bờ đối diện của một con sông; marker không chỉ đường vòng qua nước. Đây là ma sát điều hướng được quan sát; cần xác nhận kỳ vọng thiết kế trước khi thêm pathfinding. Mũi tên hiện là hướng/đích, chưa chứng minh có routing qua địa hình.
- Đường âm thanh sông đã có sẵn: `riverBedLevel` tính mức theo khoảng cách hữu hạn, bỏ nước đóng băng; director cập nhật ambience định kỳ; `setEnvironment` cross-fade tiếng nước tổng hợp, còn sample file có thể thay thế layer. Test kiểm tra mức ở sát sông, giảm dần và tắt ở ngoài bán kính. Chưa làm được listening test A/B trên loa/tai nghe hoặc chứng minh asset Drive có giấy phép phù hợp.
- Mapping pack cấu trúc nay dùng chung atlas-first resolver cho Inventory/Quickbar/Ground Drop và cùng artwork fallback với Placement Preview/Placed Structure. 156 ID có cell atlas; 25 ID chưa có art được duyệt vẫn dùng art vẽ sẵn. Chưa làm art audit trực quan đầy đủ cho mọi họ tài nguyên, công cụ, drop, crafting và tooltip; đây mới là sửa nguyên nhân mismatch của pack cấu trúc, chưa phải tuyên bố mọi hình trong game đã đồng nhất.

## Kết quả kiểm chứng

- `npm run typecheck` — đạt.
- `npm run typecheck:tests` — đạt.
- `npm run build` — đạt; Vite còn cảnh báo `catalog.ts` vừa static vừa dynamic import, và một số chunk vượt 500 kB (entry khoảng 6,5 MB minified / 1,355 MB gzip; một số worker khoảng 4,2–4,9 MB). Cần profiling tải/parse trên thiết bị đích trước khi production.
- Focused Vitest sau toàn bộ chỉnh sửa trong lượt này: `map-atlas` + `i18n-vi` **31/31**; `item-atlas-157` **3/3** (tổng 34 test tập trung).
- Rerun cuối: `map-atlas` + `item-atlas-157` **26/26**, `i18n-vi` chạy riêng **8/8**. Lệnh ba file song song một lần không khởi động được worker i18n (`spawn EPERM`), không có assertion failure; chạy riêng sau đó đạt.
- Các lượt kiểm tra trước trên nhánh: 7 file **69 test đạt** (`b03-return`, `ui-5pillars`, `sfx-slots`, `craft-order`, `pa1-building-ontology`, `field-notes-guidance`, `i18n-vi`; b03 cũng chạy riêng 10/10 với timeout 30 giây). `map-atlas` 23/23 và `i18n-vi` 8/8 sau cập nhật đều đạt.
- `npm run typecheck` và `npm run typecheck:tests` — đạt sau sửa item art và phrasebook.
- `git diff --check` — sạch; còn warning chuẩn hóa CRLF của phrasebook sinh tự động.
- Browser console sau HMR: không có error trong phiên smoke test.
- SFX catalogue: 361 slot, 489 file; 252 có file; 45 mượn file; 28 có synth fallback; 36 im lặng (0 P1, 8 P2, 28 P3). Tám slot P2 còn im lặng: `swing.bow.draw`, `cr.hurt`, `npc.down`, `amb.owl`, `amb.howl`, `amb.frog`, `amb.gull`, `loop.cart`. Đây là kiểm kê coverage, không phải đánh giá chất lượng mix chủ quan.
- Đã duyệt thư mục SFX Drive do người dùng cung cấp (571 mục trực tiếp, gồm file credits). Credits ghi license/source theo từng file trong tập con; danh sách tên không cho thấy river/stream ambience phù hợp. Có ứng viên `Werewolf Howl` (JetSetJack, 8 giây) được trang Pixabay ghi dùng Pixabay Content License, nhưng chưa nhập hoặc nhận định chất lượng nghe vì chưa làm A/B nghe trực tiếp. Xem [trang âm thanh](https://pixabay.com/sound-effects/film-special-effects-werewolf-howl-437495/) và [tóm tắt license](https://pixabay.com/service/license-summary/).
- Full `npm test` — **không đạt nghiệm thu**: chạy quá lâu/timeout tải nặng, có các suite tích hợp và throughput NPC thất bại hoặc quá hạn trong lượt chạy (bao gồm NPC runtime throughput và một số suite power/offline/recycler/gold intake). Focused tests không thay thế full suite; cần triage/rerun theo shard trong môi trường ổn định.

## Hình nghiệm thu

- `NATURAL INPUT — Day 1`: `outputs/acceptance-natural-day1-final.png` (fresh start thường; HUD, quickbar, vitals và thế giới).
- `LOCAL QA CLOCK — Day 14`: `outputs/acceptance-qa-day14.png` (Ragnarok Strip và cảnh báo sinh tồn ở Day 14). Không dùng ảnh này để tuyên bố 14 ngày đã chơi tự nhiên.
- `NATURAL INPUT — resume chronicle`: `outputs/audit-offline-chronicle-grouped.png` (7 sự kiện liên quan, kết quả job gộp và vitals hiện tại tách riêng).
- Ảnh UI QA của preview, sau đặt một click và Cabinet hai ngăn từ lượt kiểm tra baseline có dấu QA: `evidence/day1-campfire-preview.png`, `evidence/day1-campfire-placed.png`, `evidence/audit-cabinet-two-pane.png`. Chúng chứng minh màn hình/interaction pattern đã được kiểm tra, không phải lượt sinh tồn tự nhiên.
- `NATURAL INPUT — đặt/xóa tuyến về death bag`: `outputs/acceptance-natural-deathbag-destination.png` (sau sửa; map hiển thị hướng đi 18 m, trạng thái destination và nút xóa).
- `NATURAL INPUT — craft/use Fruit Juice`: `outputs/audit-natural-after-fruit.png` (save QA cô lập Day 1; thanh nhanh sau khi dùng, HUD và weather/night). Ảnh trước thao tác craft: `outputs/audit-natural-craft-fruit-juice.png`.
- `LOCAL QA — Inventory/Crafting identity`: `evidence/acceptance-item-visual-consistency.png` (Territory Cabinet vừa craft hiển thị cùng artwork ở túi đồ và recipe card; QA sandbox). Sau ảnh, kéo món lên quickbar và nhấn `8` đã bật Placement Mode ngay; chưa hoàn tất click đặt trong lượt này.
- `NATURAL INPUT — craft/build/gather`: `evidence/acceptance-natural-crafting-inventory.png`, `evidence/acceptance-natural-campfire-preview.png`, `evidence/acceptance-natural-campfire-placed.png`, `evidence/acceptance-natural-tree-gather.png` ghi lại UI crafting, preview hợp lệ, Campfire trong thế giới và hit Oak sau khi đặt.
- `LOCAL QA — invalid placement/cancel`: `evidence/acceptance-qa-placement-invalid-localized.png` thể hiện reason màu đỏ và prompt hủy tiếng Việt; ảnh `evidence/acceptance-qa-placement-cancelled.png` ghi state sau `Esc`, không còn ghost preview.
- `NATURAL INPUT — death bag transfer`: ảnh recovery trong `evidence/acceptance-natural-deathbag-recovered.png`; routing trên map trong `evidence/acceptance-natural-deathbag-destination.png`.
- `NATURAL INPUT — mốc tới Mossbrook Mill`: `outputs/audit-natural-near-mossbrook-mill.png` ghi lại chỉ báo 26 m ở hướng bên kia bờ sông; chưa xác định lối qua và không tuyên bố đã tới/khám phá điểm đến.

## Regression và việc còn lại trước production

1. Chạy các lượt chơi tự nhiên theo phong cách gatherer, builder, combat/explorer và economy/automation, sau đó hoàn tất ít nhất một survival run đủ 14 ngày bằng thời gian game tự nhiên; lưu checkpoint/ngày và receipt để có thể tái hiện. Với đồng hồ hiện tại đi theo 1:1 thời gian thực, cần ít nhất 14 ngày liên tục hoặc thay đổi quy tắc thời gian có chủ đích; QA clock không thay thế tiêu chí này.
2. Kiểm tra interaction sau save/load/respawn cho placement: chuyển slot, hết stack, mở inventory/combat, hủy, click vị trí không hợp lệ, vùng cấm, ghost preview. Kiểm tra cabinet transfer bằng drag, shift/right-click, stack partial/full và kho đầy.
3. Hoàn tất so khớp Inventory Icon, Quickbar, Ground Drop, Preview, Placed Structure, Crafting và Tooltip theo từng ID, nhất là item material/tool ngoài cấu trúc; hiện mới có regression mapping cho mọi pack cấu trúc và chưa đủ chứng cứ để tuyên bố art registry toàn game đã hoàn tất.
4. Rerun full test theo shard, triage suite timeout và profiling bundle/worker trên target browser/device.
5. Nghe A/B trực tiếp các cue, xác minh attribution/giấy phép file cụ thể trước khi nhập. Xử lý 8 slot P2 còn im lặng trước; chỉ dùng werewolf howl khi nghe xác nhận phù hợp về chất liệu/tông, rồi xử lý 28 slot P3 theo mức xuất hiện thực tế.
6. Thu thập playtest người mới, accessibility (độ tương phản/không phụ thuộc âm thanh/điều khiển), telemetry funnel và retention cohort trước khi đưa ra quyết định về khả năng viral. Không có cơ sở dữ liệu hiện tại để hứa hẹn tỷ lệ viral.
7. Xác nhận điều hướng bản đồ chỉ là bearing/distance thẳng hay cần tuyến đi được; nếu cần routing, kiểm tra đường qua sông, cầu, vật cản và vùng khám phá trước khi thiết kế chỉ báo mới.

## Tài liệu tham khảo

- [Minecraft — Controls](https://www.minecraft.net/en-us/article/minecraft-controls)
- [Minecraft — How to Craft](https://www.minecraft.net/en-us/article/how-craft)
- [Minecraft — How to Survive Your First Night](https://www.minecraft.net/en-us/article/how-survive-your-first-night-minecraft)
- [Valheim — Patch 1.0.30](https://www.valheim.com/news/patch-1-0-30/)
- [Valheim — Hotfix 1.0.10–1.0.12](https://www.valheim.com/news/hotfix-1-0-10-1-0-12/)
- [The Long Dark — Survival Mode](https://www.thelongdark.com/survival-mode/)
- [Don’t Starve Together — What is DST?](https://support.klei.com/hc/en-us/articles/360029556012-What-is-Don-t-Starve-Together)
- [Don’t Starve — How do I play?](https://support.klei.com/hc/en-us/articles/360029880331-How-do-I-play-Don-t-Starve)
