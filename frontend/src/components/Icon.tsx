const iconPaths = {
  search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16", "m21 21-4.3-4.3"],
  tasks: ["M9 5h11", "M9 12h11", "M9 19h11", "M4 5h.01", "M4 12h.01", "M4 19h.01"],
  checklist: ["M9 6h11", "M9 12h11", "M9 18h11", "m3 6 1 1 2-2", "m3 12 1 1 2-2", "m3 18 1 1 2-2"],
  plus: ["M12 5v14", "M5 12h14"],
  calendar: ["M8 2v4", "M16 2v4", "M3 10h18", "M5 4h14v17H5z", "M8 14h2", "M14 14h2", "M8 17h2"],
  completed: ["M21 12a9 9 0 1 1-3-6.7", "m9 11 3 3L22 4"],
  dashboard: ["M3 3h7v7H3z", "M14 3h7v5h-7z", "M14 12h7v9h-7z", "M3 14h7v7H3z"],
  users: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8", "M22 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
  roles: ["M12 3 4 6v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6z", "m9 12 2 2 4-4"],
  departments: ["M3 21h18", "M5 21V7l7-4 7 4v14", "M9 9h1", "M14 9h1", "M9 13h1", "M14 13h1", "M10 21v-4h4v4"],
  finance: ["M3 3v18h18", "m19 9-5 5-4-4-5 5", "M16 9h3v3"],
  accounting: ["M5 3h14v18H5z", "M8 7h8", "M8 11h8", "M8 15h5"],
  hr: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8", "M19 8v6", "M16 11h6"],
  inventory: ["m12 3 9 5-9 5-9-5z", "M3 8v9l9 5 9-5V8", "M12 13v9", "m7.5 5.5 9 5"],
  people: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8", "M22 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
  stock: ["m12 3 9 5-9 5-9-5z", "M3 8v9l9 5 9-5V8", "M12 13v9"],
  procurement: ["M3 4h2l2.2 11h10.9l2-8H6", "M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2", "M18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2"],
  purchase: ["M4 4h16v16H4z", "M8 8h8", "M8 12h8", "M8 16h4"],
  quotations: ["M5 3h14v18H5z", "M8 8h8", "M8 12h8", "M8 16h4"],
  suppliers: ["M3 21h18", "M5 21V7l7-4 7 4v14", "M9 10h1", "M14 10h1", "M10 21v-5h4v5"],
  sales: ["M3 3v18h18", "m7 14 4-4 3 3 6-7", "M16 6h4v4"],
  customers: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8", "M22 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
  audit: ["M9 12l2 2 4-4", "M12 3 4 6v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6z"],
  reports: ["M6 3h9l5 5v13H6z", "M14 3v6h6", "M9 13h6", "M9 17h6"],
  settings: ["M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8", "M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.7 2.94-.08-.03a1.7 1.7 0 0 0-1.83.37l-.06.06h-3.4l-.03-.08a1.7 1.7 0 0 0-1.35-1.2l-.08-.01-1.7-2.94.06-.06A1.7 1.7 0 0 0 10 14.2l-.03-.08v-3.4l.08-.03a1.7 1.7 0 0 0 1.2-1.35l.01-.08 2.94-1.7.06.06a1.7 1.7 0 0 0 1.88.34l.08-.03 2.94 1.7-.03.08a1.7 1.7 0 0 0 .37 1.83l.06.06v3.4z"],
  profile: ["M20 21a8 8 0 0 0-16 0", "M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10"],
  attendance: ["M8 2v4", "M16 2v4", "M3 10h18", "M5 4h14v17H5z", "m9 15 2 2 4-4"],
  leave: ["M5 3h14v18H5z", "M8 8h8", "M8 12h5", "M8 16h3"],
  payroll: ["M3 6h18v13H3z", "M7 10h4", "M7 14h2", "M16 10v5", "M14 12h4"],
  receiving: ["M3 8h18v13H3z", "m3 8 9-5 9 5", "M12 3v11", "m8 10 4 4 4-4"],
  invoice: ["M6 3h12v18l-3-2-3 2-3-2-3 2z", "M9 8h6", "M9 12h6", "M9 16h3"],
  alerts: ["M12 9v4", "M12 17h.01", "m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3l-8-14a2 2 0 0 0-3.4 0z"],
  tracking: ["M3 12h4l3 7 4-14 3 7h4", "M3 5h4", "M17 19h4"],
  history: ["M3 12a9 9 0 1 0 2.6-6.4L3 8", "M3 3v5h5", "M12 7v5l3 2"],
  payments: ["M3 5h18v14H3z", "M3 10h18", "M7 15h3"],
  receivable: ["M4 4h16v16H4z", "M8 8h8", "M8 12h3", "m13 14 2 2 3-4"],
  payable: ["M4 4h16v16H4z", "M8 8h8", "M8 12h3", "m14 14-2 2-3-4"],
  requests: ["M4 4h16v16H4z", "M8 8h8", "M8 12h8", "M8 16h5"],
  notifications: ["M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9", "M10 21h4"],
  security: ["M12 3 4 6v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6z", "M9 12h6"],
  file: ["M6 3h9l5 5v13H6z", "M14 3v6h6", "M9 13h6", "M9 17h6"],
  arrow: ["M5 12h14", "m13 6 6 6-6 6"],
  menu: ["M4 7h16", "M4 12h16", "M4 17h16"],
  close: ["m6 6 12 12", "M18 6 6 18"],
  spark: ["m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z", "m19 15 1 2.5 2 1-2 1-1 2.5-1-2.5-2-1 2-1z"],
  database: ["M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3z", "M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6", "M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"],
  shield: ["M12 3 19 6v5c0 4.5-2.8 7.7-7 10-4.2-2.3-7-5.5-7-10V6z", "m9 12 2 2 4-4"],
  responsive: ["M3 4h14v12H3z", "M8 20h4", "M10 16v4", "M18 10h3v10h-3z"],
  mail: ["M3 5h18v14H3z", "m4 7 8 6 8-6"],
  home: ["m3 10 9-7 9 7", "M5 9v12h14V9", "M9 21v-7h6v7"],
  phone: ["M7 3h3l2 5-2 2a15 15 0 0 0 4 4l2-2 5 2v3c0 1.1-.9 2-2 2C10 19 5 14 5 5c0-1.1.9-2 2-2z"],
  pin: ["M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z", "M12 10a2.5 2.5 0 1 0 0-.01z"],
  clock: ["M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z", "M12 7v5l3 2"]
};

interface IconProps {
  name?: string;
  className?: string;
  size?: number | string;
}

export default function Icon({ name = "file", className = "h-5 w-5", size }: IconProps) {
  const paths = iconPaths[name] || iconPaths.file;
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      width={size}
    >
      {paths.map((path) => <path key={path} d={path} />)}
    </svg>
  );
}
