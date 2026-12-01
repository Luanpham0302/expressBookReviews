const express = require('express');
const jwt = require('jsonwebtoken');
const session = require('express-session');
const crypto = require('crypto');

const {
    authenticated: customer_routes,
    JWT_SECRET
} = require('./router/auth_users.js');

const genl_routes = require('./router/general.js').general;

const app = express();

app.use(express.json());

app.use('/customer', session({
    secret: process.env.SESSION_SECRET ||
        crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax'
    }
}));

// JWT authentication middleware
app.use('/customer/auth/*', (req, res, next) => {
    const authorization = req.session.authorization;

    if (!authorization || !authorization.accessToken) {
        return res.status(401).json({
            message: 'Please login first'
        });
    }

    jwt.verify(
        authorization.accessToken,
        JWT_SECRET,
        (error, decoded) => {
            if (error) {
                return res.status(403).json({
                    message: 'Invalid or expired access token'
                });
            }

            req.user = decoded;
            next();
        }
    );
});

const PORT = process.env.PORT || 5000;

app.use('/customer', customer_routes);
app.use('/', genl_routes);

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
});
