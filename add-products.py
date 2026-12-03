"""
Generates the product pages (src/pages/product-*.html) and the catalogue page
(src/pages/products.html) from the PRODUCTS list below, then you run build.py.

    python add-products.py && python build.py

Specs come from the manufacturer datasheets in  "system manual and price/".
To change a price, edit "price" below and re-run both scripts.
"""
import json, pathlib, html

ROOT = pathlib.Path(__file__).parent
PAGES = ROOT / "src" / "pages"
URL = "https://attendancesystem.lk/"

PRODUCTS = [
 {
  "slug": "hikvision-ds-k1t8005mfwx-b",
  "brand": "Hikvision", "model": "DS-K1T8005MFWX-B",
  "name": "Hikvision DS-K1T8005MFWX-B",
  "kind": "Fingerprint + card attendance terminal",
  "category": "Fingerprint Attendance Machine",
  "price": 34500,
  "img": "assets/img/products/hikvision-ds-k1t8005mfwx-b-regenerated.webp", "w": 1142, "h": 1377,
  "title": "Hikvision DS-K1T8005MFWX-B Price in Sri Lanka | LKR 34,500",
  "description": "Hikvision DS-K1T8005MFWX-B fingerprint attendance machine in Sri Lanka for LKR 34,500. 3,000 fingerprints, M1 card, PIN, LAN & Wi-Fi. Installed island-wide.",
  "answer": "The <strong>Hikvision DS-K1T8005MFWX-B</strong> costs <strong>LKR 34,500</strong> in Sri Lanka. It is a fingerprint, M1 card and PIN attendance terminal that stores 3,000 fingerprints, 3,000 cards and 100,000 attendance records, with LAN and Wi-Fi. It suits offices, shops and SMEs with up to about 2,000 staff.",
  "lead": "An affordable Hikvision fingerprint machine for time attendance and simple door access, with a 2.4-inch screen, M1 (Mifare) card reader and backup-battery bracket support.",
  "chips": [["i-fingerprint", "Fingerprint · card · PIN"], ["i-wifi", "LAN · Wi-Fi"], ["i-users", "3,000 users"]],
  "facts": [
   "Verification: fingerprint, M1 (13.56 MHz Mifare) card, PIN (1:1 and 1:N)",
   "Capacity: 3,000 fingerprints, 3,000 cards, 100,000 events",
   "Connectivity: 1 × RJ-45 10/100 Mbps LAN, Wi-Fi 2.4 GHz 802.11b/g/n (AP mode)",
   "Door control: lock output, exit button and door contact inputs, tamper alarm",
   "Protocols: ISAPI and ISUP 5.0, configured from a web browser",
   "Power: 12 VDC, 6 W, supports a battery in the mounting bracket",
  ],
  "overview": [
   "The DS-K1T8005MFWX-B is part of Hikvision's Pro fingerprint terminal range. Employees check in with a finger, an M1 card or a PIN, and the machine records the exact time against their employee ID. It runs Linux, has a 2.4-inch LCD (320 × 240) with a built-in buzzer, and uses an optical fingerprint module that compares in both 1:1 and 1:N modes.",
   "It is the lowest-priced model in our range, but it is not a basic USB-only machine. It has a wired LAN port and 2.4 GHz Wi-Fi, supports Hikvision's ISAPI and ISUP 5.0 protocols, and can be configured from a web browser. It also has a lock output, exit-button input and door-contact input, so the same unit can record attendance and open an office door.",
  ],
  "best": ["Offices, shops, clinics and schools", "SMEs that want fingerprint and card in one machine", "Businesses already using Hikvision CCTV or access control", "A single door that needs attendance and access control"],
  "consider": "If many of your staff have worn or damaged fingerprints (construction, kitchens, garment work), a face terminal such as the <a href=\"{{root}}shop/hikvision-ds-k1t321efwx-b/\">Hikvision DS-K1T321EFWX-B</a> will give fewer read failures.",
  "specs": [
   ["Model", "DS-K1T8005MFWX-B"], ["Brand", "Hikvision (Pro series)"], ["Operating system", "Linux"],
   ["Display", "2.4-inch LCD, 320 × 240"], ["Authentication", "Fingerprint, card, PIN"],
   ["Fingerprint module", "Optical, 1:1 and 1:N matching"], ["Fingerprint capacity", "3,000"],
   ["Card capacity", "3,000 (M1 / Mifare card)"], ["Event capacity", "100,000"],
   ["Network", "1 × RJ-45, 10/100 Mbps; Wi-Fi 2.4 GHz 802.11b/g/n (AP mode)"],
   ["Interfaces", "1 lock output, 1 exit button, 1 door contact, 1 tamper, 1 USB"],
   ["Protocols", "ISAPI, ISUP 5.0; web client configuration"], ["Audio", "Built-in buzzer"],
   ["Power", "12 VDC, 6 W; supports battery in bracket"], ["Working temperature", "-10 °C to 55 °C"],
   ["Working humidity", "0–90 % (non-condensing)"],
  ],
  "faq": [
   ["What is the price of the Hikvision DS-K1T8005MFWX-B in Sri Lanka?", "The Hikvision DS-K1T8005MFWX-B costs LKR 34,500 from AttendanceSystem.lk. Installation and attendance software plans are quoted separately; contact us for a full quotation."],
   ["How many employees can the DS-K1T8005MFWX-B handle?", "It stores 3,000 fingerprints, 3,000 cards and 100,000 attendance events. For comfortable growth and short queues we recommend it for workplaces of up to about 2,000 people, or several units for large shift changes."],
   ["Does the DS-K1T8005MFWX-B support RFID cards?", "Yes. It reads M1 (Mifare, 13.56 MHz) cards. Employees can check in with a card, a fingerprint, a PIN or a combination for two-factor verification."],
   ["Does it have Wi-Fi?", "Yes, it has 2.4 GHz Wi-Fi (802.11b/g/n, AP mode) plus a wired 10/100 Mbps LAN port. We recommend the wired LAN port for a permanent connection to your attendance software."],
   ["Can it open a door?", "Yes. It has a lock output, an exit-button input and a door-contact input, so it can control an electric door lock as well as recording attendance."],
   ["Does it work during a power cut?", "Records are kept in the device memory, so nothing is lost. The unit supports a battery fitted in its mounting bracket to keep it running during short power cuts; ask us to include the battery bracket when ordering."],
  ],
  "keywords": "Hikvision fingerprint machine price in Sri Lanka, DS-K1T8005MFWX-B price, Hikvision attendance machine Sri Lanka",
  "related": ["zkteco-k1000-pro", "hikvision-ds-k1t321efwx-b", "zkteco-sensefp-m2"],
 },
 {
  "slug": "zkteco-k1000-pro",
  "brand": "ZKTeco", "model": "K1000 Pro",
  "name": "ZKTeco K1000 Pro",
  "kind": "SSR fingerprint time attendance terminal",
  "category": "Fingerprint Attendance Machine",
  "price": 48000,
  "img": "assets/img/products/zkteco-k1000-pro-regenerated.webp", "w": 1392, "h": 1130,
  "title": "ZKTeco K1000 Pro Price in Sri Lanka | LKR 48,000",
  "description": "ZKTeco K1000 Pro fingerprint attendance machine in Sri Lanka for LKR 48,000. 3,000 fingerprints, 6-hour built-in battery, TCP/IP, USB and Excel reports.",
  "answer": "The <strong>ZKTeco K1000 Pro</strong> costs <strong>LKR 48,000</strong> in Sri Lanka. It is a fingerprint time attendance terminal with a 2.8-inch colour screen, 3,000 fingerprint capacity, 100,000 records, TCP/IP and USB, and a built-in battery that runs for about 6 hours during power cuts.",
  "lead": "A dependable ZKTeco fingerprint machine with a built-in 6-hour battery and self-service Excel reports (SSR), built for Sri Lankan workplaces where power cuts are common.",
  "chips": [["i-fingerprint", "3,000 fingerprints"], ["i-bolt", "6-hour battery"], ["i-doc", "Excel reports (SSR)"]],
  "facts": [
   "Verification: fingerprint, PIN; ID or IC card optional",
   "Capacity: 3,000 fingerprints, 3,000 cards (optional; 1,000 with SSR), 100,000 records",
   "Built-in backup battery: about 6 hours",
   "Communication: TCP/IP (LAN) and USB host",
   "Built-in SSR self-service Excel reports (optional)",
   "Simple access control: electric lock and exit button, or external bell",
  ],
  "overview": [
   "The K1000 Pro is ZKTeco's SSR (self-service report) fingerprint terminal. It has a 2.8-inch TFT colour screen, stores 3,000 fingerprints and 100,000 transactions, and sends data to a PC over TCP/IP within seconds. A USB host port lets you download records to a pen drive when there is no network.",
   "Its strongest point for Sri Lanka is the built-in battery, rated at about 6 hours, so check-ins keep working through load shedding and short outages. It also has a simple access-control interface for an electric lock and exit button, standard work codes, scheduled bell, daylight-saving and a 9-digit user ID.",
  ],
  "best": ["Factories, warehouses and shops with frequent power cuts", "Businesses that want Excel attendance reports straight from the machine", "Offices with up to about 2,000 staff", "Replacing an older ZKTeco machine with the same workflow"],
  "consider": "If you need Wi-Fi out of the box or a newer platform, look at the <a href=\"{{root}}shop/zkteco-sensefp-m2/\">ZKTeco SenseFP M2</a>. For touchless check-in, choose a face terminal.",
  "specs": [
   ["Model", "K1000 Pro"], ["Brand", "ZKTeco"], ["Display", "2.8-inch TFT colour screen"],
   ["Authentication", "Fingerprint, PIN; card optional"], ["Fingerprint capacity", "3,000"],
   ["Card capacity", "3,000 optional (1,000 with SSR)"], ["Transaction capacity", "100,000"],
   ["Communication", "TCP/IP, USB host"], ["Built-in battery", "Yes, about 6 hours"],
   ["Standard functions", "Work code, SMS, DST, record query, automatic status switch, timed bell, T9 input, 9-digit user ID, simple access control, backup battery"],
   ["Optional functions", "ID card, IC card, web server, photo ID, ADMS, SSR, DNS, external bell"],
   ["Power supply", "DC 12 V / 1.5 A"], ["Operating temperature", "0 °C to 45 °C"],
   ["Operating humidity", "20–80 %"], ["Dimensions", "184 × 136 × 40.29 mm"],
  ],
  "faq": [
   ["What is the ZKTeco K1000 Pro price in Sri Lanka?", "The ZKTeco K1000 Pro costs LKR 48,000 from AttendanceSystem.lk. Installation and attendance software plans are quoted separately."],
   ["How long does the K1000 Pro battery last?", "The built-in backup battery is rated for about 6 hours, so employees can keep checking in during most power cuts. Records are stored in the machine and are not lost when power fails."],
   ["Can the K1000 Pro give Excel reports without software?", "Yes, with the optional built-in SSR (self-service report) function you can export attendance reports in Excel format from the machine to a USB drive. For payroll, overtime and EPF/ETF, connect it to attendance software."],
   ["Does the K1000 Pro have Wi-Fi?", "No. It connects over TCP/IP (wired LAN) and USB. If you need Wi-Fi, consider the ZKTeco SenseFP M2 or a Hikvision terminal."],
   ["How many fingerprints does the K1000 Pro store?", "It stores 3,000 fingerprints and 100,000 attendance records. Card capacity is up to 3,000 with the optional card module (1,000 when SSR is used)."],
  ],
  "keywords": "ZKTeco K1000 Pro price in Sri Lanka, K1000 Pro fingerprint machine, ZKTeco fingerprint machine Sri Lanka",
  "related": ["zkteco-k40-pro", "hikvision-ds-k1t8005mfwx-b", "zkteco-sensefp-m2"],
 },
 {
  "slug": "hikvision-ds-k1t320ewx",
  "brand": "Hikvision", "model": "DS-K1T320EWX",
  "name": "Hikvision DS-K1T320EWX",
  "kind": "Face recognition attendance terminal",
  "category": "Face Recognition Attendance Machine",
  "price": 48500,
  "img": "assets/img/products/hikvision-ds-k1t320ewx-regenerated.webp", "w": 1210, "h": 1300,
  "title": "Hikvision DS-K1T320EWX Price in Sri Lanka | LKR 48,500",
  "description": "Hikvision DS-K1T320EWX face recognition attendance machine in Sri Lanka for LKR 48,500. Touchless 0.2 s face scan, EM card, PIN, Wi-Fi and anti-spoofing.",
  "answer": "The <strong>Hikvision DS-K1T320EWX</strong> costs <strong>LKR 48,500</strong> in Sri Lanka. It is a touchless face recognition attendance terminal that recognises a face in about 0.2 seconds and also accepts EM cards and PIN. It stores 500 faces, 1,000 cards and 100,000 events, with LAN and Wi-Fi.",
  "lead": "Our most affordable touchless attendance machine: deep-learning face recognition with a 2 MP camera, face anti-spoofing and duplicate-face checking, for teams of up to about 400 people.",
  "chips": [["i-face", "0.2 s face scan"], ["i-card", "EM card · PIN"], ["i-wifi", "LAN · Wi-Fi"]],
  "facts": [
   "Verification: face, EM (125 kHz) card, PIN",
   "Capacity: 500 faces, 1,000 cards, 100,000 events",
   "Face recognition time: about 0.2 seconds per person, with face anti-spoofing",
   "Camera: 2 MP (720p video stream), 2.4-inch LCD",
   "Connectivity: 1 × RJ-45 10/100 Mbps LAN and 2.4 GHz Wi-Fi",
   "Built-in access controller: lock, exit button, door contact, tamper",
  ],
  "overview": [
   "The DS-K1T320EWX is a Hikvision Value series face access terminal. A deep-learning algorithm recognises each employee in about 0.2 seconds, so there is nothing to touch and queues move quickly. It also supports EM cards and PIN for visitors or staff who have not been enrolled yet.",
   "It checks for duplicate faces so the same person cannot be enrolled twice under different IDs, and it has face anti-spoofing to resist photo attacks. With wired LAN, 2.4 GHz Wi-Fi, ISAPI, ISUP 5.0 and Push SDK support, it connects to attendance software, and an attendance-only mode is available when you do not need door control.",
  ],
  "best": ["Factories, construction sites and kitchens where fingerprints wear", "Hospitals, clinics and food businesses that want touchless check-in", "Teams of up to about 400 people", "Businesses moving from fingerprint to face recognition on a budget"],
  "consider": "It has no fingerprint reader and stores 500 faces. If you want face and fingerprint together, choose the <a href=\"{{root}}shop/hikvision-ds-k1t321efwx-b/\">Hikvision DS-K1T321EFWX-B</a>.",
  "specs": [
   ["Model", "DS-K1T320EWX"], ["Brand", "Hikvision (Value series)"],
   ["Display", "2.4-inch LCD"], ["Camera", "2 MP lens (720p video stream), HFOV 43°, VFOV 25°"],
   ["Authentication", "Face, card, PIN"], ["Face capacity", "500"], ["Card capacity", "1,000 (EM card)"],
   ["Event capacity", "100,000"], ["Face recognition time", "About 0.2 s per user"],
   ["Security", "Face anti-spoofing, face duplicate check"],
   ["Network", "1 × RJ-45, 10/100 Mbps; Wi-Fi 2.4 GHz 802.11b/g/n"],
   ["Interfaces", "1 lock output, 1 exit button, 1 door contact, 1 tamper, 1 USB"],
   ["Protocols", "ISAPI, ISUP 5.0, Push SDK; web client configuration"],
   ["Power", "12 VDC, 6 W"], ["Working temperature", "-10 °C to 55 °C"],
   ["Working humidity", "0–90 % (non-condensing)"], ["Optional accessories", "DS-KAB6-W1, DS-KAB320-D1"],
  ],
  "faq": [
   ["What is the price of the Hikvision DS-K1T320EWX in Sri Lanka?", "The Hikvision DS-K1T320EWX face recognition terminal costs LKR 48,500 from AttendanceSystem.lk. Installation and attendance software are quoted separately."],
   ["Does the DS-K1T320EWX have a fingerprint reader?", "No. It verifies by face, EM card or PIN. For face plus fingerprint, choose the Hikvision DS-K1T321EFWX-B."],
   ["How many faces can the DS-K1T320EWX store?", "It stores 500 faces, 1,000 EM cards and 100,000 attendance events. It suits workplaces of up to about 400 employees."],
   ["Can someone cheat the DS-K1T320EWX with a photo?", "It has face anti-spoofing to resist photo attacks and a duplicate-face check that stops the same person being enrolled under two IDs."],
   ["How fast is face recognition?", "About 0.2 seconds per person, which keeps queues short at shift changes."],
  ],
  "keywords": "Hikvision face recognition machine price in Sri Lanka, DS-K1T320EWX price, face attendance machine Sri Lanka",
  "related": ["hikvision-ds-k1t321efwx-b", "zkteco-sensefp-m2", "hikvision-ds-k1t8005mfwx-b"],
 },
 {
  "slug": "zkteco-k40-pro",
  "brand": "ZKTeco", "model": "K40 Pro",
  "name": "ZKTeco K40 Pro",
  "kind": "SSR fingerprint time attendance terminal",
  "category": "Fingerprint Attendance Machine",
  "price": 52500,
  "img": "assets/img/products/zkteco-k40-pro-regenerated.webp", "w": 1400, "h": 1105,
  "title": "ZKTeco K40 Pro Price in Sri Lanka | LKR 52,500",
  "description": "ZKTeco K40 Pro fingerprint attendance machine in Sri Lanka for LKR 52,500. 2,000 fingerprints, built-in battery, TCP/IP, USB, Excel reports, optional Wi-Fi.",
  "answer": "The <strong>ZKTeco K40 Pro</strong> costs <strong>LKR 52,500</strong> in Sri Lanka. It is a fingerprint time attendance terminal with a 2.8-inch colour screen, 2,000 fingerprints, 100,000 records, TCP/IP and USB, a built-in backup battery and optional Wi-Fi or GPRS.",
  "lead": "ZKTeco's well-known silver fingerprint terminal, with self-service Excel reports, a built-in battery and optional Wi-Fi or GPRS for sites without a network cable.",
  "chips": [["i-fingerprint", "2,000 fingerprints"], ["i-bolt", "Built-in battery"], ["i-wifi", "Wi-Fi / GPRS optional"]],
  "facts": [
   "Verification: fingerprint, PIN; ID or IC card optional",
   "Capacity: 2,000 fingerprints, 1,000 cards (optional), 100,000 records",
   "Communication: TCP/IP and USB host; Wi-Fi and GPRS optional",
   "Built-in backup battery",
   "Built-in SSR self-service Excel reports (optional)",
   "Simple access control: electric lock and exit button, or external bell",
  ],
  "overview": [
   "The K40 Pro is a 2.8-inch TFT fingerprint time attendance terminal from ZKTeco with self-service reports (SSR) stored in the terminal. TCP/IP sends records to a PC within seconds, and the USB host port lets you take reports out on a pen drive.",
   "A built-in battery keeps it working when the power fails. It can drive a third-party electric lock and exit button, or an external bell for shift signals, and options include ID or IC cards, a web server, photo ID, ADMS cloud push, DNS, Wi-Fi and GPRS.",
  ],
  "best": ["Shops, offices and branches with up to about 1,500 staff", "Sites that need Wi-Fi or GPRS instead of a network cable (optional)", "Businesses that want Excel reports from the machine itself", "Workplaces with frequent power cuts"],
  "consider": "If you need more than 2,000 fingerprints, the <a href=\"{{root}}shop/zkteco-k1000-pro/\">ZKTeco K1000 Pro</a> stores 3,000. For touchless check-in, choose a face terminal.",
  "specs": [
   ["Model", "K40 Pro"], ["Brand", "ZKTeco"], ["Display", "2.8-inch TFT colour screen"],
   ["Authentication", "Fingerprint, PIN; card optional"], ["Fingerprint capacity", "2,000"],
   ["Card capacity", "1,000 (optional)"], ["Transaction capacity", "100,000"],
   ["Communication", "TCP/IP, USB host"], ["Built-in battery", "Yes"],
   ["Standard functions", "Work code, SMS, DST, record query, automatic status switch, timed bell, T9 input, 9-digit user ID, simple access control, backup battery"],
   ["Optional functions", "ID card, IC card, web server, photo ID, ADMS, SSR, DNS, external bell, Wi-Fi, GPRS"],
   ["Power supply", "DC 12 V / 1.5 A"], ["Operating temperature", "0 °C to 45 °C"],
   ["Operating humidity", "20–80 %"], ["Dimensions", "184 × 136 × 40.29 mm"],
  ],
  "faq": [
   ["What is the ZKTeco K40 Pro price in Sri Lanka?", "The ZKTeco K40 Pro costs LKR 52,500 from AttendanceSystem.lk. Installation and attendance software are quoted separately."],
   ["Does the ZKTeco K40 Pro have Wi-Fi?", "Wi-Fi and GPRS are optional on the K40 Pro. The standard unit connects by TCP/IP (wired LAN) and USB. Tell us when ordering if you need Wi-Fi."],
   ["How many employees can the K40 Pro handle?", "It stores 2,000 fingerprints and 100,000 attendance records, which suits workplaces of up to about 1,500 employees."],
   ["Does the K40 Pro work during power cuts?", "Yes. It has a built-in backup battery, and records stay in the machine's memory until they are downloaded."],
   ["What is the difference between the K40 Pro and the K1000 Pro?", "Both are ZKTeco 2.8-inch SSR fingerprint terminals of the same size. The K40 Pro stores 2,000 fingerprints and offers optional Wi-Fi and GPRS; the K1000 Pro stores 3,000 fingerprints and has a 6-hour battery but no Wi-Fi option."],
  ],
  "keywords": "ZKTeco K40 Pro price in Sri Lanka, K40 Pro fingerprint machine, ZKTeco K40 Sri Lanka",
  "related": ["zkteco-k1000-pro", "zkteco-sensefp-m2", "hikvision-ds-k1t8005mfwx-b"],
 },
 {
  "slug": "zkteco-sensefp-m2",
  "brand": "ZKTeco", "model": "SenseFP M2",
  "name": "ZKTeco SenseFP M2",
  "kind": "Fingerprint time attendance terminal",
  "category": "Fingerprint Attendance Machine",
  "price": 58500,
  "img": "assets/img/products/zkteco-sensefp-m2-regenerated.webp", "w": 1272, "h": 1236,
  "title": "ZKTeco SenseFP M2 Price in Sri Lanka | LKR 58,500",
  "description": "ZKTeco SenseFP M2 fingerprint attendance machine in Sri Lanka for LKR 58,500. 3,000 users, 150,000 records, card, LAN, optional Wi-Fi & battery, ZKBio cloud.",
  "answer": "The <strong>ZKTeco SenseFP M2</strong> costs <strong>LKR 58,500</strong> in Sri Lanka. It is ZKTeco's newer fingerprint attendance terminal with a dual-core Linux platform, fingerprint, card and password verification, 3,000 users, 150,000 records, TCP/IP, optional Wi-Fi and an optional 4-hour backup battery.",
  "lead": "A current-generation ZKTeco fingerprint terminal built for SMEs: fast ZKFingerprint V13 matching, encrypted cloud connection to ZKBio software and room to grow to 3,000 users.",
  "chips": [["i-fingerprint", "FAR ≤ 0.0001 %"], ["i-users", "3,000 users"], ["i-wifi", "LAN · Wi-Fi option"]],
  "facts": [
   "Verification: fingerprint, card (125 kHz ID; 13.56 MHz IC optional), password",
   "Capacity: 3,000 users, 1,500 fingerprints (3,000 optional), 3,000 cards, 150,000 records",
   "Accuracy: FAR ≤ 0.0001 %, FRR ≤ 0.1 %, matching in under 1 second",
   "Connectivity: TCP/IP, USB, Wi-Fi 2.4 GHz optional; ADMS, HTTPS and SSH",
   "Backup battery optional: 2,000 mAh, about 4 hours of operation",
   "Software: ZKBio Time (on-premise), ZKBio Zlink (cloud and mobile app)",
  ],
  "overview": [
   "The SenseFP M2 is a time attendance and access-control terminal that ZKTeco designed for small and medium-sized businesses. It runs Linux on a dual-core 1 GHz processor with 512 MB RAM, uses ZKTeco's optical sensor with the ZKFingerprint V13 algorithm, and verifies a fingerprint in under a second with a false acceptance rate of 0.0001 % or less.",
   "It connects over TCP/IP, with optional 2.4 GHz Wi-Fi (802.11b/g/n/ax), and pushes data to software through ADMS with HTTPS and AES-256/TLS 1.2 encryption. It supports up to 14-digit user IDs, a schedule bell, tamper alarm, lock, door sensor and exit button. An optional 2,000 mAh battery keeps it running for about 4 hours, and firmware can be updated online.",
  ],
  "best": ["Growing SMEs and multi-branch businesses using cloud attendance", "Offices that want encrypted data transfer and a modern platform", "Businesses that need card and fingerprint on one terminal", "Up to 3,000 users per terminal"],
  "consider": "It has no camera, so it cannot do face recognition. For touchless check-in choose the <a href=\"{{root}}shop/hikvision-ds-k1t321efwx-b/\">Hikvision DS-K1T321EFWX-B</a>. Wi-Fi, IC cards and the backup battery are options, so confirm them in your quotation.",
  "specs": [
   ["Model", "SenseFP M2"], ["Brand", "ZKTeco"], ["Display", "2.8-inch TFT colour LCD, 320 × 240"],
   ["Operating system", "Linux"], ["Hardware", "Dual-core 1 GHz CPU, 512 MB RAM, 512 MB ROM, 16-key keypad, ZK optical fingerprint sensor"],
   ["Authentication", "Fingerprint, card, password"], ["Fingerprint capacity", "1,500 (standard), 3,000 (optional), 1:N"],
   ["User capacity", "3,000"], ["Card capacity", "3,000"], ["Transaction capacity", "150,000"],
   ["Verification speed", "Under 1 second"], ["Accuracy", "FAR ≤ 0.0001 %, FRR ≤ 0.1 %"],
   ["Algorithm", "ZKFingerprint V13.0 (standard) / V10.0 (optional)"],
   ["Card type", "ID card 125 kHz (standard); IC card 13.56 MHz (optional)"],
   ["Communication", "TCP/IP, Wi-Fi 2.4 GHz 802.11b/g/n/ax (optional), USB Type-A (drive only)"],
   ["Access control", "Electric lock, door sensor, exit button"],
   ["Standard functions", "ADMS, DST, up to 14-digit user ID, record query, schedule bell, tamper alarm, automatic status switch, HTTPS/SSH, T9 input"],
   ["Backup battery (optional)", "2,000 mAh lithium; about 4 h operation, 7 h standby, 5 h charge"],
   ["Power supply", "DC 12 V / 1.5 A"], ["Operating temperature", "-5 °C to 45 °C"],
   ["Operating humidity", "10–90 % RH (non-condensing)"], ["Dimensions", "154 × 138 × 34 mm"],
   ["Weight", "0.40 kg net, 0.99 kg gross"], ["Software", "ZKBio Time, ZKBio Zlink (cloud and mobile app)"],
   ["Certifications", "ISO 14001, ISO 9001, CE, FCC, RoHS equivalent"],
  ],
  "faq": [
   ["What is the ZKTeco SenseFP M2 price in Sri Lanka?", "The ZKTeco SenseFP M2 costs LKR 58,500 from AttendanceSystem.lk. Optional Wi-Fi, IC card and backup battery, installation and software are quoted separately."],
   ["Does the SenseFP M2 have face recognition?", "No. The SenseFP M2 has no camera. It verifies by fingerprint, card and password."],
   ["How many users does the SenseFP M2 support?", "It supports 3,000 users and 3,000 cards, 1,500 fingerprints as standard (3,000 optional), and 150,000 attendance records."],
   ["Does the SenseFP M2 work during power cuts?", "With the optional 2,000 mAh battery it runs for about 4 hours and stays on standby for about 7 hours. Records are stored in the device either way."],
   ["Can the SenseFP M2 connect to the cloud?", "Yes. It supports ADMS push with HTTPS and AES-256/TLS 1.2 encryption, so it can send attendance to cloud software, including ZKBio Zlink and AttendanceSystem.lk."],
   ["Is the SenseFP M2 better than the K40 Pro?", "The SenseFP M2 is a newer platform with more user and record capacity (3,000 users, 150,000 records), encrypted cloud push and a Wi-Fi option. The K40 Pro is a simpler, proven terminal with a built-in battery and Excel reports."],
  ],
  "keywords": "ZKTeco SenseFP M2 price in Sri Lanka, SenseFP M2 fingerprint machine, ZKTeco cloud attendance machine Sri Lanka",
  "related": ["zkteco-k40-pro", "hikvision-ds-k1t321efwx-b", "zkteco-k1000-pro"],
 },
 {
  "slug": "hikvision-ds-k1t321efwx-b",
  "brand": "Hikvision", "model": "DS-K1T321EFWX-B",
  "name": "Hikvision DS-K1T321EFWX-B",
  "kind": "Face + fingerprint attendance terminal",
  "category": "Face Recognition Attendance Machine",
  "price": 65500,
  "img": "assets/img/products/hikvision-ds-k1t321efwx-b-regenerated.webp", "w": 839, "h": 1600,
  "title": "Hikvision DS-K1T321EFWX-B Price in Sri Lanka | LKR 65,500",
  "description": "Hikvision DS-K1T321EFWX-B face and fingerprint attendance machine in Sri Lanka for LKR 65,500. 0.2 s face scan, 3,000 fingerprints, card, PIN, Wi-Fi, RS-485.",
  "answer": "The <strong>Hikvision DS-K1T321EFWX-B</strong> costs <strong>LKR 65,500</strong> in Sri Lanka. It is a face, fingerprint, EM card and PIN attendance terminal that recognises faces in under 0.2 seconds with over 99 % accuracy, and stores 500 faces, 3,000 fingerprints, 3,000 cards and 150,000 events.",
  "lead": "The most flexible terminal in our range: face recognition and fingerprint in one slim unit, with LAN, Wi-Fi, RS-485 and access control, so every employee has a method that works for them.",
  "chips": [["i-face", "Face + fingerprint"], ["i-bolt", "< 0.2 s · > 99 %"], ["i-lock", "Access control"]],
  "facts": [
   "Verification: face, fingerprint, EM card, PIN",
   "Capacity: 500 faces, 3,000 fingerprints, 3,000 cards, 150,000 events",
   "Face recognition: under 0.2 s, accuracy above 99 %, distance 0.3–1.5 m, anti-spoofing",
   "Connectivity: 1 × RJ-45 LAN, Wi-Fi (AP mode), RS-485",
   "Configuration from PC and mobile web client; ISAPI, ISUP 5.0, Push SDK",
   "Power: 12 VDC, 6 W, supports a battery in the mounting bracket",
  ],
  "overview": [
   "The DS-K1T321EFWX-B is a Hikvision Value series face access terminal that adds a fingerprint reader. A deep-learning algorithm recognises faces from 0.3 to 1.5 metres in under 0.2 seconds with more than 99 % accuracy, and face anti-spoofing plus a duplicate-face check stop photo attacks and double enrolment.",
   "Staff whose faces are covered by helmets or masks can use a fingerprint, EM card or PIN instead, which makes it a good single machine for mixed workforces. It has a lock output, exit button, door contact, tamper and RS-485 for a secure door control unit or extra card reader, and can be set up from a PC or a mobile web browser.",
  ],
  "best": ["Factories, garments and construction with mixed office and site staff", "Hotels, hospitals and schools that want touchless check-in with a backup method", "Secure doors that need attendance plus access control", "Businesses with up to about 400 face users and 3,000 fingerprint users"],
  "consider": "Face capacity is 500. If you only need face recognition and want to save, the <a href=\"{{root}}shop/hikvision-ds-k1t320ewx/\">Hikvision DS-K1T320EWX</a> costs LKR 48,500.",
  "specs": [
   ["Model", "DS-K1T321EFWX-B"], ["Brand", "Hikvision (Value series)"], ["Operating system", "Linux"],
   ["Display", "2.4-inch LCD, 320 × 240"], ["Camera", "2 MP (720p video stream)"],
   ["Authentication", "Face, fingerprint, card, PIN"], ["Face capacity", "500"],
   ["Fingerprint capacity", "3,000"], ["Card capacity", "3,000 (EM card)"], ["Event capacity", "150,000"],
   ["Face recognition", "Under 0.2 s; accuracy above 99 %; distance 0.3–1.5 m; anti-spoofing; duplicate check"],
   ["Network", "1 × RJ-45 10/100 Mbps; Wi-Fi (AP mode)"],
   ["Interfaces", "1 lock output, 1 exit button, 1 door contact, 1 tamper, 1 RS-485, 1 USB"],
   ["Protocols", "ISAPI, ISUP 5.0, Push SDK; PC and mobile web client"], ["Keypad", "Yes"],
   ["Power", "12 VDC, 6 W; supports battery in bracket"], ["Working temperature", "-10 °C to 55 °C"],
   ["Working humidity", "0–90 % (non-condensing)"],
  ],
  "faq": [
   ["What is the price of the Hikvision DS-K1T321EFWX-B in Sri Lanka?", "The Hikvision DS-K1T321EFWX-B costs LKR 65,500 from AttendanceSystem.lk. Installation and attendance software are quoted separately."],
   ["Does the DS-K1T321EFWX-B support both face and fingerprint?", "Yes. It verifies by face, fingerprint, EM card or PIN, and you can choose a method per employee or require a combination."],
   ["How many employees can it store?", "500 faces, 3,000 fingerprints, 3,000 cards and 150,000 attendance events."],
   ["How accurate is its face recognition?", "Hikvision rates it at over 99 % accuracy with recognition in under 0.2 seconds, at a distance of 0.3 to 1.5 metres. It also has face anti-spoofing."],
   ["What is the difference between the DS-K1T320EWX and DS-K1T321EFWX-B?", "The DS-K1T321EFWX-B adds a fingerprint reader, triples card capacity to 3,000, raises event storage to 150,000 and adds RS-485 and battery-bracket support. The DS-K1T320EWX is face, card and PIN only."],
  ],
  "keywords": "Hikvision face and fingerprint machine price in Sri Lanka, DS-K1T321EFWX-B price, face recognition attendance machine Sri Lanka",
  "related": ["hikvision-ds-k1t320ewx", "zkteco-sensefp-m2", "hikvision-ds-k1t8005mfwx-b"],
 },
]

