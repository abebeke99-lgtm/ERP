import { createBrowserRouter, Navigate, useLocation, useParams } from "react-router-dom";
import RequireAuth from "./components/RequireAuth";
import RoleProtectedRoute from "./components/RoleProtectedRoute";
import AppLayout from "./components/AppLayout.tsx";
import AuthPage from "./pages/AuthPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import DashboardPage from "./pages/DashboardPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProfilePage from "./pages/ProfilePage";
import UnauthorizedPage from "./pages/UnauthorizedPage";
import WorkspacePage from "./pages/WorkspacePage";
import TaskManagementPage from "./pages/TaskManagementPage";
import TaskCalendarPage from "./pages/TaskCalendarPage";
import NotificationsPage from "./pages/NotificationsPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AdminRolesPage from "./pages/AdminRolesPage";
import AdminPermissionsPage from "./pages/AdminPermissionsPage";
import AdminRolePermissionsPage from "./pages/AdminRolePermissionsPage";
import AdminAuditLogsPage from "./pages/AdminAuditLogsPage";
import AdminDepartmentsPage from "./pages/AdminDepartmentsPage";
import { roleMenus, getRoleMenu, findPageByPath } from "./config/menuConfig.js";
import { getDashboardPath } from "./config/rolePermissions.js";
import { useAuth } from "./context/AuthContext.tsx";
import PublicLayout from "./components/common/PublicLayout";
import Home from "./pages/public/Home";
import About from "./pages/public/About";
import Contact from "./pages/public/Contact";
import Services from "./pages/public/Services";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import LeaveTypesPage from "./pages/LeaveTypesPage";
import ErpModulePage from "./pages/ErpModulePage";
import InventoryWorkflowsPage from "./pages/InventoryWorkflowsPage";
import FinancialReportsPage from "./pages/FinancialReportsPage";
import TradeWorkflowsPage from "./pages/TradeWorkflowsPage";
import PayrollPage from "./pages/PayrollPage";

function RoleHomeRedirect() {
  const { user } = useAuth();
  const location = useLocation();
  const destination = getDashboardPath(user);
  return destination
    ? <Navigate to={destination} replace state={location.state} />
    : <Navigate to="/unauthorized" replace />;
}

function LegacyPageRedirect({ label }) {
  const { user } = useAuth();
  const roleMenu = getRoleMenu(user);
  const page = roleMenu?.pages.find((item) => item.label === label);
  return page ? <Navigate to={page.path} replace /> : <Navigate to="/unauthorized" replace />;
}

function LegacyModuleRedirect() {
  const { moduleId } = useParams();
  const { user } = useAuth();
  const roleMenu = getRoleMenu(user);
  const aliases = {
    administrator: ["User Management", "System Settings"],
    finance: ["Finance Overview", "Income"],
    accounting: ["Accounting Overview", "Chart of Accounts", "Journal Entries"],
    audit: ["Audit & Activity Logs", "Audit Overview"],
    "human-resources": ["HR Overview", "All Employees", "Payroll Review"],
    inventory: ["Inventory Overview", "All Items", "Inventory Transactions"],
    procurement: ["Procurement Overview", "All Requests", "Purchase Requests"],
    sales: ["Sales Overview", "Sales Orders"],
    customers: ["Customer Overview", "All Customers"],
    reporting: ["Reports", "Financial Reports", "HR Reports"]
  };
  const page = roleMenu?.pages.find((item) => aliases[moduleId]?.includes(item.label));
  return page ? <Navigate to={page.path} replace /> : <Navigate to="/unauthorized" replace />;
}

function CustomRoleLayout() {
  const { roleSlug } = useParams();
  const { user } = useAuth();
  const isCustomRole = Boolean(
    (typeof user?.role === "string" ? user.role : user?.role?.slug) === roleSlug
    && !roleMenus[roleSlug]
    && getRoleMenu(user)
  );
  return isCustomRole
    ? <AppLayout />
    : <Navigate to={getDashboardPath(user) || "/unauthorized"} replace />;
}

function CustomRolePage() {
  const { user } = useAuth();
  const location = useLocation();
  const roleMenu = getRoleMenu(user);
  const page = findPageByPath(roleMenu, location.pathname);
  return page
    ? pageElement(page)
    : <Navigate to={getDashboardPath(user) || "/unauthorized"} replace />;
}

