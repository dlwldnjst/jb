# PostgreSQL 마이그레이션 가이드

## 개요

이 가이드는 SQLite에서 PostgreSQL로 데이터베이스를 마이그레이션하는 단계를 안내합니다.

---

## 왜 PostgreSQL인가?

### SQLite 제한사항
- 단일 쓰기 작업만 지원
- 동시성 제한
- 프로덕션 환경에서 권장되지 않음
- 복잡한 쿼리 성능 저하

### PostgreSQL 장점
- 높은 동시성 처리
- ACID 트랜잭션 보장
- 강력한 쿼리 최적화
- 풍부한 데이터 타입
- 확장성 (Replication, Sharding)

---

## 사전 준비

### 1. PostgreSQL 설치

#### macOS (Homebrew)
```bash
brew install postgresql@16
brew services start postgresql@16
```

#### Ubuntu/Debian
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

#### Docker
```bash
docker run --name postgres-db \
  -e POSTGRES_PASSWORD=your_password \
  -e POSTGRES_DB=nangdok \
  -p 5432:5432 \
  -v postgres_data:/var/lib/postgresql/data \
  -d postgres:16-alpine
```

### 2. 데이터베이스 및 사용자 생성

```bash
# PostgreSQL 접속
psql -U postgres

# 데이터베이스 생성
CREATE DATABASE nangdok;

# 사용자 생성
CREATE USER nangdok_user WITH PASSWORD 'secure_password_here';

# 권한 부여
GRANT ALL PRIVILEGES ON DATABASE nangdok TO nangdok_user;

# 종료
\q
```

---

## Python 의존성 추가

### requirements.txt 수정

```txt
# 기존 항목들...

# PostgreSQL 드라이버
psycopg2-binary==2.9.9

# ORM (기존 sqlalchemy 사용)
sqlalchemy==2.0.23

# 마이그레이션 도구
alembic==1.13.0
```

### 설치
```bash
pip install psycopg2-binary alembic
```

---

## 데이터베이스 URL 변경

### app/config.py 수정

```python
# 기존 (SQLite)
# DB_URL = f"sqlite:///{BASE_DIR}/app.db"

# 새로운 (PostgreSQL)
import os

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://nangdok_user:secure_password@localhost:5432/nangdok"
)
```

### app/database.py 수정

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.declarative import declarative_base

from app.config import DATABASE_URL

