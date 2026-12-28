# คู่มือใส่โมเดลเครื่องแบบ 3D สมจริง (`.glb`) — Astrebar 3D Uniform Atelier

ระบบ **3D Uniform Atelier** รองรับการโหลดโมเดล `.glb` แยกตาม **เหล่าทัพ × ประเภทชุด (รวม 15 ชุด)** โดยอัตโนมัติผ่านไฟล์ `manifest.json` (พร้อมรองรับ **Draco**, **KTX2 / BasisU**, และ **Meshopt**)

- ชุดใดที่มีชื่ออยู่ใน `"models"` ของ `manifest.json` → เว็บจะโหลดโมเดล `.glb` สมจริงมาแสดงทันที (พร้อมแถบสถานะโหลด, ปรับสเกลยืนบนแท่นอัตโนมัติ, และวางป้ายชื่อ 3D / ขีดชั้นปีทับตามจุด `anchors`)
- ชุดใดที่ยังไม่ได้ใส่ไฟล์ `.glb` → เว็บจะแสดงหุ่นมาตรฐานที่ปรับสีและรายละเอียดตามระเบียบเครื่องแบบจริงแล้วแทนโดยอัตโนมัติ

---

## 1. ตำแหน่งวางไฟล์

- **สำหรับ Cloudflare Workers (`astrebar-web`):**
  - โฟลเดอร์โมเดล: `astrebar-web/public/models/uniforms/`
  - ไฟล์ตั้งค่า: `astrebar-web/public/models/uniforms/manifest.json`
- **สำหรับเว็บ Vanilla (`node server.js`):**
  - โฟลเดอร์โมเดล: `models/uniforms/`
  - ไฟล์ตั้งค่า: `models/uniforms/manifest.json`

*(แนะนำให้คัดลอกไฟล์ `.glb` และ `manifest.json` ไว้เหมือนกันทั้ง 2 ที่ หรือฝากไฟล์ `.glb` บน Cloudflare R2 / CDN ที่เปิด CORS แล้วใส่ URL เต็มใน `manifest.json`)*

---

## 2. รายชื่อรหัสชุดทั้ง 15 ชุด (`{branch}-{style}`)

| เหล่าทัพ (`branch`) | ชุดปกติ (`service`) | ชุดปกติขาว (`white`) | ชุดเต็มยศ (`ceremonial`) |
| :--- | :--- | :--- | :--- |
| **เตรียมทหาร (`prep`)** | `prep-service` | `prep-white` | `prep-ceremonial` |
| **จปร. (`army`)** | `army-service` | `army-white` | `army-ceremonial` |
| **นายเรือ (`navy`)** | `navy-service` | `navy-white` | `navy-ceremonial` |
| **นายเรืออากาศ (`airforce`)** | `airforce-service` | `airforce-white` | `airforce-ceremonial` |
| **นรต. (`police`)** | `police-service` | `police-white` | `police-ceremonial` |

ตั้งชื่อไฟล์ให้ตรงกัน เช่น `army-ceremonial.glb`, `navy-white.glb`, `police-service.glb`

---

## 3. วิธีสร้างไฟล์ `.glb` แบบสมจริงจากรูปชุดจริง

### วิธี ก: สร้างด้วย AI Image-to-3D (Meshy / Tripo 3D / Hyper3D Rodin) — เร็วและตรงชุดไทยที่สุด
1. **เตรียมรูปต้นแบบชุดจริง (1–4 มุม):**
   - ใช้รูปนักเรียนยืนตรง ท่าสำรวมหรือแขนแนบลำตัว เห็นตั้งแต่หัวหมวกถึงปลายรองเท้าเต็มตัว พื้นหลังเรียบ สว่างสม่ำเสมอ ไม่ย้อนแสง
   - หากเครื่องมือรองรับ Multi-view (ด้านหน้า / ด้านข้าง / ด้านหลัง) ให้ใส่ครบทุกมุม จะได้ทรงหมวก อินทรธนู และชายเสื้อแม่นยำขึ้นมาก
2. **ตั้งค่าตอน Generate & Export:**
   - เลือกโหมด **PBR Materials** (ให้มี BaseColor + Normal + Roughness/Metallic ครบ ความละเอียด **2K หรือ 4K**)
   - เลือก Polygon count ระดับ High (50k–150k tris) เพื่อเก็บรายละเอียดตราหน้าหมวก กระดุม และรอยยับผ้า
   - Export เป็นไฟล์ **`.glb`**
3. **(ทางเลือกใน Blender) แยกชิ้นหมวกและหันหน้าให้ตรง:**
   - เปิดไฟล์ `.glb` ใน Blender → หมุนให้หุ่น **หันหน้ามาทางแกน `+Z`** (ใน Blender คือหันไปทาง `-Y` ตอน Export `+Y Up`)
   - หากต้องการให้สวิตช์ **เปิด/ปิดหมวก** บนเว็บทำงานได้ ให้แยก mesh ส่วนหมวกออกเป็น Object ชื่อ **`Cap`**
   - ไม่ต้องกังวลเรื่องสเกลหรือจุดศูนย์กลางเท้า ระบบ `fitModel()` บนเว็บจะคำนวณ Bounding Box จัดกึ่งกลางและย่อ/ขยายให้ยืนบนแท่นที่ความสูง `1.78 m` ให้อัตโนมัติ

