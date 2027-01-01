# Orca-Jinius

Claude Code와 Codex 세션을 한 화면에 여러 개 띄워 쓰는 맥·윈도우용 앱입니다. 어떤 세션이 일하는 중이고, 어떤 세션이 내 답을 기다리는지 색으로 알려 줍니다.

> 공개 프로그램 [Orca](https://github.com/stablyai/orca)를 지니어스에서 고쳐 쓰는 **비공식 버전**입니다. Orca 제작사와 제휴하거나 보증을 받은 것이 아닙니다.

## 설치하기

세션에서 쓸 Claude Code나 Codex는 따로 설치되어 있어야 합니다.

| 컴퓨터 | 필요한 것 |
|---|---|
| [맥](#맥) | 애플 실리콘(M1 이상), macOS 13.4 이상. 인텔 맥은 안 됩니다 |
| [윈도우](#윈도우) | 64비트 윈도우(인텔·AMD) |

### 맥

1. Orca를 쓰고 있었다면 **⌘Q**로 끕니다.
2. **터미널** 앱을 열고 아래 한 줄을 붙여 넣은 뒤 Enter를 누릅니다.

```bash
curl -fsSL https://raw.githubusercontent.com/magiclamp-jinius/orca-jinius/main/install.sh | bash
```

3. 설치가 끝나면 앱이 저절로 열립니다. 키체인 창이 뜨면 맥 로그인 비밀번호를 넣고 **항상 허용**을 누릅니다.

이 명령은 파일이 원본과 같은지와 서명을 확인한 뒤 응용 프로그램 폴더에 넣습니다. 하는 일은 [install.sh](install.sh)에서 볼 수 있습니다. Apple의 공증을 받은 앱은 아닙니다.

**업데이트:** 저절로 되지 않습니다. 새 판이 나오면 ⌘Q로 끄고 같은 명령을 다시 실행합니다. 이전 앱은 휴지통으로 갑니다.

<details>
<summary>터미널 없이 설치하기</summary>

1. [Releases](https://github.com/magiclamp-jinius/orca-jinius/releases/latest)에서 `Orca-Jinius-mac-arm64.zip`을 받아 풉니다.
2. `Orca-Jinius.app`을 응용 프로그램 폴더로 옮기고 엽니다.
3. 확인할 수 없는 앱이라는 경고가 나오면 닫고, **시스템 설정 → 개인정보 보호 및 보안**에서 **그래도 열기**를 누릅니다.

</details>

### 윈도우

1. Orca를 쓰고 있었다면 먼저 닫습니다. 쓰던 Orca가 **1.4.324보다 새 판**이면 설치하지 말고 담당자에게 알려 주세요. 데이터가 맞지 않을 수 있습니다.
2. **[윈도우용 받기](https://github.com/magiclamp-jinius/orca-jinius/releases/latest/download/Orca-Jinius-windows-x64.exe)** (약 190MB)를 눌러 받고, 받은 파일을 두 번 누릅니다.
3. "Windows의 PC 보호" 창이 나오면 **추가 정보 → 실행**을 누릅니다. 서명 인증서를 사지 않은 앱이라 나옵니다. **실행** 단추가 없으면 멈추고 담당자에게 알려 주세요. 보안 기능은 끄지 마세요.
4. 안내대로 설치한 뒤 바탕화면의 **Orca-Jinius**를 엽니다.

업데이트할 때도 새 파일을 받아 같은 방법으로 설치합니다. 내가 답할 차례인데 깜빡이지 않으면 윈도우 **설정 → 접근성 → 시각 효과 → 애니메이션 효과**가 켜져 있는지 봅니다.

## 색

| 색 | 뜻 | 꺼지는 때 |
|---|---|---|
| 금색 | AI가 일하는 중 | 답변이 끝나면 |
| **금색 깜빡임** | **내가 답할 차례** | 답을 하면 |
| 파란색 | 끝남, 결과 확인 | 그 칸에 들어가 보면 |

## 단축키

| 맥 | 윈도우 | 하는 일 |
|---|---|---|
| ⌥J | Alt+J | 다음 "내 차례" 세션으로 이동 |
| ⌘⌥K | Ctrl+Alt+K | 세션 찾기 (이름, 프로젝트, 마지막 질문) |
| ⌘⌥O | Ctrl+Alt+O | 선택한 세션을 화면의 3/4으로, 다시 누르면 원래대로 |
| ⌥Tab | Alt+\` | 다음 칸으로 이동 |
| ⌥G / ⌥B | Alt+G / Alt+B | 이전 질문 / 다음 질문 |
| ⌘⌥I / ⌘⌥⇧O | Ctrl+Alt+I / Ctrl+Alt+Shift+O | 칸 너비 / 높이 똑같이 |
| ⌘⌥+ / - / 0 | Ctrl+Alt+ + / - / 0 | 모든 터미널 글자 크게 / 작게 / 원래대로 |

## 알아 둘 것

- **맥에서는 ⌘Q로 앱을 꺼도 세션은 계속 돕니다.** 메뉴의 "완전히 종료"는 세션까지 끕니다.
- **기존 Orca와 함께 켜지 않습니다.** 같은 데이터를 쓰므로 한 번에 하나만 켭니다.
- **되돌리기:** Orca-Jinius를 끄고 쓰던 Orca를 엽니다.

![Orca-Jinius 소개](images/intro.png)

화면 속 업무와 숫자는 소개용으로 만든 예시입니다.

## 소스

[source/orca-jinius.patch](source/orca-jinius.patch)는 공식 Orca 1.4.324([`d785a30f`](https://github.com/stablyai/orca/commit/d785a30f152398afcc3be6f59f7c3c41b3a38d4c))에서 바뀐 전부입니다.

## 라이선스

[MIT](LICENSE). 원저작자 표시는 LICENSE 파일에 있습니다. 글꼴 Pretendard는 [SIL OFL 1.1](source/LICENSE-Pretendard.txt)입니다.
