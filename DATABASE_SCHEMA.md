# SAP ERP Database Schema & Architecture Reference

> **Database Engine:** SQLite 3 (`data.db`)  
> **Domain Context:** Enterprise Laptop Manufacturing & Distribution System  
> **Scale:** 48 Relational Tables | 565 Columns | 853,398 Total Records  
> **Fiscal Time Horizon:** 2024-01-01 to 2026-09-30  
> **Multi-Currency / Multi-Entity:** 3 Plants (`1100` Pune/IN, `2100` Austin/US, `3100` Leipzig/DE) across 3 Company Codes (`1000` INR, `2000` USD, `3000` EUR)

---

## 1. Executive Summary & Database Statistics

This document provides the complete technical schema and architectural reference for the enterprise SAP SQL database. The database is organized into **8 core business modules** reflecting standard SAP ERP (ECC / S/4HANA) functional areas.

| Metric | Count / Specification |
| :--- | :--- |
| **Total Tables** | **48 Tables** |
| **Total Columns** | **565 Columns** |
| **Total Records** | **853,398 Rows** |
| **Primary Keys** | Verified 100% unique primary/composite keys documented for all 48 tables |
| **Business Modules** | 8 Modules: Organization, Master Data, SD, LE, PP, MM, IM, FI |
| **Primary Plants** | `1100` (Pune, India), `2100` (Austin, USA), `3100` (Leipzig, Germany) |
| **Company Codes & Currencies** | `1000` (India - INR), `2000` (USA - USD), `3000` (Germany - EUR) |

---

## 2. Table Directory by Functional Module

| # | Table Name | SAP Equivalent | Module | Rows | Cols | Primary Key (PK) |
| :-: | :--- | :--- | :--- | -: | -: | :--- |
| 1 | `CompanyCode` | `T001` | 1. Organizational Structure | 3 | 7 | `CompanyCode` |
| 2 | `Plant` | `T001W` | 1. Organizational Structure | 3 | 6 | `Plant` |
| 3 | `SalesOrganization` | `TVKO` | 1. Organizational Structure | 3 | 4 | `SalesOrganization` |
| 4 | `PurchasingOrganization` | `T024E` | 1. Organizational Structure | 3 | 3 | `PurchasingOrganization` |
| 5 | `StorageLocation` | `T001L` | 1. Organizational Structure | 9 | 3 | `StorageLocation, Plant` |
| 6 | `CostCenter` | `CSKS` | 1. Organizational Structure | 30 | 8 | `CostCenter, ControllingArea` |
| 7 | `ProfitCenter` | `CEPC` | 1. Organizational Structure | 24 | 7 | `ProfitCenter, ControllingArea` |
| 8 | `GLAccountMaster` | `SKA1 / SKB1` | 1. Organizational Structure | 24 | 6 | `GLAccount, CompanyCode` |
| 9 | `WorkCenter` | `CRHD` | 1. Organizational Structure | 12 | 8 | `WorkCenterId, Plant` |
| 10 | `MaterialMaster` | `MARA / MAKT` | 2. Master Data | 65 | 11 | `MaterialNumber` |
| 11 | `MaterialPlantData` | `MARC` | 2. Master Data | 195 | 9 | `MaterialNumber, Plant` |
| 12 | `MaterialValuation` | `MBEW` | 2. Master Data | 195 | 10 | `MaterialNumber, ValuationArea` |
| 13 | `CustomerMaster` | `KNA1` | 2. Master Data | 500 | 13 | `CustomerNumber` |
| 14 | `CustomerCompanyCode` | `KNB1` | 2. Master Data | 618 | 11 | `CustomerNumber, CompanyCode` |
| 15 | `VendorMaster` | `LFA1` | 2. Master Data | 300 | 13 | `VendorNumber` |
| 16 | `VendorCompanyCode` | `LFB1` | 2. Master Data | 349 | 9 | `VendorNumber, CompanyCode` |
| 17 | `SalesPriceCondition` | `A004 / KONP` | 2. Master Data | 312 | 10 | `ConditionRecordNumber` |
| 18 | `MovementType` | `T156` | 2. Master Data | 4 | 3 | `MovementType` |
| 19 | `PaymentTerms` | `T052` | 2. Master Data | 6 | 7 | `PaymentTerms` |
| 20 | `AccountingDocumentType` | `T003` | 2. Master Data | 9 | 4 | `DocumentType` |
| 21 | `SalesOrderHeader` | `VBAK` | 3. Sales & Distribution (SD) | 13,303 | 17 | `SalesOrderNumber` |
| 22 | `SalesOrderItem` | `VBAP` | 3. Sales & Distribution (SD) | 23,621 | 13 | `SalesOrderNumber, ItemNumber` |
| 23 | `BillingDocumentHeader` | `VBRK` | 3. Sales & Distribution (SD) | 13,491 | 16 | `BillingDocument` |
| 24 | `BillingDocumentItem` | `VBRP` | 3. Sales & Distribution (SD) | 23,636 | 15 | `BillingDocument, ItemNumber` |
| 25 | `DeliveryHeader` | `LIKP` | 4. Logistics & Shipping (LE / SD) | 13,087 | 12 | `DeliveryNumber` |
| 26 | `DeliveryItem` | `LIPS` | 4. Logistics & Shipping (LE / SD) | 23,232 | 11 | `DeliveryNumber, ItemNumber` |
| 27 | `ShipmentHeader` | `VTTK` | 4. Logistics & Shipping (LE / SD) | 5,319 | 11 | `ShipmentNumber` |
| 28 | `ShipmentItem` | `VTTP` | 4. Logistics & Shipping (LE / SD) | 13,087 | 3 | `ShipmentNumber, ItemNumber` |
| 29 | `BillOfMaterialHeader` | `MAST / STKO` | 5. Production Planning (PP) | 54 | 9 | `BOMNumber, MaterialNumber, Plant` |
| 30 | `BillOfMaterialItem` | `STPO` | 5. Production Planning (PP) | 558 | 6 | `BOMNumber, ItemNumber` |
| 31 | `ProductionOrderHeader` | `AFKO / AUFK` | 5. Production Planning (PP) | 5,835 | 18 | `ProductionOrderNumber` |
| 32 | `ProductionOrderComponent` | `RESB` | 5. Production Planning (PP) | 59,962 | 10 | `ReservationNumber, ReservationItem` |
| 33 | `ProductionOrderOperation` | `AFVC` | 5. Production Planning (PP) | 17,505 | 6 | `ProductionOrderNumber, OperationNumber` |
| 34 | `ProductionConfirmation` | `AFRU` | 5. Production Planning (PP) | 17,423 | 11 | `ConfirmationNumber, ConfirmationCounter` |
| 35 | `PurchaseOrderHeader` | `EKKO` | 6. Materials Management & Purchasing (MM) | 12,949 | 12 | `PurchaseOrderNumber` |
| 36 | `PurchaseOrderItem` | `EKPO` | 6. Materials Management & Purchasing (MM) | 18,410 | 16 | `PurchaseOrderNumber, ItemNumber` |
| 37 | `PurchaseOrderHistory` | `EKBE` | 6. Materials Management & Purchasing (MM) | 36,421 | 14 | `PurchaseOrderNumber, ItemNumber, TransactionType, FiscalYear, DocumentNumber, DocumentItem` |
| 38 | `SupplierInvoiceHeader` | `RBKP` | 6. Materials Management & Purchasing (MM) | 12,745 | 14 | `InvoiceDocumentNumber, FiscalYear` |
| 39 | `SupplierInvoiceItem` | `RSEG` | 6. Materials Management & Purchasing (MM) | 18,135 | 12 | `InvoiceDocumentNumber, FiscalYear, ItemNumber` |
| 40 | `StockByStorageLocation` | `MARD` | 7. Inventory Management (IM) | 195 | 5 | `MaterialNumber, Plant, StorageLocation` |
| 41 | `MaterialDocumentHeader` | `MKPF` | 7. Inventory Management (IM) | 37,575 | 10 | `MaterialDocumentNumber, MaterialDocumentYear` |
| 42 | `MaterialDocumentItem` | `MSEG` | 7. Inventory Management (IM) | 107,405 | 22 | `MaterialDocumentNumber, MaterialDocumentYear, ItemNumber` |
| 43 | `AccountingDocumentHeader` | `BKPF` | 8. Financial Accounting (FI) | 92,863 | 18 | `CompanyCode, DocumentNumber, FiscalYear` |
| 44 | `AccountingDocumentLineItem` | `BSEG` | 8. Financial Accounting (FI) | 228,635 | 32 | `CompanyCode, DocumentNumber, FiscalYear, LineItem` |
| 45 | `CustomerOpenItems` | `BSID` | 8. Financial Accounting (FI) | 2,359 | 25 | `CustomerNumber, CompanyCode, DocumentNumber` |
| 46 | `CustomerClearedItems` | `BSAD` | 8. Financial Accounting (FI) | 21,935 | 25 | `CustomerNumber, CompanyCode, DocumentNumber` |
| 47 | `VendorOpenItems` | `BSIK` | 8. Financial Accounting (FI) | 1,820 | 25 | `VendorNumber, CompanyCode, DocumentNumber` |
| 48 | `VendorClearedItems` | `BSAK` | 8. Financial Accounting (FI) | 29,174 | 25 | `VendorNumber, CompanyCode, DocumentNumber` |

---

## 3. High-Level Entity Relationship Architecture

The database models end-to-end manufacturing, supply chain, and order-to-cash/procure-to-pay processes. Key relational flows are illustrated below:

### 3.1 Order-to-Cash (SD & LE Flow)
```mermaid
graph LR
    CM[CustomerMaster] -->|SoldToParty| SOH[SalesOrderHeader]
    SOH -->|SalesOrderNumber| SOI[SalesOrderItem]
    MM[MaterialMaster] -->|MaterialNumber| SOI
    SOH -->|SalesOrderNumber| DI[DeliveryItem]
    DH[DeliveryHeader] -->|DeliveryNumber| DI
    DH -->|DeliveryNumber| SI[ShipmentItem]
    SH[ShipmentHeader] -->|ShipmentNumber| SI
    SOH -->|SalesOrderNumber| BDI[BillingDocumentItem]
    BDH[BillingDocumentHeader] -->|BillingDocument| BDI
    BDH -->|BillingDocument| ADL[AccountingDocumentLineItem]
    ADH[AccountingDocumentHeader] -->|DocumentNumber| ADL
```

### 3.2 Procure-to-Pay & Manufacturing (MM & PP Flow)
```mermaid
graph LR
    VM[VendorMaster] -->|VendorNumber| POH[PurchaseOrderHeader]
    POH -->|PurchaseOrderNumber| POI[PurchaseOrderItem]
    POI -->|PO Number & Item| POHist[PurchaseOrderHistory]
    POI -->|PO Number & Item| MDItem[MaterialDocumentItem]
    MDItem -->|MatDocNumber| MDHead[MaterialDocumentHeader]
    POH -->|PurchaseOrderNumber| SII[SupplierInvoiceItem]
    SIH[SupplierInvoiceHeader] -->|InvoiceDocumentNumber| SII
    BOMH[BillOfMaterialHeader] -->|BOMNumber| BOMI[BillOfMaterialItem]
    PRODH[ProductionOrderHeader] -->|ProductionOrderNumber| POC[ProductionOrderComponent]
    PRODH -->|ProductionOrderNumber| POO[ProductionOrderOperation]
    PRODH -->|ProductionOrderNumber| CONF[ProductionConfirmation]
```

---

## 4. Key Joins & Foreign Key Cheat Sheet

Below are the canonical join paths between transaction headers, line items, and master entities:

