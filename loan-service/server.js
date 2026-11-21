const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const axios = require('axios');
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

const LOAN_DURATION_DAYS = parseInt(process.env.LOAN_DURATION_DAYS) || 14;
const FINE_PER_DAY = parseFloat(process.env.FINE_PER_DAY) || 1.0;

// Service URLs
const BOOK_SERVICE_URL = process.env.BOOK_SERVICE_URL || 'http://book-service:3002';
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:3001';

// Initialize Database
const initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS loans (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(255) NOT NULL,
        book_id INTEGER NOT NULL,
        borrow_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        due_date TIMESTAMP NOT NULL,
        return_date TIMESTAMP,
        extended BOOLEAN DEFAULT FALSE,
        status VARCHAR(50) DEFAULT 'active',
        fine_amount DECIMAL(10,2) DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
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
  res.json({ status: 'healthy', service: 'loan-service' });
});

// Calculate due date
const calculateDueDate = (days = LOAN_DURATION_DAYS) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

// Calculate fine
const calculateFine = (dueDate) => {
  const now = new Date();
  const due = new Date(dueDate);
  
  if (now <= due) return 0;
  
  const daysLate = Math.ceil((now - due) / (1000 * 60 * 60 * 24));
  return daysLate * FINE_PER_DAY;
};

