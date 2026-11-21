const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// PostgreSQL Connection
const pool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'librarydb',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres'
});

// Initialize Database
const initDB = async () => {
  try {
    // Books table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS books (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        author VARCHAR(255) NOT NULL,
        isbn VARCHAR(20) UNIQUE NOT NULL,
        category VARCHAR(100),
        publisher VARCHAR(255),
        publication_year INTEGER,
        language VARCHAR(50) DEFAULT 'French',
        pages INTEGER,
        description TEXT,
        cover_image VARCHAR(500),
        quantity INTEGER DEFAULT 1,
        available INTEGER DEFAULT 1,
        location VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Categories table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Insert default categories
    await pool.query(`
      INSERT INTO categories (name, description) 
      VALUES 
        ('Fiction', 'Romans et nouvelles'),
        ('Science', 'Livres scientifiques'),
        ('History', 'Livres d''histoire'),
        ('Technology', 'Livres sur la technologie'),
        ('Art', 'Livres d''art'),
        ('Biography', 'Biographies'),
        ('Philosophy', 'Livres de philosophie'),
        ('Poetry', 'Poésie'),
        ('Children', 'Livres pour enfants'),
        ('Education', 'Livres éducatifs')
      ON CONFLICT (name) DO NOTHING
    `);

    console.log('✅ Database initialized');
  } catch (error) {
    console.error('❌ Database initialization error:', error.message);
    // Retry: PostgreSQL may not be ready yet (Kubernetes start order is not guaranteed)
    setTimeout(initDB, 5000);
  }
};

initDB();

// Health Check
app.get('/ready', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ready' });
  } catch (e) {
    res.status(503).json({ status: 'not ready', error: e.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'book-service' });
});

// Get all books with pagination and filters
app.get('/api/books', async (req, res) => {
  try {
    const { page = 1, limit = 20, category, search, author } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM books WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (category) {
      query += ` AND category = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    if (search) {
      query += ` AND (title ILIKE $${paramCount} OR author ILIKE $${paramCount} OR isbn ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    if (author) {
      query += ` AND author ILIKE $${paramCount}`;
      params.push(`%${author}%`);
      paramCount++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM books WHERE 1=1';
    const countParams = [];
    let countParamNum = 1;

    if (category) {
      countQuery += ` AND category = $${countParamNum}`;
      countParams.push(category);
      countParamNum++;
    }

    if (search) {
      countQuery += ` AND (title ILIKE $${countParamNum} OR author ILIKE $${countParamNum} OR isbn ILIKE $${countParamNum})`;
      countParams.push(`%${search}%`);
      countParamNum++;
    }

    if (author) {
      countQuery += ` AND author ILIKE $${countParamNum}`;
      countParams.push(`%${author}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      books: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get books error:', error);
    res.status(500).json({ error: 'Failed to fetch books' });
  }
});

// Get book by ID
app.get('/api/books/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM books WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get book error:', error);
    res.status(500).json({ error: 'Failed to fetch book' });
  }
});

// Create book (admin/librarian only)
app.post('/api/books', async (req, res) => {
  try {
    const {
      title,
      author,
      isbn,
      category,
      publisher,
      publication_year,
      language,
      pages,
      description,
      cover_image,
      quantity,
      location
    } = req.body;

    // Validation
    if (!title || !author || !isbn) {
      return res.status(400).json({ error: 'Title, author and ISBN are required' });
    }

    const result = await pool.query(
      `INSERT INTO books (
        title, author, isbn, category, publisher, publication_year,
        language, pages, description, cover_image, quantity, available, location
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11, $12) RETURNING *`,
      [
        title,
        author,
        isbn,
        category || null,
        publisher || null,
        publication_year || null,
        language || 'French',
        pages || null,
        description || null,
        cover_image || null,
        quantity || 1,
        location || null
      ]
    );
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create book error:', error);
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ error: 'Book with this ISBN already exists' });
    }
    res.status(500).json({ error: 'Failed to create book' });
  }
});

// Update book
app.put('/api/books/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      author,
      isbn,
      category,
      publisher,
      publication_year,
      language,
      pages,
      description,
      cover_image,
      quantity,
      location
    } = req.body;
    
    const result = await pool.query(
      `UPDATE books SET 
        title = $1, author = $2, isbn = $3, category = $4, publisher = $5,
        publication_year = $6, language = $7, pages = $8, description = $9,
        cover_image = $10, quantity = $11, location = $12, updated_at = CURRENT_TIMESTAMP
      WHERE id = $13 RETURNING *`,
      [
        title, author, isbn, category, publisher, publication_year,
        language, pages, description, cover_image, quantity, location, id
      ]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update book error:', error);
    res.status(500).json({ error: 'Failed to update book' });
  }
});

// Delete book
app.delete('/api/books/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM books WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }
    
    res.json({ message: 'Book deleted successfully', book: result.rows[0] });
  } catch (error) {
    console.error('Delete book error:', error);
    res.status(500).json({ error: 'Failed to delete book' });
  }
});

// Update book availability
app.patch('/api/books/:id/availability', async (req, res) => {
  try {
    const { id } = req.params;
    const { increment } = req.body; // +1 (return) or -1 (borrow)

    const result = await pool.query(
      'UPDATE books SET available = available + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [increment, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ error: 'Failed to update availability' });
  }
});

// Get all categories
app.get('/api/categories', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY name');
    res.json(result.rows);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Get book statistics
app.get('/api/books/stats/summary', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_books,
        SUM(quantity) as total_copies,
        SUM(available) as available_copies,
        SUM(quantity - available) as borrowed_copies,
        COUNT(DISTINCT category) as total_categories,
        COUNT(DISTINCT author) as total_authors
      FROM books
    `);
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Search books by multiple criteria
app.post('/api/books/search', async (req, res) => {
  try {
    const { query, category, author, year } = req.body;
    
    let sqlQuery = 'SELECT * FROM books WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (query) {
      sqlQuery += ` AND (title ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      params.push(`%${query}%`);
      paramCount++;
    }

    if (category) {
      sqlQuery += ` AND category = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    if (author) {
      sqlQuery += ` AND author ILIKE $${paramCount}`;
      params.push(`%${author}%`);
      paramCount++;
    }

    if (year) {
      sqlQuery += ` AND publication_year = $${paramCount}`;
      params.push(year);
      paramCount++;
    }

    sqlQuery += ' ORDER BY title';

    const result = await pool.query(sqlQuery, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`🚀 Book Service running on port ${PORT}`);
});

// Graceful shutdown (Kubernetes sends SIGTERM before killing the pod)
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing DB pool...');
  await pool.end().catch(() => {});
  process.exit(0);
});
