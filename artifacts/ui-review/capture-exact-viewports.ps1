param([int]$Port = 9223, [int]$AppPort = 3000, [string]$VerifyResultId)

$ErrorActionPreference = 'Stop'
$baseUrl = "http://localhost:$AppPort"
$attemptId = "phase3-smoke-$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())"

function Invoke-Cdp {
  param(
    [System.Net.WebSockets.ClientWebSocket]$Socket,
    [int]$Id,
    [string]$Method,
    [hashtable]$Params = @{}
  )

  $payload = @{ id = $Id; method = $Method; params = $Params } | ConvertTo-Json -Depth 12 -Compress
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
  $segment = [ArraySegment[byte]]::new($bytes)
  $Socket.SendAsync($segment, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).GetAwaiter().GetResult()

  while ($true) {
    $buffer = New-Object byte[] 1048576
    $stream = [System.IO.MemoryStream]::new()
    do {
      $receiveSegment = [ArraySegment[byte]]::new($buffer)
      $result = $Socket.ReceiveAsync($receiveSegment, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
      $stream.Write($buffer, 0, $result.Count)
    } while (-not $result.EndOfMessage)

    $message = [System.Text.Encoding]::UTF8.GetString($stream.ToArray()) | ConvertFrom-Json
    if ($message.id -eq $Id) {
      if ($message.error) { throw ($message.error | ConvertTo-Json -Compress) }
      return $message.result
    }
  }
}

if ($VerifyResultId) {
  $resultUrl = "$baseUrl/results/$VerifyResultId"
  $target = Invoke-RestMethod -Method Put -Uri "http://127.0.0.1:$Port/json/new?$([Uri]::EscapeDataString($resultUrl))"
  $socket = [System.Net.WebSockets.ClientWebSocket]::new()
  $socket.ConnectAsync([Uri]$target.webSocketDebuggerUrl, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
  $id = 1; Invoke-Cdp -Socket $socket -Id $id -Method 'Page.enable' | Out-Null
  $id++; Invoke-Cdp -Socket $socket -Id $id -Method 'Page.navigate' -Params @{ url = $resultUrl } | Out-Null
  Start-Sleep -Milliseconds 2000
  $id++; $result = Invoke-Cdp -Socket $socket -Id $id -Method 'Runtime.evaluate' -Params @{ expression = 'JSON.stringify({path:location.pathname,score:document.body.innerText.includes("100%"),review:Boolean(document.querySelector("a[href*=review]")),title:document.body.innerText.includes("Nice work")})'; returnByValue = $true }
  Write-Output "reopen-smoke $($result.result.value)"
  $socket.Dispose()
  exit 0
}

$cases = @(
  @{ Name = '390x844-home.png'; Width = 390; Height = 844; Url = "$baseUrl/" },
  @{ Name = '820x1180-configure.png'; Width = 820; Height = 1180; Url = "$baseUrl/reviewers/new" },
  @{ Name = '1180x820-quiz.png'; Width = 1180; Height = 820; Url = "$baseUrl/quiz/$attemptId" },
  @{ Name = '1440x900-results.png'; Width = 1440; Height = 900; Url = "$baseUrl/results/result-42" }
)

$id = 0
foreach ($case in $cases) {
  $encodedUrl = [Uri]::EscapeDataString($case.Url)
  $target = Invoke-RestMethod -Method Put -Uri "http://127.0.0.1:$Port/json/new?$encodedUrl"
  $socket = [System.Net.WebSockets.ClientWebSocket]::new()
  $socket.ConnectAsync([Uri]$target.webSocketDebuggerUrl, [Threading.CancellationToken]::None).GetAwaiter().GetResult()

  $id++; Invoke-Cdp -Socket $socket -Id $id -Method 'Page.enable' | Out-Null
  $id++; Invoke-Cdp -Socket $socket -Id $id -Method 'Emulation.setDeviceMetricsOverride' -Params @{ width = $case.Width; height = $case.Height; deviceScaleFactor = 1; mobile = $false } | Out-Null
  $id++; Invoke-Cdp -Socket $socket -Id $id -Method 'Page.navigate' -Params @{ url = $case.Url } | Out-Null
  Start-Sleep -Milliseconds 2000
  $id++; $metrics = Invoke-Cdp -Socket $socket -Id $id -Method 'Runtime.evaluate' -Params @{ expression = 'JSON.stringify({innerWidth,innerHeight,scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,overflow:[...document.querySelectorAll("*")].map(e=>({tag:e.tagName,cls:String(e.className).slice(0,140),left:Math.round(e.getBoundingClientRect().left),right:Math.round(e.getBoundingClientRect().right),width:Math.round(e.getBoundingClientRect().width)})).filter(x=>x.right>document.documentElement.clientWidth+1||x.left<0).slice(0,12)})'; returnByValue = $true }
  $id++; $image = Invoke-Cdp -Socket $socket -Id $id -Method 'Page.captureScreenshot' -Params @{ format = 'png'; captureBeyondViewport = $false }
  $path = Join-Path $PSScriptRoot $case.Name
  [System.IO.File]::WriteAllBytes($path, [Convert]::FromBase64String($image.data))
  Write-Output "$($case.Name) $($metrics.result.value)"
  $socket.Dispose()
}

$quizUrl = "$baseUrl/quiz/$attemptId"
$quizTarget = Invoke-RestMethod -Method Put -Uri "http://127.0.0.1:$Port/json/new?$([Uri]::EscapeDataString($quizUrl))"
$quizSocket = [System.Net.WebSockets.ClientWebSocket]::new()
$quizSocket.ConnectAsync([Uri]$quizTarget.webSocketDebuggerUrl, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
$id++; Invoke-Cdp -Socket $quizSocket -Id $id -Method 'Page.enable' | Out-Null
$id++; Invoke-Cdp -Socket $quizSocket -Id $id -Method 'Page.addScriptToEvaluateOnNewDocument' -Params @{ source = 'window.__phase02Errors=[];addEventListener("error",e=>window.__phase02Errors.push(String(e.error?.stack||e.message)));addEventListener("unhandledrejection",e=>window.__phase02Errors.push(String(e.reason?.stack||e.reason)))' } | Out-Null
$id++; Invoke-Cdp -Socket $quizSocket -Id $id -Method 'Page.navigate' -Params @{ url = $quizUrl } | Out-Null
Start-Sleep -Milliseconds 2000

function Invoke-QuizExpression([string]$Expression) {
  $script:id++
  return Invoke-Cdp -Socket $quizSocket -Id $script:id -Method 'Runtime.evaluate' -Params @{ expression = $Expression; returnByValue = $true }
}

$quizReady = Invoke-QuizExpression 'JSON.stringify({text:document.body.innerText.slice(0,300),ready:document.readyState,scripts:document.scripts.length,errors:window.__phase02Errors})'
Write-Output "quiz-ready $($quizReady.result.value)"

Invoke-QuizExpression '([...document.querySelectorAll("button")].find(b=>b.textContent.includes("DHCP"))).focus()' | Out-Null
$id++; Invoke-Cdp -Socket $quizSocket -Id $id -Method 'Input.dispatchKeyEvent' -Params @{ type = 'rawKeyDown'; key = ' '; code = 'Space'; windowsVirtualKeyCode = 32; nativeVirtualKeyCode = 32; text = ' '; unmodifiedText = ' ' } | Out-Null
$id++; Invoke-Cdp -Socket $quizSocket -Id $id -Method 'Input.dispatchKeyEvent' -Params @{ type = 'keyUp'; key = ' '; code = 'Space'; windowsVirtualKeyCode = 32 } | Out-Null
Start-Sleep -Milliseconds 150
$mcq = Invoke-QuizExpression 'JSON.stringify({feedback:document.body.innerText.includes("DHCP leases IP addresses"),locked:[...document.querySelectorAll("button")].filter(b=>["ADNS","BDHCP","CFTP","DSMTP"].includes(b.textContent.trim())).every(b=>b.disabled),nextEnabled:![...document.querySelectorAll("button")].find(b=>b.textContent.includes("Next")).disabled})'

Invoke-QuizExpression '([...document.querySelectorAll("button")].find(b=>b.textContent.includes("Next"))).click()' | Out-Null
Start-Sleep -Milliseconds 120
Invoke-QuizExpression '[...document.querySelectorAll("input[type=checkbox]")].slice(0,3).forEach(i=>i.click())' | Out-Null
Start-Sleep -Milliseconds 120
Invoke-QuizExpression '([...document.querySelectorAll("button")].find(b=>b.textContent.includes("Check answer"))).click()' | Out-Null
Start-Sleep -Milliseconds 120
$multi = Invoke-QuizExpression 'JSON.stringify({feedback:document.body.innerText.includes("TCP establishes a connection"),checked:[...document.querySelectorAll("input[type=checkbox]")].filter(i=>i.checked).length})'

$id++; Invoke-Cdp -Socket $quizSocket -Id $id -Method 'Page.reload' | Out-Null
Start-Sleep -Milliseconds 1800
$resume = Invoke-QuizExpression 'JSON.stringify({feedback:document.body.innerText.includes("TCP establishes a connection"),locked:[...document.querySelectorAll("input[type=checkbox]")].every(i=>i.disabled),position:[...document.querySelectorAll("header span")].map(s=>s.textContent).find(t=>t.includes("/"))})'

Invoke-QuizExpression '([...document.querySelectorAll("button")].find(b=>b.textContent.includes("Next"))).click()' | Out-Null
Start-Sleep -Milliseconds 100
foreach ($pair in @(@('DNS','Resolves names to IP addresses'),@('Router','Forwards packets between networks'),@('TCP','Provides reliable transport'))) {
  Invoke-QuizExpression "([...document.querySelector('[aria-label=Terms]').querySelectorAll('button')].find(b=>b.textContent.includes('$($pair[0])'))).click()" | Out-Null
  Start-Sleep -Milliseconds 80
  Invoke-QuizExpression "([...document.querySelector('[aria-label=Definitions]').querySelectorAll('button')].find(b=>b.textContent.includes('$($pair[1])'))).click()" | Out-Null
  Start-Sleep -Milliseconds 80
}
Invoke-QuizExpression '([...document.querySelectorAll("button")].find(b=>b.textContent.includes("Check all pairs"))).click()' | Out-Null
Start-Sleep -Milliseconds 120
$matching = Invoke-QuizExpression 'JSON.stringify({feedback:document.body.innerText.includes("These functions sit at different layers"),locked:[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Check all pairs")).disabled})'

Invoke-QuizExpression '([...document.querySelectorAll("button")].find(b=>b.textContent.includes("Next"))).click()' | Out-Null
Start-Sleep -Milliseconds 100
Invoke-QuizExpression '([...document.querySelectorAll("button")].find(b=>b.textContent.trim().endsWith("False"))).click()' | Out-Null
Start-Sleep -Milliseconds 120
$trueFalse = Invoke-QuizExpression 'JSON.stringify({feedback:document.body.innerText.includes("UDP is connectionless"),resultsEnabled:![...document.querySelectorAll("button")].find(b=>b.textContent.includes("View results")).disabled})'
$id++; Invoke-Cdp -Socket $quizSocket -Id $id -Method 'Runtime.evaluate' -Params @{ expression = '([...document.querySelectorAll("button")].find(b=>b.textContent.includes("View results"))).click()'; returnByValue = $true } | Out-Null
Start-Sleep -Milliseconds 1000
$result = Invoke-QuizExpression 'JSON.stringify({path:location.pathname,score:document.body.innerText.includes("100%"),review:Boolean(document.querySelector("a[href*=review]"))})'

Write-Output "quiz-smoke mcq=$($mcq.result.value) multi=$($multi.result.value) resume=$($resume.result.value) matching=$($matching.result.value) trueFalse=$($trueFalse.result.value) result=$($result.result.value)"
$quizSocket.Dispose()

foreach ($modeCase in @(
  @{ Name = 'retake'; Url = "$baseUrl/quiz/retake-result-42" },
  @{ Name = 'mistakes'; Url = "$baseUrl/quiz/mistakes-result-42" }
)) {
  $target = Invoke-RestMethod -Method Put -Uri "http://127.0.0.1:$Port/json/new?$([Uri]::EscapeDataString($modeCase.Url))"
  $socket = [System.Net.WebSockets.ClientWebSocket]::new()
  $socket.ConnectAsync([Uri]$target.webSocketDebuggerUrl, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
  $id++; Invoke-Cdp -Socket $socket -Id $id -Method 'Page.enable' | Out-Null
  $id++; Invoke-Cdp -Socket $socket -Id $id -Method 'Page.navigate' -Params @{ url = $modeCase.Url } | Out-Null
  Start-Sleep -Milliseconds 1500
  $id++; $modeResult = Invoke-Cdp -Socket $socket -Id $id -Method 'Runtime.evaluate' -Params @{ expression = 'JSON.stringify({prompt:document.querySelector("main h1")?.textContent,count:[...document.querySelectorAll("header span")].map(s=>s.textContent).find(t=>t.includes("/"))})'; returnByValue = $true }
  Write-Output "$($modeCase.Name)-smoke $($modeResult.result.value)"
  $socket.Dispose()
}