| Business Relationship | From Table.Column | Join Condition | To Table.Column |
| :--- | :--- | :--- | :--- |
| **Sales Order Header -> Customer** | `SalesOrderHeader.SoldToParty` | `=` | `CustomerMaster.CustomerNumber` |
| **Sales Order Line Items** | `SalesOrderItem.SalesOrderNumber` | `=` | `SalesOrderHeader.SalesOrderNumber` |
| **Sales Order Item -> Product** | `SalesOrderItem.MaterialNumber` | `=` | `MaterialMaster.MaterialNumber` |
| **Delivery -> Customer** | `DeliveryHeader.ShipToParty` | `=` | `CustomerMaster.CustomerNumber` |
| **Delivery Line Items** | `DeliveryItem.DeliveryNumber` | `=` | `DeliveryHeader.DeliveryNumber` |
| **Billing Invoice -> Customer** | `BillingDocumentHeader.Payer` | `=` | `CustomerMaster.CustomerNumber` |
| **Billing Line Items** | `BillingDocumentItem.BillingDocument` | `=` | `BillingDocumentHeader.BillingDocument` |
| **Shipment -> Carrier Vendor** | `ShipmentHeader.CarrierVendor` | `=` | `VendorMaster.VendorNumber` |
| **Shipment Item -> Delivery** | `ShipmentItem.DeliveryNumber` | `=` | `DeliveryHeader.DeliveryNumber` |
| **Purchase Order -> Supplier** | `PurchaseOrderHeader.VendorNumber` | `=` | `VendorMaster.VendorNumber` |
| **Purchase Order Line Items** | `PurchaseOrderItem.PurchaseOrderNumber` | `=` | `PurchaseOrderHeader.PurchaseOrderNumber` |
| **PO History -> Purchase Order** | `PurchaseOrderHistory.PurchaseOrderNumber` | `=` | `PurchaseOrderHeader.PurchaseOrderNumber` |
| **Supplier Invoice -> Vendor** | `SupplierInvoiceHeader.InvoicingParty` | `=` | `VendorMaster.VendorNumber` |
| **Supplier Invoice Line Items** | `SupplierInvoiceItem.InvoiceDocumentNumber`| `=` | `SupplierInvoiceHeader.InvoiceDocumentNumber`|
| **Production Order -> BOM** | `ProductionOrderHeader.BOMNumber` | `=` | `BillOfMaterialHeader.BOMNumber` |
| **Production Order Line Components**| `ProductionOrderComponent.ProductionOrderNumber`| `=` | `ProductionOrderHeader.ProductionOrderNumber`|
| **Production Confirmations** | `ProductionConfirmation.ProductionOrderNumber`| `=` | `ProductionOrderHeader.ProductionOrderNumber`|
| **Inventory Stock -> Material** | `StockByStorageLocation.MaterialNumber` | `=` | `MaterialMaster.MaterialNumber` |
| **Inventory Stock -> Plant** | `StockByStorageLocation.Plant` | `=` | `Plant.Plant` |
| **Accounting Line Items** | `AccountingDocumentLineItem.DocumentNumber`| `=` | `AccountingDocumentHeader.DocumentNumber`|
| **Customer Open Receivables** | `CustomerOpenItems.CustomerNumber` | `=` | `CustomerMaster.CustomerNumber` |
| **Vendor Open Payables** | `VendorOpenItems.VendorNumber` | `=` | `VendorMaster.VendorNumber` |

---

## 5. Comprehensive Table & Column Specifications

Below is the complete reference for all 48 tables and 565 columns, organized by module:

### Module: 1. Organizational Structure

#### `CompanyCode`
- **SAP Equivalent Table:** `T001`
- **Description:** Top-level legal financial entity representing distinct registered corporate entities (India, US, Germany).
- **Row Count:** 3 records
- **Column Count:** 7 columns
- **Primary Key:** `CompanyCode`
- **Foreign Keys:** None (Root / Master Entity)

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `CompanyCode` | `INTEGER` | **PK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 2 | `CompanyName` | `TEXT` | **Attribute** | Legal corporate name of the company code |
| 3 | `City` | `TEXT` | **Attribute** | Operational field attribute (e.g. `Pune`) |
| 4 | `Country` | `TEXT` | **Attribute** | Operational field attribute (e.g. `IN`) |
| 5 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |
| 6 | `ChartOfAccounts` | `TEXT` | **Attribute** | Operational field attribute (e.g. `ACCA`) |
| 7 | `FiscalYearVariant` | `TEXT` | **Attribute** | Operational field attribute (e.g. `K4`) |

---

#### `Plant`
- **SAP Equivalent Table:** `T001W`
- **Description:** Manufacturing facilities, assembly plants, and major logistics warehouses.
- **Row Count:** 3 records
- **Column Count:** 6 columns
- **Primary Key:** `Plant`
- **Foreign Keys:** `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `Plant` | `INTEGER` | **PK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 2 | `PlantName` | `TEXT` | **Attribute** | Full operational name of the plant (e.g. `Pune Assembly Plant`) |
| 3 | `CompanyCode` | `INTEGER` | **FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 4 | `City` | `TEXT` | **Attribute** | Operational field attribute (e.g. `Pune`) |
| 5 | `Region` | `TEXT` | **Attribute** | Operational field attribute (e.g. `MH`) |
| 6 | `Country` | `TEXT` | **Attribute** | Operational field attribute (e.g. `IN`) |

---

#### `SalesOrganization`
- **SAP Equivalent Table:** `TVKO`
- **Description:** Organizational unit responsible for selling products and negotiating sales conditions.
- **Row Count:** 3 records
- **Column Count:** 4 columns
- **Primary Key:** `SalesOrganization`
- **Foreign Keys:** `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `SalesOrganization` | `INTEGER` | **PK** | Sales org code responsible for sales & distribution (e.g. 1000, 2000, 3000) (e.g. `1000`) |
| 2 | `SalesOrganizationName` | `TEXT` | **Attribute** | Descriptive title of the sales organization |
| 3 | `CompanyCode` | `INTEGER` | **FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 4 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |

---

#### `PurchasingOrganization`
- **SAP Equivalent Table:** `T024E`
- **Description:** Organizational unit responsible for procuring materials and negotiating vendor contracts.
- **Row Count:** 3 records
- **Column Count:** 3 columns
- **Primary Key:** `PurchasingOrganization`
- **Foreign Keys:** `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `PurchasingOrganization` | `INTEGER` | **PK** | Purchasing org code negotiating procurement terms (1000, 2000, 3000) (e.g. `1000`) |
| 2 | `PurchasingOrganizationName` | `TEXT` | **Attribute** | Descriptive title of the purchasing organization (e.g. `Procurement Pune`) |
| 3 | `CompanyCode` | `INTEGER` | **FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |

---

#### `StorageLocation`
- **SAP Equivalent Table:** `T001L`
- **Description:** Subdivision of a plant where physical inventory is stored (Raw Materials, Finished Goods, Scrap).
- **Row Count:** 9 records
- **Column Count:** 3 columns
- **Primary Key:** `StorageLocation`, `Plant`
- **Foreign Keys:** `Plant` &rarr; `Plant.Plant`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `Plant` | `INTEGER` | **PK, FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 2 | `StorageLocation` | `TEXT` | **PK** | Warehouse storage bin/depot (RM01=Raw Mat, FG01=Finished Goods, SP01=Spares) (e.g. `RM01`) |
| 3 | `StorageLocationName` | `TEXT` | **Attribute** | Name of the storage location within the plant (e.g. `Raw Material Store`) |

---

#### `CostCenter`
- **SAP Equivalent Table:** `CSKS`
- **Description:** Organizational unit in Controlling (CO) that tracks operational overhead and expense incurrence.
- **Row Count:** 30 records
- **Column Count:** 8 columns
- **Primary Key:** `CostCenter`, `ControllingArea`
- **Foreign Keys:** `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `ControllingArea` | `TEXT` | **PK** | Controlling (CO) Area code spanning legal entities (e.g. `AC00`) |
| 2 | `CostCenter` | `TEXT` | **PK** | Cost Center code for operational overhead allocation (e.g. `CC1000ASM`) |
| 3 | `CostCenterName` | `TEXT` | **Attribute** | Department / Cost Center description (e.g. `Assembly Lines Pune`) |
| 4 | `CompanyCode` | `INTEGER` | **FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 5 | `CostCenterCategory` | `TEXT` | **Attribute** | Monetary amount / value field (e.g. `F`) |
| 6 | `ProfitCenter` | `TEXT` | **Attribute** | Profit Center code for internal profitability and revenue reporting (e.g. `PC1000MFG`) |
| 7 | `ValidFrom` | `TEXT` | **Attribute** | Operational field attribute (e.g. `2020-01-01`) |
| 8 | `ValidTo` | `TEXT` | **Attribute** | Operational field attribute (e.g. `9999-12-31`) |

---

#### `ProfitCenter`
- **SAP Equivalent Table:** `CEPC`
- **Description:** Organizational unit in Controlling (CO) reflecting management-oriented profitability and revenue reporting.
- **Row Count:** 24 records
- **Column Count:** 7 columns
- **Primary Key:** `ProfitCenter`, `ControllingArea`
- **Foreign Keys:** `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `ControllingArea` | `TEXT` | **PK** | Controlling (CO) Area code spanning legal entities (e.g. `AC00`) |
| 2 | `ProfitCenter` | `TEXT` | **PK** | Profit Center code for internal profitability and revenue reporting (e.g. `PC1000EDU`) |
| 3 | `ProfitCenterName` | `TEXT` | **Attribute** | Name of profit center / business unit (e.g. `Education Laptops IN`) |
| 4 | `CompanyCode` | `INTEGER` | **FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 5 | `Segment` | `TEXT` | **Attribute** | Operational field attribute (e.g. `EDU`) |
| 6 | `ValidFrom` | `TEXT` | **Attribute** | Operational field attribute (e.g. `2020-01-01`) |
| 7 | `ValidTo` | `TEXT` | **Attribute** | Operational field attribute (e.g. `9999-12-31`) |

---

#### `GLAccountMaster`
- **SAP Equivalent Table:** `SKA1 / SKB1`
- **Description:** General Ledger master accounts for financial reporting and balance sheet/P&L accounting.
- **Row Count:** 24 records
- **Column Count:** 6 columns
- **Primary Key:** `GLAccount`, `CompanyCode`
- **Foreign Keys:** `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `ChartOfAccounts` | `TEXT` | **Attribute** | Operational field attribute (e.g. `ACCA`) |
| 2 | `GLAccount` | `INTEGER` | **PK** | General Ledger account number in Chart of Accounts (e.g. `113100`) |
| 3 | `GLAccountName` | `TEXT` | **Attribute** | Operational field attribute (e.g. `Bank - Current Account`) |
| 4 | `AccountCategory` | `TEXT` | **Attribute** | Operational field attribute (e.g. `Balance Sheet`) |
| 5 | `AccountGroup` | `TEXT` | **Attribute** | Operational field attribute (e.g. `FIN`) |
| 6 | `ReconciliationAccountType` | `TEXT` | **Attribute** | Operational field attribute (e.g. `None`) |

---

#### `WorkCenter`
- **SAP Equivalent Table:** `CRHD`
- **Description:** Machines, assembly lines, or technician workstations where manufacturing operations are executed.
- **Row Count:** 12 records
- **Column Count:** 8 columns
- **Primary Key:** `WorkCenterId`, `Plant`
- **Foreign Keys:** `Plant` &rarr; `Plant.Plant`; `CostCenter` &rarr; `CostCenter.CostCenter`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `WorkCenterId` | `INTEGER` | **PK** | Work center code for machine or manual assembly line (e.g. `10000001`) |
| 2 | `WorkCenter` | `TEXT` | **Attribute** | Operational field attribute (e.g. `ASSY01`) |
| 3 | `Plant` | `INTEGER` | **PK, FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 4 | `WorkCenterName` | `TEXT` | **Attribute** | Operational description of the assembly / testing line (e.g. `Assembly Line 1 Pune`) |
| 5 | `WorkCenterCategory` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1`) |
| 6 | `CostCenter` | `TEXT` | **FK** | Cost Center code for operational overhead allocation (e.g. `CC1000ASM`) |
| 7 | `CapacityHoursPerDay` | `REAL` | **Attribute** | Operational field attribute (e.g. `16.0`) |
| 8 | `ActivityRatePerHour` | `REAL` | **Attribute** | Operational field attribute (e.g. `650.0`) |

---

### Module: 2. Master Data

#### `MaterialMaster`
- **SAP Equivalent Table:** `MARA / MAKT`
- **Description:** Master catalog of all raw materials, semi-finished goods, consumables, and finished laptop products.
- **Row Count:** 65 records
- **Column Count:** 11 columns
- **Primary Key:** `MaterialNumber`
- **Foreign Keys:** None (Root / Master Entity)

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `MaterialNumber` | `TEXT` | **PK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-EM14-R5-8-256`) |
| 2 | `MaterialDescription` | `TEXT` | **Attribute** | Full product / part description |
| 3 | `MaterialType` | `TEXT` | **Attribute** | SAP material type category (FERT, ROH, HALB, HIBE) (e.g. `FERT`) |
| 4 | `MaterialGroup` | `TEXT` | **Attribute** | Operational field attribute (e.g. `LAPTOP-EDU`) |
| 5 | `ProductLine` | `TEXT` | **Attribute** | Target business product category (Gaming, Enterprise, UltraLight, etc.) (e.g. `EduMate 14`) |
| 6 | `BaseUnit` | `TEXT` | **Attribute** | Unit of measure for stocking (EA=Each, KG, M) (e.g. `EA`) |
| 7 | `GrossWeightKg` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `2.55`) |
| 8 | `NetWeightKg` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `1.45`) |
| 9 | `Division` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 10 | `CreatedDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2023-10-02`) |
| 11 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `MDM_ADMIN`) |