BY = {p["slug"]: p for p in PRODUCTS}
lkr = lambda n: f"LKR {n:,}"
CUR = ' class="is-current"'


def product_schema(p):
    url = URL + f"shop/{p['slug']}/"
    return {
        "@type": "Product", "@id": url + "#product", "name": p["name"], "model": p["model"], "mpn": p["model"],
        "sku": p["slug"].upper(), "brand": {"@type": "Brand", "name": p["brand"]}, "category": p["category"],
        "image": URL + p["img"], "description": html.unescape(strip(p["answer"])), "url": url,
        "additionalProperty": [{"@type": "PropertyValue", "name": k, "value": v} for k, v in p["specs"]],
        "offers": {"@type": "Offer", "url": url, "price": str(p["price"]), "priceCurrency": "LKR",
                   "availability": "https://schema.org/InStock", "itemCondition": "https://schema.org/NewCondition",
                   "areaServed": "LK", "seller": {"@id": URL + "#org"}},
    }


def strip(s):
    import re
    return re.sub(r"<[^>]+>", "", s)


def card(p, root="{{root}}", featured=False):
    facts = "".join(f"<li>{html.escape(f)}</li>" for f in p["facts"][:4])
    return (f'<article class="card product reveal">'
            f'<a class="product-photo" href="{root}shop/{p["slug"]}/"><img src="{root}{p["img"]}" alt="{p["name"]} {p["kind"].lower()}" width="{p["w"]}" height="{p["h"]}" loading="lazy"></a>'
            f'<span class="post-cat">{p["brand"]}</span>'
            f'<h3><a href="{root}shop/{p["slug"]}/">{p["name"]}</a></h3>'
            f'<p class="muted">{p["kind"]}</p>'
            f'<div class="price">{lkr(p["price"])}</div><ul>{facts}</ul>'
            f'<a class="btn btn-{"primary" if featured else "outline"} btn-sm" href="{root}shop/{p["slug"]}/">View details</a></article>')


