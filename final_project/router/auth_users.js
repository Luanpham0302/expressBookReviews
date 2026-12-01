const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const books = require('./booksdb.js');

const regd_users = express.Router();
const users = [];

const JWT_SECRET = process.env.JWT_SECRET ||
    crypto.randomBytes(32).toString('hex');

const isValid = (username) => {
    return typeof username === 'string' &&
        username.trim().length > 0 &&
        !users.some(user => user.username === username);
};

const authenticatedUser = (username, password) => {
    return users.some(user =>
        user.username === username &&
        user.password === password
    );
};

// Login registered user
regd_users.post('/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            message: 'Username and password are required'
        });
    }

    if (!authenticatedUser(username, password)) {
        return res.status(401).json({
            message: 'Invalid username or password'
        });
    }

    const accessToken = jwt.sign(
        { username },
        JWT_SECRET,
        { expiresIn: '1h' }
    );

    req.session.authorization = {
        accessToken,
        username
    };

    return res.status(200).json({
        message: 'Login successful'
    });
});

// Add or modify book review
regd_users.put('/auth/review/:isbn', (req, res) => {
    const isbn = req.params.isbn;
    const review = req.query.review || req.body.review;
    const username = req.user.username;

    if (!Object.hasOwn(books, isbn)) {
        return res.status(404).json({
            message: 'Book not found'
        });
    }

    if (typeof review !== 'string' || !review.trim()) {
        return res.status(400).json({
            message: 'Review is required'
        });
    }

    if (!books[isbn].reviews) {
        books[isbn].reviews = {};
    }

    books[isbn].reviews[username] = review;

    return res.status(200).json({
        message: 'Review added or modified successfully',
        reviews: books[isbn].reviews
    });
});

// Delete own book review
regd_users.delete('/auth/review/:isbn', (req, res) => {
    const isbn = req.params.isbn;
    const username = req.user.username;

    if (!Object.hasOwn(books, isbn)) {
        return res.status(404).json({
            message: 'Book not found'
        });
    }

    const reviews = books[isbn].reviews || {};

    if (!Object.hasOwn(reviews, username)) {
        return res.status(404).json({
            message: 'Review not found'
        });
    }

    delete reviews[username];

    return res.status(200).json({
        message: 'Review deleted successfully',
        reviews
    });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
module.exports.JWT_SECRET = JWT_SECRET;