# PostgreSQL 엔진 생성
engine = create_engine(
    DATABASE_URL,
    pool_size=10,           # 연결 풀 크기
    max_overflow=20,        # 최대 추가 연결
    pool_pre_ping=True,     # 연결 상태 확인
    echo=False              # SQL 로깅 (개발에서 True)
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()
```

---

## Alembic 마이그레이션 설정

### 1. Alembic 초기화

```bash
# 프로젝트 루트에서
alembic init alembic

# alembic/env.py 수정
```

### 2. alembic/env.py 수정

```python
from logging.config import fileConfig
from sqlalchemy import engine_from_config
from sqlalchemy import pool
from alembic import context

# 이 줄 추가
import sys
sys.path.insert(0, '/path/to/06_readapp')

from app.base import Base  # Base 모델 임포트
from app.config import DATABASE_URL  # 데이터베이스 URL

config = context.config
config.set_main_option("sqlalchemy.url", DATABASE_URL)
target_metadata = Base.metadata
```

### 3. alembic.ini 수정

```ini
# sqlalchemy.url 부분 주석 처리 (env.py에서 설정)
# sqlalchemy.url = driver://user:pass@localhost/dbname
```

### 4. 마이그레이션 생성

```bash
# 자동 마이그레이션 스크립트 생성
alembic revision --autogenerate -m "Initial migration"

# 생성된 파일 검토
# alembic/versions/001_initial_migration.py
```

### 5. 마이그레이션 실행

```bash
# 마이그레이션 적용
alembic upgrade head

# 상태 확인
alembic current

# 롤백 (필요시)
alembic downgrade -1
```

---

## 데이터 마이그레이션

### SQLite에서 PostgreSQL로 데이터 이전

#### 방법 1: pgLoader 사용 (권장)

```bash
# macOS
brew install pgloader

# 마이그레이션 실행
pgloader sqlite:///path/to/app.db postgresql://nangdok_user:password@localhost:5432/nangdok
```

#### 방법 2: 스크립트 작성

```python
# migrate_data.py
import sqlite3
import psycopg2
from psycopg2.extras import RealDictCursor

# SQLite 연결
sqlite_conn = sqlite3.connect('app.db')
sqlite_conn.row_factory = sqlite3.Row
sqlite_cur = sqlite_conn.cursor()

# PostgreSQL 연결
pg_conn = psycopg2.connect(
    dbname="nangdok",
    user="nangdok_user",
    password="password",
    host="localhost"
)
pg_cur = pg_conn.cursor()

# 데이터 이전
def migrate_table(table_name):
    sqlite_cur.execute(f"SELECT * FROM {table_name}")
    rows = sqlite_cur.fetchall()

    for row in rows:
        columns = row.keys()
        placeholders = ', '.join(['%s'] * len(row))
        columns_str = ', '.join(columns)
        sql = f"INSERT INTO {table_name} ({columns_str}) VALUES ({placeholders})"
        pg_cur.execute(sql, tuple(row))

    pg_conn.commit()
    print(f"Migrated {len(rows)} rows from {table_name}")

# 테이블별 마이그레이션
migrate_table("user_usage")
migrate_table("reward_transactions")
migrate_table("notices")

# 연결 종료
sqlite_conn.close()
pg_conn.close()
```

실행:
```bash
python migrate_data.py
```

---

## 환경변수 설정

### .env 파일 수정

```bash
# Database
DATABASE_URL=postgresql://nangdok_user:secure_password@localhost:5432/nangdok

# Connection Pool
DB_POOL_SIZE=10
DB_MAX_OVERFLOW=20
```

### .env.example 업데이트

```bash
# Database Configuration
# SQLite (개발)
# DATABASE_URL=sqlite:///./app.db

# PostgreSQL (프로덕션 권장)
DATABASE_URL=postgresql://username:password@localhost:5432/database_name
DB_POOL_SIZE=10
DB_MAX_OVERFLOW=20
```

---

## 테스트

### 1. 연결 테스트

```bash
# PostgreSQL 연결 테스트
psql -U nangdok_user -d nangdok -c "SELECT version();"
```

### 2. 애플리케이션 테스트

```bash
# 서버 시작
uvicorn app.main:app --reload

# API 테스트
curl http://localhost:8000/api/health

# DB 연결 확인
curl http://localhost:8000/api/usage/test-device-123
```

### 3. 성능 테스트

```bash
# Apache Bench 설치
brew install ab

# 성능 테스트 (1000 requests, 100 concurrent)
ab -n 1000 -c 100 http://localhost:8000/api/usage/device-123
```

---

## 롤백 계획

### SQLite로 되돌리기

```bash
# 1. .env에서 DATABASE_URL 변경
DATABASE_URL=sqlite:///./app.db

# 2. Alembic 롤백
alembic downgrade base

# 3. 서버 재시작
uvicorn app.main:app --reload
```

---

## 프로덕션 배포

### 1. 백업 전략

```bash
# 매일 백업 스크립트
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/postgres"
DB_NAME="nangdok"
USER="nangdok_user"

mkdir -p $BACKUP_DIR

pg_dump -U $USER $DB_NAME > $BACKUP_DIR/backup_$DATE.sql

# 7일 이상 된 백업 삭제
find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete
```

크론 탭에 등록:
```bash
# 매일 새벽 2시에 백업
crontab -e
0 2 * * * /path/to/backup.sh
```

### 2. 연결 풀 튜닝

```python
# app/database.py (프로덕션 설정)
engine = create_engine(
    DATABASE_URL,
    pool_size=20,              # 기본 10 → 20
    max_overflow=40,           # 기본 20 → 40
    pool_timeout=30,           # 연결 대기 시간
    pool_recycle=3600,         # 1시간마다 연결 재생
    pool_pre_ping=True,        # 연결 상태 확인
    echo=False
)
```

### 3. 모니터링

```sql
-- 활성 연결 모니터링
SELECT count(*) FROM pg_stat_activity;

-- 긴 쿼리 확인
SELECT pid, now() - query_start as duration, query
FROM pg_stat_activity
WHERE state = 'active'
ORDER BY duration DESC;

-- 테이블 크기 확인
SELECT
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

---

## 문제 해결

### 연결 거부 오류
```
Error: connection to server at "localhost" (::1), port 5432 failed
```

해결:
```bash
# PostgreSQL 실행 중인지 확인
brew services list | grep postgres
# 또
sudo systemctl status postgresql

# 재시작
brew services restart postgresql@16
```

### 인증 오류
```
Error: FATAL: password authentication failed for user
```

해결:
```bash
# pg_hba.conf 수정 (macOS: /usr/local/var/postgresql/pg_hba.conf)
# 변경: scram-sha-256 → md5
host    all             all             127.0.0.1/32            md5

# PostgreSQL 재시작
brew services restart postgresql@16
```

---

## 성능 비교

### SQLite vs PostgreSQL

| 작업 | SQLite | PostgreSQL |
|------|--------|------------|
| 단일 쓰기 | 빠름 | 빠름 |
| 동시 읽기 | 제한적 | 우수 |
| 동시 쓰기 | 제한적 | 우수 |
| 복잡한 JOIN | 느림 | 빠름 |
| 전체 텍스트 검색 | 제한적 | 우수 |
| 확장성 | 제한적 | 우수 |

---

## 다음 단계

1. **Redis 도입**: 캐싱 전용 Redis 사용
2. **Replication**: 읽기 복제본 구성
3. **Partitioning**: 대용량 데이터 분할
4. **모니터링**: Prometheus + Grafana

---

**작성**: Claude Code
**버전**: 1.0.0
**최종 업데이트**: 2025-12-28