def product_page(p):
    path = f"shop/{p['slug']}/"
    others = sorted(PRODUCTS, key=lambda x: x["price"])
    meta = {
        "path": path, "nav": "shop", "priority": "0.85",
        "crumbs": [["Shop", "shop/"], [p["name"], path]],
        "title": p["title"], "description": p["description"], "ogimage": p["img"], "preload": p["img"],
        "faq": p["faq"] + [["Do you install the " + p["name"] + " outside Colombo?",
                            "Yes. We deliver, install and support the " + p["name"] + " island-wide, including Colombo, Gampaha, Kandy, Kurunegala, Galle, Matara and Jaffna, and connect it to AttendanceSystem.lk attendance and payroll software."]],
        "schema": [product_schema(p)],
        "reading": ["blog/how-to-choose-fingerprint-machine-sri-lanka/", "blog/fingerprint-vs-face-recognition-attendance/", "blog/fingerprint-attendance-system-cost-sri-lanka/"],
    }
    chips = "".join(f'<span class="chip"><svg aria-hidden="true"><use href="#{i}"/></svg>{html.escape(t)}</span>' for i, t in p["chips"])
    facts = "".join(f"<li>{html.escape(f)}</li>" for f in p["facts"])
    specs = "".join(f'<tr><th scope="row">{html.escape(k)}</th><td>{html.escape(v)}</td></tr>' for k, v in p["specs"])
    best = "".join(f"<li>{html.escape(b)}</li>" for b in p["best"])
    overview = "".join(f"<p>{x}</p>" for x in p["overview"])
    rel = "".join(card(BY[s]) for s in p["related"])
    cmp_rows = "".join(
        f'<tr{CUR if o["slug"] == p["slug"] else ""}><th scope="row"><a href="{{{{root}}}}shop/{o["slug"]}/">{o["name"]}</a></th>'
        f'<td>{o["kind"]}</td><td>{html.escape(o["facts"][1].split(": ", 1)[1])}</td><td class="price">{o["price"]:,}</td></tr>'
        for o in others)
    wa = f"Hi, I'd like a quotation for the {p['name']} ({lkr(p['price'])})"
    body = f"""
<section class="page-hero">
 <div class="container page-hero-grid">
  <div>
   {{{{crumbs}}}}
   <span class="post-cat">{p["brand"]} · {p["kind"]}</span>
   <h1>{p["name"]} <span class="accent">Price in Sri Lanka</span></h1>
   <div class="answer"><strong>Quick answer:</strong> {p["answer"]}</div>
   <p class="lead">{p["lead"]}</p>
   <p class="pd-price">{lkr(p["price"])} <small>device price · in stock</small></p>
   <div class="hero-actions">
    <a class="btn btn-primary" data-wa="{html.escape(wa)}" href="{{{{root}}}}contact/?product={p["slug"]}" target="_blank" rel="noopener">Get a Quotation <svg aria-hidden="true"><use href="#i-arrow"/></svg></a>
    <a class="btn btn-ghost" href="#specs">Full specifications</a>
   </div>
  </div>
  <div class="showcase">
   <div class="pd-photo"><img src="{{{{root}}}}{p["img"]}" width="{p["w"]}" height="{p["h"]}" fetchpriority="high" alt="{p["name"]} {p["kind"].lower()} for sale in Sri Lanka"></div>
   <div class="chips">{chips}</div>
  </div>
 </div>
</section>

<section class="section" aria-labelledby="overview-title">
 <div class="container prose">
  <span class="eyebrow">Product overview</span>
  <h2 id="overview-title" class="mt-0">What is the {p["name"]}?</h2>
  {overview}
  <h3>Key facts</h3>
  <ul>{facts}</ul>
  <h3>Who it is for</h3>
  <ul>{best}</ul>
  <p><strong>Consider instead:</strong> {p["consider"]}</p>
  <h3>What you get from AttendanceSystem.lk</h3>
  <p>We supply the {p["name"]} with delivery and installation island-wide, employee enrolment guidance, warranty support in Sri Lanka and a connection to our <a href="{{{{root}}}}attendance-management-system/">attendance management system</a>. Check-ins flow into the <a href="{{{{root}}}}payroll-system-sri-lanka/">payroll system</a> to calculate working hours, late deductions, overtime, EPF, ETF and APIT automatically. Software plans are listed on the <a href="{{{{root}}}}pricing/">pricing page</a>.</p>
 </div>
</section>

<section class="section section-alt" id="specs" aria-labelledby="specs-title">
 <div class="container">
  <div class="section-head"><span class="eyebrow">Datasheet</span><h2 id="specs-title">{p["name"]} specifications</h2><p>From the manufacturer's datasheet. Optional features must be requested when ordering.</p></div>
  <div class="table-wrap reveal"><table class="spec-table"><caption>{p["name"]} technical specifications</caption><tbody>{specs}</tbody></table></div>
 </div>
</section>

<section class="section" aria-labelledby="compare-title">
 <div class="container">
  <div class="section-head"><span class="eyebrow">Compare</span><h2 id="compare-title">How the {p["name"]} compares</h2><p>All attendance machines we sell, by price. Prices in Sri Lankan Rupees.</p></div>
  <div class="table-wrap reveal"><table>
   <thead><tr><th scope="col">Model</th><th scope="col">Type</th><th scope="col">Capacity</th><th scope="col">Price (LKR)</th></tr></thead>
   <tbody>{cmp_rows}</tbody></table></div>
  <div class="section-head" style="margin-top:56px"><h2>Similar machines</h2></div>
  <div class="grid g3">{rel}</div>
 </div>
</section>

{{{{reading}}}}

<section class="section section-alt" id="faq" aria-labelledby="faq-title">
 <div class="container">
  <div class="section-head"><span class="eyebrow">FAQ</span><h2 id="faq-title">{p["name"]} FAQs</h2></div>
  {{{{faq}}}}
 </div>
</section>

{{{{cta}}}}
"""
    return meta, body


