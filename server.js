require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const port = process.env.PORT || 3000;

// 미들웨어
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// DB 연결 (PostgreSQL)
// 배포 환경과 로컬 환경에 따라 사용할 DB 정보를 환경변수에서 가져옵니다.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

// 주문 데이터 API
app.get('/api/orders', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM orders ORDER BY id DESC');
    res.json({ data: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 재고 데이터 API
app.get('/api/inventory', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM inventory ORDER BY id ASC');
    res.json({ data: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 대시보드 지표 (가짜 데이터이나 실제로는 조건부 집계 가능)
app.get('/api/dashboard', (req, res) => {
  res.json({
    data: {
      sales: 4250000,
      orders_count: 186,
      ad_spend: 520000,
      roas: 817
    }
  });
});

app.listen(port, () => {
    console.log(`Loweats 백엔드 서버가 http://localhost:${port} 에서 실행 중입니다.`);
});
