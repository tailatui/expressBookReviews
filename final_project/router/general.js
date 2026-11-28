const express = require('express');
const axios = require('axios');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();

// Axios gọi lại chính server này (dùng 127.0.0.1 để tránh lỗi phân giải IPv6 của "localhost")
const BASE_URL = "http://127.0.0.1:5000";

// Endpoint nội bộ: trả về toàn bộ dữ liệu sách để Axios lấy về
public_users.get('/internal/books', (req, res) => {
  return res.status(200).json(books);
});

// ---------------------------------------------------------------
// Đăng ký người dùng mới
// ---------------------------------------------------------------
public_users.post("/register", (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (!isValid(username)) {
    return res.status(409).json({ message: "User already exists or username is invalid" });
  }

  users.push({ username, password });
  return res.status(201).json({ message: "User successfully registered. Now you can login" });
});

// ---------------------------------------------------------------
// Lấy danh sách tất cả sách — async/await + Axios
// ---------------------------------------------------------------
public_users.get('/', async (req, res) => {
  try {
    const response = await axios.get(`${BASE_URL}/internal/books`);
    return res.status(200).send(JSON.stringify(response.data, null, 4));
  } catch (err) {
    return res.status(500).json({ message: "Error retrieving the book list", error: err.message });
  }
});

// ---------------------------------------------------------------
// Tìm sách theo ISBN — Promise callbacks + Axios
// ---------------------------------------------------------------
public_users.get('/isbn/:isbn', (req, res) => {
  const isbn = req.params.isbn;

  axios.get(`${BASE_URL}/internal/books`)
    .then(response => {
      const book = response.data[isbn];
      if (!book) {
        return res.status(404).json({ message: `No book found with ISBN ${isbn}` });
      }
      return res.status(200).json(book);
    })
    .catch(err => {
      return res.status(500).json({ message: "Error retrieving the book by ISBN", error: err.message });
    });
});

// ---------------------------------------------------------------
// Tìm sách theo tác giả — async/await + Axios
// ---------------------------------------------------------------
public_users.get('/author/:author', async (req, res) => {
  try {
    const { data } = await axios.get(`${BASE_URL}/internal/books`);
    const author = req.params.author.toLowerCase();

    const result = Object.keys(data)
      .filter(isbn => data[isbn].author.toLowerCase() === author)
      .map(isbn => ({ isbn, title: data[isbn].title, reviews: data[isbn].reviews }));

    if (result.length === 0) {
      return res.status(404).json({ message: `No books found for author "${req.params.author}"` });
    }
    return res.status(200).json({ booksbyauthor: result });
  } catch (err) {
    return res.status(500).json({ message: "Error retrieving books by author", error: err.message });
  }
});

// ---------------------------------------------------------------
// Tìm sách theo tiêu đề — Promise callbacks + Axios
// ---------------------------------------------------------------
public_users.get('/title/:title', (req, res) => {
  const title = req.params.title.toLowerCase();

  axios.get(`${BASE_URL}/internal/books`)
    .then(response => {
      const data = response.data;
      const result = Object.keys(data)
        .filter(isbn => data[isbn].title.toLowerCase() === title)
        .map(isbn => ({ isbn, author: data[isbn].author, reviews: data[isbn].reviews }));

      if (result.length === 0) {
        return res.status(404).json({ message: `No books found with title "${req.params.title}"` });
      }
      return res.status(200).json({ booksbytitle: result });
    })
    .catch(err => {
      return res.status(500).json({ message: "Error retrieving books by title", error: err.message });
    });
});

// ---------------------------------------------------------------
// Lấy review của một cuốn sách
// ---------------------------------------------------------------
public_users.get('/review/:isbn', (req, res) => {
  const isbn = req.params.isbn;
  if (!books[isbn]) {
    return res.status(404).json({ message: `No book found with ISBN ${isbn}` });
  }
  return res.status(200).json(books[isbn].reviews);
});

module.exports.general = public_users;
