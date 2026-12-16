# Digital Twin 3D Toàn Trường CTUT & Tòa nhà C

Ứng dụng Web 3D mã nguồn mở (giấy phép MIT) mô phỏng tổng thể khuôn viên Trường Đại học Kỹ thuật – Công nghệ Cần Thơ (CTUT) kết hợp mô hình BIM/IFC chi tiết hệ thống điện – MEP của Tòa nhà C bằng `Three.js` (không cần bước build).

- **Xem trực tiếp trên trình duyệt (GitHub Pages):** https://buihoanghai852456-bot.github.io/ctut-campus-3d-digital-twin/
- **Kho mã nguồn:** https://github.com/buihoanghai852456-bot/ctut-campus-3d-digital-twin

## Thông số chính

- **Tòa nhà C (từ IFC4 `toanha_C_mo_phong_hieu_chinh_dien_v7.ifc` -> `data/building_6F.glb`):** 8 tầng, 90 `IfcSpace` (4.512,774 m²), 7 tủ phân phối DB (89,755 kW lắp đặt), 414 đèn, 87 quạt, 77 ổ cắm, 384 công tắc, 7.036 đoạn ống/phụ kiện cáp và 108 tấm pin mặt trời mái (77,76 kWp).
- **Khuôn viên tổng thể (`campus.js`):** Khu A, Khu B & Hội trường B, Khu C (Nam, Đông, Bắc), Khu D, Khu E, Nhà Đa Năng, Căn Tin, Nhà xe Giáo viên, Cổng Chính, đường Nguyễn Văn Cừ và đường Võ Trường Toản.
- **Tương tác:** X-Ray soi mạng điện, bóc tách tầng, cô lập tầng, chọn phòng xem phụ tải/thiết bị theo `GlobalId`, mô phỏng phụ tải 24 giờ + PV mái + cảnh báo quá tải `W/m²`, chọn giờ thực hoặc tua 24 giờ.

## Tải về máy để xem và chỉnh sửa

### Cách 1: Tải file ZIP (nhanh nhất)
1. Nhấn nút **Code** (màu xanh) ở góc trên phải trang GitHub -> chọn **Download ZIP**.
2. Giải nén thư mục vào máy.
3. Chạy máy chủ web cục bộ trong thư mục vừa giải nén (do trình duyệt chặn `fetch` file `.glb` và `.json` khi mở trực tiếp qua `file://`):
   - **Windows (đã cài Python 3):** nhấp đúp `mo_web_toan_truong.bat`.
   - **Dòng lệnh bất kỳ OS:**
     ```bash
     python -m http.server 8766
     ```
     Sau đó mở trình duyệt tại `http://127.0.0.1:8766/`.
   - **VS Code:** cài extension *Live Server*, mở thư mục dự án và nhấn **Go Live**.

### Cách 2: Clone bằng Git
```bash
git clone https://github.com/buihoanghai852456-bot/ctut-campus-3d-digital-twin.git
cd ctut-campus-3d-digital-twin
python -m http.server 8766
```

## Cấu trúc mã nguồn

| Tệp / Thư mục | Chức năng |
| --- | --- |
| `index.html` | Bố cục giao diện, thanh điều khiển lớp MEP, bảng điều khiển BEMS 24h |
| `styles.css` | Giao diện tối, bảng thông số phòng, nhãn nổi 3D |
| `app.js` | Khởi tạo Three.js, nạp `building_6F.glb`, điều khiển camera, X-Ray, heatmap, chọn phòng |
| `campus.js` | Hình khối 3D khuôn viên toàn trường CTUT và tọa độ góc nhìn từng khu nhà |
| `bems_sim.js` | Mô phỏng phụ tải điện 24 giờ và công suất phát PV mái theo dữ liệu từng phòng |
| `data/building_6F.glb` | Mô hình hình học 3D Tòa nhà C (glTF 2.0 nhị phân, ~13,3 MB) |
| `data/building_metadata.json` | Thuộc tính phòng (`IfcSpace`), `GlobalId`, thiết bị điện và phụ tải lắp đặt |
| `vendor/three/` | Thư viện Three.js đóng gói sẵn để chạy ngoại tuyến không cần CDN hoặc `npm install` |
| `mo_web_toan_truong.bat` | Tập lệnh mở nhanh web cục bộ trên Windows |

## Giấy phép

Phát hành theo giấy phép [MIT](./LICENSE). Mọi người có thể tự do xem, tải về, chỉnh sửa và sử dụng lại kèm giữ thông báo bản quyền.