---

#### `MaterialPlantData`
- **SAP Equivalent Table:** `MARC`
- **Description:** Plant-specific MRP, replenishment, safety stock, lead times, and procurement parameters for materials.
- **Row Count:** 195 records
- **Column Count:** 9 columns
- **Primary Key:** `MaterialNumber`, `Plant`
- **Foreign Keys:** `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `Plant` &rarr; `Plant.Plant`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `MaterialNumber` | `TEXT` | **PK, FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-EM14-R5-8-256`) |
| 2 | `Plant` | `INTEGER` | **PK, FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 3 | `ProcurementType` | `TEXT` | **Attribute** | Operational field attribute (e.g. `E`) |
| 4 | `MRPType` | `TEXT` | **Attribute** | Operational field attribute (e.g. `PD`) |
| 5 | `MRPController` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1`) |
| 6 | `PlannedDeliveryDays` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 7 | `InHouseProductionDays` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `5`) |
| 8 | `SafetyStock` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `0.0`) |
| 9 | `ProfitCenter` | `TEXT` | **Attribute** | Profit Center code for internal profitability and revenue reporting (e.g. `PC1000EDU`) |

---

#### `MaterialValuation`
- **SAP Equivalent Table:** `MBEW`
- **Description:** Inventory valuation records tracking standard cost, moving average price, and stock valuation per valuation area.
- **Row Count:** 195 records
- **Column Count:** 10 columns
- **Primary Key:** `MaterialNumber`, `ValuationArea`
- **Foreign Keys:** `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `ValuationArea` &rarr; `Plant.Plant`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `MaterialNumber` | `TEXT` | **PK, FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-EM14-R5-8-256`) |
| 2 | `ValuationArea` | `INTEGER` | **PK, FK** | Operational field attribute (e.g. `1100`) |
| 3 | `PriceControl` | `TEXT` | **Attribute** | Monetary amount / value field (e.g. `S`) |
| 4 | `StandardPrice` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `43327.2`) |
| 5 | `MovingAveragePrice` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `43327.2`) |
| 6 | `PriceUnit` | `INTEGER` | **Attribute** | Monetary amount / value field (e.g. `1`) |
| 7 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |
| 8 | `ValuationClass` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `7920`) |
| 9 | `TotalStock` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `1042.0`) |
| 10 | `TotalValue` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `45146942.4`) |

---

#### `CustomerMaster`
- **SAP Equivalent Table:** `KNA1`
- **Description:** General customer entity master records including names, addresses, country, and account group.
- **Row Count:** 500 records
- **Column Count:** 13 columns
- **Primary Key:** `CustomerNumber`
- **Foreign Keys:** None (Root / Master Entity)

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `CustomerNumber` | `INTEGER` | **PK** | Unique customer account identifier (e.g. `1000001`) |
| 2 | `CustomerName` | `TEXT` | **Attribute** | Primary business / corporate name of the customer |
| 3 | `CustomerName2` | `REAL` | **Attribute** | Operational field attribute (e.g. `None`) |
| 4 | `Street` | `TEXT` | **Attribute** | Operational field attribute (e.g. `Unit 9 Business Centre`) |
| 5 | `City` | `TEXT` | **Attribute** | Operational field attribute (e.g. `Bengaluru`) |
| 6 | `PostalCode` | `TEXT` | **Attribute** | Identifier code (e.g. `560100`) |
| 7 | `Region` | `TEXT` | **Attribute** | Operational field attribute (e.g. `KA`) |
| 8 | `Country` | `TEXT` | **Attribute** | Operational field attribute (e.g. `IN`) |
| 9 | `LanguageKey` | `TEXT` | **Attribute** | Operational field attribute (e.g. `E`) |
| 10 | `AccountGroup` | `TEXT` | **Attribute** | Operational field attribute (e.g. `KUNA`) |
| 11 | `IndustryKey` | `TEXT` | **Attribute** | Operational field attribute (e.g. `CORP`) |
| 12 | `CreatedDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2022-10-14`) |
| 13 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `MDM_ADMIN`) |

---

#### `CustomerCompanyCode`
- **SAP Equivalent Table:** `KNB1`
- **Description:** Company-code-specific financial customer records, payment terms, and credit limits.
- **Row Count:** 618 records
- **Column Count:** 11 columns
- **Primary Key:** `CustomerNumber`, `CompanyCode`
- **Foreign Keys:** `CustomerNumber` &rarr; `CustomerMaster.CustomerNumber`; `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `CustomerNumber` | `INTEGER` | **PK, FK** | Unique customer account identifier (e.g. `1000001`) |
| 2 | `CompanyCode` | `INTEGER` | **PK, FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 3 | `ReconciliationAccount` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `140000`) |
| 4 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `0003`) |
| 5 | `PaymentMethods` | `TEXT` | **Attribute** | Operational field attribute (e.g. `T`) |
| 6 | `PaymentBlock` | `REAL` | **Attribute** | Operational field attribute (e.g. `None`) |
| 7 | `AccountingClerk` | `TEXT` | **Attribute** | Operational field attribute (e.g. `A2`) |
| 8 | `SalesEmployeeNumber` | `INTEGER` | **Attribute** | Identifier code (e.g. `10000156`) |
| 9 | `CreditLimit` | `REAL` | **Attribute** | Operational field attribute (e.g. `10800000.0`) |
| 10 | `CreatedDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2017-03-20`) |
| 11 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `MDM_USER1`) |

---

#### `VendorMaster`
- **SAP Equivalent Table:** `LFA1`
- **Description:** General vendor/supplier records including address, country, and industry classifications.
- **Row Count:** 300 records
- **Column Count:** 13 columns
- **Primary Key:** `VendorNumber`
- **Foreign Keys:** None (Root / Master Entity)

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `VendorNumber` | `INTEGER` | **PK** | Unique supplier / vendor account identifier (e.g. `2000001`) |
| 2 | `VendorName` | `TEXT` | **Attribute** | Primary business name of the vendor (e.g. `Kinetic Microsystems Inc`) |
| 3 | `VendorName2` | `REAL` | **Attribute** | Operational field attribute (e.g. `None`) |
| 4 | `Street` | `TEXT` | **Attribute** | Operational field attribute (e.g. `47 Technology Boulevard`) |
| 5 | `City` | `TEXT` | **Attribute** | Operational field attribute (e.g. `San Jose`) |
| 6 | `PostalCode` | `INTEGER` | **Attribute** | Identifier code (e.g. `95113`) |
| 7 | `Region` | `TEXT` | **Attribute** | Operational field attribute (e.g. `CA`) |
| 8 | `Country` | `TEXT` | **Attribute** | Operational field attribute (e.g. `US`) |
| 9 | `LanguageKey` | `TEXT` | **Attribute** | Operational field attribute (e.g. `E`) |
| 10 | `AccountGroup` | `TEXT` | **Attribute** | Operational field attribute (e.g. `KRED`) |
| 11 | `IndustryKey` | `TEXT` | **Attribute** | Operational field attribute (e.g. `CPU`) |
| 12 | `CreatedDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2018-06-06`) |
| 13 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `MDM_USER1`) |

---

#### `VendorCompanyCode`
- **SAP Equivalent Table:** `LFB1`
- **Description:** Company-code-specific vendor financial accounting configurations, payment terms, and reconciliation accounts.
- **Row Count:** 349 records
- **Column Count:** 9 columns
- **Primary Key:** `VendorNumber`, `CompanyCode`
- **Foreign Keys:** `VendorNumber` &rarr; `VendorMaster.VendorNumber`; `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `VendorNumber` | `INTEGER` | **PK, FK** | Unique supplier / vendor account identifier (e.g. `2000001`) |
| 2 | `CompanyCode` | `INTEGER` | **PK, FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 3 | `ReconciliationAccount` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `160000`) |
| 4 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `0004`) |
| 5 | `PaymentMethods` | `TEXT` | **Attribute** | Operational field attribute (e.g. `T`) |
| 6 | `PaymentBlock` | `REAL` | **Attribute** | Operational field attribute (e.g. `None`) |
| 7 | `AccountingClerk` | `TEXT` | **Attribute** | Operational field attribute (e.g. `P1`) |
| 8 | `CreatedDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2016-10-02`) |
| 9 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `MDM_USER2`) |

---

#### `SalesPriceCondition`
- **SAP Equivalent Table:** `A004 / KONP`
- **Description:** Pricing conditions, base prices, discounts, and currency pricing records per material and distribution channel.
- **Row Count:** 312 records
- **Column Count:** 10 columns
- **Primary Key:** `ConditionRecordNumber`
- **Foreign Keys:** `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `SalesOrganization` &rarr; `SalesOrganization.SalesOrganization`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `ConditionRecordNumber` | `INTEGER` | **PK** | Identifier code (e.g. `10001`) |
| 2 | `ConditionType` | `TEXT` | **Attribute** | Operational field attribute (e.g. `PR00`) |
| 3 | `SalesOrganization` | `INTEGER` | **FK** | Sales org code responsible for sales & distribution (e.g. 1000, 2000, 3000) (e.g. `1000`) |
| 4 | `DistributionChannel` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `10`) |
| 5 | `MaterialNumber` | `TEXT` | **FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-EM14-R5-8-256`) |
| 6 | `ConditionAmount` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `53699.0`) |
| 7 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |
| 8 | `PricingUnit` | `INTEGER` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `1`) |
| 9 | `ValidFrom` | `TEXT` | **Attribute** | Operational field attribute (e.g. `2024-01-01`) |
| 10 | `ValidTo` | `TEXT` | **Attribute** | Operational field attribute (e.g. `2025-03-31`) |

---

#### `MovementType`
- **SAP Equivalent Table:** `T156`
- **Description:** Standard SAP 3-digit inventory movement classification codes (101 GR, 261 GI to prod, 601 GI delivery, etc.).
- **Row Count:** 4 records
- **Column Count:** 3 columns
- **Primary Key:** `MovementType`
- **Foreign Keys:** None (Root / Master Entity)

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `MovementType` | `INTEGER` | **PK** | Standard SAP movement type (101=GR from PO, 261=GI to Prod, 601=GI Delivery, 561=Initial Stock) (e.g. `101`) |
| 2 | `MovementTypeDescription` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 3 | `DebitCreditIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `S`) |

---

#### `PaymentTerms`
- **SAP Equivalent Table:** `T052`
- **Description:** Master payment terms configuration defining cash discounts, credit periods, and net payment days.
- **Row Count:** 6 records
- **Column Count:** 7 columns
- **Primary Key:** `PaymentTerms`
- **Foreign Keys:** None (Root / Master Entity)

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `PaymentTerms` | `TEXT` | **PK** | Operational field attribute (e.g. `0001`) |
| 2 | `PaymentTermsDescription` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 3 | `DiscountDays1` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `14`) |
| 4 | `DiscountPercent1` | `REAL` | **Attribute** | Operational field attribute (e.g. `3.0`) |
| 5 | `DiscountDays2` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `30`) |
| 6 | `DiscountPercent2` | `REAL` | **Attribute** | Operational field attribute (e.g. `2.0`) |
| 7 | `NetPaymentDays` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `45`) |

---

