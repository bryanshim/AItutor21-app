# 비밀번호를 정해서 서버를 켭니다. 이 창을 닫으면 서버도 꺼집니다.
# 읽기만 허용하려면 READONLY 질문에 y 를 입력하세요(조사 실행, 번역, Jev 호출, 키 저장이 막힙니다).
$sec = Read-Host '외부 접속용 비밀번호를 입력하세요 (8자 이상 권장)' -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
$pw = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
if ($pw.Length -lt 8) { Write-Host '8자 미만이라 시작하지 않습니다.'; exit 1 }
$ro = Read-Host '읽기 전용으로 켤까요? (y/n)'
$env:OFFICE_PASSWORD = $pw
if ($ro -eq 'y') { $env:OFFICE_READONLY = '1' }
Write-Host ''
Write-Host '서버: http://127.0.0.1:18767/  (비밀번호 필요, 아이디는 아무 글자나)'
Write-Host '이제 다른 창에서 터널을 여세요. 예) VS Code 포트 탭에서 18767 포워딩, 또는 cloudflared tunnel --url http://127.0.0.1:18767'
Write-Host '끝내려면 Ctrl+C'
node server.mjs