### วิธี ข: ซื้อหรือดาวน์โหลดจาก Sketchfab / CGTrader
- ตรวจสอบสัญญาอนุญาต (License) ให้แน่ใจว่าอนุญาตให้เผยแพร่บนเว็บ
- หากเป็นสัญญาแบบ **CC-BY** ให้ใส่ข้อความเครดิตไว้ในฟิลด์ `"credit"` ของ `manifest.json` ระบบจะแสดงป้ายเครดิตมุมขวาล่างของเวที 3D ให้อัตโนมัติ

---

## 4. การบีบอัดไฟล์ให้สมจริงสูงสุดภายใต้ลิมิต Cloudflare (25 MB)

Cloudflare Workers Static Assets จำกัดขนาดไฟล์ต่อชิ้นไม่เกิน **25 MB**  
หากไฟล์ `.glb` ดิบจาก AI หรือ Blender มีขนาดใหญ่เกิน 25 MB สามารถบีบอัดโดย **ไม่เสียความคมชัดของโมเดล** ด้วย `@gltf-transform/cli`:

```powershell
# บีบอัด Mesh ด้วย Draco + แปลง Texture เป็น WebP 4K (ลดขนาดลง 60–85% โดยยังคมชัดสูง)
npx @gltf-transform/cli optimize input.glb army-ceremonial.glb --compress draco --texture-compress webp --texture-size 4096

# หรือแปลง Texture เป็น KTX2 (GPU-compressed ประหยัด VRAM บนมือถือและคอมพิวเตอร์)
npx @gltf-transform/cli etc1s army-ceremonial.glb army-ceremonial.glb --quality 255
```

> หากต้องการใช้ไฟล์ `.glb` ที่ใหญ่เกิน 25 MB จริง ๆ สามารถอัปโหลดขึ้น **Cloudflare R2** (เปิด Public Bucket + CORS `GET, HEAD`) แล้วใส่ URL เต็มในฟิลด์ `"url"` ของ `manifest.json` ได้เลย

---

## 5. วิธีเปิดใช้งานใน `manifest.json`

เปิดไฟล์ `astrebar-web/public/models/uniforms/manifest.json` (และ `models/uniforms/manifest.json`) แล้วเพิ่มรายการลงใน `"models"`:

```json
{
  "models": {
    "army-ceremonial": {
      "url": "/models/uniforms/army-ceremonial.glb",
      "credit": "CRMA Royal Guard Full Dress",
      "height": 1.78,
      "capNode": "Cap",
      "anchors": {
        "nameplate": { "position": [-0.096, 1.292, 0.145], "rotation": [0, 0.22, 0] },
        "rankLeft": { "position": [0.175, 1.454, 0.0], "rotation": [0, 0, -0.17] },
        "rankRight": { "position": [-0.175, 1.454, 0.0], "rotation": [0, 0, 0.17] }
      }
    }
  }
}
```

### คำอธิบายฟิลด์ใน `manifest.json`
- **`url`** *(จำเป็น)*: พาธไฟล์ `.glb` เช่น `"/models/uniforms/army-ceremonial.glb"` หรือ URL จาก R2/CDN
- **`credit`** *(ทางเลือก)*: เครดิตผู้สร้างโมเดล (แสดงบนมุมเวที 3D)
- **`height`** *(ทางเลือก, ค่าเริ่มต้น `1.78`)*: ความสูงของหุ่นในหน่วยเมตรหลังปรับขนาดอัตโนมัติ
- **`capNode`** *(ทางเลือก, ค่าเริ่มต้น `"Cap"`)*: ชื่อ Object หมวกในไฟล์ `.glb` เพื่อให้สวิตช์เปิด/ปิดหมวกซ่อนหรือแสดงหมวกได้ (ถ้าโมเดลเป็นชิ้นเดียว สวิตช์หมวกจะถูกล็อกอัตโนมัติ)
- **`anchors`** *(ทางเลือก)*: พิกัด `[x, y, z]` (หน่วยเมตร เท้าอยู่ที่ `y = 0` หันหน้าไปทาง `+Z`) สำหรับแปะ **ป้ายชื่อ 3D (`nameplate`)** และ **ขีดชั้นปี 1–4 (`rankLeft`, `rankRight`)** ทับลงบนโมเดลจริง (หากโมเดลมีป้ายชื่อ/ชั้นปีอบติดมาแล้ว สามารถเว้น `anchors` ได้)

> **ทิปทดสอบไฟล์ทันที:** ก่อนแก้ `manifest.json` คุณสามารถเปิดหน้า `/uniform` บนเว็บแล้วกดปุ่ม **`นำเข้า .GLB` (`Load .GLB`)** มุมขวาบนของเวทีเพื่อลองพรีวิวไฟล์ `.glb` จากเครื่องได้ทันที
