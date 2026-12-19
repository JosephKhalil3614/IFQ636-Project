
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
    const authorization = req.headers.authorization;

    // Ensure a Bearer token has been provided.
    if (
        !authorization ||
        !authorization.startsWith('Bearer ')
    ) {
        return res.status(401).json({
            message: 'Not authorized, no token'
        });
    }

    const token = authorization.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            message: 'Not authorized, no token'
        });
    }

    try {
        // Verify the JWT using the server secret.
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Retrieve the authenticated user without their password.
        req.user = await User.findById(decoded.id)
            .select('-password');

        if (!req.user) {
            return res.status(401).json({
                message: 'Not authorized, user not found'
            });
        }

        return next();

    } catch (error) {
        return res.status(401).json({
            message: 'Not authorized, token failed'
        });
    }
};

module.exports = { protect };
