/**
 * Restricts route access to users whose role matches one of the allowed roles.
 * Must be used after authMiddleware so req.user is populated.
 *
 * Example:
 *   router.post('/', authMiddleware, roleMiddleware('admin'), createEmployee);
 *   router.get('/', authMiddleware, roleMiddleware('admin', 'manager'), getEmployees);
 */
function roleMiddleware(...allowedRoles) {
  const roles = allowedRoles.flat();

  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        message: 'Authentication required.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Forbidden. You do not have permission to perform this action.',
      });
    }

    next();
  };
}

module.exports = roleMiddleware;