def catalogue():
    ps = sorted(PRODUCTS, key=lambda x: x["price"])
    lo, hi = ps[0]["price"], ps[-1]["price"]
    meta = {
        "path": "shop/", "nav": "shop", "crumb": "Shop", "priority": "0.9",
        "title": "Shop Attendance Machines in Sri Lanka | Prices from LKR 34,500",
        "description": f"Buy Hikvision and ZKTeco fingerprint and face recognition attendance machines in Sri Lanka. {len(ps)} models from {lkr(lo)} to {lkr(hi)}, installed island-wide.",
        "faq": [
         ["Which attendance machines do you sell in Sri Lanka?", "We sell " + ", ".join(f"the {p['name']} ({lkr(p['price'])})" for p in ps) + "."],
         ["What is the cheapest fingerprint machine you sell?", f"The {ps[0]['name']} at {lkr(ps[0]['price'])}. It supports fingerprint, M1 card and PIN, stores 3,000 fingerprints and has LAN and Wi-Fi."],
         ["Which machine supports both face and fingerprint?", "The Hikvision DS-K1T321EFWX-B (LKR 65,500) supports face, fingerprint, EM card and PIN in one terminal."],
         ["Which machine is best for power cuts?", "The ZKTeco K1000 Pro has a built-in battery rated for about 6 hours. The ZKTeco K40 Pro also has a built-in battery, and the SenseFP M2 has an optional 4-hour battery. The Hikvision terminals support a battery in the mounting bracket."],
         ["Is installation included in the price?", "Prices shown are device prices. Installation, cabling and attendance software plans are quoted separately depending on your location and number of employees."],
        ],
        "schema": [{
            "@type": "ItemList", "name": "Attendance machines for sale in Sri Lanka", "numberOfItems": len(ps),
            "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": URL + f"shop/{p['slug']}/", "name": p["name"]} for i, p in enumerate(ps)],
        }],
        "reading": ["blog/how-to-choose-fingerprint-machine-sri-lanka/", "blog/fingerprint-vs-face-recognition-attendance/", "blog/fingerprint-attendance-system-cost-sri-lanka/"],
    }
    rows = "".join(
        f'<tr><th scope="row"><a href="{{{{root}}}}shop/{p["slug"]}/">{p["name"]}</a></th><td>{p["facts"][0].split(": ", 1)[1]}</td>'
        f'<td>{html.escape(p["facts"][1].split(": ", 1)[1])}</td><td class="price">{p["price"]:,}</td></tr>' for p in ps)
    cards = "".join(card(p, featured=(p["slug"] == "hikvision-ds-k1t321efwx-b")) for p in ps)
    body = f"""
<section class="page-hero">
 <div class="container">
  {{{{crumbs}}}}
  <h1>Shop Attendance Machines in <span class="accent">Sri Lanka</span></h1>
  <div class="answer"><strong>Quick answer:</strong> We sell {len(ps)} Hikvision and ZKTeco attendance machines in Sri Lanka, priced from <strong>{lkr(lo)}</strong> (Hikvision DS-K1T8005MFWX-B fingerprint terminal) to <strong>{lkr(hi)}</strong> (Hikvision DS-K1T321EFWX-B face + fingerprint terminal). Every machine is installed island-wide and connects to AttendanceSystem.lk attendance and payroll software.</div>
  <p class="lead">Fingerprint, card and face recognition terminals from two of the world's largest access-control brands, supplied with local installation, training and support.</p>
 </div>
</section>

<section class="section" aria-labelledby="range-title">
 <div class="container">
  <div class="section-head"><span class="eyebrow">Updated {{{{updated}}}}</span><h2 id="range-title">Our attendance machine range and prices</h2></div>
  <div class="grid g3">{cards}</div>
  <div class="table-wrap reveal" style="margin-top:40px"><table>
   <caption>Device prices in Sri Lankan Rupees. Installation and software are quoted separately.</caption>
   <thead><tr><th scope="col">Model</th><th scope="col">Verification</th><th scope="col">Capacity</th><th scope="col">Price (LKR)</th></tr></thead>
   <tbody>{rows}</tbody></table></div>
 </div>
</section>

<section class="section section-alt" aria-labelledby="pick-title">
 <div class="container prose">
  <span class="eyebrow">Which one should I buy?</span>
  <h2 id="pick-title" class="mt-0">Choosing between our attendance machines</h2>
  <ul>
   <li><strong>Lowest cost with fingerprint and card:</strong> <a href="{{{{root}}}}shop/hikvision-ds-k1t8005mfwx-b/">Hikvision DS-K1T8005MFWX-B</a> (LKR 34,500).</li>
   <li><strong>Longest battery backup:</strong> <a href="{{{{root}}}}shop/zkteco-k1000-pro/">ZKTeco K1000 Pro</a> (LKR 48,000), about 6 hours.</li>
   <li><strong>Cheapest touchless option:</strong> <a href="{{{{root}}}}shop/hikvision-ds-k1t320ewx/">Hikvision DS-K1T320EWX</a> face terminal (LKR 48,500).</li>
   <li><strong>Optional Wi-Fi or GPRS with Excel reports:</strong> <a href="{{{{root}}}}shop/zkteco-k40-pro/">ZKTeco K40 Pro</a> (LKR 52,500).</li>
   <li><strong>Modern fingerprint platform with encrypted cloud push:</strong> <a href="{{{{root}}}}shop/zkteco-sensefp-m2/">ZKTeco SenseFP M2</a> (LKR 58,500).</li>
   <li><strong>Face and fingerprint in one machine:</strong> <a href="{{{{root}}}}shop/hikvision-ds-k1t321efwx-b/">Hikvision DS-K1T321EFWX-B</a> (LKR 65,500).</li>
  </ul>
  <p>Not sure? Read <a href="{{{{root}}}}fingerprint-machine-sri-lanka/#buying-guide">how to choose a fingerprint machine</a> or compare <a href="{{{{root}}}}biometric-attendance-system-sri-lanka/">biometric attendance systems</a>, then ask us for a quotation.</p>
 </div>
</section>

{{{{reading}}}}

<section class="section" id="faq" aria-labelledby="faq-title">
 <div class="container">
  <div class="section-head"><span class="eyebrow">FAQ</span><h2 id="faq-title">Buying an attendance machine: FAQs</h2></div>
  {{{{faq}}}}
 </div>
</section>

{{{{cta}}}}
"""
    return meta, body


