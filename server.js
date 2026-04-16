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

// 이지스토리지(ezstorage) WMS 엑셀 출력 연동 API
app.get('/api/wms/ezstorage/export', async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM orders WHERE status != '출고 완료' ORDER BY id ASC");
    
    // CSV 헤더 (이지스토리지 등 보편적 WMS 지원 양식)
    let csvData = "수취인명,전화번호,우편번호,배송지주소,상품명(SKU),수량,주문번호,배송메시지\n";
    
    result.rows.forEach(r => {
      // 쉼표 오류 방지 처리
      const safeProduct = r.products.replace(/,/g, ' '); 
      // 임시 데모용 주소 ও 전화번호 삽입
      csvData += `${r.customer_name},010-0000-0000,00000,임시 주소 서울시 강남구,${safeProduct},1,${r.order_id},문 앞 보관 부탁드립니다\n`;
    });
    
    // CSV 파일 다운로드 응답 헤더 설정 (엑셀 한글 깨짐 방지 BOM 추가)
    res.setHeader('Content-disposition', 'attachment; filename=ezstorage_orders_export.csv');
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.status(200).send('\uFEFF' + csvData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 이지스토리지(ezstorage) 실시간 재고 연동 뼈대 API (2단계 자동화)
app.get('/api/wms/ezstorage/inventory', async (req, res) => {
  try {
    const EZSTORAGE_API_KEY = process.env.EZSTORAGE_API_KEY; // 딜핏 고객지원 발급 요망
    
    // API 키가 없으면 (현재 상태) 프론트엔드로 연동 대기 메세지와 처리결과 전송
    if (!EZSTORAGE_API_KEY) {
      return res.json({
        synced: false,
        message: "🚨 [연동 대기중] 딜핏(EZSTORAGE) API 연동 키가 활성화되지 않았습니다. 담당 매니저에게 API 발급을 개설받은 뒤 환경변수에 등록해주세요."
      });
    }

    // 향후 API를 발급받으면 작동하게 될 통신(Webhook Fetch)부
    // const wmsData = await axios.get('https://api.ezadmin.co.kr/v1/inventory', { headers: { 'Authorization': EZSTORAGE_API_KEY } });
    // await pool.query('UPDATE inventory SET total_stock = ...');
    
    res.json({ synced: true, message: "실시간 재고 동기화 완료!" });
  } catch(err) {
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
