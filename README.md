# MPRS 26개 페르소나 토론 생성기

토론 주제 정보만 입력하면 Marketing / Production / R&D / Support 및 전사 PMO / 외부 생태계 관점까지 포함한 26개 페르소나 토론 초안을 생성하는 웹앱입니다.

## 기능

- 토론 주제 필수 입력, 배경·쟁점·목표 선택 입력
- 26개 페르소나 토론 생성
- 프롬프트만 생성해서 ChatGPT 등에 붙여넣기 가능
- 결과 복사 및 Markdown 저장
- 선택적 접근 코드 보호
- API 키는 서버 환경 변수로만 보관

## 폴더 구조

```text
mprs-debate-app/
├─ public/
│  ├─ index.html
│  ├─ styles.css
│  └─ app.js
├─ prompt.js
├─ server.js
├─ package.json
├─ .env.example
└─ README.md
```

## 로컬 실행

```bash
npm install
cp .env.example .env
# .env 파일에 OPENAI_API_KEY를 입력
npm run dev
```

브라우저에서 다음 주소를 엽니다.

```text
http://localhost:3000
```

## 환경 변수

```bash
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-4.1
APP_ACCESS_TOKEN=change-this-shared-access-code
PORT=3000
MAX_OUTPUT_TOKENS=12000
RATE_LIMIT_PER_HOUR=20
```

- `OPENAI_API_KEY`: AI 생성에 필요합니다.
- `OPENAI_MODEL`: 사용할 모델명입니다. 프로젝트에서 사용 가능한 Responses API 모델로 바꾸면 됩니다.
- `APP_ACCESS_TOKEN`: 설정하면 웹 UI에서 접근 코드를 요구합니다. 외부 공개 배포 시 권장합니다.
- `MAX_OUTPUT_TOKENS`: 출력 길이 상한입니다.
- `RATE_LIMIT_PER_HOUR`: IP당 시간당 요청 제한입니다.

## 외부 배포 개요

1. 이 폴더를 GitHub 저장소에 올립니다.
2. Node.js 앱을 지원하는 배포 서비스에 연결합니다.
3. 배포 서비스의 환경 변수에 `OPENAI_API_KEY`, `OPENAI_MODEL`, `APP_ACCESS_TOKEN`을 설정합니다.
4. 빌드 명령은 비워두거나 `npm install`을 사용하고, 시작 명령은 `npm start`로 설정합니다.
5. 배포 후 제공되는 URL로 접속합니다.

## 보안 주의

- OpenAI API 키를 `public/` 폴더나 브라우저 JavaScript에 넣지 마세요.
- 외부 공개 배포 시 `APP_ACCESS_TOKEN`을 설정해 무단 사용을 줄이세요.
- 실제 기업 내부 자료, 고객명, 비공개 수치가 입력되지 않도록 사용자 안내문을 추가하는 것을 권장합니다.
- 운영 환경에서는 Redis, WAF, SSO 등으로 인증·권한·요청 제한을 강화하는 것이 좋습니다.

## 커스터마이징

- 페르소나 정의는 `prompt.js`의 `SYSTEM_PROMPT`를 수정합니다.
- 출력 구조는 `SYSTEM_PROMPT`의 `[출력 형식]` 섹션을 수정합니다.
- 입력 필드는 `public/index.html`과 `public/app.js`에서 조정합니다.


## Render 빠른 배포

이 패키지는 Render Blueprint 배포를 위한 `render.yaml`과 헬스체크 엔드포인트 `/healthz`를 포함합니다.
자세한 절차는 `DEPLOY_RENDER.md`를 참고하세요.

핵심 설정:

```text
Build Command: npm install
Start Command: npm start
Health Check Path: /healthz
```

외부 공개 시 `OPENAI_API_KEY`와 `APP_ACCESS_TOKEN`은 반드시 Render 환경 변수로만 설정하세요.