def write(name, meta, body):
    (PAGES / name).write_text("<!--META\n" + json.dumps(meta, ensure_ascii=False, indent=1) + "\n-->" + body, encoding="utf-8")
    print("wrote src/pages/" + name)


def products_partial():
    ps = sorted(PRODUCTS, key=lambda x: x["price"])
    cards = "".join(card(p, featured=(p["slug"] == "hikvision-ds-k1t321efwx-b")) for p in ps)
    return ('<section class="section section-alt" id="products" aria-labelledby="shop-title"><div class="container">'
            '<div class="section-head"><span class="eyebrow">In stock · installed island-wide</span>'
            '<h2 id="shop-title">Attendance machines for sale in Sri Lanka</h2>'
            f'<p>Hikvision and ZKTeco fingerprint and face recognition machines from {lkr(ps[0]["price"])}. Tap a model for full specifications.</p></div>'
            f'<div class="grid g3">{cards}</div>'
            '<p class="center" style="margin-top:32px"><a class="btn btn-outline" href="{{root}}shop/">Visit the shop</a></p>'
            '</div></section>')


if __name__ == "__main__":
    (ROOT / "src" / "partials" / "products.html").write_text(products_partial(), encoding="utf-8")
    print("wrote src/partials/products.html")
    write("products.html", *catalogue())
    for p in PRODUCTS:
        write(f"product-{p['slug']}.html", *product_page(p))