// Borrow a book
app.post('/api/loans', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { userId, bookId, notes } = req.body;

    if (!userId || !bookId) {
      return res.status(400).json({ error: 'userId and bookId are required' });
    }

    await client.query('BEGIN');

    // Check if book is available
    try {
      const bookResponse = await axios.get(`${BOOK_SERVICE_URL}/api/books/${bookId}`);
      const book = bookResponse.data;

      if (book.available <= 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Book is not available' });
      }
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Book service error:', error.message);
      return res.status(503).json({ error: 'Book service unavailable' });
    }

    // Check if user has already borrowed this book and not returned it
    const existingLoan = await client.query(
      'SELECT * FROM loans WHERE user_id = $1 AND book_id = $2 AND status = $3',
      [userId, bookId, 'active']
    );

    if (existingLoan.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'You have already borrowed this book' });
    }

    // Create loan
    const dueDate = calculateDueDate();
    const result = await client.query(
      `INSERT INTO loans (user_id, book_id, due_date, notes)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [userId, bookId, dueDate, notes || null]
    );

    // Update book availability
    try {
      await axios.patch(`${BOOK_SERVICE_URL}/api/books/${bookId}/availability`, {
        increment: -1
      });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Failed to update book availability:', error.message);
      return res.status(503).json({ error: 'Failed to update book availability' });
    }

    // Update user borrowed books count
    try {
      await axios.patch(`${USER_SERVICE_URL}/api/users/${userId}/borrowed-books`, {
        increment: 1
      });
    } catch (error) {
      console.error('Failed to update user borrowed books:', error.message);
      // Continue even if this fails
    }

    await client.query('COMMIT');
    res.status(201).json(result.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Borrow book error:', error);
    res.status(500).json({ error: 'Failed to borrow book' });
  } finally {
    client.release();
  }
});

// Return a book
app.patch('/api/loans/:id/return', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;

    await client.query('BEGIN');

    // Get loan
    const loanResult = await client.query('SELECT * FROM loans WHERE id = $1', [id]);
    
    if (loanResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Loan not found' });
    }

    const loan = loanResult.rows[0];

    if (loan.status !== 'active') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Loan is not active' });
    }

    // Calculate fine
    const fine = calculateFine(loan.due_date);

    // Update loan
    const result = await client.query(
      `UPDATE loans SET 
        return_date = CURRENT_TIMESTAMP,
        status = 'returned',
        fine_amount = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 RETURNING *`,
      [fine, id]
    );

    // Update book availability
    try {
      await axios.patch(`${BOOK_SERVICE_URL}/api/books/${loan.book_id}/availability`, {
        increment: 1
      });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Failed to update book availability:', error.message);
      return res.status(503).json({ error: 'Failed to update book availability' });
    }

    // Update user borrowed books count
    try {
      await axios.patch(`${USER_SERVICE_URL}/api/users/${loan.user_id}/borrowed-books`, {
        increment: -1
      });
    } catch (error) {
      console.error('Failed to update user borrowed books:', error.message);
      // Continue even if this fails
    }

    await client.query('COMMIT');
    res.json(result.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Return book error:', error);
    res.status(500).json({ error: 'Failed to return book' });
  } finally {
    client.release();
  }
});

// Extend loan duration
app.patch('/api/loans/:id/extend', async (req, res) => {
  try {
    const { id } = req.params;
    const { days = 7 } = req.body;

    // Get loan
    const loanResult = await pool.query('SELECT * FROM loans WHERE id = $1', [id]);
    
    if (loanResult.rows.length === 0) {
      return res.status(404).json({ error: 'Loan not found' });
    }

    const loan = loanResult.rows[0];

    if (loan.status !== 'active') {
      return res.status(400).json({ error: 'Can only extend active loans' });
    }

    if (loan.extended) {
      return res.status(400).json({ error: 'Loan has already been extended' });
    }

    // Extend due date
    const newDueDate = new Date(loan.due_date);
    newDueDate.setDate(newDueDate.getDate() + days);

    const result = await pool.query(
      `UPDATE loans SET 
        due_date = $1,
        extended = TRUE,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 RETURNING *`,
      [newDueDate, id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Extend loan error:', error);
    res.status(500).json({ error: 'Failed to extend loan' });
  }
});

// Get all loans for a user
app.get('/api/loans/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { status } = req.query;

    let query = 'SELECT * FROM loans WHERE user_id = $1';
    const params = [userId];

    if (status) {
      query += ' AND status = $2';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC';

    const result = await pool.query(query, params);

    // Enrich with book details
    const loansWithBooks = await Promise.all(
      result.rows.map(async (loan) => {
        try {
          const bookResponse = await axios.get(`${BOOK_SERVICE_URL}/api/books/${loan.book_id}`);
          return {
            ...loan,
            book: bookResponse.data,
            current_fine: loan.status === 'active' ? calculateFine(loan.due_date) : loan.fine_amount
          };
        } catch (error) {
          console.error(`Failed to fetch book ${loan.book_id}:`, error.message);
          return {
            ...loan,
            book: null,
            current_fine: loan.status === 'active' ? calculateFine(loan.due_date) : loan.fine_amount
          };
        }
      })
    );

    res.json(loansWithBooks);
  } catch (error) {
    console.error('Get user loans error:', error);
    res.status(500).json({ error: 'Failed to fetch loans' });
  }
});

// Get loan by ID
app.get('/api/loans/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM loans WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Loan not found' });
    }

    const loan = result.rows[0];

    // Enrich with book details
    try {
      const bookResponse = await axios.get(`${BOOK_SERVICE_URL}/api/books/${loan.book_id}`);
      loan.book = bookResponse.data;
    } catch (error) {
      console.error(`Failed to fetch book ${loan.book_id}:`, error.message);
      loan.book = null;
    }

    loan.current_fine = loan.status === 'active' ? calculateFine(loan.due_date) : loan.fine_amount;

    res.json(loan);
  } catch (error) {
    console.error('Get loan error:', error);
    res.status(500).json({ error: 'Failed to fetch loan' });
  }
});

// Get all loans (admin/librarian)
app.get('/api/loans', async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM loans';
    const params = [];

    if (status) {
      query += ' WHERE status = $1';
      params.push(status);
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Get all loans error:', error);
    res.status(500).json({ error: 'Failed to fetch loans' });
  }
});

// Get overdue loans
app.get('/api/loans/status/overdue', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM loans WHERE status = $1 AND due_date < CURRENT_TIMESTAMP ORDER BY due_date',
      ['active']
    );

    const overdueLoans = result.rows.map(loan => ({
      ...loan,
      days_overdue: Math.ceil((new Date() - new Date(loan.due_date)) / (1000 * 60 * 60 * 24)),
      current_fine: calculateFine(loan.due_date)
    }));

    res.json(overdueLoans);
  } catch (error) {
    console.error('Get overdue loans error:', error);
    res.status(500).json({ error: 'Failed to fetch overdue loans' });
  }
});

// Get loan statistics
app.get('/api/loans/stats/summary', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_loans,
        COUNT(*) FILTER (WHERE status = 'active') as active_loans,
        COUNT(*) FILTER (WHERE status = 'returned') as returned_loans,
        COUNT(*) FILTER (WHERE status = 'active' AND due_date < CURRENT_TIMESTAMP) as overdue_loans,
        SUM(fine_amount) FILTER (WHERE status = 'returned') as total_fines_collected,
        AVG(EXTRACT(EPOCH FROM (return_date - borrow_date))/86400) FILTER (WHERE status = 'returned') as avg_loan_duration_days
      FROM loans
    `);

    const stats = result.rows[0];

    // Calculate current fines for active overdue loans
    const overdueResult = await pool.query(
      'SELECT due_date FROM loans WHERE status = $1 AND due_date < CURRENT_TIMESTAMP',
      ['active']
    );

    const currentOverdueFines = overdueResult.rows.reduce((total, loan) => {
      return total + calculateFine(loan.due_date);
    }, 0);

    stats.current_overdue_fines = currentOverdueFines;

    res.json(stats);
  } catch (error) {
    console.error('Get loan stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
  console.log(`🚀 Loan Service running on port ${PORT}`);
});

// Graceful shutdown (Kubernetes sends SIGTERM before killing the pod)
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing DB pool...');
  await pool.end().catch(() => {});
  process.exit(0);
});
