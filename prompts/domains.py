from pathlib import Path

PROMPTS_DIR = Path(__file__).parent

# Domain definitions
# Each domain lists exactly which tables are relevant
# Tables not listed here are never sent to the LLM
# for that domain

DOMAINS = {
    "all": {
        "label": "All Domains",
        "icon": "🗄️",
        "description": "Full database — all 48 tables",
        "color": "#6B6B68",
        "tables": None  # None = use full schema
    },
    "sales": {
        "label": "Sales & Billing",
        "icon": "📈",
        "description": "Orders, invoices, customers, revenue",
        "color": "#7C3AED",
        "tables": [
            "SalesOrderHeader",
            "SalesOrderItem",
            "BillingDocumentHeader",
            "BillingDocumentItem",
            "CustomerMaster",
            "CustomerCompanyCode",
            "SalesOrganization",
            "SalesPriceCondition",
            "CompanyCode",
            "PaymentTerms",
        ]
    },
    "logistics": {
        "label": "Logistics & Delivery",
        "icon": "🚚",
        "description": "Deliveries, shipments, freight costs",
        "color": "#D97706",
        "tables": [
            "DeliveryHeader",
            "DeliveryItem",
            "ShipmentHeader",
            "ShipmentItem",
            "CustomerMaster",
            "MaterialMaster",
            "Plant",
            "StorageLocation",
        ]
    },
    "purchasing": {
        "label": "Purchasing & Vendors",
        "icon": "🛒",
        "description": "Purchase orders, vendors, supplier invoices",
        "color": "#059669",
        "tables": [
            "PurchaseOrderHeader",
            "PurchaseOrderItem",
            "PurchaseOrderHistory",
            "SupplierInvoiceHeader",
            "SupplierInvoiceItem",
            "VendorMaster",
            "VendorCompanyCode",
            "MaterialMaster",
            "Plant",
            "PurchasingOrganization",
            "CompanyCode",
            "PaymentTerms",
        ]
    },
    "production": {
        "label": "Production & BOM",
        "icon": "🏭",
        "description": "Manufacturing orders, output, scrap, operations",
        "color": "#2563EB",
        "tables": [
            "ProductionOrderHeader",
            "ProductionOrderOperation",
            "ProductionConfirmation",
            "ProductionOrderComponent",
            "BillOfMaterialHeader",
            "BillOfMaterialItem",
            "MaterialMaster",
            "WorkCenter",
            "Plant",
            "StorageLocation",
        ]
    },
    "inventory": {
        "label": "Inventory & Stock",
        "icon": "📦",
        "description": "Stock levels, movements, material valuation",
        "color": "#DC2626",
        "tables": [
            "StockByStorageLocation",
            "MaterialDocumentHeader",
            "MaterialDocumentItem",
            "MovementType",
            "MaterialMaster",
            "MaterialPlantData",
            "MaterialValuation",
            "Plant",
            "StorageLocation",
        ]
    },
    "finance": {
        "label": "Finance & Accounting",
        "icon": "💰",
        "description": "GL postings, receivables, payables, open items",
        "color": "#0891B2",
        "tables": [
            "AccountingDocumentHeader",
            "AccountingDocumentLineItem",
            "AccountingDocumentType",
            "CustomerOpenItems",
            "CustomerClearedItems",
            "VendorOpenItems",
            "VendorClearedItems",
            "GLAccountMaster",
            "CustomerMaster",
            "VendorMaster",
            "CompanyCode",
            "CostCenter",
            "ProfitCenter",
            "PaymentTerms",
        ]
    },
}


def get_domain_list() -> list:
    """Returns domain metadata for the frontend."""
    return [
        {
            "key": key,
            "label": d["label"],
            "icon": d["icon"],
            "description": d["description"],
            "color": d["color"],
            "table_count": len(d["tables"]) if d["tables"] else 48
        }
        for key, d in DOMAINS.items()
    ]


def get_domain_tables(domain_key: str) -> list | None:
    """Returns the list of tables for a domain, or None for all."""
    domain = DOMAINS.get(domain_key, DOMAINS["all"])
    return domain["tables"]


def get_domain_label(domain_key: str) -> str:
    return DOMAINS.get(domain_key, DOMAINS["all"])["label"]