#### `AccountingDocumentType`
- **SAP Equivalent Table:** `T003`
- **Description:** FI document types classifying transactions (e.g., RV for Billing, RE for Vendor Invoice, KZ for Payment).
- **Row Count:** 9 records
- **Column Count:** 4 columns
- **Primary Key:** `DocumentType`
- **Foreign Keys:** None (Root / Master Entity)

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `DocumentType` | `TEXT` | **PK** | FI document type (RV=Billing, RE=Vendor Inv, KZ=Vendor Pay, DZ=Customer Pay, WE=GR, WA=GI) (e.g. `RV`) |
| 2 | `DocumentTypeDescription` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 3 | `AllowedAccountTypes` | `TEXT` | **Attribute** | Operational field attribute (e.g. `D S`) |
| 4 | `NumberRangeStart` | `INTEGER` | **Attribute** | Identifier code (e.g. `1800000001`) |

---

### Module: 3. Sales & Distribution (SD)

#### `SalesOrderHeader`
- **SAP Equivalent Table:** `VBAK`
- **Description:** Customer sales order transaction headers capturing customer order details, totals, currency, and overall order status.
- **Row Count:** 13,303 records
- **Column Count:** 17 columns
- **Primary Key:** `SalesOrderNumber`
- **Foreign Keys:** `SoldToParty` &rarr; `CustomerMaster.CustomerNumber`; `CompanyCode` &rarr; `CompanyCode.CompanyCode`; `SalesOrganization` &rarr; `SalesOrganization.SalesOrganization`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `SalesOrderNumber` | `INTEGER` | **PK** | Sales order document number (SD sales order header) (e.g. `10000001`) |
| 2 | `SalesDocumentType` | `TEXT` | **Attribute** | Operational field attribute (e.g. `OR`) |
| 3 | `SalesOrganization` | `INTEGER` | **FK** | Sales org code responsible for sales & distribution (e.g. 1000, 2000, 3000) (e.g. `1000`) |
| 4 | `DistributionChannel` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `20`) |
| 5 | `Division` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 6 | `SoldToParty` | `INTEGER` | **FK** | Operational field attribute (e.g. `1000067`) |
| 7 | `CompanyCode` | `INTEGER` | **FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 8 | `OrderDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-01`) |
| 9 | `CreatedDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-01`) |
| 10 | `CreatedTime` | `TEXT` | **Attribute** | Timestamp or time field (HH:MM:SS) (e.g. `11:45:55`) |
| 11 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `SD_USER1`) |
| 12 | `RequestedDeliveryDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-12`) |
| 13 | `CustomerPurchaseOrder` | `TEXT` | **Attribute** | Operational field attribute (e.g. `PO-0067-88116`) |
| 14 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `0002`) |
| 15 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |
| 16 | `NetValue` | `REAL` | **Attribute** | Net monetary amount excluding tax (e.g. `15147627.3`) |
| 17 | `OverallStatus` | `TEXT` | **Attribute** | Sales order completion status (A=Open, B=Partially Delivered, C=Complete) (e.g. `C`) |

---

#### `SalesOrderItem`
- **SAP Equivalent Table:** `VBAP`
- **Description:** Individual line items of sales orders specifying product requested, ordered quantity, unit price, and plant.
- **Row Count:** 23,621 records
- **Column Count:** 13 columns
- **Primary Key:** `SalesOrderNumber`, `ItemNumber`
- **Foreign Keys:** `SalesOrderNumber` &rarr; `SalesOrderHeader.SalesOrderNumber`; `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `Plant` &rarr; `Plant.Plant`; `StorageLocation` &rarr; `StorageLocation.StorageLocation`; `ProfitCenter` &rarr; `ProfitCenter.ProfitCenter`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `SalesOrderNumber` | `INTEGER` | **PK, FK** | Sales order document number (SD sales order header) (e.g. `10000001`) |
| 2 | `ItemNumber` | `INTEGER` | **PK** | Sequential line item number (10, 20, 30...) (e.g. `10`) |
| 3 | `MaterialNumber` | `TEXT` | **FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-AB15-I5-8-512`) |
| 4 | `ItemDescription` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 5 | `ItemCategory` | `TEXT` | **Attribute** | Operational field attribute (e.g. `TAN`) |
| 6 | `OrderQuantity` | `REAL` | **Attribute** | Total ordered quantity by the customer (e.g. `105.0`) |
| 7 | `SalesUnit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `EA`) |
| 8 | `NetPrice` | `REAL` | **Attribute** | Net unit price per pricing unit (e.g. `61673.97`) |
| 9 | `NetValue` | `REAL` | **Attribute** | Net monetary amount excluding tax (e.g. `6475766.85`) |
| 10 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |
| 11 | `Plant` | `INTEGER` | **FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 12 | `StorageLocation` | `TEXT` | **FK** | Warehouse storage bin/depot (RM01=Raw Mat, FG01=Finished Goods, SP01=Spares) (e.g. `FG01`) |
| 13 | `ProfitCenter` | `TEXT` | **FK** | Profit Center code for internal profitability and revenue reporting (e.g. `PC1000BIZ`) |

---

#### `BillingDocumentHeader`
- **SAP Equivalent Table:** `VBRK`
- **Description:** Customer invoice headers generated from deliveries or sales orders, capturing billing net value and taxes.
- **Row Count:** 13,491 records
- **Column Count:** 16 columns
- **Primary Key:** `BillingDocument`
- **Foreign Keys:** `Payer` &rarr; `CustomerMaster.CustomerNumber`; `SoldToParty` &rarr; `CustomerMaster.CustomerNumber`; `CompanyCode` &rarr; `CompanyCode.CompanyCode`; `SalesOrganization` &rarr; `SalesOrganization.SalesOrganization`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `BillingDocument` | `INTEGER` | **PK** | Customer billing invoice document number (e.g. `90000011`) |
| 2 | `BillingType` | `TEXT` | **Attribute** | Billing document type (F2=Standard Invoice, G2=Credit Memo, RE=Returns) (e.g. `F2`) |
| 3 | `BillingDate` | `TEXT` | **Attribute** | Date customer invoice was issued (e.g. `2024-01-12`) |
| 4 | `SalesOrganization` | `INTEGER` | **FK** | Sales org code responsible for sales & distribution (e.g. 1000, 2000, 3000) (e.g. `1000`) |
| 5 | `DistributionChannel` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `20`) |
| 6 | `CompanyCode` | `INTEGER` | **FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 7 | `Payer` | `INTEGER` | **FK** | Operational field attribute (e.g. `1000067`) |
| 8 | `SoldToParty` | `INTEGER` | **FK** | Operational field attribute (e.g. `1000067`) |
| 9 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |
| 10 | `ExchangeRate` | `REAL` | **Attribute** | Operational field attribute (e.g. `1.0`) |
| 11 | `NetValue` | `REAL` | **Attribute** | Net monetary amount excluding tax (e.g. `15147627.3`) |
| 12 | `TaxAmount` | `REAL` | **Attribute** | Total calculated tax amount (e.g. `2726572.91`) |
| 13 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `0002`) |
| 14 | `AccountingStatus` | `TEXT` | **Attribute** | Status code flag (e.g. `C`) |
| 15 | `CreatedDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-12`) |
| 16 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `SD_BILLING`) |

---

#### `BillingDocumentItem`
- **SAP Equivalent Table:** `VBRP`
- **Description:** Line items of customer invoices recording invoiced quantities, net values, and cost of goods sold.
- **Row Count:** 23,636 records
- **Column Count:** 15 columns
- **Primary Key:** `BillingDocument`, `ItemNumber`
- **Foreign Keys:** `BillingDocument` &rarr; `BillingDocumentHeader.BillingDocument`; `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `Plant` &rarr; `Plant.Plant`; `SalesOrderNumber` &rarr; `SalesOrderHeader.SalesOrderNumber`; `ProfitCenter` &rarr; `ProfitCenter.ProfitCenter`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `BillingDocument` | `INTEGER` | **PK, FK** | Customer billing invoice document number (e.g. `90000011`) |
| 2 | `ItemNumber` | `INTEGER` | **PK** | Sequential line item number (10, 20, 30...) (e.g. `10`) |
| 3 | `MaterialNumber` | `TEXT` | **FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-AB15-I5-8-512`) |
| 4 | `ItemDescription` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 5 | `BilledQuantity` | `REAL` | **Attribute** | Quantity invoiced to the customer (e.g. `105.0`) |
| 6 | `SalesUnit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `EA`) |
| 7 | `NetValue` | `REAL` | **Attribute** | Net monetary amount excluding tax (e.g. `6475766.85`) |
| 8 | `TaxAmount` | `REAL` | **Attribute** | Total calculated tax amount (e.g. `1165638.03`) |
| 9 | `CostAmountLocalCurrency` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `5499396.0`) |
| 10 | `Plant` | `INTEGER` | **FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 11 | `ProfitCenter` | `TEXT` | **FK** | Profit Center code for internal profitability and revenue reporting (e.g. `PC1000BIZ`) |
| 12 | `ReferenceDocument` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `80000011`) |
| 13 | `ReferenceItem` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `10`) |
| 14 | `SalesOrderNumber` | `INTEGER` | **FK** | Sales order document number (SD sales order header) (e.g. `10000001`) |
| 15 | `SalesOrderItem` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `10`) |

---

### Module: 4. Logistics & Shipping (LE / SD)

#### `DeliveryHeader`
- **SAP Equivalent Table:** `LIKP`
- **Description:** Outbound delivery shipping headers tracking goods issue dates, shipping points, and dispatch status.
- **Row Count:** 13,087 records
- **Column Count:** 12 columns
- **Primary Key:** `DeliveryNumber`
- **Foreign Keys:** `ShipToParty` &rarr; `CustomerMaster.CustomerNumber`; `SalesOrganization` &rarr; `SalesOrganization.SalesOrganization`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `DeliveryNumber` | `INTEGER` | **PK** | Outbound delivery document number (Logistics execution) (e.g. `80000011`) |
| 2 | `DeliveryType` | `TEXT` | **Attribute** | Operational field attribute (e.g. `LF`) |
| 3 | `ShippingPoint` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1100`) |
| 4 | `SalesOrganization` | `INTEGER` | **FK** | Sales org code responsible for sales & distribution (e.g. 1000, 2000, 3000) (e.g. `1000`) |
| 5 | `ShipToParty` | `INTEGER` | **FK** | Operational field attribute (e.g. `1000067`) |
| 6 | `PlannedGoodsIssueDate` | `TEXT` | **Attribute** | Scheduled date for warehouse dispatch (e.g. `2024-01-12`) |
| 7 | `ActualGoodsIssueDate` | `TEXT` | **Attribute** | Physical date when goods left the shipping point (e.g. `2024-01-12`) |
| 8 | `DeliveryDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-16`) |
| 9 | `TotalWeightKg` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `562.5`) |
| 10 | `GoodsMovementStatus` | `TEXT` | **Attribute** | Delivery shipping status (A=Pending dispatch, C=Goods issued/Shipped) (e.g. `C`) |
| 11 | `CreatedDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-10`) |
| 12 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `SD_SHIP1`) |

---

#### `DeliveryItem`
- **SAP Equivalent Table:** `LIPS`
- **Description:** Outbound delivery line items tracking delivered physical quantities and picking warehouse locations.
- **Row Count:** 23,232 records
- **Column Count:** 11 columns
- **Primary Key:** `DeliveryNumber`, `ItemNumber`
- **Foreign Keys:** `DeliveryNumber` &rarr; `DeliveryHeader.DeliveryNumber`; `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `Plant` &rarr; `Plant.Plant`; `StorageLocation` &rarr; `StorageLocation.StorageLocation`; `SalesOrderNumber` &rarr; `SalesOrderHeader.SalesOrderNumber`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `DeliveryNumber` | `INTEGER` | **PK, FK** | Outbound delivery document number (Logistics execution) (e.g. `80000011`) |
| 2 | `ItemNumber` | `INTEGER` | **PK** | Sequential line item number (10, 20, 30...) (e.g. `10`) |
| 3 | `MaterialNumber` | `TEXT` | **FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-AB15-I5-8-512`) |
| 4 | `ItemDescription` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 5 | `DeliveredQuantity` | `REAL` | **Attribute** | Quantity physically dispatched / delivered (e.g. `105.0`) |
| 6 | `SalesUnit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `EA`) |
| 7 | `Plant` | `INTEGER` | **FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 8 | `StorageLocation` | `TEXT` | **FK** | Warehouse storage bin/depot (RM01=Raw Mat, FG01=Finished Goods, SP01=Spares) (e.g. `FG01`) |
| 9 | `ItemWeightKg` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `309.75`) |
| 10 | `SalesOrderNumber` | `INTEGER` | **FK** | Sales order document number (SD sales order header) (e.g. `10000001`) |
| 11 | `SalesOrderItem` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `10`) |

