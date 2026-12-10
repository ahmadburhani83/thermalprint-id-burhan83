# Entity Relationship Diagram (ERD) — ThermalPrint ID

Aplikasi berjalan secara *local-first* menggunakan penyimpanan persisten terstruktur (`AsyncStorage` / JSON store tervalidasi Zod).

```mermaid
erDiagram
    PRINTER_PROFILE {
        string id PK
        string name
        string connectionType "bluetooth | ble | tcp | virtual"
        string address "MAC Address or IP:Port"
        number paperWidthMm "58 | 80"
        number maxDots "384 | 576"
        number charsPerLine "32 | 48"
        string lastConnectedAt
    }

    RECEIPT_TEMPLATE {
        string id PK
        string name
        string category "indomaret | cafe | laundry | custom"
        boolean isPreset
        json storeHeader "storeName, branch, address, phone, npwp"
        json layoutConfig "paperWidthMm, offsetX, offsetY, feedBottom, lineSpacing, fontSize"
        json defaultItems "array of ReceiptItem"
        string footerText
        boolean showQrCode
        string updatedAt
    }

    RECEIPT_ITEM {
        string id PK
        string templateId FK
        string name
        number qty
        number unitPrice
        number discount
    }

    IMAGE_PRINT_JOB {
        string id PK
        string imageUri
        number paperWidthMm "58 | 80"
        number offsetX
        number offsetY
        number scalePercent
        string align "left | center | right"
        string ditherMode "floyd-steinberg | atkinson | threshold"
        number contrast
        number brightness
        string createdAt
    }

    PRINT_HISTORY {
        string id PK
        string jobType "image | receipt"
        string printerId FK
        number paperWidthMm "58 | 80"
        number bytesLength
        string status "success | failed | simulated"
        string printedAt
    }

    RECEIPT_TEMPLATE ||--o{ RECEIPT_ITEM : contains
    PRINTER_PROFILE ||--o{ PRINT_HISTORY : executes
```
