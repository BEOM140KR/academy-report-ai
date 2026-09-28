# academy-report-ai

학원 선생님의 짧은 수업 메모를 학부모 전달용 리포트 문장으로 정리하는 웹 서비스입니다.

Next.js 서버가 홈서버의 Ollama API를 호출해 리포트를 생성합니다. 브라우저가 Ollama에 직접 접근하지 않으며, 입력 내용과 결과는 데이터베이스에 저장하지 않습니다.

## 주요 기능

- 자유 형식 수업 메모 입력 및 글자 수 확인
- 빈 입력과 최대 1,000자 초과 검증
- 서버 입력 검증 후 Ollama를 이용한 리포트 생성
- 생성 결과 직접 수정, 복사, 재생성
- 입력과 결과 초기화
- 생성 중 로딩 상태와 복사 결과 안내
- 모바일과 PC 반응형 화면, 기본 키보드 접근성

## 기술 구성

- Next.js App Router
- TypeScript
- Tailwind CSS
- ESLint
- Zod
- Ollama HTTP API

## 로컬 실행

Node.js와 npm이 설치된 환경에서 다음 명령을 실행합니다.

```bash
npm install
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다.

## 검증 명령

```bash
npm run lint
npm run build
```

프로덕션 빌드를 로컬에서 실행하려면 `npm run start`를 사용합니다.

## 환경 변수

프로젝트 루트의 `.env.example`을 `.env.local`로 복사하고 실제 Ollama 환경에 맞게 값을 변경합니다.

```env
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=gemma3:12b
REPORT_TIMEOUT_MS=60000
```

기본 모델은 `gemma3:12b`입니다. 홈서버의 기존 Ollama 컨테이너에서 `docker exec -it ollama ollama pull gemma3:12b`로 먼저 내려받아야 합니다. `.env`와 `.env.local`은 Git에서 제외됩니다.

## 현재 범위

데이터베이스, 로그인, 자동 발송 기능은 포함하지 않습니다. 생성 요청은 `/api/report` Route Handler에서 검증하며, 원문과 결과를 서버 로그에 남기지 않습니다.

## 홈서버 Docker 배포

홈서버에서는 기존 `ollama` 컨테이너를 재사용하고 Next.js 앱 컨테이너만 추가합니다. 두 컨테이너는 외부 Docker 네트워크인 `academy-report-network`에서 통신합니다.

먼저 네트워크와 Ollama 연결 상태를 확인합니다.

```bash
docker network inspect academy-report-network
docker inspect -f '{{json .NetworkSettings.Networks}}' ollama
```

배포 환경 파일을 만들고 `ACADEMY_BIND_ADDRESS`를 홈서버의 실제 Tailscale IPv4 주소로 변경합니다.

```bash
cp compose.env.example .env.deploy
nano .env.deploy
```

앱을 빌드하고 실행합니다.

```bash
docker compose --env-file .env.deploy up -d --build
docker compose --env-file .env.deploy ps
docker compose --env-file .env.deploy logs --tail=100 academy-report-app
```

Tailscale에 연결된 개발 PC에서 `http://홈서버_Tailscale_IP:3000`으로 접속합니다. Ollama의 `11434` 포트는 외부에 공개하지 않으며 앱은 Docker 내부 주소인 `http://ollama:11434`를 사용합니다.
