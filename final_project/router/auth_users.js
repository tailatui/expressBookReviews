const express = require('express');
const jwt = require('jsonwebtoken');
let books = require("./booksdb.js");
const regd_users = express.Router();

let users = [];

// Username hợp lệ: là chuỗi không rỗng và chưa có người dùng nào dùng
const isValid = (username) => {
  return typeof username === "string"
    && username.trim() !== ""
    && !users.some(u => u.username === username);
};

// Kiểm tra username + password có khớp với tài khoản đã đăng ký không
const authenticatedUser = (username, password) => {
  return users.some(u => u.username === username && u.password === password);
};

// Đăng nhập (chỉ user đã đăng ký)
regd_users.post("/login", (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (!authenticatedUser(username, password)) {
    return res.status(401).json({ message: "Invalid login. Check username and password" });
  }

  const accessToken = jwt.sign({ username }, "access", { expiresIn: 60 * 60 });
  req.session.authorization = { accessToken, username };

  return res.status(200).json({ message: "User successfully logged in" });
});

// Thêm hoặc sửa review (mỗi user chỉ có một review cho mỗi cuốn sách)
regd_users.put("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const review = req.query.review || (req.body && req.body.review);
  const username = req.session.authorization.username;

  if (!books[isbn]) {
    return res.status(404).json({ message: `No book found with ISBN ${isbn}` });
  }
  if (!review) {
    return res.status(400).json({ message: "Review text is required, e.g. ?review=Great%20book" });
  }

  const isUpdate = books[isbn].reviews[username] !== undefined;
  books[isbn].reviews[username] = review;

  return res.status(200).json({
    message: `The review for the book with ISBN ${isbn} has been ${isUpdate ? "modified" : "added"} successfully.`,
    reviews: books[isbn].reviews
  });
});

// Xóa review của chính user đang đăng nhập
regd_users.delete("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const username = req.session.authorization.username;

  if (!books[isbn]) {
    return res.status(404).json({ message: `No book found with ISBN ${isbn}` });
  }
  if (books[isbn].reviews[username] === undefined) {
    return res.status(404).json({ message: `User ${username} has no review for ISBN ${isbn}` });
  }

  delete books[isbn].reviews[username];

  return res.status(200).json({
    message: `Review for the ISBN ${isbn} posted by the user ${username} deleted.`,
    reviews: books[isbn].reviews
  });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
