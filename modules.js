const ERP_DATA = {
  "Administrator": {
    "menu": [
      [
        "Dashboard",
        "Executive overview of the whole organization.",
        [
          "Review the summary cards",
          "Check security alerts and overdue approvals",
          "Open the module that needs attention"
        ]
      ],
      [
        "User Management",
        "Create and manage system user accounts.",
        [
          "Click Add User",
          "Select an employee, department, and role",
          "Set a temporary password and save"
        ]
      ],
      [
        "Roles & Permissions",
        "Control which modules and actions each role can access.",
        [
          "Select a role",
          "Choose allowed modules and actions",
          "Save changes and test the permissions"
        ]
      ],
      [
        "Departments & Branches",
        "Maintain the organization structure and branch details.",
        [
          "Click Add Department or Branch",
          "Enter its name, location, and manager",
          "Save and assign employees"
        ]
      ],
      [
        "Approval Workflow Settings",
        "Define approval levels, document types, and limits.",
        [
          "Select a document type",
          "Add approvers, levels, and amount limits",
          "Save and test the workflow"
        ]
      ],
      [
        "System Settings",
        "Configure company, finance, and security settings.",
        [
          "Choose a settings tab",
          "Review and update the required values",
          "Save changes and confirm the configuration"
        ]
      ],
      [
        "All Reports",
        "Access reports across every ERP module.",
        [
          "Choose a module and report",
          "Set a date range and filters",
          "Generate and export or print the report"
        ]
      ],
      [
        "Activity & Security Logs",
        "Review the read-only history of user and system activity.",
        [
          "Filter by user, action, or date",
          "Review unusual changes and failed logins",
          "Export the filtered log"
        ]
      ],
      [
        "Backup & Data Management",
        "Manage data exports, backups, and retention.",
        [
          "Choose backup or export",
          "Select the data and destination",
          "Run the task and verify its completion"
        ]
      ],
      [
        "Notifications",
        "Manage system announcements and notification rules.",
        [
          "Review unread notifications",
          "Choose recipients and event types",
          "Save rules and send a test notification"
        ]
      ],
      [
        "My Profile",
        "View and update your account information.",
        [
          "Review your profile details",
          "Update contact information if needed",
          "Save changes and verify your account"
        ]
      ]
    ],
    "cards": [
      [
        "Total Users",
        "48"
      ],
      [
        "Pending Approvals",
        "12"
      ],
      [
        "Revenue (Month)",
        "ETB 1.2M"
      ],
      [
        "Security Alerts",
        "3"
      ]
    ]
  },
  "Auditor": {
    "menu": [
      [
        "Dashboard",
        "Read-only overview of audit progress, risks, and open findings.",
        [
          "Review flagged items and high-risk areas",
          "Check overdue and open findings",
          "Choose the audit area to review"
        ]
      ],
      [
        "Audit Plan",
        "Review the audit schedule, scope, and assigned work.",
        [
          "Select an audit engagement",
          "Review scope, objectives, and risk assessment",
          "Check assigned procedures and dates",
          "Record plan review notes"
        ]
      ],
      [
        "Audit Trail",
        "Inspect the read-only history of changes and system actions.",
        [
          "Filter by user, date, and record",
          "Compare recorded old and new values",
          "Review related approvals and references",
          "Document unusual activity"
        ]
      ],
      [
        "Transaction Review",
        "Inspect financial transactions and their supporting documents.",
        [
          "Select a transaction sample",
          "Check approvals, amounts, and attachments",
          "Compare the transaction with source documents",
          "Mark the sample verified or flagged",
          "Record review notes"
        ]
      ],
      [
        "Inventory Review",
        "Review stock movements, counts, and inventory valuation.",
        [
          "Choose a store and review period",
          "Select items or count records for testing",
          "Compare physical counts with system balances",
          "Inspect stock adjustments and approvals",
          "Record exceptions and evidence"
        ]
      ],
      [
        "Payroll Review",
        "Check payroll calculations, approvals, tax, and pension.",
        [
          "Open a payroll period",
          "Select employees for sample testing",
          "Verify salary, tax, and pension calculations",
          "Check approvals and payslip records",
          "Flag exceptions with evidence"
        ]
      ],
      [
        "Procurement Review",
        "Review purchasing activity, supplier selection, and receiving.",
        [
          "Select a purchase sample",
          "Compare request, quotations, and purchase order",
          "Verify approvals, delivery, and invoice records",
          "Check supplier selection evidence",
          "Document any control exceptions"
        ]
      ],
      [
        "Audit Findings",
        "Record, track, and follow up on audit issues.",
        [
          "Click Add Finding",
          "Select risk level and related control",
          "Describe evidence and the root cause",
          "Write a practical recommendation",
          "Assign an owner and due date",
          "Follow up until the finding is closed"
        ]
      ],
      [
        "Audit Reports",
        "Prepare audit reports for management review.",
        [
          "Select an engagement and reporting period",
          "Summarize scope, tests, and evidence",
          "Include findings and recommendations",
          "Review report accuracy and confidentiality",
          "Submit the report for management review"
        ]
      ]
    ],
    "cards": [
      [
        "Reviewed",
        "126"
      ],
      [
        "Flagged",
        "9"
      ],
      [
        "Open Findings",
        "5"
      ],
      [
        "Overdue",
        "1"
      ]
    ]
  },
  "HR Manager": {
    "menu": [
      [
        "Dashboard",
        "Monitor staffing, attendance, leave, and payroll activity.",
        [
          "Review today's attendance summary",
          "Check pending leave and HR approvals",
          "Identify expiring contracts and urgent tasks"
        ]
      ],
      [
        "Recruitment",
        "Manage job openings, candidates, and hiring decisions.",
        [
          "Click Add Vacancy and enter job requirements",
          "Review applications against selection criteria",
          "Schedule and record interview feedback",
          "Select a candidate and obtain approval",
          "Update the candidate's recruitment status"
        ]
      ],
      [
        "Employees",
        "Maintain employee records and employment documents.",
        [
          "Click Add Employee or search for a staff member",
          "Enter personal, job, and salary information",
          "Upload required employment documents",
          "Assign department, position, and manager",
          "Save and verify the employee record"
        ]
      ],
      [
        "Attendance",
        "Review daily attendance, absence, and overtime.",
        [
          "Choose the date and department",
          "Review present, absent, and late records",
          "Record approved overtime or corrections",
          "Resolve attendance exceptions",
          "Review the monthly attendance summary"
        ]
      ],
      [
        "Leave Management",
        "Review leave requests, balances, and approvals.",
        [
          "Open pending leave requests",
          "Check dates, policy, and leave balance",
          "Review team coverage and attachments",
          "Approve or reject with a note",
          "Confirm the employee receives the decision"
        ]
      ],
      [
        "Payroll",
        "Prepare, review, and approve monthly payroll.",
        [
          "Select the payroll month",
          "Review employee changes and attendance inputs",
          "Check salary, tax, and pension calculations",
          "Resolve exceptions and submit for approval",
          "Approve payroll and generate payslips"
        ]
      ],
      [
        "Performance & Training",
        "Manage employee reviews, goals, and development plans.",
        [
          "Choose an employee and review cycle",
          "Set measurable goals with the employee",
          "Record review feedback and ratings",
          "Identify training needs and actions",
          "Save the plan and schedule a follow-up"
        ]
      ],
      [
        "Departments & Positions",
        "Maintain HR departments, positions, and reporting lines.",
        [
          "Choose a department or click Add Position",
          "Enter the position title and job details",
          "Set reporting line and approved headcount",
          "Review changes with the department lead",
          "Save and confirm the organization chart"
        ]
      ],
      [
        "HR Reports",
        "Generate workforce and human resources reports.",
        [
          "Choose a report and date range",
          "Filter by department, role, or status",
          "Generate and validate the results",
          "Export or print for authorized recipients"
        ]
      ]
    ],
    "cards": [
      [
        "Employees",
        "86"
      ],
      [
        "Present Today",
        "79"
      ],
      [
        "Pending Leave",
        "4"
      ],
      [
        "Payroll (Month)",
        "ETB 780K"
      ]
    ]
  },
  "Store Keeper": {
    "menu": [
      [
        "Dashboard",
        "Monitor stock levels, incoming deliveries, and issue requests.",
        [
          "Check low-stock and out-of-stock alerts",
          "Review expected deliveries",
          "Open approved issue requests"
        ]
      ],
      [
        "Items",
        "Maintain item details, units, and stock thresholds.",
        [
          "Click Add Item or search the item catalog",
          "Enter item code, name, unit, and description",
          "Set reorder and minimum stock levels",
          "Choose the category and store",
          "Save and verify the item"
        ]
      ],
      [
        "Categories & Stores",
        "Organize inventory into categories and storage locations.",
        [
          "Choose a category or click Add Store",
          "Enter its name, code, and location",
          "Assign responsible staff and permitted items",
          "Save and verify the inventory structure"
        ]
      ],
      [
        "Stock In",
        "Receive goods and record them in the inventory.",
        [
          "Select the purchase order or delivery",
          "Check received quantity and item condition",
          "Record batch, expiry, or serial details",
          "Confirm receipt and attach delivery documents",
          "Print the Goods Received Note"
        ]
      ],
      [
        "Stock Out",
        "Issue approved items and update stock balances.",
        [
          "Open an approved item request",
          "Verify requester, store, and available stock",
          "Enter the issued quantity and recipient",
          "Confirm the issue and update stock",
          "Print the issue note"
        ]
      ],
      [
        "Stock Transfer",
        "Transfer items between stores with a traceable record.",
        [
          "Select the source and destination stores",
          "Add items and quantities to transfer",
          "Check available stock and transfer notes",
          "Submit for approval if required",
          "Confirm dispatch and destination receipt"
        ]
      ],
      [
        "Stock Count & Adjustment",
        "Compare physical stock with records and submit adjustments.",
        [
          "Choose a store and start a count session",
          "Count items and record physical quantities",
          "Review variances against system balances",
          "Enter a reason and evidence for each adjustment",
          "Submit adjustments for approval"
        ]
      ],
      [
        "Low-Stock Alerts",
        "Review reorder warnings and request replenishment.",
        [
          "Open and filter low-stock alerts",
          "Check reorder levels and available stock",
          "Create a purchase request for required items",
          "Add priority and delivery details",
          "Send the request to Procurement"
        ]
      ],
      [
        "Inventory Reports",
        "Review stock movement, valuation, and balances.",
        [
          "Choose a report and reporting date",
          "Filter by store, category, or item",
          "Generate and verify stock totals",
          "Export or print the report"
        ]
      ]
    ],
    "cards": [
      [
        "Total Items",
        "412"
      ],
      [
        "Low Stock",
        "14"
      ],
      [
        "Out of Stock",
        "3"
      ],
      [
        "Stock Value",
        "ETB 2.1M"
      ]
    ]
  },
  "Procurement Officer": {
    "menu": [
      [
        "Dashboard",
        "Track purchase requests, orders, deliveries, and supplier activity.",
        [
          "Review new purchase requests",
          "Check late deliveries and supplier issues",
          "Follow up on open purchase orders"
        ]
      ],
      [
        "Suppliers",
        "Maintain supplier profiles, contacts, and performance records.",
        [
          "Click Add Supplier or search the supplier list",
          "Enter registration, contact, and payment details",
          "Record supplied categories and documents",
          "Review delivery and quality performance",
          "Save and verify the supplier profile"
        ]
      ],
      [
        "Purchase Requests",
        "Review staff requests and prepare approved purchases.",
        [
          "Open new requests and verify item details",
          "Check stock availability and budget",
          "Accept, return, or request clarification",
          "Group approved items where appropriate",
          "Forward requests for approval"
        ]
      ],
      [
        "Quotations & Comparison",
        "Request supplier offers and compare prices and delivery terms.",
        [
          "Select an approved purchase request",
          "Invite eligible suppliers to submit quotations",
          "Record price, tax, delivery, and payment terms",
          "Compare offers against requirements",
          "Document the selection recommendation"
        ]
      ],
      [
        "Approvals",
        "Track procurement decisions and approval requests.",
        [
          "Review items awaiting procurement approval",
          "Check budget, quotations, and policy requirements",
          "Approve or return with a reason",
          "Forward requests to the next approval level",
          "Track the final decision"
        ]
      ],
      [
        "Purchase Orders",
        "Create and track approved orders sent to suppliers.",
        [
          "Choose an approved quotation",
          "Confirm quantities, price, tax, and delivery terms",
          "Create the purchase order for approval",
          "Print and send the approved order",
          "Update status and monitor fulfillment"
        ]
      ],
      [
        "Deliveries & Receiving",
        "Track supplier deliveries and coordinate goods receiving.",
        [
          "Open expected deliveries and purchase orders",
          "Confirm delivery time with the supplier",
          "Check quantities, condition, and documents",
          "Record shortages or damaged goods",
          "Coordinate receipt with the Store Keeper"
        ]
      ],
      [
        "Supplier Invoices",
        "Record supplier bills and support three-way matching.",
        [
          "Enter the supplier invoice details",
          "Match the invoice to the purchase order",
          "Match quantities to the goods received",
          "Resolve price or quantity differences",
          "Send the verified invoice to Finance"
        ]
      ],
      [
        "Procurement Reports",
        "Report on spend, sourcing, suppliers, and delivery performance.",
        [
          "Choose a procurement report and period",
          "Filter by supplier, department, or status",
          "Generate and review the results",
          "Export or print for authorized users"
        ]
      ]
    ],
    "cards": [
      [
        "New Requests",
        "7"
      ],
      [
        "Open Orders",
        "11"
      ],
      [
        "Late Deliveries",
        "2"
      ],
      [
        "Spend (Month)",
        "ETB 410K"
      ]
    ]
  },
  "Sales Officer": {
    "menu": [
      [
        "Dashboard",
        "Monitor sales, pending orders, invoices, and customer activity.",
        [
          "Check pending orders and deliveries",
          "Review overdue invoices and follow-ups",
          "Compare sales against the current target"
        ]
      ],
      [
        "Customers",
        "Maintain customer profiles, contacts, and credit information.",
        [
          "Click Add Customer or search the customer list",
          "Enter contact, tax, and billing details",
          "Set an approved credit limit and terms",
          "Save and verify the customer record"
        ]
      ],
      [
        "Quotations",
        "Prepare customer offers and convert accepted quotes to orders.",
        [
          "Select a customer and requested items",
          "Set quantities, prices, discounts, and VAT",
          "Review validity and delivery terms",
          "Send the quotation to the customer",
          "Convert the accepted quotation to an order"
        ]
      ],
      [
        "Sales Orders",
        "Confirm customer orders and coordinate stock fulfillment.",
        [
          "Open a quotation or create a sales order",
          "Check stock availability and customer credit",
          "Confirm prices, quantities, and delivery date",
          "Submit the order for approval if required",
          "Send the confirmed order to the Store"
        ]
      ],
      [
        "Delivery & Dispatch",
        "Coordinate order delivery and record dispatch confirmation.",
        [
          "Select a confirmed order ready for delivery",
          "Verify packed quantities and delivery address",
          "Prepare dispatch documents",
          "Record carrier and dispatch time",
          "Confirm delivery or document an exception"
        ]
      ],
      [
        "Invoices",
        "Generate customer invoices and record payment activity.",
        [
          "Open a completed delivery or billable order",
          "Verify items, prices, VAT, and customer details",
          "Generate and send the invoice",
          "Record payment against the invoice",
          "Follow up on outstanding balances"
        ]
      ],
      [
        "Returns & Credit Notes",
        "Manage customer returns, refunds, and credit adjustments.",
        [
          "Find the original invoice or sales order",
          "Record returned items and the reason",
          "Coordinate inspection and stock return",
          "Calculate the approved credit or refund",
          "Submit the credit note for approval"
        ]
      ],
      [
        "Customer History",
        "Review a customer's sales, invoices, and service history.",
        [
          "Search and select a customer",
          "Review quotations, orders, and deliveries",
          "Check payments and outstanding invoices",
          "Review contact notes and follow-ups",
          "Record the next customer action"
        ]
      ],
      [
        "Sales Reports",
        "Generate sales performance and customer reports.",
        [
          "Choose a sales report and date range",
          "Filter by customer, item, or sales officer",
          "Generate and review totals",
          "Export or print the report"
        ]
      ]
    ],
    "cards": [
      [
        "Sales Today",
        "ETB 58K"
      ],
      [
        "Pending Orders",
        "9"
      ],
      [
        "Unpaid Invoices",
        "14"
      ],
      [
        "New Customers",
        "6"
      ]
    ]
  },
  "Employee": {
    "menu": [
      [
        "Dashboard",
        "Personal overview of attendance, requests, and notifications.",
        [
          "Check new notifications",
          "Review request and approval status",
          "Open your payslip or employee profile"
        ]
      ],
      [
        "My Profile",
        "View your employee details and update permitted contact information.",
        [
          "Review your employee information",
          "Update contact details if needed",
          "Save and verify the changes"
        ]
      ],
      [
        "My Attendance",
        "Review your attendance records and report corrections.",
        [
          "Choose the month to review",
          "Check daily attendance and overtime entries",
          "Report missing or incorrect records to HR"
        ]
      ],
      [
        "Leave Request",
        "Submit leave requests and follow their approval status.",
        [
          "Select leave type and requested dates",
          "Check your available leave balance",
          "Add a reason and supporting document",
          "Submit the request to your manager",
          "Follow the approval status and decision"
        ]
      ],
      [
        "Purchase Request",
        "Request work-related items from the organization.",
        [
          "Enter the item and requested quantity",
          "Choose the department or delivery location",
          "Add a business reason and priority",
          "Submit the request for approval",
          "Track the request status"
        ]
      ],
      [
        "My Payslips",
        "Review and download your monthly payslips.",
        [
          "Select the payroll month",
          "Review gross pay, deductions, and net pay",
          "Contact HR if you notice a discrepancy",
          "Download or print the payslip securely"
        ]
      ],
      [
        "My Requests / Notifications",
        "Track your requests and review messages sent to your account.",
        [
          "Open pending and completed requests",
          "Filter by request type or date",
          "Read notifications and approval comments",
          "Respond to requests for more information",
          "Confirm any required follow-up actions"
        ]
      ]
    ],
    "cards": [
      [
        "Leave Balance",
        "12 days"
      ],
      [
        "My Requests",
        "2"
      ],
      [
        "Latest Net Pay",
        "ETB 9,450"
      ],
      [
        "Notifications",
        "3"
      ]
    ]
  }
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = ERP_DATA;
} else {
  globalThis.ERP_DATA = ERP_DATA;
}
