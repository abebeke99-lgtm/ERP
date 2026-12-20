function idOf(value) {
  if (!value) return null;
  return String(value.id || value._id || value);
}

function isAdministrator(user) {
  return user?.role?.slug === "administrator";
}

function hasTaskManagementPermission(user) {
  return Boolean(user?.role?.permissions?.some(
    (permission) => permission.resource === "tasks" && permission.action === "manage"
  ));
}

function canAssignTasks(user) {
  return isAdministrator(user) || hasTaskManagementPermission(user);
}

function canAssignTo(user, assignee) {
  if (idOf(user?._id) === idOf(assignee?._id || assignee)) return true;
  if (isAdministrator(user)) return true;
  return hasTaskManagementPermission(user)
    && Boolean(user.department)
    && idOf(user.department) === idOf(assignee?.departmentId || assignee?.department);
}

function canViewTask(user, task) {
  if (isAdministrator(user)) return true;
  if (idOf(task.createdById || task.createdBy) === idOf(user?._id)
    || idOf(task.assignedToId || task.assignedTo) === idOf(user?._id)) return true;
  return hasTaskManagementPermission(user)
    && Boolean(user.department)
    && idOf(task.departmentId || task.department) === idOf(user.department);
}

function canManageTask(user, task) {
  if (isAdministrator(user)) return true;
  const personalTask = idOf(task.createdById || task.createdBy) === idOf(user?._id)
    && idOf(task.assignedToId || task.assignedTo) === idOf(user?._id);
  const departmentManager = hasTaskManagementPermission(user)
    && Boolean(user.department)
    && idOf(task.departmentId || task.department) === idOf(user.department);
  return personalTask || departmentManager;
}

function canChangeTaskStatus(user, task) {
  if (user?.role?.slug === "auditor") return false;
  return canManageTask(user, task)
    || idOf(task.assignedToId || task.assignedTo) === idOf(user?._id);
}

function canDeleteTask(user, task) {
  return canManageTask(user, task);
}

module.exports = {
  canAssignTasks,
  canAssignTo,
  canChangeTaskStatus,
  canDeleteTask,
  canManageTask,
  canViewTask,
  hasTaskManagementPermission,
  isAdministrator
};
