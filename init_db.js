require('dotenv').config();
const { Client } = require('pg');

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

async function initDB() {
  if (!process.env.DATABASE_URL) {
    console.error("오류: DATABASE_URL 환경 변수가 없습니다. (예: .env 파일 생성 필요)");
    process.exit(1);
  }

  try {
    await client.connect();
    console.log("DB 서버에 연결완료. 테이블 초기화를 시작합니다...");

    // 기존 테이블 삭제
    await client.query(`DROP TABLE IF EXISTS inventory`);
    await client.query(`DROP TABLE IF EXISTS orders`);

    // 재고 테이블 생성
    await client.query(`CREATE TABLE inventory (
      id SERIAL PRIMARY KEY,
      sku_name VARCHAR(255) NOT NULL,
      category VARCHAR(255),
      total_stock INTEGER,
      safety_stock INTEGER,
      alert_message VARCHAR(255)
    )`);

    // 재고 더미 데이터 삽입
    const insertInv = `INSERT INTO inventory (sku_name, category, total_stock, safety_stock, alert_message) VALUES ($1, $2, $3, $4, $5)`;
    await client.query(insertInv, ['플레인 베이글', '베이글 5종', 5, 20, '재고 부족 경고']);
    await client.query(insertInv, ['크랜베리 베이글', '베이글 5종', 5, 20, '재고 부족 경고']);
    await client.query(insertInv, ['어니언 베이글', '베이글 5종', 5, 20, '재고 부족 경고']);
    await client.query(insertInv, ['통밀 베이글', '베이글 5종', 5, 20, '재고 부족 경고']);
    await client.query(insertInv, ['레몬 얼그레이 베이글', '베이글 5종', 5, 20, '재고 부족 경고']);

    // 주문 테이블 생성
    await client.query(`CREATE TABLE orders (
      id SERIAL PRIMARY KEY,
      order_id VARCHAR(255) NOT NULL,
      channel VARCHAR(255),
      customer_name VARCHAR(255),
      products TEXT,
      total_price INTEGER,
      status VARCHAR(255)
    )`);

    // 주문 더미 데이터 삽입
    const insertOrd = `INSERT INTO orders (order_id, channel, customer_name, products, total_price, status) VALUES ($1, $2, $3, $4, $5, $6)`;
    await client.query(insertOrd, ['#ORD-9999', '네이버 스토어', '홍길*', '싱글팩 (5종 각 1개씩 총 5개) [+배송비 3000원]', 18900, '신규 결제완료']);
    await client.query(insertOrd, ['#ORD-9998', '로우이츠 (loweats.kr)', '이민*', '더블팩 (5종 각 2개씩 + 플레인, 통밀 1개씩 총 12개) [+배송비 3000원]', 32800, '상품 준비중']);
    await client.query(insertOrd, ['#ORD-9997', '쿠팡', '김서*', '패밀리팩 (5종 각 4개씩 총 20개) [무료배송]', 53800, '배송 대기중']);
    await client.query(insertOrd, ['#ORD-9996', '네이버 스토어', '박도*', '플레인 베이글 (2개) [+배송비 3000원]', 10000, '출고 완료']);

    console.log("PostgreSQL 초기화 및 기본 데이터 세팅이 (배송비 3000원 부과 조건 포함) 완료되었습니다.");
  } catch (err) {
    console.error("데이터베이스 초기화 중 오류 발생:", err);
  } finally {
    await client.end();
  }
}

initDB();
