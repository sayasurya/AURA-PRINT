 Here is a brutal, comprehensive breakdown of every missing, stubbed, or half-baked feature in the Shop Panel (Counter Dashboard), evaluated against what a real-world print shop, Xerox center, or university
  copy room actually needs on a daily basis:
  ──────
  1. Zero Pricing, Billing & Cash Register (Total Absence)

  In any real commercial print counter, the primary metric is money. The current shop panel completely ignores billing:

  • No Per-Page Rate Configuration: There is no place for the shopkeeper to set pricing rates (e.g., B&W single: ₹2 / $0.10, B&W duplex: ₹3, Color: ₹10 / $0.50, Photo/Card: ₹30, Binding: ₹20).
  • No Automatic Cost Calculation: The shopkeeper cannot see what a job costs. When a customer sends a 35-page PDF with 2 copies in color, the panel displays ₹0.00 / nothing instead of computing the total
  payable amount.
  • No Payment Status Tracking: There is no toggle or status for Unpaid, Paid (Cash), Paid (UPI / QR), or Khata / Store Credit.
  • No Daily Cash Drawer / Revenue Dashboard: Zero tracking of today's earnings (e.g., Total Collection Today: ₹3,420 from 64 jobs; Cash: ₹1,200, Digital: ₹2,220).
  • No Thermal POS Receipt / Slip Printing: No integration with 2-inch / 3-inch thermal POS receipt printers (ESC/POS) to hand customers an itemized bill or pickup token slip.
  ──────
  2. Crippled Print Controls & Document Overrides

  When an order arrives in the queue, clicking "Accept & Print" blindly blasts the file to SumatraPDF with virtually zero control:

  • Hardcoded Page Count (pages: 1 Bug): In src-tauri/src/main.rs:2330, cloud documents have pages: 1 hardcoded in the Rust backend regardless of whether the PDF has 1 page or 500 pages.
  • No Selective Page Range Printing: If a student uploads a 120-page syllabus and says "only print pages 14 to 22 and page 50", the shopkeeper cannot set a page range (14-22, 50). They are forced to print all
  120 pages or leave the app to print manually from Adobe/Chrome.
  • No Duplex (Double-Sided) Printing Control: Double-sided printing is the #1 request in print shops to save paper. While SumatraPDF natively supports -print-settings "duplexlong" or "duplexshort", the shop
  panel has zero UI toggle for duplex, and the backend doesn't pass duplex arguments.
  • No Copy Count Override in Queue: If the customer changes their mind at the counter and says "make that 3 copies instead of 1", the shopkeeper cannot edit the quantity on the queue card.
  • No In-App Page Rotation (Fixing Scans): Customers frequently upload photos or scanned certificates rotated 90° sideways. There is no rotation button (Rotate 90° CW/CCW) in the queue before printing.
  • No N-Up / Multiple Pages Per Sheet: No option to print 2 pages or 4 pages per sheet (standard for study notes, slides, and cheat sheets).
  ──────
  3. Dangerous Document Lifecycle & Paper Jam Vulnerability

  • Immediate File Purging (Fatal for Paper Jams): In src/App.tsx:1240-1241, the moment the shopkeeper clicks "Accept & Print", the app immediately deletes the file from Supabase storage (await
  deleteTempDoc(job.file_url)). If the printer jams, runs out of toner, or folds the paper halfway through, the document is permanently lost, forcing the customer to re-upload.
  • No "Reprint / Print Again" Button: Once a job is marked completed or error, there is no simple one-click reprint action.
  ──────
  4. Queue Management Bottlenecks

  • No Search Bar in the Queue: When 20 customers stand in line, the shopkeeper cannot search the queue by Customer Name, Phone Number, Token, or File Name.
  • No Customer Pickup PIN / Token Verification: Prints are labeled only with whatever name the customer typed. Anyone at the counter can claim someone else's sensitive printout. There is no 4-digit pickup PIN
  or token number matching.
  • No In-App Quick Document Previewer: Clicking "Preview" or "View Doc" forces the OS to launch an external desktop application or opens a new browser tab. There is no lightweight in-app modal or thumbnail
  carousel to quickly inspect pages before wasting ink.
  • No Queue Reordering (Priority Jumping): Urgent customers (e.g., someone running late for an exam or bus) cannot be moved up the queue via drag-and-drop.
  ──────
  5. Walk-In & Offline Counter Gaps

  • No Direct Drag-and-Drop File Upload: Walk-in customers frequently bring pendrives/USBs or send files via WhatsApp Web or Bluetooth directly to the shopkeeper's PC. The shopkeeper cannot drag a file from
  their desktop into the AuraPrint panel to run it through the same auto-routed queue.
  • Volatile In-Memory Queue (Zero Local Persistence): In src/App.tsx:311, jobs is held strictly in React component state. If the shopkeeper accidentally refreshes the browser, closes the window, or if the PC
  restarts, the entire Wi-Fi print history and queue vanish instantly.
  • No History Archive or CSV / Excel Export: There is no persistent local database (SQLite/IndexedDB) storing past job logs, paper consumption, or customer history for tax, GST, or audit purposes.
  ──────
  6. Hardware Fleet & Telemetry Deficiencies

  • Superficial Printer Status: The panel only displays a binary Online / Offline badge. It provides no toner levels, paper tray warnings, or spooler jam diagnostics.
  • Rigid 2-Printer Cap (No Load Balancing): The app strictly forces choosing one B&W printer and one Color printer. Shops with multiple laser printers (e.g., three HP 1020s) cannot pool or round-robin balance
  jobs between them.
  • No Queue Pause / Resume: The shopkeeper cannot pause the entire spooler when reloading paper or changing cartridges without disconnecting the network.
  ──────
  7. Staff Security & Cashier Permissions

  • Zero Role-Based Access Control (RBAC): Shop owners employ counter staff or students. Right now, any employee can click Settings, view the Supabase backend URL, change the shop name, or sign out the owner's
  account because there is no Cashier PIN / Staff Lock mode.
  • No Audio Chime Volume / Mute Controls: When customer traffic is heavy, the doorbell chime fires constantly. There is no volume slider, sound selector, or mute toggle in the UI.
  ──────
  Summary Checklist of Missing Features
   Category                                                            │ Missing Feature                                                    │ Impact
  ─────────────────────────────────────────────────────────────────────┼────────────────────────────────────────────────────────────────────┼────────────────────────────────────────────────────────────────────
   Billing                                                             │ Per-page pricing & auto bill calculator                            │ Shopkeeper must calculate costs manually on a calculator
   Billing                                                             │ Payment status (Paid Cash, UPI, Unpaid)                            │ High risk of unpaid prints walking out
   Print Engine                                                        │ Real PDF page count (currently hardcoded to 1)                     │ Impossible to know document length in cloud orders
   Print Engine                                                        │ Page range selection (1-5, 8)                                      │ Cannot print partial chapters or forms
   Print Engine                                                        │ Duplex / Double-sided toggle                                       │ Wastes 50% paper on long documents
   Print Engine                                                        │ Document rotation (90° CW/CCW)                                     │ Sideways scans print incorrectly
   Queue                                                               │ File retention on print (Jam protection)                           │ Lost files require customer re-upload on paper jam
   Queue                                                               │ Search bar & customer PIN / token                                  │ Chaos when 10+ customers are waiting at the counter
   Queue                                                               │ In-app modal preview                                               │ Annoying context switching to external PDF viewers
   Counter Ops                                                         │ USB / Local file drag-and-drop                                     │ Cannot process walk-in files inside the system
   Data                                                                │ Persistent SQLite/IndexedDB history & CSV export                   │ Refreshing the page wipes all history; zero accounting
   Security                                                            │ Staff / Cashier Mode with PIN protection                           │ Staff can alter backend shop settings and sign out