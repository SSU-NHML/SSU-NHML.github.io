# NHML 관리자 페이지 운영 안내

## 처음 한 번 설정하기

이 작업에는 Cloudflare Worker를 배포할 계정과 SSU-NHML 조직에서 GitHub App 등록 및 설치를 관리할 계정이 필요합니다.

1. [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth#readme)의 **Deploy to Cloudflare**로 Worker를 배포합니다. Cloudflare의 Worker 화면에서 공개 HTTPS 주소를 복사합니다. 예시 주소는 `https://sveltia-cms-auth.<subdomain>.workers.dev`입니다.
2. GitHub의 **SSU-NHML 조직 Settings → Developer settings → GitHub Apps → New GitHub App**에서 아래 값을 입력합니다.
   - **GitHub App name**은 `NHML CMS` 등 사용 가능한 이름으로, **Homepage URL**은 `https://ssu-nhml.github.io/admin/`으로 설정합니다.
   - **Callback URL**은 1단계 주소 끝에 `/callback`을 붙입니다.
   - **Expire user authorization tokens**를 켭니다. **Request user authorization during installation**, **Device Flow**, **Webhook**은 끕니다.
   - **Repository permissions**는 **Contents: Read and write**, **Metadata: Read-only**만 사용합니다. 간편 저장에는 **Pull requests**, **Workflows**, **Administration** 권한이 필요하지 않습니다.
   - **Only on this account**로 설정합니다. 생성 후 **Install App → Only select repositories**에서 `SSU-NHML.github.io` 한 개를 선택합니다.
3. GitHub App 설정의 **Client ID**와 **Generate a new client secret**에서 생성한 Secret을 Cloudflare Worker의 **Settings → Variables and Secrets**에 입력하고 배포합니다.

   | 이름 | 값 | 유형 |
   | --- | --- | --- |
   | `GITHUB_CLIENT_ID` | GitHub App Client ID | Secret |
   | `GITHUB_CLIENT_SECRET` | GitHub App Client Secret | Secret |
   | `ALLOWED_DOMAINS` | `ssu-nhml.github.io` | Text |

   Client ID와 Secret은 저장소, 설정 파일, 채팅에 붙여넣지 않습니다. 코드를 연결하는 데에는 Worker의 공개 HTTPS 주소만 필요합니다. 홈페이지에 사용자 지정 도메인을 적용하면 `ALLOWED_DOMAINS`와 CMS의 `site_domain`, `site_url`도 실제 도메인에 맞춰 변경합니다.

4. [`_data/admin.yaml`](../_data/admin.yaml)의 `authenticator_url`에 **공개 Worker 주소만** 입력합니다. 여기에는 `/callback`을 붙이지 않습니다. 변경을 `main`에 반영한 뒤 Pages 배포가 끝나면 [관리자 페이지](https://ssu-nhml.github.io/admin/)에 접속합니다.
5. 지정한 편집자에게 조직 팀 또는 저장소의 **Write** 권한을 부여합니다. GitHub App 설치는 한 번만 하고, 편집자는 각자 최초 로그인 시 앱을 승인합니다. 승인된 편집자와 쓰기 권한이 없는 계정으로 접근을 각각 확인합니다. 브랜치 규칙이 편집자의 직접 커밋을 막는다면 규칙 변경 여부를 조직 관리자와 먼저 결정합니다.

## 콘텐츠 편집

- **Home**에서는 제목 두 줄과 소개, 버튼 문구, 연구실 사진을 관리합니다.
- **Research**에서 주제를 추가할 때는 고유한 페이지 앵커와 표시 순서를 입력합니다. 숫자가 작은 항목이 먼저 나옵니다. Home에는 Show on Home을 켠 항목 중 처음 네 개가 표시됩니다. Home 아이콘과 상세 이미지는 별도로 등록할 수 있습니다. 본문은 원문 모드에서 편집합니다. 예를 들어 `*T*<sub>c</sub>`, `cm<sup>2</sup>`, `CO<sub>2</sub>` 표기를 사용할 수 있습니다.
- **Professor**의 이메일·전화·소속·연구실 정보는 Contact에도 표시됩니다. **Contact**는 지도 검색 주소, 지도 링크와 건물 사진을 관리합니다.
- **Lab Members**의 Alumni 선택란을 켜면 졸업생으로 이동합니다. 소속 그룹 내 순서는 Display order로 조절합니다. 임시로 숨기려면 Visible on the website를 끕니다.
- **Publications → DOI submissions**에 `doi:10.1234/example` 형식으로 추가합니다. 입력 목록에서 항목을 지워도 수동 보정 목록에 같은 논문이 남아 있다면 계속 표시될 수 있습니다. **Bibliographic corrections**는 실제 출판사 정보로 확인한 보정에 사용합니다. 자동 생성된 `citations.yaml`은 기존 갱신 워크플로가 관리합니다.
- **News & Photos**에서 제목·날짜·카테고리·요약·대표 사진·본문·추가 사진을 입력합니다. 날짜가 최신인 글부터 표시됩니다. 테스트용 게시물에는 예시 표시를 사용합니다. 운영 중인 게시물의 날짜를 변경하면 공개 주소가 바뀔 수 있습니다.
- **Life in the Lab**에서 사진, 사진 날짜, 설명을 입력합니다. 최신 사진부터 Home 사진첩에 표시됩니다.
- **Media Library**에는 CMS 업로드가 표시됩니다. 기존 이미지 경로는 편집 폼에서 그대로 유지됩니다. 새로 올리는 일반 사진은 브라우저에서 최대 1,600 × 1,600 픽셀 범위 내에서 비율을 유지해 WebP로 최적화되고, 업로드 원본은 10 MiB 이하로 제한합니다. 텍스트와 그래프가 포함된 그림은 업로드 전후에 글자가 읽히는지 확인합니다.
- 사진을 교체할 때는 편집 항목에서 새 파일을 업로드해 선택합니다. 삭제 전 Media Library의 사용처를 확인하고, 필요한 이미지는 먼저 다른 파일로 교체합니다. 필수 이미지가 빠지는 삭제는 CMS가 차단합니다. 선택 이미지나 CMS 외부에서 직접 참조한 이미지는 모든 사용처가 자동으로 보호되지는 않습니다.

## 수정 이력과 복구

저장하면 개인 GitHub 계정으로 `main`에 커밋되고 기존 GitHub Actions가 사이트를 빌드합니다. 반영 여부는 GitHub의 **Actions**에서 확인합니다. 논문 DOI는 별도의 인용 갱신 실행 결과도 확인합니다.

오류가 생기면 GitHub에서 해당 파일의 **History**를 열어 이전 커밋의 내용을 확인하고, 필요한 항목만 CMS에서 복구해 다시 저장합니다. 삭제된 이미지와 게시물처럼 여러 파일이 연관되어 있으면 저장소 관리자가 해당 커밋을 되돌리거나 필요한 파일을 이전 버전에서 복원한 뒤 새 커밋으로 남깁니다. 이후에 정상 수정이 추가됐다면 그 변경을 보존하도록 복구 범위를 확인합니다.

권한을 회수할 때는 해당 편집자를 저장소 또는 조직 팀의 **Write** 권한에서 제거합니다. 계정 사용자도 GitHub의 **Settings → Applications → Authorized GitHub Apps**에서 앱 승인을 취소할 수 있습니다. Secret이 노출되면 GitHub App에서 폐기·재발급 후 Worker의 Secret을 교체합니다.
