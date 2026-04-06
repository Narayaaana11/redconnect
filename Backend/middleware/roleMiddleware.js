const ROLE_ALIASES = {
  admin: ['admin', 'camp_admin', 'super_admin'],
  receiver: ['receiver', 'patient'],
};

const expandRoles = (roles) => {
  const expanded = new Set();
  roles.forEach((role) => {
    expanded.add(role);
    (ROLE_ALIASES[role] || []).forEach((alias) => expanded.add(alias));
  });
  return expanded;
};

export const permitRoles = (...allowedRoles) => (req, res, next) => {
  const user = req.user;
  if (!user) return res.status(401).json({ message: 'Authentication required' });

  const allowed = expandRoles(allowedRoles);
  if (!allowed.has(user.role)) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  next();
};