---

#### `ShipmentHeader`
- **SAP Equivalent Table:** `VTTK`
- **Description:** Logistics transport headers tracking freight carrier vendors, shipping date, and freight transportation costs.
- **Row Count:** 5,319 records
- **Column Count:** 11 columns
- **Primary Key:** `ShipmentNumber`
- **Foreign Keys:** `CarrierVendor` &rarr; `VendorMaster.VendorNumber`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `ShipmentNumber` | `INTEGER` | **PK** | Transportation shipment freight document number (e.g. `3000001`) |
| 2 | `ShipmentType` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1`) |
| 3 | `TransportPlanningPoint` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `2100`) |
| 4 | `CarrierVendor` | `INTEGER` | **FK** | Vendor number representing logistics transportation provider (e.g. `2000131`) |
| 5 | `ShipmentDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-08`) |
| 6 | `TotalWeightKg` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `59.0`) |
| 7 | `FreightCost` | `REAL` | **Attribute** | Logistics carrier freight fee (e.g. `61.55`) |
| 8 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `USD`) |
| 9 | `CompanyCode` | `INTEGER` | **Attribute** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `2000`) |
| 10 | `FreightInvoiceDocument` | `REAL` | **Attribute** | Operational field attribute (e.g. `1900000100.0`) |
| 11 | `FreightInvoiceFiscalYear` | `REAL` | **Attribute** | Operational field attribute (e.g. `2024.0`) |

---

#### `ShipmentItem`
- **SAP Equivalent Table:** `VTTP`
- **Description:** Transport line items linking delivery documents assigned to a freight shipment route.
- **Row Count:** 13,087 records
- **Column Count:** 3 columns
- **Primary Key:** `ShipmentNumber`, `ItemNumber`
- **Foreign Keys:** `ShipmentNumber` &rarr; `ShipmentHeader.ShipmentNumber`; `DeliveryNumber` &rarr; `DeliveryHeader.DeliveryNumber`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `ShipmentNumber` | `INTEGER` | **PK, FK** | Transportation shipment freight document number (e.g. `3000001`) |
| 2 | `ItemNumber` | `INTEGER` | **PK** | Sequential line item number (10, 20, 30...) (e.g. `1`) |
| 3 | `DeliveryNumber` | `INTEGER` | **FK** | Outbound delivery document number (Logistics execution) (e.g. `80000001`) |

---

### Module: 5. Production Planning (PP)

#### `BillOfMaterialHeader`
- **SAP Equivalent Table:** `MAST / STKO`
- **Description:** Bill of Materials (BOM) headers linking parent finished products to plant assembly recipes.
- **Row Count:** 54 records
- **Column Count:** 9 columns
- **Primary Key:** `BOMNumber`, `MaterialNumber`, `Plant`
- **Foreign Keys:** `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `Plant` &rarr; `Plant.Plant`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `BOMNumber` | `INTEGER` | **PK** | Bill of Materials (recipe) identifier (e.g. `1`) |
| 2 | `MaterialNumber` | `TEXT` | **PK, FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-EM14-R5-8-256`) |
| 3 | `Plant` | `INTEGER` | **PK, FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 4 | `BOMUsage` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1`) |
| 5 | `AlternativeBOM` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1`) |
| 6 | `BaseQuantity` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `1.0`) |
| 7 | `BaseUnit` | `TEXT` | **Attribute** | Unit of measure for stocking (EA=Each, KG, M) (e.g. `EA`) |
| 8 | `ValidFrom` | `TEXT` | **Attribute** | Operational field attribute (e.g. `2023-11-01`) |
| 9 | `BOMStatus` | `INTEGER` | **Attribute** | Status code flag (e.g. `1`) |

---

#### `BillOfMaterialItem`
- **SAP Equivalent Table:** `STPO`
- **Description:** Bill of Materials (BOM) components detailing required raw parts, CPUs, RAM, displays, and assembly quantities.
- **Row Count:** 558 records
- **Column Count:** 6 columns
- **Primary Key:** `BOMNumber`, `ItemNumber`
- **Foreign Keys:** `BOMNumber` &rarr; `BillOfMaterialHeader.BOMNumber`; `ComponentMaterial` &rarr; `MaterialMaster.MaterialNumber`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `BOMNumber` | `INTEGER` | **PK, FK** | Bill of Materials (recipe) identifier (e.g. `1`) |
| 2 | `ItemNumber` | `INTEGER` | **PK** | Sequential line item number (10, 20, 30...) (e.g. `10`) |
| 3 | `ComponentMaterial` | `TEXT` | **FK** | Component material code used in assembly (e.g. `AC-CPU-R5`) |
| 4 | `ComponentQuantity` | `REAL` | **Attribute** | Required component quantity per finished unit (e.g. `1.0`) |
| 5 | `ComponentUnit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `EA`) |
| 6 | `ItemCategory` | `TEXT` | **Attribute** | Operational field attribute (e.g. `L`) |

---

#### `ProductionOrderHeader`
- **SAP Equivalent Table:** `AFKO / AUFK`
- **Description:** Manufacturing work order headers for laptop assembly, target start/finish dates, plant, and status.
- **Row Count:** 5,835 records
- **Column Count:** 18 columns
- **Primary Key:** `ProductionOrderNumber`
- **Foreign Keys:** `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `Plant` &rarr; `Plant.Plant`; `BOMNumber` &rarr; `BillOfMaterialHeader.BOMNumber`; `ProfitCenter` &rarr; `ProfitCenter.ProfitCenter`; `StorageLocation` &rarr; `StorageLocation.StorageLocation`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `ProductionOrderNumber` | `INTEGER` | **PK** | Manufacturing production order number (PP) (e.g. `1000001`) |
| 2 | `OrderType` | `TEXT` | **Attribute** | Operational field attribute (e.g. `PP01`) |
| 3 | `Plant` | `INTEGER` | **FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 4 | `MaterialNumber` | `TEXT` | **FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-AB14-I5-16-512`) |
| 5 | `BOMNumber` | `INTEGER` | **FK** | Bill of Materials (recipe) identifier (e.g. `4`) |
| 6 | `OrderQuantity` | `REAL` | **Attribute** | Total ordered quantity by the customer (e.g. `30.0`) |
| 7 | `DeliveredQuantity` | `REAL` | **Attribute** | Quantity physically dispatched / delivered (e.g. `30.0`) |
| 8 | `Unit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `EA`) |
| 9 | `ScheduledStartDate` | `TEXT` | **Attribute** | Target assembly start date (e.g. `2024-01-01`) |
| 10 | `ScheduledFinishDate` | `TEXT` | **Attribute** | Target assembly completion date (e.g. `2024-01-05`) |
| 11 | `ActualStartDate` | `TEXT` | **Attribute** | Actual manufacturing start date (e.g. `2024-01-01`) |
| 12 | `ActualFinishDate` | `TEXT` | **Attribute** | Actual manufacturing completion date (e.g. `2024-01-05`) |
| 13 | `OrderStatus` | `TEXT` | **Attribute** | Shop floor status (REL=Released/In-Progress, DLV=Delivered, TECO=Technically Complete) (e.g. `TECO`) |
| 14 | `MRPController` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1`) |
| 15 | `StorageLocation` | `TEXT` | **FK** | Warehouse storage bin/depot (RM01=Raw Mat, FG01=Finished Goods, SP01=Spares) (e.g. `FG01`) |
| 16 | `ProfitCenter` | `TEXT` | **FK** | Profit Center code for internal profitability and revenue reporting (e.g. `PC1000BIZ`) |
| 17 | `CreatedDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2023-12-29`) |
| 18 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `MRP_RUN`) |

---

#### `ProductionOrderComponent`
- **SAP Equivalent Table:** `RESB`
- **Description:** Material reservations for components and raw materials allocated to fulfill a production order.
- **Row Count:** 59,962 records
- **Column Count:** 10 columns
- **Primary Key:** `ReservationNumber`, `ReservationItem`
- **Foreign Keys:** `ProductionOrderNumber` &rarr; `ProductionOrderHeader.ProductionOrderNumber`; `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `Plant` &rarr; `Plant.Plant`; `StorageLocation` &rarr; `StorageLocation.StorageLocation`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `ReservationNumber` | `INTEGER` | **PK** | Identifier code (e.g. `100001`) |
| 2 | `ReservationItem` | `INTEGER` | **PK** | Operational field attribute (e.g. `1`) |
| 3 | `ProductionOrderNumber` | `INTEGER` | **FK** | Manufacturing production order number (PP) (e.g. `1000001`) |
| 4 | `MaterialNumber` | `TEXT` | **FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-CPU-I5`) |
| 5 | `Plant` | `INTEGER` | **FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 6 | `StorageLocation` | `TEXT` | **FK** | Warehouse storage bin/depot (RM01=Raw Mat, FG01=Finished Goods, SP01=Spares) (e.g. `RM01`) |
| 7 | `RequirementDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-01`) |
| 8 | `RequiredQuantity` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `30.0`) |
| 9 | `WithdrawnQuantity` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `30.0`) |
| 10 | `Unit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `EA`) |

---

#### `ProductionOrderOperation`
- **SAP Equivalent Table:** `AFVC`
- **Description:** Sequential routing steps (Assembly, QA Testing, Packaging) and planned labor hours for manufacturing.
- **Row Count:** 17,505 records
- **Column Count:** 6 columns
- **Primary Key:** `ProductionOrderNumber`, `OperationNumber`
- **Foreign Keys:** `ProductionOrderNumber` &rarr; `ProductionOrderHeader.ProductionOrderNumber`; `WorkCenterId` &rarr; `WorkCenter.WorkCenterId`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `ProductionOrderNumber` | `INTEGER` | **PK, FK** | Manufacturing production order number (PP) (e.g. `1000001`) |
| 2 | `OperationNumber` | `INTEGER` | **PK** | Identifier code (e.g. `10`) |
| 3 | `WorkCenterId` | `INTEGER` | **FK** | Work center code for machine or manual assembly line (e.g. `10000001`) |
| 4 | `OperationDescription` | `TEXT` | **Attribute** | Descriptive textual annotation or title (e.g. `Laptop assembly`) |
| 5 | `PlannedLaborHours` | `REAL` | **Attribute** | Operational field attribute (e.g. `18.0`) |
| 6 | `OperationQuantity` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `30.0`) |

---

#### `ProductionConfirmation`
- **SAP Equivalent Table:** `AFRU`
- **Description:** Shop-floor confirmation records logging actual yielded laptops, scrap counts, and actual labor hours.
- **Row Count:** 17,423 records
- **Column Count:** 11 columns
- **Primary Key:** `ConfirmationNumber`, `ConfirmationCounter`
- **Foreign Keys:** `ProductionOrderNumber` &rarr; `ProductionOrderHeader.ProductionOrderNumber`; `WorkCenterId` &rarr; `WorkCenter.WorkCenterId`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `ConfirmationNumber` | `INTEGER` | **PK** | Identifier code (e.g. `1000000001`) |
| 2 | `ConfirmationCounter` | `INTEGER` | **PK** | Operational field attribute (e.g. `1`) |
| 3 | `ProductionOrderNumber` | `INTEGER` | **FK** | Manufacturing production order number (PP) (e.g. `1000001`) |
| 4 | `OperationNumber` | `INTEGER` | **Attribute** | Identifier code (e.g. `10`) |
| 5 | `WorkCenterId` | `INTEGER` | **FK** | Work center code for machine or manual assembly line (e.g. `10000001`) |
| 6 | `PostingDate` | `TEXT` | **Attribute** | Financial accounting posting date (e.g. `2024-01-03`) |
| 7 | `YieldQuantity` | `REAL` | **Attribute** | Confirmed good output units produced without defect (e.g. `30.0`) |
| 8 | `ScrapQuantity` | `REAL` | **Attribute** | Defective / discarded output units (e.g. `0.0`) |
| 9 | `ActualLaborHours` | `REAL` | **Attribute** | Total technician labor hours expended (e.g. `20.535`) |
| 10 | `FinalConfirmation` | `TEXT` | **Attribute** | Operational field attribute (e.g. `X`) |
| 11 | `EnteredBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `PP_USER1`) |

