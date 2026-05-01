const adminOnly = (req, res, next) => {
    // 1. 确保用户已登录并且 req.user 已经被 auth.middleware.js 设置
    if (!req.user) {
        return res.status(401).json({
            code: 401,
            msg: 'Unauthorized',
            data: null
        });
    }

    // 2. 检查当前登录用户的角色
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            code: 403,
            msg: 'Forbidden: admin access required',
            data: null
        });
    }

    // 3. 是管理员，放行
    next();
};

export default adminOnly;