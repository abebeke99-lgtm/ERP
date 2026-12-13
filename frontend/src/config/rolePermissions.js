import { getRoleMenu, findPageByPath } from "./menuConfig.js";

export function canAccess(user, accessKey) {
  const roleMenu = getRoleMenu(user);
  if (!roleMenu || typeof accessKey !== "string") return false;
  return Boolean(findPageByPath(roleMenu, accessKey));
}

export function getDashboardPath(user) {
  return getRoleMenu(user)?.dashboardPath || null;
}

export function getProfilePath(user) {
  return getRoleMenu(user)?.profilePath || null;
}