---

### Module: 6. Materials Management & Purchasing (MM)

#### `PurchaseOrderHeader`
- **SAP Equivalent Table:** `EKKO`
- **Description:** Procurement purchase orders placed to external suppliers for components, raw materials, or consumables.
- **Row Count:** 12,949 records
- **Column Count:** 12 columns
- **Primary Key:** `PurchaseOrderNumber`
- **Foreign Keys:** `VendorNumber` &rarr; `VendorMaster.VendorNumber`; `CompanyCode` &rarr; `CompanyCode.CompanyCode`; `PurchasingOrganization` &rarr; `PurchasingOrganization.PurchasingOrganization`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `PurchaseOrderNumber` | `INTEGER` | **PK** | Procurement purchase order document number (MM) (e.g. `4500000033`) |
| 2 | `CompanyCode` | `INTEGER` | **FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 3 | `PurchasingDocumentType` | `TEXT` | **Attribute** | Operational field attribute (e.g. `NB`) |
| 4 | `PurchasingOrganization` | `INTEGER` | **FK** | Purchasing org code negotiating procurement terms (1000, 2000, 3000) (e.g. `1000`) |
| 5 | `PurchasingGroup` | `TEXT` | **Attribute** | Operational field attribute (e.g. `P01`) |
| 6 | `VendorNumber` | `INTEGER` | **FK** | Unique supplier / vendor account identifier (e.g. `2000001`) |
| 7 | `PurchaseOrderDate` | `TEXT` | **Attribute** | Date purchase order was issued to vendor (e.g. `2024-01-09`) |
| 8 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `MRP_RUN`) |
| 9 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `USD`) |
| 10 | `ExchangeRate` | `REAL` | **Attribute** | Operational field attribute (e.g. `83.5`) |
| 11 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `0004`) |
| 12 | `Incoterms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `CIF`) |

---

#### `PurchaseOrderItem`
- **SAP Equivalent Table:** `EKPO`
- **Description:** Individual line items of purchase orders indicating ordered parts, prices, expected delivery dates, and status.
- **Row Count:** 18,410 records
- **Column Count:** 16 columns
- **Primary Key:** `PurchaseOrderNumber`, `ItemNumber`
- **Foreign Keys:** `PurchaseOrderNumber` &rarr; `PurchaseOrderHeader.PurchaseOrderNumber`; `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `Plant` &rarr; `Plant.Plant`; `StorageLocation` &rarr; `StorageLocation.StorageLocation`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `PurchaseOrderNumber` | `INTEGER` | **PK, FK** | Procurement purchase order document number (MM) (e.g. `4500000033`) |
| 2 | `ItemNumber` | `INTEGER` | **PK** | Sequential line item number (10, 20, 30...) (e.g. `10`) |
| 3 | `MaterialNumber` | `TEXT` | **FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-CPU-I5`) |
| 4 | `ShortText` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 5 | `Plant` | `INTEGER` | **FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 6 | `StorageLocation` | `TEXT` | **FK** | Warehouse storage bin/depot (RM01=Raw Mat, FG01=Finished Goods, SP01=Spares) (e.g. `RM01`) |
| 7 | `OrderQuantity` | `REAL` | **Attribute** | Total ordered quantity by the customer (e.g. `1230.0`) |
| 8 | `OrderUnit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `EA`) |
| 9 | `NetPrice` | `REAL` | **Attribute** | Net unit price per pricing unit (e.g. `221.56`) |
| 10 | `PriceUnit` | `INTEGER` | **Attribute** | Monetary amount / value field (e.g. `1`) |
| 11 | `NetValue` | `REAL` | **Attribute** | Net monetary amount excluding tax (e.g. `272518.8`) |
| 12 | `TaxCode` | `TEXT` | **Attribute** | Identifier code (e.g. `V0`) |
| 13 | `DeliveryDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-17`) |
| 14 | `GoodsReceiptIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `X`) |
| 15 | `InvoiceReceiptIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `X`) |
| 16 | `DeliveryCompleted` | `TEXT` | **Attribute** | PO line completion indicator ('X' = completed, NULL = pending) (e.g. `X`) |

---

#### `PurchaseOrderHistory`
- **SAP Equivalent Table:** `EKBE`
- **Description:** Audit log of subsequent transactions (goods receipts, invoice verifications) posted against PO line items.
- **Row Count:** 36,421 records
- **Column Count:** 14 columns
- **Primary Key:** `PurchaseOrderNumber`, `ItemNumber`, `TransactionType`, `FiscalYear`, `DocumentNumber`, `DocumentItem`
- **Foreign Keys:** `PurchaseOrderNumber` &rarr; `PurchaseOrderHeader.PurchaseOrderNumber`; `ItemNumber` &rarr; `PurchaseOrderItem.ItemNumber`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `PurchaseOrderNumber` | `INTEGER` | **PK, FK** | Procurement purchase order document number (MM) (e.g. `4500000033`) |
| 2 | `ItemNumber` | `INTEGER` | **PK, FK** | Sequential line item number (10, 20, 30...) (e.g. `10`) |
| 3 | `TransactionType` | `INTEGER` | **PK** | Operational field attribute (e.g. `1`) |
| 4 | `FiscalYear` | `INTEGER` | **PK** | Fiscal reporting year (e.g. 2024, 2025, 2026) (e.g. `2024`) |
| 5 | `DocumentNumber` | `INTEGER` | **PK** | Accounting document number (FI financial journal entry) (e.g. `5000000224`) |
| 6 | `DocumentItem` | `INTEGER` | **PK** | Operational field attribute (e.g. `1`) |
| 7 | `HistoryCategory` | `TEXT` | **Attribute** | Operational field attribute (e.g. `E`) |
| 8 | `MovementType` | `REAL` | **Attribute** | Standard SAP movement type (101=GR from PO, 261=GI to Prod, 601=GI Delivery, 561=Initial Stock) (e.g. `101.0`) |
| 9 | `PostingDate` | `TEXT` | **Attribute** | Financial accounting posting date (e.g. `2024-01-18`) |
| 10 | `Quantity` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `1230.0`) |
| 11 | `AmountLocalCurrency` | `REAL` | **Attribute** | Transaction amount converted to company code local currency (e.g. `22755319.8`) |
| 12 | `AmountDocumentCurrency` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `272518.8`) |
| 13 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `USD`) |
| 14 | `DebitCreditIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `S`) |

---

#### `SupplierInvoiceHeader`
- **SAP Equivalent Table:** `RBKP`
- **Description:** Vendor incoming invoice verification headers (Accounts Payable) recording invoiced amounts and taxes.
- **Row Count:** 12,745 records
- **Column Count:** 14 columns
- **Primary Key:** `InvoiceDocumentNumber`, `FiscalYear`
- **Foreign Keys:** `InvoicingParty` &rarr; `VendorMaster.VendorNumber`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `InvoiceDocumentNumber` | `INTEGER` | **PK** | Vendor supplier invoice document number (AP) (e.g. `5105600063`) |
| 2 | `FiscalYear` | `INTEGER` | **PK** | Fiscal reporting year (e.g. 2024, 2025, 2026) (e.g. `2024`) |
| 3 | `CompanyCode` | `INTEGER` | **Attribute** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 4 | `InvoicingParty` | `INTEGER` | **FK** | Operational field attribute (e.g. `2000001`) |
| 5 | `InvoiceDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-24`) |
| 6 | `PostingDate` | `TEXT` | **Attribute** | Financial accounting posting date (e.g. `2024-01-29`) |
| 7 | `VendorInvoiceReference` | `TEXT` | **Attribute** | Operational field attribute (e.g. `US-INV-642972`) |
| 8 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `USD`) |
| 9 | `GrossAmount` | `REAL` | **Attribute** | Total invoice gross amount including taxes (e.g. `272518.8`) |
| 10 | `TaxAmount` | `REAL` | **Attribute** | Total calculated tax amount (e.g. `0.0`) |
| 11 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `0004`) |
| 12 | `BaselineDate` | `TEXT` | **Attribute** | Due date baseline calculation date for payment terms (e.g. `2024-01-24`) |
| 13 | `InvoiceStatus` | `INTEGER` | **Attribute** | Supplier invoice verification status (e.g. `5`) |
| 14 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `AP_CLERK2`) |

---

#### `SupplierInvoiceItem`
- **SAP Equivalent Table:** `RSEG`
- **Description:** Vendor invoice verification line items matching purchase order lines and invoiced amounts.
- **Row Count:** 18,135 records
- **Column Count:** 12 columns
- **Primary Key:** `InvoiceDocumentNumber`, `FiscalYear`, `ItemNumber`
- **Foreign Keys:** `InvoiceDocumentNumber` &rarr; `SupplierInvoiceHeader.InvoiceDocumentNumber`; `PurchaseOrderNumber` &rarr; `PurchaseOrderHeader.PurchaseOrderNumber`; `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `InvoiceDocumentNumber` | `INTEGER` | **PK, FK** | Vendor supplier invoice document number (AP) (e.g. `5105600063`) |
| 2 | `FiscalYear` | `INTEGER` | **PK** | Fiscal reporting year (e.g. 2024, 2025, 2026) (e.g. `2024`) |
| 3 | `ItemNumber` | `INTEGER` | **PK** | Sequential line item number (10, 20, 30...) (e.g. `1`) |
| 4 | `PurchaseOrderNumber` | `INTEGER` | **FK** | Procurement purchase order document number (MM) (e.g. `4500000033`) |
| 5 | `PurchaseOrderItem` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `10`) |
| 6 | `MaterialNumber` | `TEXT` | **FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-CPU-I5`) |
| 7 | `Plant` | `INTEGER` | **Attribute** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 8 | `Quantity` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `1230.0`) |
| 9 | `OrderUnit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `EA`) |
| 10 | `Amount` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `272518.8`) |
| 11 | `TaxCode` | `TEXT` | **Attribute** | Identifier code (e.g. `V0`) |
| 12 | `DebitCreditIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `S`) |

---

### Module: 7. Inventory Management (IM)

#### `StockByStorageLocation`
- **SAP Equivalent Table:** `MARD`
- **Description:** Current physical snapshot of inventory quantities (unrestricted stock) by material, plant, and storage location.
- **Row Count:** 195 records
- **Column Count:** 5 columns
- **Primary Key:** `MaterialNumber`, `Plant`, `StorageLocation`
- **Foreign Keys:** `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `Plant` &rarr; `Plant.Plant`; `StorageLocation` &rarr; `StorageLocation.StorageLocation`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `MaterialNumber` | `TEXT` | **PK, FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-AB14-I5-16-512`) |
| 2 | `Plant` | `INTEGER` | **PK, FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 3 | `StorageLocation` | `TEXT` | **PK, FK** | Warehouse storage bin/depot (RM01=Raw Mat, FG01=Finished Goods, SP01=Spares) (e.g. `FG01`) |
| 4 | `UnrestrictedStock` | `REAL` | **Attribute** | Currently available unrestricted inventory on hand (e.g. `1144.0`) |
| 5 | `Unit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `EA`) |

---

