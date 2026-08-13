/**
 * auth.js — simple demo authentication (frontend-only, no real security).
 */

const Auth = (() => {

  function login(username, password) {
    const user = DataManager.findUser((username || '').trim(), (password || '').trim());
    if (!user) return null;
    const session = { username: user.username, role: user.role, displayName: user.displayName, deptCode: user.deptCode, room: user.room, loggedInAt: new Date().toISOString() };
    DataManager.setSession(session);
    return session;
  }

  function logout() {
    DataManager.clearSession();
  }

  function currentUser() {
    return DataManager.getSession();
  }

  function requireRole(roles, redirectTo = 'login.html') {
    const user = currentUser();
    if (!user || !roles.includes(user.role)) {
      window.location.href = redirectTo;
      return null;
    }
    return user;
  }

  return { login, logout, currentUser, requireRole };
})();
