# Render로 외부 URL 배포하기

이 앱은 Node.js + Express 서버로 구성되어 있으며, Render Web Service에 바로 배포할 수 있습니다.

## 1. GitHub 저장소 만들기

압축을 푼 폴더에서 다음을 실행합니다.

```bash
git init
git add .
git commit -m "Initial MPRS debate app"
git branch -M main
git remote add origin https://github.com/<YOUR_GITHUB_ID>/mprs-debate-app.git
git push -u origin main
```

## 2. Render에서 배포

### 방법 A: Blueprint 배포

1. Render Dashboard에 로그인합니다.
2. New > Blueprint를 선택합니다.
3. 위 GitHub 저장소를 연결합니다.
4. Render가 저장소 루트의 `render.yaml`을 읽습니다.
5. 환경 변수 값을 입력합니다.
6. Deploy Blueprint를 누릅니다.

### 방법 B: Web Service 배포

1. Render Dashboard에서 New > Web Service를 선택합니다.
2. GitHub 저장소를 연결합니다.
3. 설정값은 다음과 같이 입력합니다.

```text
Runtime: Node
Build Command: npm install
Start Command: npm start
Health Check Path: /healthz
```

## 3. 환경 변수

Render의 Environment 탭에서 아래 값을 설정합니다.

```text
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4.1
APP_ACCESS_TOKEN=외부사용자_접근코드
MAX_OUTPUT_TOKENS=12000
RATE_LIMIT_PER_HOUR=20
NODE_VERSION=20.19.0
```

`OPENAI_API_KEY`와 `APP_ACCESS_TOKEN`은 GitHub에 커밋하지 말고 Render 환경 변수에만 입력합니다.

## 4. 배포 후 확인

배포가 끝나면 Render가 다음과 같은 URL을 제공합니다.

```text
https://mprs-debate-app.onrender.com
```

실제 URL은 서비스 이름과 계정 상태에 따라 달라질 수 있습니다.

확인 주소:

```text
https://<YOUR_RENDER_URL>/healthz
```

정상 응답:

```json
{"ok":true,"service":"mprs-debate-app"}
```

## 5. 운영 체크리스트

- `APP_ACCESS_TOKEN`을 반드시 설정해 무단 사용을 줄입니다.
- 입력 화면 또는 사용자 가이드에 `USER_NOTICE.md`의 안내문을 게시합니다.
- 대량 사용 예정이면 `RATE_LIMIT_PER_HOUR`를 조정하고, Redis 기반 rate limit이나 SSO를 추가합니다.
- 모델 비용 관리를 위해 `MAX_OUTPUT_TOKENS`와 출력 분량 기본값을 조정합니다.
- 내부 자료를 입력하지 않도록 사용자 교육을 병행합니다.