#### `MaterialDocumentHeader`
- **SAP Equivalent Table:** `MKPF`
- **Description:** Material inventory goods movement document headers recording transaction date and document type.
- **Row Count:** 37,575 records
- **Column Count:** 10 columns
- **Primary Key:** `MaterialDocumentNumber`, `MaterialDocumentYear`
- **Foreign Keys:** None (Root / Master Entity)

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `MaterialDocumentNumber` | `INTEGER` | **PK** | Goods movement document number (IM) (e.g. `5000000001`) |
| 2 | `MaterialDocumentYear` | `INTEGER` | **PK** | Fiscal year of goods movement document (e.g. `2024`) |
| 3 | `DocumentDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-01`) |
| 4 | `PostingDate` | `TEXT` | **Attribute** | Financial accounting posting date (e.g. `2024-01-01`) |
| 5 | `EntryDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-01`) |
| 6 | `EntryTime` | `TEXT` | **Attribute** | Timestamp or time field (HH:MM:SS) (e.g. `08:40:25`) |
| 7 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `MM_ADMIN`) |
| 8 | `TransactionCode` | `TEXT` | **Attribute** | Identifier code (e.g. `MB1C`) |
| 9 | `ReferenceDocument` | `TEXT` | **Attribute** | Operational field attribute (e.g. `OPENING`) |
| 10 | `HeaderText` | `TEXT` | **Attribute** | Descriptive textual annotation or title (e.g. `Initial stock takeover`) |

---

#### `MaterialDocumentItem`
- **SAP Equivalent Table:** `MSEG`
- **Description:** Material document line items recording physical stock movement quantities, movement types, and storage locations.
- **Row Count:** 107,405 records
- **Column Count:** 22 columns
- **Primary Key:** `MaterialDocumentNumber`, `MaterialDocumentYear`, `ItemNumber`
- **Foreign Keys:** `MaterialDocumentNumber` &rarr; `MaterialDocumentHeader.MaterialDocumentNumber`; `MaterialNumber` &rarr; `MaterialMaster.MaterialNumber`; `Plant` &rarr; `Plant.Plant`; `MovementType` &rarr; `MovementType.MovementType`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `MaterialDocumentNumber` | `INTEGER` | **PK, FK** | Goods movement document number (IM) (e.g. `5000000001`) |
| 2 | `MaterialDocumentYear` | `INTEGER` | **PK** | Fiscal year of goods movement document (e.g. `2024`) |
| 3 | `ItemNumber` | `INTEGER` | **PK** | Sequential line item number (10, 20, 30...) (e.g. `1`) |
| 4 | `MovementType` | `INTEGER` | **FK** | Standard SAP movement type (101=GR from PO, 261=GI to Prod, 601=GI Delivery, 561=Initial Stock) (e.g. `561`) |
| 5 | `MaterialNumber` | `TEXT` | **FK** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `AC-ACC-BAG`) |
| 6 | `Plant` | `INTEGER` | **FK** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `1100`) |
| 7 | `StorageLocation` | `TEXT` | **Attribute** | Warehouse storage bin/depot (RM01=Raw Mat, FG01=Finished Goods, SP01=Spares) (e.g. `TG01`) |
| 8 | `Quantity` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `120.0`) |
| 9 | `Unit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `EA`) |
| 10 | `DebitCreditIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `S`) |
| 11 | `AmountLocalCurrency` | `REAL` | **Attribute** | Transaction amount converted to company code local currency (e.g. `162000.0`) |
| 12 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |
| 13 | `CompanyCode` | `INTEGER` | **Attribute** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 14 | `VendorNumber` | `REAL` | **Attribute** | Unique supplier / vendor account identifier (e.g. `None`) |
| 15 | `CustomerNumber` | `REAL` | **Attribute** | Unique customer account identifier (e.g. `None`) |
| 16 | `PurchaseOrderNumber` | `REAL` | **Attribute** | Procurement purchase order document number (MM) (e.g. `None`) |
| 17 | `PurchaseOrderItem` | `REAL` | **Attribute** | Operational field attribute (e.g. `None`) |
| 18 | `ProductionOrderNumber` | `REAL` | **Attribute** | Manufacturing production order number (PP) (e.g. `None`) |
| 19 | `ReservationNumber` | `REAL` | **Attribute** | Identifier code (e.g. `None`) |
| 20 | `ReservationItem` | `REAL` | **Attribute** | Operational field attribute (e.g. `None`) |
| 21 | `DeliveryNumber` | `REAL` | **Attribute** | Outbound delivery document number (Logistics execution) (e.g. `None`) |
| 22 | `DeliveryItem` | `REAL` | **Attribute** | Operational field attribute (e.g. `None`) |

---

### Module: 8. Financial Accounting (FI)

#### `AccountingDocumentHeader`
- **SAP Equivalent Table:** `BKPF`
- **Description:** General Ledger / FI document headers capturing transaction dates, fiscal periods, company code, and currencies.
- **Row Count:** 92,863 records
- **Column Count:** 18 columns
- **Primary Key:** `CompanyCode`, `DocumentNumber`, `FiscalYear`
- **Foreign Keys:** `CompanyCode` &rarr; `CompanyCode.CompanyCode`; `DocumentType` &rarr; `AccountingDocumentType.DocumentType`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `CompanyCode` | `INTEGER` | **PK, FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 2 | `DocumentNumber` | `INTEGER` | **PK** | Accounting document number (FI financial journal entry) (e.g. `1900000001`) |
| 3 | `FiscalYear` | `INTEGER` | **PK** | Fiscal reporting year (e.g. 2024, 2025, 2026) (e.g. `2024`) |
| 4 | `DocumentType` | `TEXT` | **FK** | FI document type (RV=Billing, RE=Vendor Inv, KZ=Vendor Pay, DZ=Customer Pay, WE=GR, WA=GI) (e.g. `KR`) |
| 5 | `DocumentDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2023-12-31`) |
| 6 | `PostingDate` | `TEXT` | **Attribute** | Financial accounting posting date (e.g. `2024-01-01`) |
| 7 | `FiscalPeriod` | `INTEGER` | **Attribute** | Fiscal posting period (1 to 12 representing Jan to Dec) (e.g. `1`) |
| 8 | `EntryDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-01`) |
| 9 | `EntryTime` | `TEXT` | **Attribute** | Timestamp or time field (HH:MM:SS) (e.g. `09:40:19`) |
| 10 | `CreatedBy` | `TEXT` | **Attribute** | Operational field attribute (e.g. `AP_CLERK2`) |
| 11 | `TransactionCode` | `TEXT` | **Attribute** | Identifier code (e.g. `FB60`) |
| 12 | `ReferenceDocument` | `TEXT` | **Attribute** | Operational field attribute (e.g. `SV-16415`) |
| 13 | `HeaderText` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 14 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |
| 15 | `LocalCurrency` | `TEXT` | **Attribute** | Company code statutory base currency (INR, USD, EUR) (e.g. `INR`) |
| 16 | `ExchangeRate` | `REAL` | **Attribute** | Operational field attribute (e.g. `1.0`) |
| 17 | `ReferenceTransaction` | `TEXT` | **Attribute** | Operational field attribute (e.g. `BKPF`) |
| 18 | `ReferenceKey` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `190000000110002024`) |

---

#### `AccountingDocumentLineItem`
- **SAP Equivalent Table:** `BSEG`
- **Description:** Financial journal entry debit/credit line items posting to G/L accounts, cost centers, and profit centers.
- **Row Count:** 228,635 records
- **Column Count:** 32 columns
- **Primary Key:** `CompanyCode`, `DocumentNumber`, `FiscalYear`, `LineItem`
- **Foreign Keys:** `DocumentNumber` &rarr; `AccountingDocumentHeader.DocumentNumber`; `CompanyCode` &rarr; `CompanyCode.CompanyCode`; `GLAccount` &rarr; `GLAccountMaster.GLAccount`; `CostCenter` &rarr; `CostCenter.CostCenter`; `ProfitCenter` &rarr; `ProfitCenter.ProfitCenter`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `CompanyCode` | `INTEGER` | **PK, FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 2 | `DocumentNumber` | `INTEGER` | **PK, FK** | Accounting document number (FI financial journal entry) (e.g. `1900000001`) |
| 3 | `FiscalYear` | `INTEGER` | **PK** | Fiscal reporting year (e.g. 2024, 2025, 2026) (e.g. `2024`) |
| 4 | `LineItem` | `INTEGER` | **PK** | Operational field attribute (e.g. `1`) |
| 5 | `PostingKey` | `INTEGER` | **Attribute** | SAP posting key (01=Customer debit, 31=Vendor credit, 40=G/L debit, 50=G/L credit) (e.g. `31`) |
| 6 | `AccountType` | `TEXT` | **Attribute** | Operational field attribute (e.g. `K`) |
| 7 | `DebitCreditIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `H`) |
| 8 | `CustomerNumber` | `REAL` | **Attribute** | Unique customer account identifier (e.g. `None`) |
| 9 | `VendorNumber` | `REAL` | **Attribute** | Unique supplier / vendor account identifier (e.g. `2000145.0`) |
| 10 | `GLAccount` | `INTEGER` | **FK** | General Ledger account number in Chart of Accounts (e.g. `160000`) |
| 11 | `AmountLocalCurrency` | `REAL` | **Attribute** | Transaction amount converted to company code local currency (e.g. `482646.33`) |
| 12 | `AmountDocumentCurrency` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `482646.33`) |
| 13 | `TaxCode` | `TEXT` | **Attribute** | Identifier code (e.g. `None`) |
| 14 | `BaselineDate` | `TEXT` | **Attribute** | Due date baseline calculation date for payment terms (e.g. `2024-01-01`) |
| 15 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `0003`) |
| 16 | `CashDiscountDays1` | `REAL` | **Attribute** | Operational field attribute (e.g. `0.0`) |
| 17 | `CashDiscountDays2` | `REAL` | **Attribute** | Operational field attribute (e.g. `0.0`) |
| 18 | `NetPaymentDays` | `REAL` | **Attribute** | Operational field attribute (e.g. `30.0`) |
| 19 | `Assignment` | `TEXT` | **Attribute** | Operational field attribute (e.g. `SV-16415`) |
| 20 | `ItemText` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 21 | `CostCenter` | `TEXT` | **FK** | Cost Center code for operational overhead allocation (e.g. `None`) |
| 22 | `ProfitCenter` | `TEXT` | **FK** | Profit Center code for internal profitability and revenue reporting (e.g. `None`) |
| 23 | `MaterialNumber` | `TEXT` | **Attribute** | Unique material code (FERT=Finished Laptop, ROH=Raw Component, HALB=Semi-finished) (e.g. `None`) |
| 24 | `Quantity` | `REAL` | **Attribute** | Quantity or numeric measurement metric (e.g. `None`) |
| 25 | `Unit` | `TEXT` | **Attribute** | Measurement unit (EA, KG, H, etc.) (e.g. `None`) |
| 26 | `Plant` | `REAL` | **Attribute** | Manufacturing plant / facility code (1100=Pune, 2100=Austin, 3100=Leipzig) (e.g. `None`) |
| 27 | `PurchaseOrderNumber` | `REAL` | **Attribute** | Procurement purchase order document number (MM) (e.g. `None`) |
| 28 | `PurchaseOrderItem` | `REAL` | **Attribute** | Operational field attribute (e.g. `None`) |
| 29 | `BillingDocument` | `REAL` | **Attribute** | Customer billing invoice document number (e.g. `None`) |
| 30 | `ProductionOrderNumber` | `REAL` | **Attribute** | Manufacturing production order number (PP) (e.g. `None`) |
| 31 | `ClearingDate` | `TEXT` | **Attribute** | Date item was cleared / paid (NULL means open/unpaid) (e.g. `2024-02-12`) |
| 32 | `ClearingDocument` | `REAL` | **Attribute** | FI clearing document number settling the open item (e.g. `1500000048.0`) |

---

#### `CustomerOpenItems`
- **SAP Equivalent Table:** `BSID`
- **Description:** Accounts Receivable (AR) open line items representing unpaid customer receivables and overdue balances.
- **Row Count:** 2,359 records
- **Column Count:** 25 columns
- **Primary Key:** `CustomerNumber`, `CompanyCode`, `DocumentNumber`
- **Foreign Keys:** `CustomerNumber` &rarr; `CustomerMaster.CustomerNumber`; `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `CompanyCode` | `INTEGER` | **PK, FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 2 | `CustomerNumber` | `INTEGER` | **PK, FK** | Unique customer account identifier (e.g. `1000282`) |
| 3 | `DocumentNumber` | `INTEGER` | **PK** | Accounting document number (FI financial journal entry) (e.g. `1800000035`) |
| 4 | `FiscalYear` | `INTEGER` | **Attribute** | Fiscal reporting year (e.g. 2024, 2025, 2026) (e.g. `2024`) |
| 5 | `LineItem` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1`) |
| 6 | `DocumentType` | `TEXT` | **Attribute** | FI document type (RV=Billing, RE=Vendor Inv, KZ=Vendor Pay, DZ=Customer Pay, WE=GR, WA=GI) (e.g. `RV`) |
| 7 | `PostingKey` | `INTEGER` | **Attribute** | SAP posting key (01=Customer debit, 31=Vendor credit, 40=G/L debit, 50=G/L credit) (e.g. `1`) |
| 8 | `PostingDate` | `TEXT` | **Attribute** | Financial accounting posting date (e.g. `2024-01-16`) |
| 9 | `DocumentDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-16`) |
| 10 | `BaselineDate` | `TEXT` | **Attribute** | Due date baseline calculation date for payment terms (e.g. `2024-01-16`) |
| 11 | `CashDiscountDays1` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 12 | `CashDiscountDays2` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 13 | `NetPaymentDays` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `90`) |
| 14 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `Z002`) |
| 15 | `AmountLocalCurrency` | `REAL` | **Attribute** | Transaction amount converted to company code local currency (e.g. `4599762.74`) |
| 16 | `AmountDocumentCurrency` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `202632.72`) |
| 17 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `AED`) |
| 18 | `LocalCurrency` | `TEXT` | **Attribute** | Company code statutory base currency (INR, USD, EUR) (e.g. `INR`) |
| 19 | `DebitCreditIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `S`) |
| 20 | `GLAccount` | `INTEGER` | **Attribute** | General Ledger account number in Chart of Accounts (e.g. `140000`) |
| 21 | `ItemText` | `TEXT` | **Attribute** | Descriptive textual annotation or title (e.g. `Invoice`) |
| 22 | `Assignment` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `90000035`) |
| 23 | `ReferenceDocument` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `90000035`) |
| 24 | `ClearingDate` | `REAL` | **Attribute** | Date item was cleared / paid (NULL means open/unpaid) (e.g. `None`) |
| 25 | `ClearingDocument` | `REAL` | **Attribute** | FI clearing document number settling the open item (e.g. `None`) |