function pageElement(page) {
  let content = <WorkspacePage />;
  if (page.pageType === "dashboard") content = <DashboardPage />;
  if (page.pageType === "profile") content = <ProfilePage />;
  if (["taskManagement", "taskDeadlines", "taskCompleted"].includes(page.pageType)) content = <TaskManagementPage page={page} />;
  if (page.pageType === "taskCalendar") content = <TaskCalendarPage page={page} />;
  if (page.pageType === "notifications") content = <NotificationsPage page={page} />;
  if (page.pageType === "adminUsers") content = <AdminUsersPage page={page} />;
  if (page.pageType === "adminRoles") content = <AdminRolesPage page={page} />;
  if (page.pageType === "adminPermissions") content = <AdminPermissionsPage page={page} />;
  if (page.pageType === "adminRolePermissions") content = <AdminRolePermissionsPage page={page} />;
  if (page.pageType === "adminAuditLogs") content = <AdminAuditLogsPage page={page} />;
  if (page.pageType === "adminDepartments") content = <AdminDepartmentsPage page={page} />;
  if (page.pageType === "leaveTypes") content = <LeaveTypesPage page={page} />;
  if (page.pageType === "erpModule") content = <ErpModulePage title={page.label} description={page.description} moduleSlug={page.moduleSlug} />;
  if (page.pageType === "inventoryWorkflows") content = <InventoryWorkflowsPage title={page.label} description={page.description} workflow={page.inventoryWorkflow} />;
  if (page.pageType === "payrollRuns") content = <PayrollPage title={page.label} description={page.description} view={page.payrollView} />;
  if (page.pageType === "tradeWorkflows") content = <TradeWorkflowsPage title={page.label} description={page.description} workflow={page.tradeWorkflow} />;
  if (page.pageType === "financialReports") content = <FinancialReportsPage title={page.label} description={page.description} report={page.financialReport} />;

  return (
    <RoleProtectedRoute accessKey={page.path}>
      {content}
    </RoleProtectedRoute>
  );
}

const roleRoutes = Object.values(roleMenus).map((roleMenu) => ({
  path: roleMenu.prefix,
  element: <RequireAuth><AppLayout /></RequireAuth>,
  children: roleMenu.pages.map((page) => ({
    path: page.path.slice(roleMenu.prefix.length + 2),
    element: pageElement(page)
  }))
}));

export const router = createBrowserRouter([
  {
    path: "/",
    element: <PublicLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "about", element: <About /> },
      { path: "services", element: <Services /> },
      { path: "contact", element: <Contact /> }
    ]
  },
  { path: "/login", element: <AuthPage mode="login" /> },
  { path: "/forgot-password", element: <ForgotPasswordPage /> },
  { path: "/reset-password", element: <ResetPasswordPage /> },
  { path: "/register", element: <AuthPage mode="register" /> },
  { path: "/change-password", element: <RequireAuth><ChangePasswordPage /></RequireAuth> },
  ...roleRoutes,
  {
    path: "/:roleSlug",
    element: <RequireAuth><CustomRoleLayout /></RequireAuth>,
    children: [
      { path: "dashboard", element: <CustomRolePage /> },
      { path: "my-profile", element: <CustomRolePage /> },
      { path: "tasks-and-to-do/my-tasks", element: <CustomRolePage /> },
      { path: "tasks-and-to-do/to-do-management", element: <CustomRolePage /> },
      { path: "tasks-and-to-do/task-calendar", element: <CustomRolePage /> },
      { path: "tasks-and-to-do/upcoming-deadlines", element: <CustomRolePage /> },
      { path: "tasks-and-to-do/completed-tasks", element: <CustomRolePage /> },
      { path: "tasks-and-to-do/notifications", element: <CustomRolePage /> },
      { path: "modules/:moduleSlug", element: <CustomRolePage /> }
    ]
  },
  { path: "/dashboard", element: <RequireAuth><RoleHomeRedirect /></RequireAuth> },
  { path: "/dashboard/profile", element: <RequireAuth><LegacyPageRedirect label="My Profile" /></RequireAuth> },
  { path: "/dashboard/settings", element: <RequireAuth><LegacyPageRedirect label="System Settings" /></RequireAuth> },
  { path: "/dashboard/admin/users", element: <RequireAuth><LegacyPageRedirect label="All Users" /></RequireAuth> },
  { path: "/dashboard/modules/:moduleId", element: <RequireAuth><LegacyModuleRedirect /></RequireAuth> },
  {
    path: "/unauthorized",
    element: <RequireAuth><AppLayout /></RequireAuth>,
    children: [{ index: true, element: <UnauthorizedPage /> }]
  },
  { path: "*", element: <NotFoundPage /> }
]);