---

#### `CustomerClearedItems`
- **SAP Equivalent Table:** `BSAD`
- **Description:** Accounts Receivable (AR) cleared line items tracking settled customer payments and receipt history.
- **Row Count:** 21,935 records
- **Column Count:** 25 columns
- **Primary Key:** `CustomerNumber`, `CompanyCode`, `DocumentNumber`
- **Foreign Keys:** `CustomerNumber` &rarr; `CustomerMaster.CustomerNumber`; `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `CompanyCode` | `INTEGER` | **PK, FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `2000`) |
| 2 | `CustomerNumber` | `INTEGER` | **PK, FK** | Unique customer account identifier (e.g. `1000061`) |
| 3 | `DocumentNumber` | `INTEGER` | **PK** | Accounting document number (FI financial journal entry) (e.g. `1800000001`) |
| 4 | `FiscalYear` | `INTEGER` | **Attribute** | Fiscal reporting year (e.g. 2024, 2025, 2026) (e.g. `2024`) |
| 5 | `LineItem` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1`) |
| 6 | `DocumentType` | `TEXT` | **Attribute** | FI document type (RV=Billing, RE=Vendor Inv, KZ=Vendor Pay, DZ=Customer Pay, WE=GR, WA=GI) (e.g. `RV`) |
| 7 | `PostingKey` | `INTEGER` | **Attribute** | SAP posting key (01=Customer debit, 31=Vendor credit, 40=G/L debit, 50=G/L credit) (e.g. `1`) |
| 8 | `PostingDate` | `TEXT` | **Attribute** | Financial accounting posting date (e.g. `2024-01-08`) |
| 9 | `DocumentDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-08`) |
| 10 | `BaselineDate` | `TEXT` | **Attribute** | Due date baseline calculation date for payment terms (e.g. `2024-01-08`) |
| 11 | `CashDiscountDays1` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 12 | `CashDiscountDays2` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 13 | `NetPaymentDays` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `30`) |
| 14 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `0003`) |
| 15 | `AmountLocalCurrency` | `REAL` | **Attribute** | Transaction amount converted to company code local currency (e.g. `14836.4`) |
| 16 | `AmountDocumentCurrency` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `14836.4`) |
| 17 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `USD`) |
| 18 | `LocalCurrency` | `TEXT` | **Attribute** | Company code statutory base currency (INR, USD, EUR) (e.g. `USD`) |
| 19 | `DebitCreditIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `S`) |
| 20 | `GLAccount` | `INTEGER` | **Attribute** | General Ledger account number in Chart of Accounts (e.g. `140000`) |
| 21 | `ItemText` | `TEXT` | **Attribute** | Descriptive textual annotation or title (e.g. `Invoice`) |
| 22 | `Assignment` | `REAL` | **Attribute** | Operational field attribute (e.g. `90000001.0`) |
| 23 | `ReferenceDocument` | `TEXT` | **Attribute** | Operational field attribute (e.g. `90000001`) |
| 24 | `ClearingDate` | `TEXT` | **Attribute** | Date item was cleared / paid (NULL means open/unpaid) (e.g. `2024-02-06`) |
| 25 | `ClearingDocument` | `INTEGER` | **Attribute** | FI clearing document number settling the open item (e.g. `1400000006`) |

---

#### `VendorOpenItems`
- **SAP Equivalent Table:** `BSIK`
- **Description:** Accounts Payable (AP) open line items representing outstanding liabilities owed to vendors.
- **Row Count:** 1,820 records
- **Column Count:** 25 columns
- **Primary Key:** `VendorNumber`, `CompanyCode`, `DocumentNumber`
- **Foreign Keys:** `VendorNumber` &rarr; `VendorMaster.VendorNumber`; `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `CompanyCode` | `INTEGER` | **PK, FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 2 | `VendorNumber` | `INTEGER` | **PK, FK** | Unique supplier / vendor account identifier (e.g. `2000169`) |
| 3 | `DocumentNumber` | `INTEGER` | **PK** | Accounting document number (FI financial journal entry) (e.g. `1900000037`) |
| 4 | `FiscalYear` | `INTEGER` | **Attribute** | Fiscal reporting year (e.g. 2024, 2025, 2026) (e.g. `2024`) |
| 5 | `LineItem` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1`) |
| 6 | `DocumentType` | `TEXT` | **Attribute** | FI document type (RV=Billing, RE=Vendor Inv, KZ=Vendor Pay, DZ=Customer Pay, WE=GR, WA=GI) (e.g. `KR`) |
| 7 | `PostingKey` | `INTEGER` | **Attribute** | SAP posting key (01=Customer debit, 31=Vendor credit, 40=G/L debit, 50=G/L credit) (e.g. `31`) |
| 8 | `PostingDate` | `TEXT` | **Attribute** | Financial accounting posting date (e.g. `2024-01-11`) |
| 9 | `DocumentDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2024-01-09`) |
| 10 | `BaselineDate` | `TEXT` | **Attribute** | Due date baseline calculation date for payment terms (e.g. `2024-01-11`) |
| 11 | `CashDiscountDays1` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 12 | `CashDiscountDays2` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 13 | `NetPaymentDays` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `15`) |
| 14 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `Z001`) |
| 15 | `AmountLocalCurrency` | `REAL` | **Attribute** | Transaction amount converted to company code local currency (e.g. `644924.86`) |
| 16 | `AmountDocumentCurrency` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `644924.86`) |
| 17 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |
| 18 | `LocalCurrency` | `TEXT` | **Attribute** | Company code statutory base currency (INR, USD, EUR) (e.g. `INR`) |
| 19 | `DebitCreditIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `H`) |
| 20 | `GLAccount` | `INTEGER` | **Attribute** | General Ledger account number in Chart of Accounts (e.g. `160000`) |
| 21 | `ItemText` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 22 | `Assignment` | `TEXT` | **Attribute** | Operational field attribute (e.g. `SV-89295`) |
| 23 | `ReferenceDocument` | `TEXT` | **Attribute** | Operational field attribute (e.g. `SV-89295`) |
| 24 | `ClearingDate` | `REAL` | **Attribute** | Date item was cleared / paid (NULL means open/unpaid) (e.g. `None`) |
| 25 | `ClearingDocument` | `REAL` | **Attribute** | FI clearing document number settling the open item (e.g. `None`) |

---

#### `VendorClearedItems`
- **SAP Equivalent Table:** `BSAK`
- **Description:** Accounts Payable (AP) cleared line items tracking settled payments and disbursement history to vendors.
- **Row Count:** 29,174 records
- **Column Count:** 25 columns
- **Primary Key:** `VendorNumber`, `CompanyCode`, `DocumentNumber`
- **Foreign Keys:** `VendorNumber` &rarr; `VendorMaster.VendorNumber`; `CompanyCode` &rarr; `CompanyCode.CompanyCode`

| # | Column Name | Data Type | Key Type | Description / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `CompanyCode` | `INTEGER` | **PK, FK** | Company Code identifier (1000=India, 2000=USA, 3000=Germany) (e.g. `1000`) |
| 2 | `VendorNumber` | `INTEGER` | **PK, FK** | Unique supplier / vendor account identifier (e.g. `2000145`) |
| 3 | `DocumentNumber` | `INTEGER` | **PK** | Accounting document number (FI financial journal entry) (e.g. `1900000001`) |
| 4 | `FiscalYear` | `INTEGER` | **Attribute** | Fiscal reporting year (e.g. 2024, 2025, 2026) (e.g. `2024`) |
| 5 | `LineItem` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `1`) |
| 6 | `DocumentType` | `TEXT` | **Attribute** | FI document type (RV=Billing, RE=Vendor Inv, KZ=Vendor Pay, DZ=Customer Pay, WE=GR, WA=GI) (e.g. `KR`) |
| 7 | `PostingKey` | `INTEGER` | **Attribute** | SAP posting key (01=Customer debit, 31=Vendor credit, 40=G/L debit, 50=G/L credit) (e.g. `31`) |
| 8 | `PostingDate` | `TEXT` | **Attribute** | Financial accounting posting date (e.g. `2024-01-01`) |
| 9 | `DocumentDate` | `TEXT` | **Attribute** | Calendar date format (YYYY-MM-DD) (e.g. `2023-12-31`) |
| 10 | `BaselineDate` | `TEXT` | **Attribute** | Due date baseline calculation date for payment terms (e.g. `2024-01-01`) |
| 11 | `CashDiscountDays1` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 12 | `CashDiscountDays2` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `0`) |
| 13 | `NetPaymentDays` | `INTEGER` | **Attribute** | Operational field attribute (e.g. `30`) |
| 14 | `PaymentTerms` | `TEXT` | **Attribute** | Operational field attribute (e.g. `0003`) |
| 15 | `AmountLocalCurrency` | `REAL` | **Attribute** | Transaction amount converted to company code local currency (e.g. `482646.33`) |
| 16 | `AmountDocumentCurrency` | `REAL` | **Attribute** | Monetary amount / value field (e.g. `482646.33`) |
| 17 | `Currency` | `TEXT` | **Attribute** | ISO 3-character currency code (INR, USD, EUR) (e.g. `INR`) |
| 18 | `LocalCurrency` | `TEXT` | **Attribute** | Company code statutory base currency (INR, USD, EUR) (e.g. `INR`) |
| 19 | `DebitCreditIndicator` | `TEXT` | **Attribute** | Operational field attribute (e.g. `H`) |
| 20 | `GLAccount` | `INTEGER` | **Attribute** | General Ledger account number in Chart of Accounts (e.g. `160000`) |
| 21 | `ItemText` | `TEXT` | **Attribute** | Descriptive textual annotation or title |
| 22 | `Assignment` | `TEXT` | **Attribute** | Operational field attribute (e.g. `SV-16415`) |
| 23 | `ReferenceDocument` | `TEXT` | **Attribute** | Operational field attribute (e.g. `SV-16415`) |
| 24 | `ClearingDate` | `TEXT` | **Attribute** | Date item was cleared / paid (NULL means open/unpaid) (e.g. `2024-02-12`) |
| 25 | `ClearingDocument` | `INTEGER` | **Attribute** | FI clearing document number settling the open item (e.g. `1500000048`) |

---
